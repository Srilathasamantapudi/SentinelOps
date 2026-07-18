import React, { useState, useEffect } from 'react'
import { apiClient } from '../../core/api/client'
import { ActiveAlert, AlertHistory, mapActiveAlertDTO, mapAlertHistoryDTO } from '../../domain/entities/Alert'
import {
  Bell,
  Search,
  CheckCircle2,
  AlertTriangle,
  Play,
  Mail,
  RefreshCw,
  Clock,
  ShieldCheck,
  AlertCircle,
  TrendingUp,
  Inbox
} from 'lucide-react'

export default function AlertsPage() {
  const [activeAlerts, setActiveAlerts] = useState<ActiveAlert[]>([])
  const [historyAlerts, setHistoryAlerts] = useState<AlertHistory[]>([])
  
  // Search / Filters
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [severityFilter, setSeverityFilter] = useState('')
  
  // Loading indicators
  const [loadingActive, setLoadingActive] = useState(true)
  const [loadingHistory, setLoadingHistory] = useState(true)
  const [triggering, setTriggering] = useState(false)

  // Simulation templates
  const mockAlertTemplates = [
    { name: 'DatabaseDown', svc: 'sentinel-database', sev: 'Critical', sum: 'Core Database Instance Offline', desc: 'Failed connection probe check from gateway api. Pools exceeded.' },
    { name: 'ServiceDown', svc: 'fastapi-backend', sev: 'Critical', sum: 'FastAPI Backend Core offline', desc: 'Server exited. Kubernetes node liveness check failed 3 intervals.' },
    { name: 'HighCPUUsage', svc: 'gateway-router', sev: 'High', sum: 'Gateway CPU capacity exceeds 85%', desc: 'Reverse proxy container spiked due to high request tailing volumes.' },
    { name: 'HighMemoryUsage', svc: 'fastapi-backend', sev: 'High', sum: 'Core Memory Crossed 90%', desc: 'FastAPI garbage collection overflow in event logs processing.' },
    { name: 'DiskCapacityDepleted', svc: 'storage-node-0', sev: 'Warning', sum: 'Root volume partitions space low', desc: 'Local storage directories consumed exceeds 90% boundary levels.' }
  ]

  const fetchActiveAlerts = async () => {
    setLoadingActive(true)
    try {
      const res = await apiClient.get('/alerts/active')
      setActiveAlerts(res.data.map((item: any) => mapActiveAlertDTO(item)))
    } catch (err) {
      console.error('Error fetching active alerts', err)
    } finally {
      setLoadingActive(false)
    }
  }

  const fetchHistoryAlerts = async () => {
    setLoadingHistory(true)
    try {
      const params: Record<string, any> = {}
      if (statusFilter) params.status = statusFilter
      if (severityFilter) params.severity = severityFilter
      if (searchQuery) params.q = searchQuery

      const res = await apiClient.get('/alerts/history', { params })
      setHistoryAlerts(res.data.map((item: any) => mapAlertHistoryDTO(item)))
    } catch (err) {
      console.error('Error fetching alert history logs', err)
    } finally {
      setLoadingHistory(false)
    }
  }

  useEffect(() => {
    fetchActiveAlerts()
  }, [])

  useEffect(() => {
    fetchHistoryAlerts()
  }, [searchQuery, statusFilter, severityFilter])

  // Fire webhook simulator
  const handleSimulateAlert = async (statusType: 'firing' | 'resolved', templateIndex?: number) => {
    setTriggering(true)
    try {
      const template = templateIndex !== undefined 
        ? mockAlertTemplates[templateIndex] 
        : mockAlertTemplates[Math.floor(Math.random() * mockAlertTemplates.length)]
        
      const payload = {
        alerts: [
          {
            status: statusType,
            labels: {
              alertname: template.name,
              severity: template.sev,
              instance: template.svc
            },
            annotations: {
              summary: template.sum,
              description: template.desc
            },
            startsAt: new Date().toISOString()
          }
        ]
      }
      
      await apiClient.post('/alerts/webhook', payload)
      
      // Reload lists
      fetchActiveAlerts()
      fetchHistoryAlerts()
    } catch (err) {
      console.error('Webhook simulation trigger fail', err)
    } finally {
      setTriggering(false)
    }
  }

  const getSeverityBadge = (sev: string) => {
    switch (sev) {
      case 'Critical': return 'bg-red-500/10 text-red-400 border-red-500/20'
      case 'High': return 'bg-amber-500/10 text-amber-400 border-amber-500/20'
      case 'Warning': return 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20'
      default: return 'bg-slate-500/10 text-slate-400 border-slate-500/20'
    }
  }

  const getStatusBadge = (status: string) => {
    return status === 'firing'
      ? 'bg-red-500/10 text-red-400 border-red-500/30'
      : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
  }

  return (
    <div className="space-y-8 text-left">
      
      {/* Alert Header Title */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2 font-display">
            <Bell className="text-brand-500" size={24} />
            Alerting Control Console
          </h2>
          <p className="text-sm text-slate-400 mt-1">Monitor real-time Prometheus triggers and configure email notifications.</p>
        </div>
        
        <div className="flex flex-wrap items-center gap-3">
          {/* Refresh button */}
          <button
            onClick={() => { fetchActiveAlerts(); fetchHistoryAlerts(); }}
            className="p-2 text-slate-400 hover:text-white rounded-lg bg-slate-900 border border-slate-800 transition-colors"
            title="Refresh alerts data"
          >
            <RefreshCw size={16} />
          </button>

          {/* Trigger Alert Simulators Dropdown or direct buttons */}
          <div className="flex gap-2.5">
            <button
              onClick={() => handleSimulateAlert('firing')}
              disabled={triggering}
              className="px-4 py-2.5 text-xs font-bold rounded-lg bg-red-600 hover:bg-red-500 text-white shadow-lg shadow-red-500/25 transition-all flex items-center gap-1.5"
            >
              <AlertTriangle size={14} />
              Simulate Firing Alert
            </button>
            
            <button
              onClick={() => handleSimulateAlert('resolved', 0)}
              disabled={triggering}
              className="px-4 py-2.5 text-xs font-bold rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-500/25 transition-all flex items-center gap-1.5"
            >
              <CheckCircle2 size={14} />
              Simulate Resolution
            </button>
          </div>
        </div>
      </div>

      {/* Summary statistics bar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="glass-card p-6 rounded-xl shadow-lg border border-slate-900 hover:border-slate-800 transition-all">
          <div className="flex items-center justify-between mb-3 text-slate-400">
            <span className="text-sm font-medium">Active firing alerts</span>
            <AlertCircle size={18} className="text-red-500" />
          </div>
          <span className="text-3xl font-extrabold text-white font-mono">{activeAlerts.length}</span>
        </div>

        <div className="glass-card p-6 rounded-xl shadow-lg border border-slate-900 hover:border-slate-800 transition-all">
          <div className="flex items-center justify-between mb-3 text-slate-400">
            <span className="text-sm font-medium">Critical Threshold Alarms</span>
            <AlertTriangle size={18} className="text-amber-500" />
          </div>
          <span className="text-3xl font-extrabold text-white font-mono">
            {activeAlerts.filter(a => a.severity === 'Critical' || a.severity === 'High').length}
          </span>
        </div>

        <div className="glass-card p-6 rounded-xl shadow-lg border border-slate-900 hover:border-slate-800 transition-all">
          <div className="flex items-center justify-between mb-3 text-slate-400">
            <span className="text-sm font-medium">Historical Alarm Logs</span>
            <TrendingUp size={18} className="text-indigo-400" />
          </div>
          <span className="text-3xl font-extrabold text-white font-mono">{historyAlerts.length}</span>
        </div>

        <div className="glass-card p-6 rounded-xl shadow-lg border border-slate-900 hover:border-slate-800 transition-all">
          <div className="flex items-center justify-between mb-3 text-slate-400">
            <span className="text-sm font-medium">Email Dispatcher</span>
            <Mail size={18} className="text-emerald-400" />
          </div>
          <span className="text-sm font-bold text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded border border-emerald-500/20 inline-block uppercase tracking-wider">
            Active / Operational
          </span>
        </div>
      </div>

      {/* Main Grid: Active Firing Alerts vs SMTP notifications logs */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Active Firing Alerts Card List */}
        <div className="lg:col-span-2 glass-panel p-6 rounded-xl flex flex-col min-h-[300px]">
          <h3 className="text-base font-bold text-white mb-4 flex items-center gap-2">
            <AlertCircle className="text-red-500 animate-pulse" size={18} />
            Prometheus Active Firing Alerts
          </h3>
          
          {loadingActive ? (
            <div className="flex-1 flex items-center justify-center">
              <span className="h-7 w-7 animate-spin rounded-full border-4 border-brand-500 border-t-transparent"></span>
            </div>
          ) : activeAlerts.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-6 border border-slate-900 border-dashed rounded-lg bg-slate-900/10">
              <ShieldCheck className="text-emerald-500 mb-2" size={32} />
              <h4 className="text-sm font-semibold text-slate-300">All Systems Normal</h4>
              <p className="text-xs text-slate-500 mt-1 max-w-xs">No metrics limits have been crossed in evaluation cycles.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {activeAlerts.map((alert) => (
                <div key={alert.name + alert.service} className="p-4 rounded-lg bg-red-950/5 border border-red-500/15 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-3 mb-2">
                      <span className="font-semibold text-slate-200 text-sm truncate">{alert.name}</span>
                      <span className={`px-2 py-0.5 rounded border text-[9px] font-bold uppercase tracking-wider ${getSeverityBadge(alert.severity)}`}>
                        {alert.severity}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 leading-relaxed mb-3">{alert.summary}</p>
                    <span className="text-[10px] text-slate-500 font-mono block mb-1">Target Instance: {alert.service}</span>
                    <span className="text-[10px] text-slate-500 block mb-3 font-medium bg-slate-900/60 p-2 rounded leading-relaxed border border-slate-900">{alert.description}</span>
                  </div>
                  
                  <div className="flex items-center justify-between text-[10px] text-slate-500 border-t border-slate-900/80 pt-2 mt-1">
                    <span className="flex items-center gap-1">
                      <Clock size={12} />
                      {new Date(alert.createdAt).toLocaleTimeString()}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-red-500/10 text-red-400 border border-red-500/20 text-[9px] font-bold uppercase tracking-wider animate-pulse">
                      {alert.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* SMTP Mail Notifications Output Box */}
        <div className="glass-panel p-6 rounded-xl flex flex-col min-h-[300px]">
          <h3 className="text-base font-bold text-white mb-4 flex items-center gap-2">
            <Mail className="text-emerald-500" size={18} />
            SMTP Alert Notifications
          </h3>
          <div className="flex-1 bg-slate-950/80 border border-slate-900 rounded-xl p-4 overflow-y-auto font-mono text-xs select-text text-slate-400 shadow-inner flex flex-col justify-between">
            
            {activeAlerts.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center text-slate-600 gap-2">
                <Inbox size={20} />
                <span>Notification queue clear</span>
              </div>
            ) : (
              <div className="space-y-4">
                {activeAlerts.map((alert, idx) => (
                  <div key={idx} className="p-3 bg-slate-900/40 rounded-lg border border-slate-900/60 space-y-2 text-left">
                    <div className="flex items-center justify-between text-[10px] border-b border-slate-900 pb-1.5 text-slate-500 font-bold uppercase">
                      <span>SMTP DISPATCHED</span>
                      <span className="text-emerald-400">SUCCESS</span>
                    </div>
                    <div>
                      <span className="block text-[10px] text-slate-500 font-semibold uppercase">Subject</span>
                      <span className="text-slate-300 text-xs font-semibold font-sans">[SentinelOps Alert] {alert.severity} - {alert.name}</span>
                    </div>
                    <div>
                      <span className="block text-[10px] text-slate-500 font-semibold uppercase">Recipient</span>
                      <span className="text-slate-400 text-[10px] font-mono">oncall-team@sentinelops.com</span>
                    </div>
                    <div>
                      <span className="block text-[10px] text-slate-500 font-semibold uppercase">Template body</span>
                      <span className="text-slate-500 text-[10px] block leading-relaxed bg-slate-950 p-2 rounded border border-slate-900">
                        Outage alert triggered on {alert.service}. Core summary details: {alert.summary}. Prompt resolution is requested.
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
            
          </div>
        </div>

      </div>

      {/* Historical Alert History logs table */}
      <div className="glass-panel p-6 rounded-xl">
        
        {/* Title / Filters */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6 pb-4 border-b border-slate-900">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Clock size={18} className="text-indigo-400" />
              Incident Alerts History log
            </h3>
            <p className="text-xs text-slate-500 mt-1">Audit log of system telemetry alerts pushed from Alertmanager.</p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 text-slate-500" size={14} />
              <input
                type="text"
                placeholder="Search history..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8 pr-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 focus:border-brand-500 text-slate-200 placeholder-slate-600 text-xs outline-none transition-all"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 text-xs outline-none cursor-pointer"
            >
              <option value="">All Statuses</option>
              <option value="firing">Firing</option>
              <option value="resolved">Resolved</option>
            </select>

            <select
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value)}
              className="px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 text-xs outline-none cursor-pointer"
            >
              <option value="">All Severities</option>
              <option value="Critical">Critical</option>
              <option value="High">High</option>
              <option value="Warning">Warning</option>
            </select>
          </div>
        </div>

        {/* History Table */}
        <div className="overflow-x-auto">
          {loadingHistory ? (
            <div className="py-8 flex justify-center">
              <span className="h-6 w-6 animate-spin rounded-full border-2 border-brand-500 border-t-transparent"></span>
            </div>
          ) : historyAlerts.length === 0 ? (
            <div className="py-8 text-center text-slate-500 text-xs">
              No historical alert logs match the filtering criteria.
            </div>
          ) : (
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-900 text-slate-500 font-medium">
                  <th className="pb-3 pl-2">Alert Name</th>
                  <th className="pb-3">Instance</th>
                  <th className="pb-3">Severity</th>
                  <th className="pb-3">Summary</th>
                  <th className="pb-3">Trigger Time</th>
                  <th className="pb-3">Resolved Time</th>
                  <th className="pb-3 pr-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-900/40">
                {historyAlerts.map((alert) => (
                  <tr key={alert.id} className="hover:bg-slate-900/10 transition-colors">
                    <td className="py-3.5 pl-2 font-semibold text-slate-300">{alert.name}</td>
                    <td className="py-3.5 font-mono text-[10px] text-slate-400">{alert.service}</td>
                    <td className="py-3.5">
                      <span className={`px-2 py-0.5 rounded border text-[9px] font-bold uppercase tracking-wider ${getSeverityBadge(alert.severity)}`}>
                        {alert.severity}
                      </span>
                    </td>
                    <td className="py-3.5 text-slate-400 max-w-xs truncate">{alert.summary}</td>
                    <td className="py-3.5 text-slate-500">{new Date(alert.createdAt).toLocaleString()}</td>
                    <td className="py-3.5 text-slate-500">
                      {alert.resolvedAt ? new Date(alert.resolvedAt).toLocaleString() : '--'}
                    </td>
                    <td className="py-3.5 pr-2">
                      <span className={`px-2 py-0.5 rounded border text-[9px] font-extrabold uppercase ${getStatusBadge(alert.status)}`}>
                        {alert.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

      </div>

    </div>
  )
}
