import React, { useState, useEffect } from 'react'
import { apiClient } from '../../core/api/client'
import { RecoveryLog, mapRecoveryLogDTO } from '../../domain/entities/Recovery'
import {
  ShieldAlert,
  Play,
  Clock,
  Activity,
  CheckCircle2,
  AlertTriangle,
  RotateCw,
  Container,
  LayoutGrid,
  CheckSquare,
  RefreshCw,
  HelpCircle
} from 'lucide-react'

export default function IntegrationsPage() {
  const [logs, setLogs] = useState<RecoveryLog[]>([])
  const [loading, setLoading] = useState(true)
  const [acting, setActing] = useState(false)
  const [triggerStatus, setTriggerStatus] = useState<string | null>(null)

  // Fetch recovery logs history
  const fetchLogs = async () => {
    setLoading(true)
    try {
      const res = await apiClient.get('/recovery/logs?limit=15')
      setLogs(res.data.map((item: any) => mapRecoveryLogDTO(item)))
    } catch (err) {
      console.error('Error loading SRE recovery logs', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchLogs()
  }, [])

  // Trigger simulated node crash
  const handleTriggerOutage = async (type: 'Docker' | 'Kubernetes', name: string) => {
    setActing(true)
    setTriggerStatus(null)
    try {
      await apiClient.post('/recovery/trigger-outage', {
        target_type: type,
        target_name: name
      })
      setTriggerStatus(`Outage simulated: crashed ${type} node '${name}'.`)
      
      // Auto trigger heal scan after 4 seconds to simulate automatic recovery daemon sweep!
      setTimeout(handleRunHealCheck, 4000)
    } catch (err) {
      console.error(err)
      setTriggerStatus('Outage simulation failed.')
    } finally {
      setActing(false)
    }
  }

  // Trigger SRE rules check sweep
  const handleRunHealCheck = async () => {
    setActing(true)
    try {
      await apiClient.post('/recovery/heal-check')
      fetchLogs()
    } catch (err) {
      console.error(err)
    } finally {
      setActing(false)
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'Succeeded': return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
      case 'InProgress': return 'bg-amber-500/10 text-amber-400 border-amber-500/20'
      default: return 'bg-red-500/10 text-red-400 border-red-500/20'
    }
  }

  return (
    <div className="space-y-8 text-left">
      
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2 font-display">
            <RotateCw className="text-brand-500 animate-spin-slow" size={24} />
            SRE Auto-Healing & Integrations
          </h2>
          <p className="text-sm text-slate-400 mt-1">Configure automated self-healing routines, manage Docker restarts, and view recovery logs.</p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={fetchLogs}
            className="p-2 text-slate-400 hover:text-white rounded-lg bg-slate-900 border border-slate-800 transition-colors"
            title="Refresh logs history"
          >
            <RefreshCw size={16} />
          </button>
          
          <button
            onClick={handleRunHealCheck}
            disabled={acting}
            className="px-4 py-2 text-xs font-bold rounded-lg bg-brand-600 hover:bg-brand-500 text-white shadow-lg shadow-brand-500/25 disabled:opacity-50 transition-all flex items-center gap-1.5"
          >
            <ShieldAlert size={14} />
            Run Healing Sweep
          </button>
        </div>
      </div>

      {/* Main UI layout grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* LEFT: SRE Policy checklist & Outage Simulator */}
        <div className="lg:col-span-1 space-y-6">
          
          {/* Active Policies */}
          <div className="glass-panel p-6 rounded-xl space-y-4">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <CheckSquare size={16} className="text-brand-500" />
              Auto-Healing Policies
            </h3>
            
            <div className="space-y-3.5 text-xs text-slate-400">
              <div className="flex items-center justify-between p-3 bg-slate-900/40 rounded-lg border border-slate-900/60">
                <div className="flex flex-col">
                  <span className="font-semibold text-slate-200">Docker Restart Daemon</span>
                  <span className="text-[10px] text-slate-500 mt-0.5">Detects container exit/pause states.</span>
                </div>
                <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/10">Active</span>
              </div>

              <div className="flex items-center justify-between p-3 bg-slate-900/40 rounded-lg border border-slate-900/60">
                <div className="flex flex-col">
                  <span className="font-semibold text-slate-200">K8s Pod Rescheduler</span>
                  <span className="text-[10px] text-slate-500 mt-0.5">Reschedules failed pods in cluster.</span>
                </div>
                <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/10">Active</span>
              </div>

              <div className="flex items-center justify-between p-3 bg-slate-900/40 rounded-lg border border-slate-900/60">
                <div className="flex flex-col">
                  <span className="font-semibold text-slate-200">Failed Jobs Backoff Retry</span>
                  <span className="text-[10px] text-slate-500 mt-0.5">Retries cron transaction jobs.</span>
                </div>
                <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/10">Active</span>
              </div>
            </div>
          </div>

          {/* Outage Simulation Trigger */}
          <div className="glass-panel p-6 rounded-xl space-y-4">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <AlertTriangle size={16} className="text-amber-500" />
              SRE Outage Simulator
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Inject failure states manually. Once clicked, the SRE daemon will auto-evaluate after 4 seconds to heal the node.
            </p>

            {triggerStatus && (
              <div className="p-3 bg-slate-900 border border-slate-800 rounded-lg text-xs font-medium text-brand-400 select-none">
                {triggerStatus}
              </div>
            )}

            <div className="space-y-3 pt-2">
              <button
                onClick={() => handleTriggerOutage('Docker', 'fastapi-app')}
                disabled={acting}
                className="w-full py-2.5 text-center text-xs font-semibold rounded-lg bg-slate-900 border border-slate-800 hover:border-red-500 hover:text-red-400 disabled:opacity-50 transition-all flex items-center justify-center gap-1.5"
              >
                <Container size={14} />
                Crash 'fastapi-app' Container
              </button>

              <button
                onClick={() => handleTriggerOutage('Kubernetes', 'postgres-db-0')}
                disabled={acting}
                className="w-full py-2.5 text-center text-xs font-semibold rounded-lg bg-slate-900 border border-slate-800 hover:border-red-500 hover:text-red-400 disabled:opacity-50 transition-all flex items-center justify-center gap-1.5"
              >
                <LayoutGrid size={14} />
                Crash 'postgres-db-0' Pod
              </button>
            </div>
          </div>

        </div>

        {/* RIGHT: SRE Automated Recovery Logs timeline */}
        <div className="lg:col-span-2 glass-panel p-6 rounded-xl flex flex-col min-h-[400px]">
          <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-4 flex items-center gap-2">
            <Clock size={16} className="text-slate-400" />
            Automated SRE Recovery Logs Feed
          </h3>

          <div className="flex-1 overflow-y-auto max-h-[500px] pr-2">
            {loading ? (
              <div className="h-full flex items-center justify-center">
                <span className="h-7 w-7 animate-spin rounded-full border-4 border-brand-500 border-t-transparent"></span>
              </div>
            ) : logs.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center text-slate-500 p-6 border border-slate-900 border-dashed rounded-lg bg-slate-900/10">
                <CheckCircle2 className="text-emerald-500 mb-2" size={32} />
                <h4 className="text-xs font-bold text-slate-300">No Recovery Logs Available</h4>
                <p className="text-[10px] text-slate-500 mt-1 max-w-xs">Run an outage simulation above to watch the auto-heal daemon operate.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {logs.map((log) => (
                  <div key={log.id} className="p-4 rounded-lg bg-slate-900/40 border border-slate-900/60 text-left">
                    <div className="flex items-center justify-between gap-3 mb-2.5">
                      <div className="flex items-center gap-2.5">
                        <span className="font-semibold text-slate-200 text-xs truncate">{log.serviceName}</span>
                        <span className="text-[9px] bg-slate-800 text-slate-500 px-1.5 py-0.5 rounded uppercase font-semibold font-mono select-none">
                          {log.targetType}
                        </span>
                      </div>
                      <span className={`px-2 py-0.5 rounded border text-[9px] font-bold uppercase tracking-wider ${getStatusBadge(log.status)}`}>
                        {log.status}
                      </span>
                    </div>

                    <p className="text-[11px] text-slate-400 leading-relaxed font-sans mb-3">{log.logMessage}</p>

                    <div className="flex items-center justify-between text-[9px] text-slate-500 border-t border-slate-900/80 pt-2 font-mono">
                      <span>Action: {log.action}</span>
                      <span>{new Date(log.createdAt).toLocaleString()}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

      </div>

    </div>
  )
}
