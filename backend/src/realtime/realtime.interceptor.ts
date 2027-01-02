import { CallHandler, ExecutionContext, Injectable, Logger, NestInterceptor } from '@nestjs/common';
import type { Request } from 'express';
import { Observable, tap } from 'rxjs';
import { RealtimeGateway } from './realtime.gateway';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
// Resources that already publish their own events (metrics, alerts) or must never be broadcast
const SKIPPED = new Set(['monitoring', 'alerts', 'dashboard']);

/**
 * Broadcasts every successful create / update / delete done through the REST API,
 * e.g. POST /servers -> "servers:created", PATCH /servers/:id -> "servers:updated",
 * DELETE /servers/:id -> "servers:deleted". No code is needed in the services.
 */
@Injectable()
export class RealtimeInterceptor implements NestInterceptor {
  private readonly logger = new Logger(RealtimeInterceptor.name);

  constructor(private readonly gateway: RealtimeGateway) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    if (context.getType() !== 'http') return next.handle();
    const req = context.switchToHttp().getRequest<Request & { user?: { id: string } }>();
    if (req.method === 'GET') return next.handle();

    return next.handle().pipe(
      tap((data) => {
        try {
          void this.publish(req, data);
        } catch (error) {
          this.logger.error('Realtime publish failed', error instanceof Error ? error.stack : String(error));
        }
      }),
    );
  }

  private async publish(req: Request & { user?: { id: string } }, data: any) {
    const segments = req.path.split('/').filter(Boolean);
    const names = segments.filter((s) => !UUID.test(s));
    const ids = segments.filter((s) => UUID.test(s));
    const resource = names[0];

    // Logout: cut the live connection of the user
    if (resource === 'auth') {
      if (names[1] === 'logout' && req.user?.id) await this.gateway.disconnectUser(req.user.id);
      return;
    }
    if (!resource || SKIPPED.has(resource)) return;

    // projects/:projectId/environments[/:id] is published as "environments"
    const nested = resource === 'projects' && names[1] === 'environments';
    const name = nested ? 'environments' : resource;
    const parentId = nested ? ids[0] : undefined;
    const id = nested ? ids[1] : ids[0];
    const isBasePath = names.length === (nested ? 2 : 1); // false for /teams/:id/members, /users/:id/role...

    let action: 'created' | 'updated' | 'deleted' = 'updated';
    if (req.method === 'POST' && isBasePath) action = 'created';
    if (req.method === 'DELETE' && isBasePath) action = 'deleted';

    this.gateway.publish(
      `${name}:${action}`,
      { id: id ?? data?.id, parentId, data: action === 'deleted' ? undefined : data },
      name === 'users', // user accounts are only pushed to admins
    );

    // A deactivated user or a changed role takes effect now: force a new connection
    if (name === 'users' && id && (names[1] === 'deactivate' || names[1] === 'role')) {
      await this.gateway.disconnectUser(id);
    }
  }
}