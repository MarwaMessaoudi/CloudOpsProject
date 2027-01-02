import { Injectable } from '@nestjs/common';
import { DataSource, In } from 'typeorm';
import { Alert, AlertStatus } from '../alerts/entities/alert.entity';
import { Application } from '../applications/entities/application.entity';
import { Environment } from '../environments/entities/environment.entity';
import { Project } from '../projects/entities/project.entity';
import { Server } from '../servers/entities/server.entity';
import { AlertsChartQueryDto, DashboardFilterDto, PeriodQueryDto, UsageQueryDto } from './dto/dashboard-filter.dto';

const round = (v: number | null) => (v === null || v === undefined ? null : Math.round(Number(v) * 10) / 10);
const percent = (part: number, total: number) => (total ? round((part / total) * 100) : null);

@Injectable()
export class DashboardService {
  constructor(private readonly ds: DataSource) {}

  /** Counters and indicators for the cards at the top of the dashboard. */
  async summary(filter: DashboardFilterDto) {
    const ids = await this.serverIds(filter);
    const since24h = new Date(Date.now() - 24 * 3600 * 1000);

    const [servers, apps, projects] = await Promise.all([
      ids.length
        ? this.ds.getRepository(Server).createQueryBuilder('s').select('s.status', 'status').addSelect('COUNT(*)', 'count').where('s.id IN (:...ids)', { ids }).groupBy('s.status').getRawMany()
        : [],
      ids.length ? this.appCounts(ids, filter) : [],
      this.projectCount(filter),
    ]);

    const statusCount = (rows: { status: string; count: string }[], status: string) =>
      Number(rows.find((r) => r.status === status)?.count ?? 0);
    const sum = (rows: { count: string }[]) => rows.reduce((n, r) => n + Number(r.count), 0);

    let alertRows: { status: string; severity: string; count: string }[] = [];
    let last24h = 0;
    let latest: { cpuUsage: number; ramUsage: number; isAvailable: boolean }[] = [];
    let availability: { total: number; up: number } = { total: 0, up: 0 };
    let recentAlerts: Alert[] = [];

    if (ids.length) {
      [alertRows, [{ count: last24h }], latest, [availability], recentAlerts] = await Promise.all([
        this.ds.query(
          `SELECT status, severity, COUNT(*)::int AS count FROM alerts WHERE "serverId" = ANY($1::uuid[]) GROUP BY status, severity`,
          [ids],
        ),
        this.ds.query(`SELECT COUNT(*)::int AS count FROM alerts WHERE "serverId" = ANY($1::uuid[]) AND "triggeredAt" >= $2`, [ids, since24h]),
        this.ds.query(
          `SELECT DISTINCT ON ("serverId") "cpuUsage", "ramUsage", "isAvailable" FROM metrics WHERE "serverId" = ANY($1::uuid[]) ORDER BY "serverId", "recordedAt" DESC`,
          [ids],
        ),
        this.ds.query(
          `SELECT COUNT(*)::int AS total, COUNT(*) FILTER (WHERE "isAvailable")::int AS up FROM metrics WHERE "serverId" = ANY($1::uuid[]) AND "recordedAt" >= $2`,
          [ids, since24h],
        ),
        this.ds.getRepository(Alert).find({
          where: { serverId: In(ids), status: In([AlertStatus.OPEN, AlertStatus.ACKNOWLEDGED]) },
          relations: { server: true },
          order: { triggeredAt: 'DESC' },
          take: 5,
        }),
      ]);
    }

    const unresolved = alertRows.filter((r) => r.status !== AlertStatus.RESOLVED);
    const bySeverity = (s: string) => unresolved.filter((r) => r.severity === s).reduce((n, r) => n + Number(r.count), 0);
    const reporting = latest.filter((m) => m.isAvailable);
    const avg = (key: 'cpuUsage' | 'ramUsage') =>
      reporting.length ? round(reporting.reduce((n, m) => n + m[key], 0) / reporting.length) : null;

    return {
      filters: filter,
      counters: {
        projects,
        servers: {
          total: sum(servers),
          online: statusCount(servers, 'ONLINE'),
          offline: statusCount(servers, 'OFFLINE'),
          maintenance: statusCount(servers, 'MAINTENANCE'),
        },
        applications: {
          total: sum(apps),
          running: statusCount(apps, 'RUNNING'),
          stopped: statusCount(apps, 'STOPPED'),
          deploying: statusCount(apps, 'DEPLOYING'),
          failed: statusCount(apps, 'FAILED'),
        },
        alerts: {
          unresolved: unresolved.reduce((n, r) => n + Number(r.count), 0),
          open: unresolved.filter((r) => r.status === AlertStatus.OPEN).reduce((n, r) => n + Number(r.count), 0),
          critical: bySeverity('CRITICAL'),
          warning: bySeverity('WARNING'),
          info: bySeverity('INFO'),
          triggeredLast24h: Number(last24h),
        },
      },
      usage: {
        avgCpu: avg('cpuUsage'),
        avgRam: avg('ramUsage'),
        reportingServers: reporting.length,
        unavailableServers: latest.length - reporting.length,
      },
      availabilityLast24h: percent(availability.up, availability.total),
      recentAlerts,
    };
  }

