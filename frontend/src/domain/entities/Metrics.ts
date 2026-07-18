export interface PodStatus {
  name: string
  namespace: string
  status: string
  cpu: number
  ram: number
}

export interface ContainerStatus {
  id: string
  name: string
  status: string
  uptime: string
}

export interface SystemTelemetry {
  cpuUsage: number
  ramUsage: number
  diskUsage: number
  networkIn: number
  networkOut: number
  uptime: string
  responseTime: number
  serverHealth: string
  pods: PodStatus[]
  containers: ContainerStatus[]
}

// Data Transfer Object interface mapping backend schema
export interface BackendTelemetryDTO {
  cpu_usage: number
  ram_usage: number
  disk_usage: number
  network_in: number
  network_out: number
  uptime: string
  response_time: number
  server_health: string
  pods: Array<{
    name: string
    namespace: string
    status: string
    cpu: number
    ram: number
  }>
  containers: Array<{
    id: string
    name: string
    status: string
    uptime: string
  }>
}

export function mapTelemetryDTO(dto: BackendTelemetryDTO): SystemTelemetry {
  return {
    cpuUsage: dto.cpu_usage,
    ramUsage: dto.ram_usage,
    diskUsage: dto.disk_usage,
    networkIn: dto.network_in,
    networkOut: dto.network_out,
    uptime: dto.uptime,
    responseTime: dto.response_time,
    serverHealth: dto.server_health,
    pods: dto.pods.map(p => ({
      name: p.name,
      namespace: p.namespace,
      status: p.status,
      cpu: p.cpu,
      ram: p.ram
    })),
    containers: dto.containers.map(c => ({
      id: c.id,
      name: c.name,
      status: c.status,
      uptime: c.uptime
    }))
  }
}
