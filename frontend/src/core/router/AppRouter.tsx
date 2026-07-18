import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from '../../application/contexts/AuthContext'
import LoginPage from '../../presentation/pages/LoginPage'
import DashboardPage from '../../presentation/pages/DashboardPage'
import IncidentsPage from '../../presentation/pages/IncidentsPage'
import LogsPage from '../../presentation/pages/LogsPage'
import AlertsPage from '../../presentation/pages/AlertsPage'
import AnomaliesPage from '../../presentation/pages/AnomaliesPage'
import IntegrationsPage from '../../presentation/pages/IntegrationsPage'
import MainLayout from '../../presentation/components/layout/MainLayout'

const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const { isAuthenticated, isLoading } = useAuth()

  if (isLoading) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-slate-950 text-slate-100">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-brand-500 border-t-transparent"></div>
          <span className="text-sm font-medium text-slate-400">Loading SentinelOps...</span>
        </div>
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  return <>{children}</>
}

export default function AppRouter() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <MainLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<DashboardPage />} />
            <Route path="incidents" element={<IncidentsPage />} />
            <Route path="logs" element={<LogsPage />} />
            <Route path="alerts" element={<AlertsPage />} />
            <Route path="anomalies" element={<AnomaliesPage />} />
            <Route path="integrations" element={<IntegrationsPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}
