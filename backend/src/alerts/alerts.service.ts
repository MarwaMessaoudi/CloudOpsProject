import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { EventEmitter2, OnEvent } from '@nestjs/event-emitter';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { Metric } from '../monitoring/entities/metric.entity';
import { METRIC_RECORDED } from '../monitoring/monitoring.service';
import { ALERT_CREATED, ALERT_UPDATED } from './alerts.events';
import { QueryAlertsDto } from './dto/query-alerts.dto';
import { AlertMetric, AlertRule } from './entities/alert-rule.entity';
import { Alert, AlertStatus } from './entities/alert.entity';

@Injectable()
export class AlertsService {
  private readonly logger = new Logger(AlertsService.name);

  constructor(
    @InjectRepository(Alert) private readonly alerts: Repository<Alert>,
    @InjectRepository(AlertRule) private readonly rules: Repository<AlertRule>,
    private readonly events: EventEmitter2,
  ) {}

  // ---------- detection: runs on every new metric ----------

  @OnEvent(METRIC_RECORDED, { suppressErrors: false })
  async onMetric(metric: Metric) {
    try {
      const rules = await this.rules.find({
        where: [
          { isActive: true, serverId: metric.serverId },
          { isActive: true, serverId: IsNull() },
        ],
      });
      for (const rule of rules) await this.evaluate(rule, metric);
    } catch (error) {
      // A failing evaluation must never break metric recording
      this.logger.error('Alert evaluation failed', error instanceof Error ? error.stack : String(error));
    }
  }

  private async evaluate(rule: AlertRule, metric: Metric) {
    let breached: boolean;
    let value: number | null = null;

    if (rule.metric === AlertMetric.AVAILABILITY) {
      breached = !metric.isAvailable;
    } else {
      // No CPU/RAM reading while the server is down: neither fire nor resolve
      if (!metric.isAvailable) return;
      value = rule.metric === AlertMetric.CPU ? metric.cpuUsage : metric.ramUsage;
      breached = value > (rule.threshold ?? 100);
    }

    // At most one unresolved alert per rule and server
    const active = await this.alerts.findOne({
      where: [
        { ruleId: rule.id, serverId: metric.serverId, status: AlertStatus.OPEN },
        { ruleId: rule.id, serverId: metric.serverId, status: AlertStatus.ACKNOWLEDGED },
      ],
    });

    if (breached && !active) {
      const alert = await this.alerts.save(
        this.alerts.create({
          ruleId: rule.id,
          serverId: metric.serverId,
          metric: rule.metric,
          severity: rule.severity,
          value,
          threshold: rule.threshold,
          message:
            rule.metric === AlertMetric.AVAILABILITY
              ? `${rule.name}: server is unavailable`
              : `${rule.name}: ${rule.metric} at ${value}% (threshold ${rule.threshold}%)`,
        }),
      );
      this.events.emit(ALERT_CREATED, await this.findOne(alert.id));
    } else if (!breached && active) {
      active.status = AlertStatus.RESOLVED;
      active.resolvedAt = new Date();
      await this.alerts.save(active);
      this.events.emit(ALERT_UPDATED, await this.findOne(active.id));
    }
  }

  // ---------- reading ----------

  async findAll({ page, limit, status, severity, serverId, from, to }: QueryAlertsDto) {
    const qb = this.alerts
      .createQueryBuilder('a')
      .leftJoinAndSelect('a.server', 'server')
      .orderBy('a.triggeredAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    if (status) qb.andWhere('a.status = :status', { status });
    if (severity) qb.andWhere('a.severity = :severity', { severity });
    if (serverId) qb.andWhere('a.serverId = :serverId', { serverId });
    if (from) qb.andWhere('a.triggeredAt >= :from', { from });
    if (to) qb.andWhere('a.triggeredAt <= :to', { to });

    const [data, total] = await qb.getManyAndCount();
    return { data, meta: { total, page, limit, pages: Math.ceil(total / limit) } };
  }

  async findOne(id: string) {
    const alert = await this.alerts.findOne({ where: { id }, relations: { server: true } });
    if (!alert) throw new NotFoundException('Alert not found');
    return alert;
  }

  // ---------- incident handling ----------

  async acknowledge(id: string, userId: string) {
    const alert = await this.findOne(id);
    if (alert.status !== AlertStatus.OPEN) {
      throw new BadRequestException(`Only an OPEN alert can be acknowledged (current: ${alert.status})`);
    }
    await this.alerts.update(id, { status: AlertStatus.ACKNOWLEDGED, acknowledgedAt: new Date(), acknowledgedById: userId });
    return this.emitUpdated(id);
  }

  async resolve(id: string) {
    const alert = await this.findOne(id);
    if (alert.status === AlertStatus.RESOLVED) throw new BadRequestException('Alert is already resolved');
    await this.alerts.update(id, { status: AlertStatus.RESOLVED, resolvedAt: new Date() });
    return this.emitUpdated(id);
  }

  private async emitUpdated(id: string) {
    const alert = await this.findOne(id);
    this.events.emit(ALERT_UPDATED, alert);
    return alert;
  }
}