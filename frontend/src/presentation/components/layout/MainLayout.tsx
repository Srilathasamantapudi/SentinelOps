import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../../../application/contexts/AuthContext'
import { LayoutDashboard, AlertTriangle, ShieldAlert, Users, LogOut, Bell, FileText, User as UserIcon } from 'lucide-react'

export default function MainLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const menuItems = [
    { name: 'Dashboard', path: '/', icon: LayoutDashboard },
    { name: 'Incidents', path: '/incidents', icon: AlertTriangle },
    { name: 'Alerts Console', path: '/alerts', icon: Bell },
    { name: 'AI Anomalies', path: '/anomalies', icon: ShieldAlert },
    { name: 'On-Call Rotations', path: '/rotations', icon: Users },
    { name: 'System Logs', path: '/logs', icon: FileText },
    { name: 'Integrations', path: '/integrations', icon: ShieldAlert },
  ]

  return (
    <div className="flex min-h-screen bg-slate-950 text-slate-100">
      
      {/* Navigation Sidebar */}
      <aside className="w-64 border-r border-slate-900 bg-slate-950/80 backdrop-blur-md flex flex-col">
        
        {/* Brand/Logo */}
        <div className="h-16 flex items-center px-6 border-b border-slate-900 gap-2">
          <div className="h-8 w-8 rounded-lg bg-brand-600 flex items-center justify-center font-bold text-white shadow-lg shadow-brand-500/20">
            S
          </div>
          <span className="font-bold text-lg tracking-wider bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400">
            SENTINEL<span className="text-brand-500 font-extrabold">OPS</span>
          </span>
        </div>

        {/* Links */}
        <nav className="flex-1 py-6 px-4 space-y-1">
          {menuItems.map((item) => {
            const Icon = item.icon
            const isActive = location.pathname === item.path
            return (
              <Link
                key={item.name}
                to={item.path}
                className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200 ${
                  isActive
                    ? 'bg-brand-600/10 text-brand-400 border-l-4 border-brand-500 pl-3'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/50'
                }`}
              >
                <Icon size={18} />
                {item.name}
              </Link>
            )
          })}
        </nav>

        {/* Footer actions */}
        <div className="p-4 border-t border-slate-900">
          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium text-red-400 hover:bg-red-500/10 hover:text-red-300 transition-colors"
          >
            <LogOut size={18} />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Workspace Frame */}
      <div className="flex-1 flex flex-col min-w-0">
        
        {/* Header Bar */}
        <header className="h-16 border-b border-slate-900 px-8 flex items-center justify-between bg-slate-950/40 backdrop-blur-md z-10">
          <div className="flex items-center gap-4">
            <h1 className="text-lg font-semibold text-slate-200">
              System Command
            </h1>
            <span className="px-2.5 py-1 rounded bg-emerald-500/10 text-emerald-400 text-xs font-semibold flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></span>
              All Systems Operational
            </span>
          </div>

          <div className="flex items-center gap-4">
            {/* Alarm notifications indicator */}
            <button className="p-2 text-slate-400 hover:text-slate-200 rounded-full hover:bg-slate-900 transition-colors relative">
              <Bell size={20} />
              <span className="absolute top-1.5 right-1.5 h-2.5 w-2.5 rounded-full bg-brand-500"></span>
            </button>

            {/* Profile widget */}
            <div className="flex items-center gap-3 pl-4 border-l border-slate-900">
              <div className="flex flex-col text-right">
                <span className="text-sm font-medium text-slate-200">{user?.fullName || 'User Profile'}</span>
                <span className="text-xs text-slate-500">{user?.email || 'admin@sentinelops.dev'}</span>
              </div>
              <div className="h-9 w-9 rounded-full bg-slate-800 flex items-center justify-center text-slate-300 font-semibold border border-slate-700">
                {user?.fullName ? user.fullName[0].toUpperCase() : <UserIcon size={16} />}
              </div>
            </div>
          </div>
        </header>

        {/* Active Route Content Viewport */}
        <main className="flex-1 overflow-y-auto p-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
