import React, { useState, useEffect, useRef } from 'react'
import { apiClient } from '../../core/api/client'
import { LogRecord } from '../../domain/entities/Log'
import {
  Terminal,
  Search,
  Download,
  Play,
  Pause,
  AlertCircle,
  Clock,
  Trash2,
  RefreshCw
} from 'lucide-react'

export default function LogsPage() {
  const [logs, setLogs] = useState<LogRecord[]>([])
  
  // Search / Filters
  const [searchQuery, setSearchQuery] = useState('')
  const [levelFilter, setLevelFilter] = useState('')
  const [serviceFilter, setServiceFilter] = useState('')
  
  // Stream Controllers
  const [isPaused, setIsPaused] = useState(false)
  const [streamStatus, setStreamStatus] = useState<'connecting' | 'streaming' | 'polling'>('connecting')
  
  const consoleEndRef = useRef<HTMLDivElement>(null)

  // Fetch initial/historical logs
  const fetchLogs = async () => {
    try {
      const params: Record<string, any> = { limit: 100 }
      if (levelFilter) params.level = levelFilter
      if (serviceFilter) params.service = serviceFilter
      if (searchQuery) params.q = searchQuery

      const response = await apiClient.get('/logs', { params })
      setLogs(response.data)
      setStreamStatus(prev => prev === 'connecting' ? 'polling' : prev)
    } catch (err) {
      console.error('Error fetching logs list', err)
    }
  }

  // Reload logs list on manual refresh or filters update
  useEffect(() => {
    fetchLogs()
  }, [levelFilter, serviceFilter, searchQuery])

  // Setup live WebSocket tail stream
  useEffect(() => {
    let ws: WebSocket | null = null
    let pollInterval: any | null = null
    let isMounted = true

    const getWebSocketUrl = () => {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
      // Direct development port target vs production reverse proxy
      if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
        return `${protocol}//localhost:8000/api/v1/logs/stream`
      }
      return `${protocol}//${window.location.host}/api/v1/logs/stream`
    }

    const connectWebSocket = () => {
      if (!isMounted) return
      setStreamStatus('connecting')
      
      // Build parameters URL query suffix
      let queryParams = []
      if (levelFilter) queryParams.push(`level=${levelFilter}`)
      if (serviceFilter) queryParams.push(`service=${serviceFilter}`)
      if (searchQuery) queryParams.push(`q=${searchQuery}`)
      
      const suffix = queryParams.length > 0 ? `?${queryParams.join('&')}` : ''
      const wsUrl = getWebSocketUrl() + suffix

      try {
        ws = new WebSocket(wsUrl)

        ws.onopen = () => {
          if (isMounted) {
            setStreamStatus('streaming')
            if (pollInterval) {
              clearInterval(pollInterval)
              pollInterval = null
            }
          }
        }

        ws.onmessage = (event) => {
          if (!isMounted) return
          // If paused, drop incoming stream updates to freeze view
          if (isPaused) return

          try {
            const rawData = JSON.parse(event.data) as LogRecord
            setLogs(prev => [rawData, ...prev].slice(0, 100))
          } catch (err) {
            console.error('Error parsing stream log', err)
          }
        }

        ws.onclose = () => {
          if (isMounted) {
            setStreamStatus('polling')
            startPollingFallback()
            // Try to reconnect WS after 5 seconds
            setTimeout(connectWebSocket, 5000)
          }
        }

        ws.onerror = () => {
          if (ws) ws.close()
        }
      } catch (e) {
        console.error('WebSocket logs query failure, fallback to polling', e)
        startPollingFallback()
      }
    }

    const startPollingFallback = () => {
      if (pollInterval || !isMounted) return
      fetchLogs()
      pollInterval = setInterval(fetchLogs, 5000)
    }

    connectWebSocket()

    return () => {
      isMounted = false
      if (ws) ws.close()
      if (pollInterval) clearInterval(pollInterval)
    }
  }, [levelFilter, serviceFilter, searchQuery, isPaused])

  // Scroll console screen to bottom on new logs update (optional, but since we list descending, top is newest.
  // We can automatically scroll if we listed ascending, but listing descending places newest entries on top.
  // We can let the user read descending, which is typical in cloud list widgets, and we scroll to top instead or just keep list updates).
  useEffect(() => {
    // Top is newest in our list. No forced scroll required.
  }, [logs])

  // Clear logs buffer view locally
  const handleClearConsole = () => {
    setLogs([])
  }

  // Export current logs list to file
  const handleExportLogs = () => {
    if (logs.length === 0) return
    const logString = logs
      .map(l => `[${l.timestamp}] [${l.level}] [${l.service}] ${l.message}`)
      .join('\n')
      
    const blob = new Blob([logString], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.setAttribute('download', `sentinelops_log_export_${Date.now()}.txt`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  const getLogLevelColor = (level: string) => {
    switch (level) {
      case 'ERROR': return 'text-red-400 font-bold bg-red-950/20 px-1.5 py-0.5 rounded border border-red-900/30'
      case 'WARN': return 'text-amber-400 font-semibold bg-amber-950/20 px-1.5 py-0.5 rounded border border-amber-900/30'
      default: return 'text-sky-400 bg-sky-950/20 px-1.5 py-0.5 rounded border border-sky-900/30'
    }
  }

  return (
    <div className="flex flex-col h-[calc(100vh-10rem)] glass-panel p-6 rounded-xl overflow-hidden text-left">
      
      {/* Console Actions Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6 pb-4 border-b border-slate-900">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2 font-display">
            <Terminal className="text-brand-500" size={20} />
            Log Aggregation Command
          </h2>
          <p className="text-xs text-slate-500 mt-1">Real-time log tailing and LogQL filtering panel.</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Status Tag */}
          <span className={`px-2.5 py-1 rounded-lg border text-xs font-semibold flex items-center gap-1.5 ${
            streamStatus === 'streaming'
              ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
              : 'bg-amber-500/10 text-amber-400 border-amber-500/20'
          }`}>
            <span className={`h-2 w-2 rounded-full ${streamStatus === 'streaming' ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'}`}></span>
            {streamStatus === 'streaming' ? 'Streaming Live' : streamStatus === 'connecting' ? 'Connecting...' : 'HTTP Backup Polling'}
          </span>

          {/* Pause Button */}
          <button
            onClick={() => setIsPaused(!isPaused)}
            className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-slate-900 border border-slate-800 hover:border-brand-500 text-slate-300 hover:text-white transition-all flex items-center gap-1.5"
          >
            {isPaused ? <Play size={14} /> : <Pause size={14} />}
            {isPaused ? 'Resume Stream' : 'Pause Stream'}
          </button>

          {/* Export Button */}
          <button
            onClick={handleExportLogs}
            disabled={logs.length === 0}
            className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-slate-900 border border-slate-800 hover:border-brand-500 text-slate-300 hover:text-white disabled:opacity-40 transition-all flex items-center gap-1.5"
          >
            <Download size={14} />
            Export Logs
          </button>

          {/* Clear Button */}
          <button
            onClick={handleClearConsole}
            className="p-2 text-slate-400 hover:text-red-400 rounded-lg hover:bg-slate-900/60 border border-slate-900 hover:border-red-950 transition-colors"
            title="Clear view"
          >
            <Trash2 size={16} />
          </button>
        </div>
      </div>

      {/* Query Filter Controls */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <div className="relative">
          <Search className="absolute left-3 top-3 text-slate-500" size={16} />
          <input
            type="text"
            placeholder="Filter by keyword (e.g. Unique, latency)..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 rounded-lg bg-slate-900 border border-slate-800 focus:border-brand-500 focus:ring-1 focus:ring-brand-500 text-slate-200 placeholder-slate-600 text-xs outline-none transition-all"
          />
        </div>

        <div className="relative">
          <select
            value={serviceFilter}
            onChange={(e) => setServiceFilter(e.target.value)}
            className="w-full pl-3.5 pr-10 py-2.5 rounded-lg bg-slate-900 border border-slate-800 focus:border-brand-500 focus:ring-1 focus:ring-brand-500 text-slate-300 text-xs outline-none cursor-pointer appearance-none animate-none"
          >
            <option value="">All Services</option>
            <option value="gateway-router">gateway-router</option>
            <option value="fastapi-backend">fastapi-backend</option>
            <option value="sentinel-database">sentinel-database</option>
            <option value="alerts-aggregator">alerts-aggregator</option>
          </select>
        </div>

        <div className="relative">
          <select
            value={levelFilter}
            onChange={(e) => setLevelFilter(e.target.value)}
            className="w-full pl-3.5 pr-10 py-2.5 rounded-lg bg-slate-900 border border-slate-800 focus:border-brand-500 focus:ring-1 focus:ring-brand-500 text-slate-300 text-xs outline-none cursor-pointer appearance-none animate-none"
          >
            <option value="">All Levels</option>
            <option value="INFO">INFO</option>
            <option value="WARN">WARN</option>
            <option value="ERROR">ERROR</option>
          </select>
        </div>
      </div>

      {/* Terminal logs screen container */}
      <div className="flex-1 bg-slate-950/80 border border-slate-900 rounded-xl p-4 overflow-y-auto font-mono text-xs select-text shadow-inner">
        {logs.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-slate-600 text-center gap-3">
            <Clock size={24} />
            <span>Console logs screen clear. Waiting for stream events...</span>
          </div>
        ) : (
          <div className="space-y-2.5 pr-2">
            {logs.map((log, idx) => (
              <div key={idx} className="flex items-start gap-3 hover:bg-slate-900/30 p-1.5 rounded transition-colors break-all leading-relaxed">
                {/* Timestamp */}
                <span className="text-slate-500 flex-shrink-0 select-none">
                  [{new Date(log.timestamp).toLocaleTimeString()}]
                </span>
                
                {/* Origin service */}
                <span className="text-indigo-400 font-semibold flex-shrink-0 select-none font-mono">
                  {log.service}:
                </span>
                
                {/* Level badge */}
                <span className={`select-none text-[10px] ${getLogLevelColor(log.level)}`}>
                  {log.level}
                </span>

                {/* Msg text (Highlight lines based on errors/warnings) */}
                <span className={`flex-1 ${
                  log.level === 'ERROR' ? 'text-red-300 font-medium' : log.level === 'WARN' ? 'text-amber-200' : 'text-slate-300'
                }`}>
                  {log.message}
                </span>
              </div>
            ))}
            <div ref={consoleEndRef} />
          </div>
        )}
      </div>

    </div>
  )
}
