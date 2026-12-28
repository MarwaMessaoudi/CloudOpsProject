import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Cron, CronExpression, Interval } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Server, ServerStatus } from '../servers/entities/server.entity';
import { CreateMetricDto } from './dto/create-metric.dto';
import { QueryMetricsDto } from './dto/query-metrics.dto';
import { Metric } from './entities/metric.entity';

export const METRIC_RECORDED = 'metric.recorded';

const clamp = (v: number) => Math.min(100, Math.max(0, v));
const round = (v: number) => Math.round(v * 10) / 10;

@Injectable()
export class MonitoringService {
  private readonly logger = new Logger(MonitoringService.name);

  constructor(
    @InjectRepository(Metric) private readonly metrics: Repository<Metric>,
    @InjectRepository(Server) private readonly servers: Repository<Server>,
    private readonly events: EventEmitter2,
    private readonly config: ConfigService,
  ) {}

  // ---------- writing ----------

  /** Saves a metric and notifies listeners (alerts, websocket...). */
  async record(serverId: string, dto: CreateMetricDto) {
    const isAvailable = dto.isAvailable ?? true;
    const metric = await this.metrics.save(
      this.metrics.create({
        serverId,
        cpuUsage: isAvailable ? dto.cpuUsage : 0,
        ramUsage: isAvailable ? dto.ramUsage : 0,
        isAvailable,
      }),
    );
       // Waits for the listeners (alert detection) so a pushed metric is fully processed when the call returns
    try {
      await this.events.emitAsync(METRIC_RECORDED, metric);
    } catch (error) {
      this.logger.error('A metric listener failed', error instanceof Error ? error.stack : String(error));
    }
    return metric;
  }

  async push(serverId: string, dto: CreateMetricDto) {
    await this.assertServer(serverId);
    return this.record(serverId, dto);
  }

  // ---------- simulator (simulated data is accepted by the requirements) ----------

  @Interval(30_000)
  async simulate() {
    if (this.config.get<string>('MONITORING_SIMULATOR') === 'false') return;

    const servers = await this.servers.find();
    for (const server of servers) {
      if (server.status === ServerStatus.MAINTENANCE) continue;

      const down = server.status === ServerStatus.OFFLINE || Math.random() < 0.02;
      if (down) {
        await this.record(server.id, { cpuUsage: 0, ramUsage: 0, isAvailable: false });
        continue;
      }
      // Random walk around the previous values so charts look realistic, with occasional spikes
      const last = await this.metrics.findOne({
        where: { serverId: server.id, isAvailable: true },
        order: { recordedAt: 'DESC' },
      });
      const step = () => (Math.random() - 0.5) * 16;
      const spike = Math.random() < 0.05 ? 35 : 0;
      await this.record(server.id, {
        cpuUsage: round(clamp((last?.cpuUsage ?? 30) + step() + spike)),
        ramUsage: round(clamp((last?.ramUsage ?? 45) + step() / 2)),
        isAvailable: true,
      });
    }
  }

  @Cron(CronExpression.EVERY_HOUR)
  async purgeOld() {
    const days = Number(this.config.get<string>('MONITORING_RETENTION_DAYS') ?? 7);
    const limit = new Date(Date.now() - days * 24 * 3600 * 1000);
    const res = await this.metrics.createQueryBuilder().delete().where('recordedAt < :limit', { limit }).execute();
    if (res.affected) this.logger.log(`Purged ${res.affected} metrics older than ${days} days`);
  }

  // ---------- reading ----------

  async latest(serverId: string) {
    await this.assertServer(serverId);
    return this.metrics.findOne({ where: { serverId }, order: { recordedAt: 'DESC' } });
  }

  /** Points in chronological order, ready for a chart. */
  async history(serverId: string, { from, to, limit }: QueryMetricsDto) {
    await this.assertServer(serverId);
    const { start, end } = this.range(from, to);
    const rows = await this.metrics
      .createQueryBuilder('m')
      .where('m.serverId = :serverId', { serverId })
      .andWhere('m.recordedAt BETWEEN :start AND :end', { start, end })
      .orderBy('m.recordedAt', 'DESC')
      .take(limit)
      .getMany();
    return rows.reverse();
  }

  async availability(serverId: string, { from, to }: QueryMetricsDto) {
    await this.assertServer(serverId);
    const { start, end } = this.range(from, to, 24);
    const row = await this.metrics
      .createQueryBuilder('m')
      .select('COUNT(*)', 'total')
      .addSelect('COUNT(*) FILTER (WHERE m.isAvailable)', 'up')
      .addSelect('AVG(m.cpuUsage) FILTER (WHERE m.isAvailable)', 'avgCpu')
      .addSelect('AVG(m.ramUsage) FILTER (WHERE m.isAvailable)', 'avgRam')
      .addSelect('MAX(m.cpuUsage)', 'maxCpu')
      .addSelect('MAX(m.ramUsage)', 'maxRam')
      .where('m.serverId = :serverId', { serverId })
      .andWhere('m.recordedAt BETWEEN :start AND :end', { start, end })
      .getRawOne();

    const total = Number(row.total);
    const up = Number(row.up);
    const num = (v: string | null) => (v === null ? null : round(Number(v)));
    return {
      serverId,
      from: start,
      to: end,
      samples: total,
      availabilityPercent: total ? round((up / total) * 100) : null,
      avgCpu: num(row.avgCpu),
      avgRam: num(row.avgRam),
      maxCpu: num(row.maxCpu),
      maxRam: num(row.maxRam),
    };
  }

  /** Latest metric of every server (dashboard / live view). */
  async overview() {
    return this.servers
      .createQueryBuilder('s')
      .leftJoinAndMapOne(
        's.latestMetric',
        Metric,
        'm',
        'm.id = (SELECT id FROM metrics WHERE "serverId" = s.id ORDER BY "recordedAt" DESC LIMIT 1)',
      )
      .orderBy('s.name', 'ASC')
      .getMany();
  }

  // ---------- helpers ----------

  private range(from?: Date, to?: Date, defaultHours = 1) {
    const end = to ?? new Date();
    const start = from ?? new Date(end.getTime() - defaultHours * 3600 * 1000);
    return { start, end };
  }

  private async assertServer(id: string) {
    if (!(await this.servers.existsBy({ id }))) throw new NotFoundException('Server not found');
  }
}