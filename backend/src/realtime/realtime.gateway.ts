import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { OnEvent } from '@nestjs/event-emitter';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { OnGatewayConnection, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import type { Namespace, Socket } from 'socket.io';
import { Repository } from 'typeorm';
import { ALERT_CREATED, ALERT_UPDATED } from '../alerts/alerts.events';
import { Metric } from '../monitoring/entities/metric.entity';
import { METRIC_RECORDED } from '../monitoring/monitoring.service';
import { User } from '../users/entities/user.entity';
import { Role } from '../users/enums/role.enum';

const ROOM_ALL = 'all'; // every authenticated user
const ROOM_ADMINS = 'admins'; // user management events

/**
 * Real-time channel: ws://host:PORT/realtime
 * The browser connects with `io(url + '/realtime', { auth: { token: accessToken } })`.
 */
@WebSocketGateway({
  namespace: '/realtime',
  cors: { origin: process.env.CORS_ORIGIN ?? 'http://localhost:3000', credentials: true },
})
export class RealtimeGateway implements OnGatewayConnection {
  private readonly logger = new Logger(RealtimeGateway.name);

  @WebSocketServer()
  private readonly io: Namespace;

  constructor(
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    @InjectRepository(User) private readonly users: Repository<User>,
  ) {}

  // ---------- connection: JWT checked once, at the handshake ----------

  async handleConnection(client: Socket) {
    try {
      const header = client.handshake.headers.authorization;
      const token = (client.handshake.auth?.token as string | undefined) ?? header?.replace(/^Bearer /i, '');
      if (!token) throw new Error('Missing token');

      const payload = await this.jwt.verifyAsync<{ sub: string }>(token, {
        secret: this.config.getOrThrow<string>('JWT_ACCESS_SECRET'),
      });
      const user = await this.users.findOne({ where: { id: payload.sub } });
      if (!user || !user.isActive) throw new Error('User not allowed');

      client.data.user = { id: user.id, email: user.email, role: user.role };
      await client.join(ROOM_ALL);
      if (user.role === Role.ADMIN) await client.join(ROOM_ADMINS);
      client.emit('ready', { user: client.data.user });
    } catch (error) {
      client.emit('auth:error', { message: error instanceof Error ? error.message : 'Unauthorized' });
      client.disconnect(true);
    }
  }

  // ---------- publishing helpers (used by the interceptor) ----------

  publish(event: string, payload: unknown, adminsOnly = false) {
    this.io?.to(adminsOnly ? ROOM_ADMINS : ROOM_ALL).emit(event, payload);
  }

  /** Cuts the live connections of a user (logout, deactivation, role change): they must reconnect. */
  async disconnectUser(userId: string) {
    if (!this.io) return;
    const sockets = await this.io.fetchSockets();
    for (const socket of sockets) {
      if (socket.data.user?.id === userId) socket.disconnect(true);
    }
  }

  // ---------- domain events emitted by the monitoring and alert services ----------

  @OnEvent(METRIC_RECORDED)
  onMetric(metric: Metric) {
    this.publish('metric:new', {
      id: metric.id,
      serverId: metric.serverId,
      cpuUsage: metric.cpuUsage,
      ramUsage: metric.ramUsage,
      isAvailable: metric.isAvailable,
      recordedAt: metric.recordedAt,
    });
  }

  @OnEvent(ALERT_CREATED)
  onAlertCreated(alert: unknown) {
    this.publish('alert:created', alert);
  }

  @OnEvent(ALERT_UPDATED)
  onAlertUpdated(alert: unknown) {
    this.publish('alert:updated', alert);
  }
}