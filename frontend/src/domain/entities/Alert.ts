export interface ActiveAlert {
  name: string
  status: 'firing'
  severity: 'Critical' | 'High' | 'Warning'
  service: string
  summary: string
  description: string
  createdAt: string
}

export interface AlertHistory {
  id: number
  name: string
  status: 'firing' | 'resolved'
  severity: 'Critical' | 'High' | 'Warning' | 'Info'
  service: string
  summary: string
  description: string
  createdAt: string
  resolvedAt: string | null
}

export interface BackendActiveAlertDTO {
  name: string
  status: string
  severity: string
  service: string
  summary: string
  description: string
  created_at: string
}

export interface BackendAlertHistoryDTO {
  id: number
  name: string
  status: string
  severity: string
  service: string
  summary: string
  description: string
  created_at: string
  resolved_at: string | null
}

export function mapActiveAlertDTO(dto: BackendActiveAlertDTO): ActiveAlert {
  return {
    name: dto.name,
    status: 'firing',
    severity: dto.severity as any,
    service: dto.service,
    summary: dto.summary,
    description: dto.description,
    createdAt: dto.created_at
  }
}

export function mapAlertHistoryDTO(dto: BackendAlertHistoryDTO): AlertHistory {
  return {
    id: dto.id,
    name: dto.name,
    status: dto.status as any,
    severity: dto.severity as any,
    service: dto.service,
    summary: dto.summary,
    description: dto.description,
    createdAt: dto.created_at,
    resolvedAt: dto.resolved_at
  }
}
