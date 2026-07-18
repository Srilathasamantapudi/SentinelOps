export interface Anomaly {
  id: number
  metricType: 'CPU' | 'Memory' | 'Network' | 'ResponseTime'
  value: number
  confidenceScore: number
  prediction: string
  createdAt: string
}

export interface BackendAnomalyDTO {
  id: number
  metric_type: 'CPU' | 'Memory' | 'Network' | 'ResponseTime'
  value: number
  confidence_score: number
  prediction: string
  created_at: string
}

export function mapAnomalyDTO(dto: BackendAnomalyDTO): Anomaly {
  return {
    id: dto.id,
    metricType: dto.metric_type,
    value: dto.value,
    confidenceScore: dto.confidence_score,
    prediction: dto.prediction,
    createdAt: dto.created_at
  }
}