  /** Average CPU / RAM of the selected servers over time, ready for a line chart. */
  async usageChart({ hours, bucketMinutes, ...filter }: UsageQueryDto) {
    const ids = await this.serverIds(filter);
    const bucket = bucketMinutes ?? Math.max(1, Math.ceil((hours * 60) / 48));
    const to = new Date();
    const from = new Date(to.getTime() - hours * 3600 * 1000);

    // "bucket" is a validated integer, safe to inline in the interval
    const rows = ids.length
      ? await this.ds.query(
          `SELECT date_bin('${bucket} minutes', "recordedAt", TIMESTAMP '2000-01-01') AS time,
                  AVG("cpuUsage") FILTER (WHERE "isAvailable") AS "avgCpu",
                  AVG("ramUsage") FILTER (WHERE "isAvailable") AS "avgRam",
                  MAX("cpuUsage") AS "maxCpu",
                  COUNT(*)::int AS total,
                  COUNT(*) FILTER (WHERE "isAvailable")::int AS up
           FROM metrics
           WHERE "serverId" = ANY($1::uuid[]) AND "recordedAt" >= $2
           GROUP BY 1 ORDER BY 1`,
          [ids, from],
        )
      : [];

    return {
      from,
      to,
      bucketMinutes: bucket,
      points: rows.map((r: any) => ({
        time: r.time,
        avgCpu: round(r.avgCpu),
        avgRam: round(r.avgRam),
        maxCpu: round(r.maxCpu),
        availabilityPercent: percent(r.up, r.total),
      })),
    };
  }

  /** One line per server: averages, availability and unresolved alerts over the period. */
  async serversStats({ hours, ...filter }: PeriodQueryDto) {
    const ids = await this.serverIds(filter);
    if (!ids.length) return [];
    const since = new Date(Date.now() - hours * 3600 * 1000);

    const rows = await this.ds.query(
      `SELECT s.id, s.name, s.provider, s.region, s.status,
              COUNT(m.id)::int AS samples,
              AVG(m."cpuUsage") FILTER (WHERE m."isAvailable") AS "avgCpu",
              AVG(m."ramUsage") FILTER (WHERE m."isAvailable") AS "avgRam",
              MAX(m."cpuUsage") AS "maxCpu",
              COUNT(m.id) FILTER (WHERE m."isAvailable")::int AS up,
              (SELECT COUNT(*)::int FROM alerts a WHERE a."serverId" = s.id AND a.status <> 'RESOLVED') AS "unresolvedAlerts"
       FROM servers s
       LEFT JOIN metrics m ON m."serverId" = s.id AND m."recordedAt" >= $2
       WHERE s.id = ANY($1::uuid[])
       GROUP BY s.id ORDER BY s.name`,
      [ids, since],
    );

    return rows.map((r: any) => ({
      id: r.id,
      name: r.name,
      provider: r.provider,
      region: r.region,
      status: r.status,
      samples: r.samples,
      avgCpu: round(r.avgCpu),
      avgRam: round(r.avgRam),
      maxCpu: r.samples ? round(r.maxCpu) : null,
      availabilityPercent: percent(r.up, r.samples),
      unresolvedAlerts: r.unresolvedAlerts,
    }));
  }

