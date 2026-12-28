export type Role = "ADMIN" | "DEVOPS" | "VIEWER";
export type ServerStatus = "ONLINE" | "OFFLINE" | "MAINTENANCE";
export type AppStatus = "RUNNING" | "STOPPED" | "DEPLOYING" | "FAILED";
export type EnvType = "dev" | "staging" | "prod";
export type Severity = "INFO" | "WARNING" | "CRITICAL";
export type AlertMetric = "CPU" | "RAM" | "AVAILABILITY";
export type AlertStatus = "OPEN" | "ACKNOWLEDGED" | "RESOLVED";

export interface Paginated<T> {
  data: T[];
  meta: { total: number; page: number; limit: number; pages: number };
}

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: Role;
  isActive: boolean;
  createdAt?: string;
}

export interface Server {
  id: string;
  name: string;
  provider: string;
  region: string;
  cpu: number;
  ramGb: number;
  storageGb: number;
  ipAddress: string | null;
  status: ServerStatus;
  createdAt: string;
}

export interface Team {
  id: string;
  name: string;
  description: string | null;
  memberCount?: number;
  projectCount?: number;
  members?: Pick<User, "id" | "email" | "firstName" | "lastName" | "role">[];
  projects?: Project[];
}

export interface Environment {
  id: string;
  type: EnvType;
  url: string | null;
  projectId: string;
  project?: Project;
}

export interface Project {
  id: string;
  name: string;
  description: string | null;
  client: string | null;
  teamId: string | null;
  team?: Team | null;
  environments?: Environment[];
  createdAt: string;
}

export interface Application {
  id: string;
  name: string;
  version: string;
  status: AppStatus;
  serverId: string;
  environmentId: string;
  server?: Server;
  environment?: Environment;
}

export interface Metric {
  id: string;
  serverId: string;
  cpuUsage: number;
  ramUsage: number;
  isAvailable: boolean;
  recordedAt: string;
}

export interface AlertRule {
  id: string;
  name: string;
  metric: AlertMetric;
  threshold: number | null;
  severity: Severity;
  serverId: string | null;
  server?: Server | null;
  isActive: boolean;
}

export interface Alert {
  id: string;
  ruleId: string | null;
  serverId: string;
  server?: Server;
  metric: AlertMetric;
  severity: Severity;
  value: number | null;
  threshold: number | null;
  message: string;
  status: AlertStatus;
  triggeredAt: string;
  acknowledgedAt: string | null;
  resolvedAt: string | null;
}

export interface DashboardSummary {
  counters: {
    projects: number;
    servers: { total: number; online: number; offline: number; maintenance: number };
    applications: { total: number; running: number; stopped: number; deploying: number; failed: number };
    alerts: { unresolved: number; open: number; critical: number; warning: number; info: number; triggeredLast24h: number };
  };
  usage: { avgCpu: number | null; avgRam: number | null; reportingServers: number; unavailableServers: number };
  availabilityLast24h: number | null;
  recentAlerts: Alert[];
}

export interface UsagePoint {
  time: string;
  avgCpu: number | null;
  avgRam: number | null;
  maxCpu: number | null;
  availabilityPercent: number | null;
}

export interface ServerStat {
  id: string;
  name: string;
  provider: string;
  region: string;
  status: ServerStatus;
  samples: number;
  avgCpu: number | null;
  avgRam: number | null;
  maxCpu: number | null;
  availabilityPercent: number | null;
  unresolvedAlerts: number;
}

export interface AlertDay {
  date: string;
  INFO: number;
  WARNING: number;
  CRITICAL: number;
  total: number;
}

export interface Availability {
  samples: number;
  availabilityPercent: number | null;
  avgCpu: number | null;
  avgRam: number | null;
  maxCpu: number | null;
  maxRam: number | null;
}