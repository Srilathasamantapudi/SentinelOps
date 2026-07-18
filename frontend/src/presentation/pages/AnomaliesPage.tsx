import React, { useState, useEffect } from 'react'
import { apiClient } from '../../core/api/client'
import { Anomaly, mapAnomalyDTO } from '../../domain/entities/Anomaly'
import RadialProgress from '../components/common/RadialProgress'
import {
  ShieldAlert,
  Play,
  Clock,
  BookOpen,
  CheckCircle2,
  AlertTriangle,
  Cpu,
  HardDrive,
  Network,
  Activity,
  ChevronRight
} from 'lucide-react'

export default function AnomaliesPage() {
  const [activeConfidences, setActiveConfidences] = useState<Record<string, number>>({
    CPU: 0,
    Memory: 0,
    Network: 0,
    ResponseTime: 0
  })
  const [activeMetrics, setActiveMetrics] = useState<Record<string, number>>({
    CPU: 0,
    Memory: 0,
    Network: 0,
    ResponseTime: 0
  })
  const [prediction, setPrediction] = useState('All systems operating within baseline parameters.')
  const [history, setHistory] = useState<Anomaly[]>([])
  
  const [forcedMetric, setForcedMetric] = useState('')
  const [sweeping, setSweeping] = useState(false)
  const [loadingHistory, setLoadingHistory] = useState(true)

  // Fetch historical anomalies logs
  const fetchHistory = async () => {
    setLoadingHistory(true)
    try {
      const res = await apiClient.get('/anomalies/history?limit=15')
      setHistory(res.data.map((item: any) => mapAnomalyDTO(item)))
    } catch (err) {
      console.error('Error loading anomaly histories', err)
    } finally {
      setLoadingHistory(false)
    }
  }

  // Trigger immediate telemetry sweep evaluate
  const handleRunDiagnostics = async () => {
    setSweeping(true)
    try {
      const payload: Record<string, string> = {}
      if (forcedMetric) payload.force_metric = forcedMetric

      const res = await apiClient.post('/anomalies/evaluate', payload)
      
      // Update UI active gauges
      setActiveMetrics({
        CPU: res.data.metrics.CPU,
        Memory: res.data.metrics.Memory,
        Network: res.data.metrics.Network,
        ResponseTime: res.data.metrics.ResponseTime
      })
      setActiveConfidences({
        CPU: res.data.confidences.CPU,
        Memory: res.data.confidences.Memory,
        Network: res.data.confidences.Network,
        ResponseTime: res.data.confidences.ResponseTime
      })
      setPrediction(res.data.prediction)
      
      // Reload history logs
      fetchHistory()
    } catch (err) {
      console.error(err)
    } finally {
      setSweeping(false)
    }
  }

  useEffect(() => {
    // Initial diagnostics run & load history
    handleRunDiagnostics()
    fetchHistory()
  }, [])

  return (
    <div className="space-y-8 text-left">
      
      {/* Title Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2 font-display">
            <ShieldAlert className="text-brand-500" size={24} />
            AI Anomaly Command Console
          </h2>
          <p className="text-sm text-slate-400 mt-1">Rolling Z-score standard deviation anomaly calculations and system failure predictors.</p>
        </div>

        {/* Diagnostics Form Sweep Control */}
        <div className="flex items-center gap-3">
          <select
            value={forcedMetric}
            onChange={(e) => setForcedMetric(e.target.value)}
            className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 focus:border-brand-500 text-slate-300 text-xs outline-none cursor-pointer"
          >
            <option value="">Simulation Mode: Standard</option>
            <option value="CPU">Simulate: High CPU Spikes</option>
            <option value="Memory">Simulate: Out of Memory Leak</option>
            <option value="Network">Simulate: External Traffic DDoS</option>
            <option value="ResponseTime">Simulate: DB Latency locks</option>
          </select>
          
          <button
            onClick={handleRunDiagnostics}
            disabled={sweeping}
            className="px-4 py-2 text-xs font-bold rounded-lg bg-brand-600 hover:bg-brand-500 text-white shadow-lg shadow-brand-500/25 disabled:opacity-50 transition-all flex items-center gap-1.5"
          >
            <Play size={14} />
            {sweeping ? 'Analyzing...' : 'Run Diagnostics Sweep'}
          </button>
        </div>
      </div>

      {/* Failure Prediction Alert Banner */}
      {prediction !== 'All systems operating within baseline parameters.' ? (
        <div className="p-4 bg-red-950/20 border border-red-500/20 rounded-xl flex items-start gap-3.5 animate-pulse shadow-md shadow-red-950/10">
          <AlertTriangle className="text-red-400 mt-0.5 flex-shrink-0" size={20} />
          <div>
            <h4 className="text-sm font-bold text-red-400">Critical Failure Prediction Triggered</h4>
            <p className="text-xs text-slate-300 mt-1 leading-relaxed">{prediction}</p>
          </div>
        </div>
      ) : (
        <div className="p-4 bg-emerald-950/10 border border-emerald-500/20 rounded-xl flex items-start gap-3.5 shadow-md shadow-emerald-950/5">
          <CheckCircle2 className="text-emerald-400 mt-0.5 flex-shrink-0" size={20} />
          <div>
            <h4 className="text-sm font-bold text-emerald-400">System Operating Within Norms</h4>
            <p className="text-xs text-slate-300 mt-1">Statistical evaluations indicate metrics are aligned with benchmark baselines.</p>
          </div>
        </div>
      )}

      {/* Metric anomaly confidence gauges */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        
        <div className="glass-panel p-6 rounded-xl flex flex-col items-center justify-center text-center">
          <Cpu className="text-brand-500 mb-3" size={24} />
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4">CPU Deviation</h3>
          <RadialProgress value={activeConfidences.CPU} label={`${activeMetrics.CPU}%`} colorClass="stroke-brand-500" />
        </div>

        <div className="glass-panel p-6 rounded-xl flex flex-col items-center justify-center text-center">
          <Activity className="text-emerald-500 mb-3" size={24} />
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4">Memory Deviation</h3>
          <RadialProgress value={activeConfidences.Memory} label={`${activeMetrics.Memory}%`} colorClass="stroke-emerald-500" />
        </div>

        <div className="glass-panel p-6 rounded-xl flex flex-col items-center justify-center text-center">
          <Network className="text-amber-500 mb-3" size={24} />
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4">Traffic Deviation</h3>
          <RadialProgress value={activeConfidences.Network} label={`${activeMetrics.Network} MB/s`} colorClass="stroke-amber-500" />
        </div>

        <div className="glass-panel p-6 rounded-xl flex flex-col items-center justify-center text-center">
          <Activity className="text-indigo-400 mb-3" size={24} />
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4">Latency Deviation</h3>
          <RadialProgress value={activeConfidences.ResponseTime} label={`${activeMetrics.ResponseTime} ms`} colorClass="stroke-indigo-500" />
        </div>

      </div>

      {/* Main Grid: Historical Timeline Logs vs AI Mathematics Config documentation */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Timeline Log histories list */}
        <div className="lg:col-span-2 glass-panel p-6 rounded-xl flex flex-col min-h-[400px]">
          <h3 className="text-base font-bold text-white mb-4 flex items-center gap-2">
            <Clock className="text-slate-400" size={18} />
            AI Anomaly History Timeline
          </h3>
          
          {loadingHistory ? (
            <div className="flex-1 flex items-center justify-center">
              <span className="h-7 w-7 animate-spin rounded-full border-4 border-brand-500 border-t-transparent"></span>
            </div>
          ) : history.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center text-slate-600">
              <CheckCircle2 className="text-emerald-500 mb-2" size={32} />
              <span>No historical anomalies documented. Running stable.</span>
            </div>
          ) : (
            <div className="relative pl-4 border-l border-slate-900 space-y-5 ml-2 overflow-y-auto max-h-[400px] pr-2">
              {history.map((log) => (
                <div key={log.id} className="relative group text-left">
                  <span className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full bg-slate-900 border-2 border-slate-950 group-hover:bg-brand-500 transition-colors"></span>
                  
                  <div className="space-y-1">
                    <div className="flex items-center gap-2.5">
                      <span className="text-sm font-semibold text-slate-200">
                        {log.metricType} metric anomaly triggered
                      </span>
                      <span className="text-[10px] bg-red-950/20 text-red-400 border border-red-500/10 px-1.5 py-0.5 rounded font-bold uppercase">
                        Conf: {log.confidenceScore}%
                      </span>
                    </div>
                    <p className="text-xs text-slate-400">Trigger value: {log.value}. Prediction: {log.prediction}</p>
                    <span className="text-[10px] text-slate-500 block">{new Date(log.createdAt).toLocaleString()}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* AI Model Documentation Card Panel */}
        <div className="glass-panel p-6 rounded-xl border border-brand-500/10 bg-brand-950/5">
          <h3 className="text-base font-bold text-white mb-4 flex items-center gap-2">
            <BookOpen className="text-brand-400" size={18} />
            Statistical Detection Models
          </h3>
          <div className="space-y-4 text-xs text-slate-400 leading-relaxed overflow-y-auto max-h-[400px]">
            
            <div>
              <h4 className="font-bold text-slate-300 mb-1 flex items-center gap-1">
                <ChevronRight size={14} className="text-brand-500" />
                Rolling Z-Score Deviations
              </h4>
              <p className="mb-2">
                Standardizes system telemetry metrics streams based on standard deviation distances mapping deviations to confidence ratings.
              </p>
              <div className="bg-slate-950 p-2.5 rounded border border-slate-900 font-mono text-[10px] text-slate-500 text-center select-all">
                Z = |x - mean(history)| / stddev(history)
              </div>
            </div>

            <div>
              <h4 className="font-bold text-slate-300 mb-1 flex items-center gap-1">
                <ChevronRight size={14} className="text-brand-500" />
                Confidence Threshold Calculations
              </h4>
              <p>
                Metrics values crossing the threshold boundary $Z &gt; 2.0$ ($95\%$ confidence bounds) represent anomalies. The scale runs up to $Z = 3.0$ indicating $100\%$ detection confidence.
              </p>
            </div>

            <div>
              <h4 className="font-bold text-slate-300 mb-1 flex items-center gap-1">
                <ChevronRight size={14} className="text-brand-500" />
                Incident Automation Rules
              </h4>
              <p>
                Sweep anomalies measuring confidence scores higher than $80\%$ trigger automated incident entries logged directly inside the platform logs.
              </p>
            </div>

            <div>
              <h4 className="font-bold text-slate-300 mb-1 flex items-center gap-1">
                <ChevronRight size={14} className="text-brand-500" />
                Failure Prediction Map
              </h4>
              <ul className="list-disc pl-4 space-y-1">
                <li>RAM Spike $\rightarrow$ Out-of-memory crash.</li>
                <li>CPU + Network Ingress Spike $\rightarrow$ DDoS.</li>
                <li>Response Time Spike $\rightarrow$ DB lock.</li>
              </ul>
            </div>

          </div>
        </div>

      </div>

    </div>
  )
}