  /** Alerts triggered per day and severity, one entry per day (zeros included). */
  async alertsChart({ days, ...filter }: AlertsChartQueryDto) {
    const ids = await this.serverIds(filter);
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    start.setDate(start.getDate() - (days - 1));

    const rows = ids.length
      ? await this.ds.query(
          `SELECT to_char("triggeredAt", 'YYYY-MM-DD') AS day, severity, COUNT(*)::int AS count
           FROM alerts WHERE "serverId" = ANY($1::uuid[]) AND "triggeredAt" >= $2
           GROUP BY 1, 2`,
          [ids, start],
        )
      : [];

    const out: { date: string; INFO: number; WARNING: number; CRITICAL: number; total: number }[] = [];
    for (let i = 0; i < days; i++) {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      const date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const of = (sev: string) => rows.find((r: any) => r.day === date && r.severity === sev)?.count ?? 0;
      const [INFO, WARNING, CRITICAL] = [of('INFO'), of('WARNING'), of('CRITICAL')];
      out.push({ date, INFO, WARNING, CRITICAL, total: INFO + WARNING + CRITICAL });
    }
    return out;
  }

  // ---------- helpers ----------

  /** Ids of the servers that match the filters (project / environment type go through the applications). */
  private async serverIds({ projectId, environmentType, provider, region }: DashboardFilterDto) {
    const qb = this.ds.getRepository(Server).createQueryBuilder('s').select('s.id', 'id');
    if (provider) qb.andWhere('s.provider ILIKE :provider', { provider });
    if (region) qb.andWhere('s.region ILIKE :region', { region });
    if (projectId || environmentType) {
      qb.andWhere(
        `EXISTS (SELECT 1 FROM applications a JOIN environments e ON e.id = a."environmentId"
                 WHERE a."serverId" = s.id
                 ${projectId ? 'AND e."projectId" = :projectId' : ''}
                 ${environmentType ? 'AND e.type = :environmentType' : ''})`,
        { projectId, environmentType },
      );
    }
    const rows = await qb.getRawMany<{ id: string }>();
    return rows.map((r) => r.id);
  }

  private appCounts(ids: string[], { projectId, environmentType }: DashboardFilterDto) {
    const qb = this.ds
      .getRepository(Application)
      .createQueryBuilder('a')
      .innerJoin('a.environment', 'e')
      .select('a.status', 'status')
      .addSelect('COUNT(*)', 'count')
      .where('a.serverId IN (:...ids)', { ids })
      .groupBy('a.status');
    if (projectId) qb.andWhere('e.projectId = :projectId', { projectId });
    if (environmentType) qb.andWhere('e.type = :environmentType', { environmentType });
    return qb.getRawMany();
  }

  private async projectCount({ projectId, environmentType }: DashboardFilterDto) {
    if (projectId) return this.ds.getRepository(Project).count({ where: { id: projectId } });
    if (environmentType) {
      const row = await this.ds
        .getRepository(Environment)
        .createQueryBuilder('e')
        .select('COUNT(DISTINCT e.projectId)', 'count')
        .where('e.type = :environmentType', { environmentType })
        .getRawOne();
      return Number(row.count);
    }
    return this.ds.getRepository(Project).count();
  }
}