export interface IncidentTimeline {
  id: number
  incidentId: number
  description: string
  createdAt: string
}

export interface Incident {
  id: number
  title: string
  description: string
  severity: 'Critical' | 'High' | 'Medium' | 'Low'
  status: 'Open' | 'Investigating' | 'Resolved' | 'Closed'
  assignedToId: number | null
  createdAt: string
  resolvedAt: string | null
  resolutionNotes: string | null
  rootCause: string | null
}

export interface BackendIncidentDTO {
  id: number
  title: string
  description: string
  severity: 'Critical' | 'High' | 'Medium' | 'Low'
  status: 'Open' | 'Investigating' | 'Resolved' | 'Closed'
  assigned_to_id: number | null
  created_at: string
  resolved_at: string | null
  resolution_notes: string | null
  root_cause: string | null
}

export interface BackendIncidentTimelineDTO {
  id: number
  incident_id: number
  description: string
  created_at: string
}

export function mapIncidentDTO(dto: BackendIncidentDTO): Incident {
  return {
    id: dto.id,
    title: dto.title,
    description: dto.description,
    severity: dto.severity,
    status: dto.status,
    assignedToId: dto.assigned_to_id,
    createdAt: dto.created_at,
    resolvedAt: dto.resolved_at,
    resolutionNotes: dto.resolution_notes,
    rootCause: dto.root_cause
  }
}

export function mapTimelineDTO(dto: BackendIncidentTimelineDTO): IncidentTimeline {
  return {
    id: dto.id,
    incidentId: dto.incident_id,
    description: dto.description,
    createdAt: dto.created_at
  }
}
