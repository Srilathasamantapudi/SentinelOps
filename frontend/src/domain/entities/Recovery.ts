export interface RecoveryLog {
  id: number
  serviceName: string
  targetType: 'Docker' | 'Kubernetes' | 'Job'
  action: string
  status: 'InProgress' | 'Succeeded' | 'Failed'
  logMessage: string
  createdAt: string
}

export interface BackendRecoveryLogDTO {
  id: number
  service_name: string
  target_type: 'Docker' | 'Kubernetes' | 'Job'
  action: string
  status: 'InProgress' | 'Succeeded' | 'Failed'
  log_message: string
  created_at: string
}

export function mapRecoveryLogDTO(dto: BackendRecoveryLogDTO): RecoveryLog {
  return {
    id: dto.id,
    serviceName: dto.service_name,
    targetType: dto.target_type,
    action: dto.action,
    status: dto.status,
    logMessage: dto.log_message,
    createdAt: dto.created_at
  }
}
