
export const stats = {
  totalUsers: 128,
  activeUsers: 112,
  totalServers: 24,
  onlineServers: 21,
  cpuUsage: 45,
  ramUsage: 68,
  storageUsage: 52,
  alerts: 3,
};

export const users = [
  { id: 1, name: "Safa", email: "safa@example.com", role: "Admin", status: "Active" },
  { id: 2, name: "Marwa", email: "marwa@example.com", role: "Viewer", status: "Active" },
  { id: 3, name: "Ahmed", email: "ahmed@example.com", role: "Operator", status: "Active" },
  { id: 4, name: "Yasmine", email: "yasmine@example.com", role: "Viewer", status: "Inactive" },
  { id: 5, name: "Mohamed", email: "mohamed@example.com", role: "Admin", status: "Active" },
  { id: 6, name: "Amira", email: "amira@example.com", role: "Operator", status: "Active" },
];

export const servers = [
  { id: "SRV-001", name: "Web Server 01", ip: "192.168.1.10", type: "Web", status: "Online", cpu: 35, ram: 62 },
  { id: "SRV-002", name: "Database Server", ip: "192.168.1.11", type: "Database", status: "Online", cpu: 68, ram: 78 },
  { id: "SRV-003", name: "API Server", ip: "192.168.1.12", type: "Application", status: "Online", cpu: 42, ram: 55 },
  { id: "SRV-004", name: "Monitoring Server", ip: "192.168.1.13", type: "Monitoring", status: "Offline", cpu: 0, ram: 0 },
  { id: "SRV-005", name: "Backup Server", ip: "192.168.1.14", type: "Storage", status: "Online", cpu: 25, ram: 48 },
];

export const activities = [
  { id: 1, user: "Safa", action: "User login", target: "CloudOps", time: "10:30", status: "Success" },
  { id: 2, user: "Ahmed", action: "Server updated", target: "SRV-002", time: "10:15", status: "Success" },
  { id: 3, user: "Marwa", action: "Viewed dashboard", target: "Dashboard", time: "09:50", status: "Success" },
  { id: 4, user: "Mohamed", action: "Access denied", target: "Admin panel", time: "09:30", status: "Warning" },
  { id: 5, user: "Amira", action: "Backup completed", target: "SRV-005", time: "09:10", status: "Success" },
];

export const cpuHistory = [
  { time: "08:00", value: 30 },
  { time: "09:00", value: 45 },
  { time: "10:00", value: 38 },
  { time: "11:00", value: 65 },
  { time: "12:00", value: 48 },
  { time: "13:00", value: 72 },
  { time: "14:00", value: 45 },
];

export const roles = [
  {
    name: "Admin",
    description: "Full access to the platform",
    permissions: ["Dashboard", "Users", "Infrastructure", "Monitoring", "Security", "Logs"],
    count: 12,
  },
  {
    name: "Operator",
    description: "Infrastructure and monitoring management",
    permissions: ["Dashboard", "Infrastructure", "Monitoring", "Logs"],
    count: 36,
  },
  {
    name: "Viewer",
    description: "Read-only access",
    permissions: ["Dashboard", "Monitoring"],
    count: 80,
  },
];
