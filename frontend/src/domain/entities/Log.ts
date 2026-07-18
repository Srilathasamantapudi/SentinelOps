export interface LogRecord {
  timestamp: string
  level: 'INFO' | 'WARN' | 'ERROR'
  service: string
  message: string
}
