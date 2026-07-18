import { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import { User } from '../../domain/entities/User'
import { authRepository } from '../../data/repositories/AuthRepository'

interface AuthContextType {
  user: User | null
  isAuthenticated: boolean
  isLoading: boolean
  login: (email: string, password: string) => Promise<void>
  register: (email: string, password: string, fullName: string, role: string) => Promise<void>
  logout: () => void
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState<boolean>(true)

  const fetchProfile = async () => {
    try {
      const profile = await authRepository.getCurrentUser()
      setUser(profile)
    } catch (err) {
      localStorage.removeItem('access_token')
      setUser(null)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    const token = localStorage.getItem('access_token')
    if (token) {
      fetchProfile()
    } else {
      setIsLoading(false)
    }
  }, [])

  const login = async (email: string, password: string) => {
    setIsLoading(true)
    try {
      const response = await authRepository.login(email, password)
      localStorage.setItem('access_token', response.accessToken)
      await fetchProfile()
    } catch (err) {
      setIsLoading(false)
      throw err
    }
  }

  const register = async (email: string, password: string, fullName: string, role: string) => {
    setIsLoading(true)
    try {
      await authRepository.register(email, password, fullName, role)
      // Automatically log in user after successful registration
      await login(email, password)
    } catch (err) {
      setIsLoading(false)
      throw err
    }
  }

  const logout = () => {
    localStorage.removeItem('access_token')
    setUser(null)
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        login,
        register,
        logout
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
