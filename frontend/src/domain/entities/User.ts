export interface User {
  id: number
  email: string
  fullName: string
  isActive: boolean
  isSuperuser: boolean
  role: 'admin' | 'engineer'
}
