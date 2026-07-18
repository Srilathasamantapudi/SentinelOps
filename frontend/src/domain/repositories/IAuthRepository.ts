import { User } from '../entities/User'

export interface LoginResponse {
  accessToken: string
  tokenType: string
}

export interface IAuthRepository {
  login(email: string, password: string): Promise<LoginResponse>
  register(email: string, password: string, fullName: string, role: string): Promise<User>
  getCurrentUser(): Promise<User>
}
