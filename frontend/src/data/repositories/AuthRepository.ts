import { apiClient } from '../../core/api/client'
import { User } from '../../domain/entities/User'
import { IAuthRepository, LoginResponse } from '../../domain/repositories/IAuthRepository'

// DTO (Data Transfer Objects) mapping backend responses
interface BackendUserDTO {
  id: number
  email: string
  full_name: string
  is_active: boolean
  is_superuser: boolean
  role: 'admin' | 'engineer'
}

interface BackendTokenDTO {
  access_token: string
  token_type: string
}

export class AuthRepository implements IAuthRepository {
  
  private mapUser(dto: BackendUserDTO): User {
    return {
      id: dto.id,
      email: dto.email,
      fullName: dto.full_name,
      isActive: dto.is_active,
      isSuperuser: dto.is_superuser,
      role: dto.role
    }
  }

  async login(email: string, password: string): Promise<LoginResponse> {
    // Backend OAuth2PasswordRequestForm expects URL-encoded parameters
    const params = new URLSearchParams()
    params.append('username', email)
    params.append('password', password)

    const response = await apiClient.post<BackendTokenDTO>('/auth/login', params, {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded'
      }
    })

    return {
      accessToken: response.data.access_token,
      tokenType: response.data.token_type
    }
  }

  async register(email: string, password: string, fullName: string, role: string): Promise<User> {
    const response = await apiClient.post<BackendUserDTO>('/auth/register', {
      email,
      password,
      full_name: fullName,
      role
    })
    return this.mapUser(response.data)
  }

  async getCurrentUser(): Promise<User> {
    const response = await apiClient.get<BackendUserDTO>('/auth/me')
    return this.mapUser(response.data)
  }
}
export const authRepository = new AuthRepository()
