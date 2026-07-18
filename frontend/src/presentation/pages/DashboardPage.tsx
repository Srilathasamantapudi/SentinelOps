import { useState, useEffect } from 'react'
import { useAuth } from '../../application/contexts/AuthContext'
import { mapTelemetryDTO, SystemTelemetry } from '../../domain/entities/Metrics'
import RadialProgress from '../components/common/RadialProgress'
import AreaChart from '../components/common/AreaChart'
import { apiClient } from '../../core/api/client'
import {
  AlertCircle,
  Activity,
  ShieldCheck,
  Clock,
  Settings,
  Cpu,
  HardDrive,
  Network,
  ListRestart,
  Container,
  LayoutGrid
} from 'lucide-react'

export default function DashboardPage() {
  const { user } = useAuth()
  const [metrics, setMetrics] = useState<SystemTelemetry | null>(null)
  
  // Rolling history states (hold last 12 points)
  const [cpuHistory, setCpuHistory] = useState<number[]>([])
  const [netInHistory, setNetInHistory] = useState<number[]>([])
  const [netOutHistory, setNetOutHistory] = useState<number[]>([])
  
  const [wsStatus, setWsStatus] = useState<'connecting' | 'connected' | 'disconnected'>('connecting')

  useEffect(() => {
    let ws: WebSocket | null = null
    let pollInterval: any | null = null
    let isMounted = true

    const getWebSocketUrl = () => {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
      // If we are developing locally on Vite (3000/5173), target FastAPI on 8000
      if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
        return `${protocol}//localhost:8000/api/v1/telemetry/ws`
      }
      // Production mode served via Nginx reverse proxy
      return `${protocol}//${window.location.host}/api/v1/telemetry/ws`
    }

    const connectWebSocket = () => {
      if (!isMounted) return
      setWsStatus('connecting')
      const wsUrl = getWebSocketUrl()

      try {
        ws = new WebSocket(wsUrl)
        
        ws.onopen = () => {
          if (isMounted) {
            setWsStatus('connected')
            if (pollInterval) {
              clearInterval(pollInterval)
              pollInterval = null
            }
          }
        }

        ws.onmessage = (event) => {
          if (!isMounted) return
          try {
            const rawData = JSON.parse(event.data)
            const mapped = mapTelemetryDTO(rawData)
            setMetrics(mapped)
            setCpuHistory(prev => [...prev.slice(-14), mapped.cpuUsage])
            setNetInHistory(prev => [...prev.slice(-14), mapped.networkIn])
            setNetOutHistory(prev => [...prev.slice(-14), mapped.networkOut])
          } catch (err) {
            console.error('Error parsing telemetry payload', err)
          }
        }

        ws.onclose = () => {
          if (isMounted) {
            setWsStatus('disconnected')
            startPollingFallback()
            // Try to reconnect WS after 5 seconds
            setTimeout(connectWebSocket, 5000)
          }
        }

        ws.onerror = () => {
          if (ws) ws.close()
        }
      } catch (e) {
        console.error('WebSocket startup error, initiating polling fallback', e)
        startPollingFallback()
      }
    }

    const startPollingFallback = () => {
      if (pollInterval || !isMounted) return
      fetchHTTPMetrics()
      pollInterval = setInterval(fetchHTTPMetrics, 5000)
    }

    const fetchHTTPMetrics = async () => {
      try {
        const response = await apiClient.get('/telemetry/metrics')
        if (isMounted) {
          const mapped = mapTelemetryDTO(response.data)
          setMetrics(mapped)
          setCpuHistory(prev => [...prev.slice(-14), mapped.cpuUsage])
          setNetInHistory(prev => [...prev.slice(-14), mapped.networkIn])
          setNetOutHistory(prev => [...prev.slice(-14), mapped.networkOut])
        }
      } catch (err) {
        console.error('HTTP telemetry polling error', err)
      }
    }

    connectWebSocket()

    return () => {
      isMounted = false
      if (ws) ws.close()
      if (pollInterval) clearInterval(pollInterval)
    }
  }, [])

  const stats = [
    { name: 'System Status', value: metrics?.serverHealth || 'Healthy', icon: ShieldCheck, color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20' },
    { name: 'System Uptime', value: metrics?.uptime || '0s', icon: Clock, color: 'text-amber-400 bg-amber-500/10 border-amber-500/20' },
    { name: 'Response Time', value: metrics ? `${metrics.responseTime} ms` : '-- ms', icon: Activity, color: 'text-brand-400 bg-brand-500/10 border-brand-500/20' },
    { name: 'Data Pipeline', value: wsStatus === 'connected' ? 'Live (WS)' : 'Backup (HTTP)', icon: Network, color: wsStatus === 'connected' ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20' : 'text-red-400 bg-red-500/10 border-red-500/20' }
  ]

  return (
    <div className="space-y-8">
      
      {/* Top Welcome Title */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-white font-display">Observability Center</h2>
          <p className="text-slate-400 text-sm mt-1">Real-time container clusters and telemetry statistics command.</p>
        </div>
        <div className="flex items-center gap-3">
          <span className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-400 text-xs font-semibold uppercase tracking-wider">
            Identity: {user?.fullName || 'Operator'}
          </span>
          <span className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-400 text-xs font-semibold uppercase tracking-wider">
            Access: {user?.role || 'Guest'}
          </span>
        </div>
      </div>

      {/* Top Header Stats Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat) => {
          const Icon = stat.icon
          return (
            <div key={stat.name} className="glass-card p-6 rounded-xl shadow-lg hover:border-slate-800 transition-all duration-300">
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm font-medium text-slate-400">{stat.name}</span>
                <span className={`p-2 rounded-lg border ${stat.color}`}>
                  <Icon size={18} />
                </span>
              </div>
              <span className="text-2xl font-bold tracking-tight text-white">{stat.value}</span>
            </div>
          )
        })}
      </div>

      {/* Main Gauges Radial Indicators Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        <div className="glass-panel p-6 rounded-xl flex flex-col items-center justify-center text-center">
          <Cpu className="text-brand-500 mb-3" size={24} />
          <h3 className="text-sm font-semibold text-slate-300 mb-4">Core CPU Allocation</h3>
          <RadialProgress value={metrics?.cpuUsage || 0} label="CPU Load" colorClass="stroke-brand-500" />
        </div>

        <div className="glass-panel p-6 rounded-xl flex flex-col items-center justify-center text-center">
          <Activity className="text-emerald-500 mb-3" size={24} />
          <h3 className="text-sm font-semibold text-slate-300 mb-4">Core Memory Allocation</h3>
          <RadialProgress value={metrics?.ramUsage || 0} label="RAM Usage" colorClass="stroke-emerald-500" />
        </div>

        <div className="glass-panel p-6 rounded-xl flex flex-col items-center justify-center text-center">
          <HardDrive className="text-amber-500 mb-3" size={24} />
          <h3 className="text-sm font-semibold text-slate-300 mb-4">System Storage Volume</h3>
          <RadialProgress value={metrics?.diskUsage || 0} label="Disk Usage" colorClass="stroke-amber-500" />
        </div>

      </div>

      {/* Historical Trend Line Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        <div className="glass-panel p-6 rounded-xl">
          <h3 className="text-base font-semibold text-slate-200 mb-2 flex items-center gap-2">
            <Cpu size={18} className="text-brand-500" />
            CPU Utilization Trend
          </h3>
          <p className="text-xs text-slate-500 mb-4">Historical loading data points tracked across live WebSocket loops.</p>
          <AreaChart
            data={cpuHistory}
            maxVal={100}
            strokeColor="#0ea5e9"
            fillColorId="cpu-trend-grad"
            gradientStart="rgba(14, 165, 233, 0.25)"
          />
        </div>

        <div className="glass-panel p-6 rounded-xl">
          <h3 className="text-base font-semibold text-slate-200 mb-2 flex items-center gap-2">
            <Network size={18} className="text-emerald-500" />
            Network Throughput (MB/s)
          </h3>
          <p className="text-xs text-slate-500 mb-4">Real-time IO throughput rates: Ingress (glowing) vs Egress trends.</p>
          <AreaChart
            data={netInHistory}
            maxVal={50}
            strokeColor="#10b981"
            fillColorId="net-trend-grad"
            gradientStart="rgba(16, 185, 129, 0.25)"
          />
        </div>

      </div>

      {/* Kubernetes Pods & Docker Containers Status Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Kubernetes Pods Status */}
        <div className="lg:col-span-2 glass-panel p-6 rounded-xl">
          <h3 className="text-base font-semibold text-slate-200 mb-4 flex items-center gap-2">
            <LayoutGrid size={18} className="text-indigo-400" />
            Kubernetes Cluster Pods Status
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-900 text-slate-500 font-medium">
                  <th className="pb-3 pl-2">Pod Name</th>
                  <th className="pb-3">Namespace</th>
                  <th className="pb-3">Status</th>
                  <th className="pb-3">CPU Limit</th>
                  <th className="pb-3 pr-2">RAM Alloc</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-900/40">
                {metrics?.pods.map((pod) => (
                  <tr key={pod.name} className="hover:bg-slate-900/20 transition-colors">
                    <td className="py-3.5 pl-2 font-mono text-xs text-slate-300">{pod.name}</td>
                    <td className="py-3.5 text-xs text-slate-400">{pod.namespace}</td>
                    <td className="py-3.5">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                        pod.status === 'Running'
                          ? 'bg-emerald-500/10 text-emerald-400'
                          : pod.status === 'Pending'
                          ? 'bg-amber-500/10 text-amber-400'
                          : 'bg-red-500/10 text-red-400'
                      }`}>
                        {pod.status}
                      </span>
                    </td>
                    <td className="py-3.5 text-xs text-slate-400">{pod.cpu} m</td>
                    <td className="py-3.5 text-xs text-slate-400 pr-2">{pod.ram} MB</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Docker Containers status */}
        <div className="glass-panel p-6 rounded-xl">
          <h3 className="text-base font-semibold text-slate-200 mb-4 flex items-center gap-2">
            <Container size={18} className="text-indigo-400" />
            Docker Container States
          </h3>
          <div className="space-y-4">
            {metrics?.containers.map((container) => (
              <div key={container.id} className="flex items-center justify-between p-3.5 bg-slate-900/40 rounded-lg border border-slate-900/60">
                <div className="flex flex-col">
                  <span className="text-sm font-semibold text-slate-300">{container.name}</span>
                  <span className="text-[10px] font-mono text-slate-500 uppercase mt-0.5">ID: {container.id}</span>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider ${
                    container.status === 'Up'
                      ? 'bg-emerald-500/10 text-emerald-400'
                      : 'bg-amber-500/10 text-amber-400'
                  }`}>
                    {container.status}
                  </span>
                  <span className="text-[9px] text-slate-500">{container.uptime}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>

      {/* Privileged Administrator Console */}
      {user?.role === 'admin' && (
        <div className="glass-panel p-6 rounded-xl border border-brand-500/20 bg-brand-950/5">
          <div className="flex items-center gap-3 mb-4">
            <span className="p-2 rounded-lg bg-brand-500/10 text-brand-400">
              <Settings size={20} />
            </span>
            <div>
              <h3 className="text-base font-semibold text-slate-200">Administrator Command Console</h3>
              <p className="text-xs text-slate-500">Privileged administrative actions and platform settings override.</p>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <button className="p-4 bg-slate-900 border border-slate-800 hover:border-brand-500 hover:bg-slate-900/80 rounded-lg text-left text-sm font-medium text-slate-300 transition-all">
              <span className="block font-bold text-white mb-0.5">Trigger Failure Drill</span>
              <span className="block text-xs text-slate-500">Inject database latency test events</span>
            </button>
            <button className="p-4 bg-slate-900 border border-slate-800 hover:border-brand-500 hover:bg-slate-900/80 rounded-lg text-left text-sm font-medium text-slate-300 transition-all">
              <span className="block font-bold text-white mb-0.5">Sync On-Call Rotations</span>
              <span className="block text-xs text-slate-500">Trigger cron integrations manually</span>
            </button>
            <button className="p-4 bg-slate-900 border border-slate-800 hover:border-brand-500 hover:bg-slate-900/80 rounded-lg text-left text-sm font-medium text-slate-300 transition-all">
              <span className="block font-bold text-white mb-0.5">Access Audit Logs</span>
              <span className="block text-xs text-slate-500">View security tokens provisions events</span>
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
