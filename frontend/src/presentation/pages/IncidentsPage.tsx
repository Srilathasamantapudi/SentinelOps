import React, { useState, useEffect } from 'react'
import { apiClient } from '../../core/api/client'
import { useAuth } from '../../application/contexts/AuthContext'
import { Incident, mapIncidentDTO, IncidentTimeline, mapTimelineDTO } from '../../domain/entities/Incident'
import {
  AlertTriangle,
  Search,
  Filter,
  UserCheck,
  CheckCircle,
  Clock,
  Plus,
  Send,
  X,
  FileText,
  AlertCircle,
  Users
} from 'lucide-react'

export default function IncidentsPage() {
  const { user } = useAuth()
  
  // Data lists
  const [incidents, setIncidents] = useState<Incident[]>([])
  const [selectedIncident, setSelectedIncident] = useState<Incident | null>(null)
  const [timeline, setTimeline] = useState<IncidentTimeline[]>([])
  
  // Search / Filters states
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [severityFilter, setSeverityFilter] = useState('')
  
  // Loading indicators
  const [loadingList, setLoadingList] = useState(true)
  const [loadingTimeline, setLoadingTimeline] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  // Incident creation forms
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [newTitle, setNewTitle] = useState('')
  const [newDescription, setNewDescription] = useState('')
  const [newSeverity, setNewSeverity] = useState<'Critical' | 'High' | 'Medium' | 'Low'>('High')

  // Incident resolution forms
  const [resNotes, setResNotes] = useState('')
  const [rootCause, setRootCause] = useState('')
  const [assignedId, setAssignedId] = useState<number | null>(null)

  // Fetch incidents list
  const fetchIncidents = async () => {
    setLoadingList(true)
    try {
      const params: Record<string, string> = {}
      if (statusFilter) params.status = statusFilter
      if (severityFilter) params.severity = severityFilter
      if (searchQuery) params.q = searchQuery

      const response = await apiClient.get('/incidents', { params })
      const mapped = response.data.map((item: any) => mapIncidentDTO(item))
      setIncidents(mapped)
    } catch (err) {
      console.error('Error fetching incidents list', err)
    } finally {
      setLoadingList(false)
    }
  }

  // Fetch timeline logs
  const fetchTimeline = async (id: number) => {
    setLoadingTimeline(true)
    try {
      const response = await apiClient.get(`/incidents/${id}/timeline`)
      const mapped = response.data.map((item: any) => mapTimelineDTO(item))
      setTimeline(mapped)
    } catch (err) {
      console.error('Error fetching timeline', err)
    } finally {
      setLoadingTimeline(false)
    }
  }

  // Initialize load and reload on search/filter update
  useEffect(() => {
    fetchIncidents()
  }, [searchQuery, statusFilter, severityFilter])

  // Reload selected incident details if open
  useEffect(() => {
    if (selectedIncident) {
      const reFetchDetails = async () => {
        try {
          const res = await apiClient.get(`/incidents/${selectedIncident.id}`)
          const updated = mapIncidentDTO(res.data)
          setSelectedIncident(updated)
          setResNotes(updated.resolutionNotes || '')
          setRootCause(updated.rootCause || '')
          setAssignedId(updated.assignedToId)
        } catch (err) {
          console.error(err)
        }
      }
      reFetchDetails()
      fetchTimeline(selectedIncident.id)
    }
  }, [selectedIncident?.id])

  // Handle Manual Incident Creation
  const handleCreateIncident = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      await apiClient.post('/incidents', {
        title: newTitle,
        description: newDescription,
        severity: newSeverity
      })
      // Reset form & reload
      setNewTitle('')
      setNewDescription('')
      setNewSeverity('High')
      setShowCreateModal(false)
      fetchIncidents()
    } catch (err) {
      console.error('Error reporting incident', err)
    } finally {
      setSubmitting(false)
    }
  }

  // Handle updates (Status, assignment, postmortem notes)
  const handleUpdateIncident = async (statusOverride?: 'Open' | 'Investigating' | 'Resolved' | 'Closed') => {
    if (!selectedIncident) return
    
    const payload: Record<string, any> = {}
    if (statusOverride) payload.status = statusOverride
    if (assignedId !== selectedIncident.assignedToId) payload.assigned_to_id = assignedId || 0
    if (resNotes !== (selectedIncident.resolutionNotes || '')) payload.resolution_notes = resNotes
    if (rootCause !== (selectedIncident.rootCause || '')) payload.root_cause = rootCause

    if (Object.keys(payload).length === 0) return

    try {
      const res = await apiClient.patch(`/incidents/${selectedIncident.id}`, payload)
      const updated = mapIncidentDTO(res.data)
      setSelectedIncident(updated)
      fetchIncidents()
      fetchTimeline(updated.id)
    } catch (err) {
      console.error('Error updating incident details', err)
    }
  }

  // Simulate automatic alert webhooks trigger
  const handleSimulateWebhook = async () => {
    try {
      const mockAlerts = [
        { name: 'Database Replication Failure', svc: 'sentinel-database', details: 'Postgres DB write replica replication lag exceeds 15 seconds.', sev: 'High' },
        { name: 'API Latency Threshold Exceeded', svc: 'gateway-router', details: 'Gateway route /auth/login latency spiked above 1200ms.', sev: 'Critical' },
        { name: 'Disk Capacity Depleted', svc: 'storage-node-0', details: 'Root disk volumes storage capacity reached 98% threshold allocations.', sev: 'Medium' }
      ]
      const pick = mockAlerts[Math.floor(Math.random() * mockAlerts.length)]
      
      await apiClient.post('/incidents/webhook/alert', {
        alertName: pick.name,
        service: pick.svc,
        details: pick.details,
        severity: pick.sev
      })
      
      fetchIncidents()
    } catch (err) {
      console.error('Webhook simulation fail', err)
    }
  }

  const getSeverityBadge = (sev: string) => {
    switch (sev) {
      case 'Critical': return 'bg-red-500/10 text-red-400 border-red-500/20'
      case 'High': return 'bg-amber-500/10 text-amber-400 border-amber-500/20'
      case 'Medium': return 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20'
      default: return 'bg-slate-500/10 text-slate-400 border-slate-500/20'
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'Open': return 'bg-red-500/10 text-red-400 border-red-500/30'
      case 'Investigating': return 'bg-brand-500/10 text-brand-400 border-brand-500/30'
      case 'Resolved': return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
      default: return 'bg-slate-800 text-slate-500 border-slate-700'
    }
  }

  return (
    <div className="flex h-[calc(100vh-10rem)] gap-6 relative">
      
      {/* LEFT: Incidents Listing Workspace */}
      <div className="flex-1 flex flex-col min-w-0 glass-panel p-6 rounded-xl overflow-hidden">
        
        {/* Actions header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <div>
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <AlertTriangle className="text-red-500" size={20} />
              Incidents Logs
            </h2>
            <p className="text-xs text-slate-500 mt-1">Review active outages alerts, timeline logs and resolve tasks.</p>
          </div>
          
          <div className="flex gap-3">
            <button
              onClick={handleSimulateWebhook}
              className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-slate-900 border border-slate-800 hover:border-brand-500 text-slate-300 hover:text-white transition-all flex items-center gap-1.5"
            >
              <Send size={14} />
              Trigger Mock Alert
            </button>
            <button
              onClick={() => setShowCreateModal(true)}
              className="px-3.5 py-2 text-xs font-bold rounded-lg bg-brand-600 hover:bg-brand-500 text-white shadow-lg shadow-brand-500/20 transition-all flex items-center gap-1.5"
            >
              <Plus size={14} />
              Create Incident
            </button>
          </div>
        </div>

        {/* Filter bars */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-3 text-slate-500" size={16} />
            <input
              type="text"
              placeholder="Search incidents..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 rounded-lg bg-slate-900 border border-slate-800 focus:border-brand-500 focus:ring-1 focus:ring-brand-500 text-slate-200 placeholder-slate-500 text-xs outline-none transition-all"
            />
          </div>
          
          <div className="relative">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full pl-3.5 pr-10 py-2.5 rounded-lg bg-slate-900 border border-slate-800 focus:border-brand-500 focus:ring-1 focus:ring-brand-500 text-slate-300 text-xs outline-none cursor-pointer appearance-none"
            >
              <option value="">All Statuses</option>
              <option value="Open">Open</option>
              <option value="Investigating">Investigating</option>
              <option value="Resolved">Resolved</option>
              <option value="Closed">Closed</option>
            </select>
          </div>

          <div className="relative">
            <select
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value)}
              className="w-full pl-3.5 pr-10 py-2.5 rounded-lg bg-slate-900 border border-slate-800 focus:border-brand-500 focus:ring-1 focus:ring-brand-500 text-slate-300 text-xs outline-none cursor-pointer appearance-none"
            >
              <option value="">All Severities</option>
              <option value="Critical">Critical</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
          </div>
        </div>

        {/* Incidents Tables/List */}
        <div className="flex-1 overflow-y-auto">
          {loadingList ? (
            <div className="h-full flex items-center justify-center">
              <span className="h-8 w-8 animate-spin rounded-full border-4 border-brand-500 border-t-transparent"></span>
            </div>
          ) : incidents.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-6 border border-slate-900 border-dashed rounded-lg">
              <AlertCircle className="text-slate-500 mb-3" size={32} />
              <h4 className="text-sm font-semibold text-slate-300">No Incidents Documented</h4>
              <p className="text-xs text-slate-500 mt-1 max-w-xs">Everything seems quiet. Use "Trigger Mock Alert" to test webhook triggers.</p>
            </div>
          ) : (
            <div className="space-y-3 pr-2">
              {incidents.map((incident) => (
                <div
                  key={incident.id}
                  onClick={() => setSelectedIncident(incident)}
                  className={`p-4 rounded-lg bg-slate-900/40 border transition-all duration-200 cursor-pointer text-left ${
                    selectedIncident?.id === incident.id
                      ? 'border-brand-600 shadow-md shadow-brand-500/5 bg-slate-900/80'
                      : 'border-slate-900 hover:border-slate-800 hover:bg-slate-900/60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3 mb-2.5">
                    <span className="font-semibold text-slate-200 text-sm truncate">{incident.title}</span>
                    <span className={`px-2 py-0.5 rounded border text-[9px] font-bold uppercase tracking-wider ${getSeverityBadge(incident.severity)}`}>
                      {incident.severity}
                    </span>
                  </div>
                  
                  <p className="text-xs text-slate-400 line-clamp-2 mb-3.5 leading-relaxed">{incident.description}</p>
                  
                  <div className="flex items-center justify-between text-[10px] text-slate-500">
                    <span className="font-mono">INC-{incident.id}</span>
                    <div className="flex items-center gap-3">
                      <span>{new Date(incident.createdAt).toLocaleString()}</span>
                      <span className={`px-2 py-0.5 rounded border text-[9px] font-extrabold uppercase ${getStatusBadge(incident.status)}`}>
                        {incident.status}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>

      {/* RIGHT: Incident Detail Drawer Panel */}
      {selectedIncident && (
        <div className="w-[450px] glass-panel p-6 rounded-xl flex flex-col overflow-hidden border-l border-slate-900 bg-slate-950/80 backdrop-blur-lg">
          
          {/* Details header */}
          <div className="flex items-center justify-between pb-4 border-b border-slate-900 mb-6">
            <span className="text-xs font-mono text-slate-500 font-semibold uppercase tracking-wider">
              Incident Console (INC-{selectedIncident.id})
            </span>
            <button
              onClick={() => setSelectedIncident(null)}
              className="p-1 text-slate-400 hover:text-slate-200 hover:bg-slate-900 rounded-lg transition-colors"
            >
              <X size={18} />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto space-y-6 pr-2">
            
            {/* Title / Description */}
            <div className="space-y-2 text-left">
              <h3 className="text-base font-bold text-white leading-snug">{selectedIncident.title}</h3>
              <p className="text-xs text-slate-400 leading-relaxed bg-slate-900/60 p-3.5 rounded-lg border border-slate-900/80">
                {selectedIncident.description}
              </p>
            </div>

            {/* Quick Status and Severity indicators */}
            <div className="grid grid-cols-2 gap-4">
              <div className="p-3 bg-slate-900/40 rounded-lg border border-slate-900">
                <span className="block text-[10px] uppercase font-bold tracking-wider text-slate-500 mb-1">State</span>
                <span className={`inline-block px-2.5 py-0.5 rounded border text-[10px] font-extrabold uppercase ${getStatusBadge(selectedIncident.status)}`}>
                  {selectedIncident.status}
                </span>
              </div>
              <div className="p-3 bg-slate-900/40 rounded-lg border border-slate-900">
                <span className="block text-[10px] uppercase font-bold tracking-wider text-slate-500 mb-1">Severity</span>
                <span className={`inline-block px-2.5 py-0.5 rounded border text-[10px] font-bold uppercase ${getSeverityBadge(selectedIncident.severity)}`}>
                  {selectedIncident.severity}
                </span>
              </div>
            </div>

            {/* Assignment & Status command widgets */}
            <div className="space-y-4 text-left p-4 bg-slate-900/20 border border-slate-900 rounded-xl">
              <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                <Users size={14} className="text-brand-500" />
                Command Control
              </h4>
              
              <div>
                <label className="block text-[10px] font-semibold text-slate-500 mb-1.5">Assign On-Call Engineer</label>
                <select
                  value={assignedId || ''}
                  onChange={(e) => setAssignedId(e.target.value ? Number(e.target.value) : null)}
                  className="w-full pl-3 pr-8 py-2 rounded-lg bg-slate-900 border border-slate-800 focus:border-brand-500 focus:ring-1 focus:ring-brand-500 text-slate-300 text-xs outline-none cursor-pointer appearance-none"
                >
                  <option value="">Unassigned</option>
                  <option value={user?.id || 1}>Assign to Me ({user?.fullName})</option>
                  <option value="2">Jane Doe (Cloud Ops Engineer)</option>
                  <option value="3">John Smith (Kubernetes Admin)</option>
                </select>
              </div>

              <div className="flex gap-2.5 pt-2">
                {selectedIncident.status === 'Open' && (
                  <button
                    onClick={() => handleUpdateIncident('Investigating')}
                    className="flex-1 py-2 text-center text-xs font-bold rounded-lg bg-brand-600 hover:bg-brand-500 text-white transition-all shadow-md shadow-brand-500/10"
                  >
                    Acknowledge
                  </button>
                )}
                {selectedIncident.status !== 'Resolved' && selectedIncident.status !== 'Closed' && (
                  <button
                    onClick={() => handleUpdateIncident('Resolved')}
                    className="flex-1 py-2 text-center text-xs font-bold rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white transition-all shadow-md shadow-emerald-500/10"
                  >
                    Resolve
                  </button>
                )}
                {selectedIncident.status === 'Resolved' && (
                  <button
                    onClick={() => handleUpdateIncident('Closed')}
                    className="flex-1 py-2 text-center text-xs font-bold rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition-all border border-slate-700"
                  >
                    Close & Lock
                  </button>
                )}
                <button
                  onClick={() => handleUpdateIncident()}
                  className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-slate-900 border border-slate-800 hover:border-brand-500 text-slate-300 transition-all"
                >
                  Save Settings
                </button>
              </div>
            </div>

            {/* Postmortem Root cause/Resolution notes input */}
            <div className="space-y-4 text-left p-4 bg-slate-900/20 border border-slate-900 rounded-xl">
              <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                <FileText size={14} className="text-amber-500" />
                Postmortem Logs
              </h4>

              <div>
                <label className="block text-[10px] font-semibold text-slate-500 mb-1.5">Root Cause Summary</label>
                <textarea
                  rows={2}
                  placeholder="Identify core failure triggers (e.g. out of memory, network timeout...)"
                  value={rootCause}
                  onChange={(e) => setRootCause(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 focus:border-brand-500 focus:ring-1 focus:ring-brand-500 text-slate-200 placeholder-slate-600 text-xs outline-none resize-none transition-all"
                />
              </div>

              <div>
                <label className="block text-[10px] font-semibold text-slate-500 mb-1.5">Resolution Notes</label>
                <textarea
                  rows={2}
                  placeholder="Document recovery actions implemented..."
                  value={resNotes}
                  onChange={(e) => setResNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 focus:border-brand-500 focus:ring-1 focus:ring-brand-500 text-slate-200 placeholder-slate-600 text-xs outline-none resize-none transition-all"
                />
              </div>
            </div>

            {/* Incident Timelines tracker */}
            <div className="space-y-4 text-left">
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                <Clock size={14} className="text-slate-500" />
                Incident Timeline Audit
              </h4>
              
              {loadingTimeline ? (
                <div className="flex justify-center py-4">
                  <span className="h-5 w-5 animate-spin rounded-full border-2 border-slate-700 border-t-brand-500"></span>
                </div>
              ) : (
                <div className="relative pl-4 border-l border-slate-900 space-y-4 ml-2">
                  {timeline.map((event) => (
                    <div key={event.id} className="relative group">
                      {/* Timeline dot */}
                      <span className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full bg-slate-800 border-2 border-slate-950 group-hover:bg-brand-500 transition-colors"></span>
                      
                      <div className="text-xs">
                        <p className="text-slate-300 font-medium leading-relaxed">{event.description}</p>
                        <span className="text-[10px] text-slate-500 mt-1 block">{new Date(event.createdAt).toLocaleString()}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

          </div>

        </div>
      )}

      {/* MODAL: Manual Incident creation Form */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm px-4">
          <div className="w-full max-w-md glass-panel p-6 rounded-2xl shadow-2xl relative bg-slate-950/95 border border-slate-900">
            
            <div className="flex items-center justify-between pb-3 border-b border-slate-900 mb-5">
              <h3 className="text-base font-bold text-white">Raise Manual Outage Incident</h3>
              <button
                onClick={() => setShowCreateModal(false)}
                className="p-1 text-slate-500 hover:text-slate-300 hover:bg-slate-900 rounded-lg"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleCreateIncident} className="space-y-4 text-left">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Kafka stream processor latency spikes"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-slate-900 border border-slate-800 focus:border-brand-500 focus:ring-1 focus:ring-brand-500 text-slate-200 placeholder-slate-600 text-xs outline-none transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">Description</label>
                <textarea
                  rows={4}
                  required
                  placeholder="Provide symptoms, metrics levels, and error codes..."
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-slate-900 border border-slate-800 focus:border-brand-500 focus:ring-1 focus:ring-brand-500 text-slate-200 placeholder-slate-600 text-xs outline-none resize-none transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">Severity</label>
                <select
                  value={newSeverity}
                  onChange={(e) => setNewSeverity(e.target.value as any)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-slate-900 border border-slate-800 focus:border-brand-500 focus:ring-1 focus:ring-brand-500 text-slate-300 text-xs outline-none cursor-pointer"
                >
                  <option value="Critical">Critical</option>
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Low">Low</option>
                </select>
              </div>

              <div className="flex gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="flex-1 py-2.5 text-center text-xs font-semibold rounded-lg bg-slate-900 border border-slate-800 hover:bg-slate-900/80 text-slate-400 hover:text-slate-300 transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 py-2.5 text-center text-xs font-bold rounded-lg bg-brand-600 hover:bg-brand-500 text-white shadow-lg shadow-brand-500/20 disabled:opacity-50 transition-all flex justify-center items-center"
                >
                  {submitting ? (
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"></span>
                  ) : (
                    'Raise Incident'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  )
}
