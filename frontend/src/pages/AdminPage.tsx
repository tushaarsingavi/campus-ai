import { useState } from 'react'
import { PageContainer } from '../components/ui/PageContainer'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../api/client'
import type { Document, Event as CampusEvent, AdminDashboardData } from '../types'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { Badge } from '../components/ui/Badge'
import { PageHeader, EmptyState, ErrorState, SkeletonCard } from '../components/ui/PageState'
import { StatGrid, StatTile } from '../components/ui/Stat'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { ShieldAlert, Eye, EyeOff, Trash2, FileText, ShieldCheck, Flag, CalendarPlus, Users, FolderKanban, Award, Clock, CheckCircle, XCircle, CalendarDays } from 'lucide-react'
import { cn } from '../utils/cn'
import { IconChip } from '../components/ui/Chip'
import { Panel } from '../components/ui/Panel'

function statusBadge(status: string) {
  const s = (status ?? '').toUpperCase()
  if (s === 'PENDING' || s === 'HIDDEN') return <Badge variant="warning" size="sm">Pending</Badge>
  if (s === 'APPROVED' || s === 'ACTIVE') return <Badge variant="success" size="sm">Approved</Badge>
  if (s === 'REJECTED' || s === 'DISMISSED') return <Badge variant="danger" size="sm">Rejected</Badge>
  if (s === 'COMPLETED' || s === 'ENDED') return <Badge variant="info" size="sm">{s}</Badge>
  return <Badge variant="default" size="sm">{s}</Badge>
}

function typeIcon(type: string) {
  const t = (type ?? '').toUpperCase()
  if (t.includes('HACK')) return <span className="text-er-300">Hackathon</span>
  if (t.includes('WORKSHOP')) return <span className="text-er-300">Workshop</span>
  if (t.includes('SEMINAR')) return <span className="text-er-300">Seminar</span>
  if (t.includes('NETWORK')) return <span className="text-er-300">Networking</span>
  if (t.includes('PLACEMENT')) return <span className="text-er-300">Placement</span>
  return <span className="text-er-300">{type}</span>
}

interface ReportDto {
  id: number
  reporterId: number | null
  reporterName: string | null
  targetType: string
  targetId: number | null
  reason: string
  details: string | null
  status: string
  resolution: string | null
  createdAt: string | null
  resolvedAt: string | null
}

const REPORT_FILTERS = ['OPEN', 'RESOLVED', 'DISMISSED', ''] as const

export default function AdminPage() {
  const queryClient = useQueryClient()
  const [reportStatus, setReportStatus] = useState<string>('OPEN')
  const [resolvingId, setResolvingId] = useState<number | null>(null)
  const [resolution, setResolution] = useState('')
  const [pendingDelete, setPendingDelete] = useState<{ id: number; title: string } | null>(null)

  const { data: stats } = useQuery({
    queryKey: ['report-stats'],
    queryFn: () => api.get<Record<string, number>>('/reports/stats'),
  })

  const { data: reports = [], isLoading, error, refetch } = useQuery({
    queryKey: ['reports', reportStatus],
    queryFn: () => api.get<ReportDto[]>(`/reports?status=${reportStatus}`),
  })

  const { data: docs = [], isLoading: docsLoading } = useQuery({
    queryKey: ['admin-docs'],
    queryFn: () => api.get<Document[]>('/documents/admin/all'),
  })

  const { data: adminEvents = [], isLoading: adminEventsLoading } = useQuery({
    queryKey: ['admin-events'],
    queryFn: () => api.get<CampusEvent[]>('/events/admin/all'),
  })

  const { data: dashboard = { stats: { totalStudents: 0, activeProjects: 0, completedProjects: 0, totalEvents: 0, pendingEventApprovals: 0, approvedEvents: 0, rejectedEvents: 0 }, recentStudents: [], recentProjects: [], recentEvents: [] }, isLoading: dashboardLoading } = useQuery<AdminDashboardData>({
    queryKey: ['admin-dashboard'],
    queryFn: () => api.get<AdminDashboardData>('/admin/dashboard'),
    // Force refetch on every mount to ensure fresh data is loaded when
    // navigating to /admin. This prevents showing stale cached data (0s)
    // after login or page navigation.
    refetchOnMount: 'always',
  })

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['reports'] })
    queryClient.invalidateQueries({ queryKey: ['report-stats'] })
    queryClient.invalidateQueries({ queryKey: ['admin-docs'] })
    queryClient.invalidateQueries({ queryKey: ['admin-events'] })
    queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] })
  }

  const resolveMutation = useMutation({
    mutationFn: ({ id, action, resolutionText }: { id: number; action: string; resolutionText: string }) =>
      api.post<ReportDto>(`/reports/${id}/resolve`, { action, resolution: resolutionText }),
    onSuccess: () => { setResolvingId(null); setResolution(''); invalidate() },
  })

  const visibilityMutation = useMutation({
    mutationFn: ({ id, hidden }: { id: number; hidden: boolean }) =>
      api.post<Document>(`/documents/admin/${id}/visibility`, { hidden }),
    onSuccess: () => invalidate(),
  })

  const deleteDocMutation = useMutation({
    mutationFn: (id: number) => api.delete(`/documents/admin/${id}`),
    onSuccess: () => invalidate(),
  })

  const eventVisibilityMutation = useMutation({
    mutationFn: ({ id, hidden }: { id: number; hidden: boolean }) =>
      api.post<CampusEvent>(`/events/admin/${id}/visibility`, { hidden }),
    onSuccess: () => {
      invalidate()
      queryClient.invalidateQueries({ queryKey: ['events'] })
    },
  })

  const anyError = resolveMutation.error ?? visibilityMutation.error ?? deleteDocMutation.error ?? eventVisibilityMutation.error
  const openCount = stats ? (stats.OPEN ?? stats.open ?? 0) : reports.filter(r => r.status === 'OPEN').length

  return (
    <PageContainer width="standard">
      <PageHeader
        title="Admin"
        sub={openCount > 0 ? `${openCount} reports need review — requires admin user` : 'Keep the community healthy'}
        actions={openCount > 0 ? <Badge variant="warning">{openCount} open</Badge> : <Badge variant="success">Queue clear</Badge>}
      />

      {stats && (
        <div className="grid gap-3 grid-cols-2 sm:grid-cols-4 mb-5" role="region" aria-label="Report statistics">
          {Object.entries(stats).map(([k, v]) => (
            <div
              key={k}
              className={cn(
                'rounded-2xl border px-4 py-3.5 shadow-card',
                k.toUpperCase() === 'OPEN' && Number(v) > 0
                  ? 'bg-gradient-to-br from-er-500 to-er-600 text-white border-transparent'
                  : 'bg-er-800 border-white/10'
              )}
            >
              <p className={cn('font-display font-bold text-[26px] leading-none tabular-nums', k.toUpperCase() === 'OPEN' && Number(v) > 0 ? 'text-white' : 'text-ink-50')}>{v}</p>
              <p className={cn('text-caption mt-1.5 capitalize', k.toUpperCase() === 'OPEN' && Number(v) > 0 ? 'text-white/60' : 'text-ink-400')}>{k.toLowerCase()}</p>
            </div>
          ))}
        </div>
      )}

      {/* ——— Admin Dashboard Summary ——— */}
      {dashboard.stats ? (
        <div className="grid gap-3 grid-cols-2 sm:grid-cols-4 mb-5" role="region" aria-label="Admin dashboard statistics">
          <StatTile
            icon={Users}
            tint="brand"
            label="Total Students"
            value={dashboard.stats.totalStudents}
          />
          <StatTile
            icon={FolderKanban}
            tint="teal"
            label="Active Projects"
            value={dashboard.stats.activeProjects}
          />
          <StatTile
            icon={Award}
            tint="amber"
            label="Completed Projects"
            value={dashboard.stats.completedProjects}
          />
          <StatTile
            icon={CalendarDays}
            tint="sky"
            label="Total Events"
            value={dashboard.stats.totalEvents}
          />
          <StatTile
            icon={Clock}
            tint="amber"
            label="Pending Approvals"
            value={dashboard.stats.pendingEventApprovals}
            hint={dashboard.stats.pendingEventApprovals > 0 ? 'Events awaiting review' : 'All caught up'}
          />
          <StatTile
            icon={CheckCircle}
            tint="emerald"
            label="Approved Events"
            value={dashboard.stats.approvedEvents}
          />
          <StatTile
            icon={XCircle}
            tint="rose"
            label="Rejected Events"
            value={dashboard.stats.rejectedEvents}
          />
        </div>
      ) : dashboardLoading ? (
        <StatGrid>
          {[0, 1, 2, 3, 4, 5, 6].map(i => <SkeletonCard key={i} />)}
        </StatGrid>
      ) : null}

      {anyError && (
        <p className="mb-4" role="alert"><Badge variant="danger">{(anyError as Error).message}</Badge></p>
      )}

      {/* ——— Recent Activity ——— */}
      {dashboard.recentStudents?.length > 0 || dashboard.recentProjects?.length > 0 || dashboard.recentEvents?.length > 0 || dashboardLoading ? (
        <div className="grid gap-4 lg:grid-cols-2 mt-6">
          {/* Recent Students */}
          <Panel>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <IconChip icon={Users} fill="ghost" size="md" />
                <h3 className="font-display font-semibold text-[16px] text-ink-50">Recent Students</h3>
              </div>
            </div>
            {dashboardLoading ? (
              <div className="space-y-2"><SkeletonCard /><SkeletonCard /><SkeletonCard /></div>
            ) : dashboard.recentStudents?.length === 0 ? (
              <p className="text-body-sm text-ink-400 py-4 text-center">No students yet</p>
            ) : (
              <div className="space-y-2">
                {dashboard.recentStudents.map((s, i) => (
                  <div
                    key={s.id}
                    className={cn(
                      'rounded-xl border p-3 transition-colors',
                      i === 0 ? 'border-er-500/25 bg-er-500/5' : 'border-white/10 bg-er-800 hover:bg-white/[0.04]'
                    )}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-er-900 border border-white/10 flex-shrink-0">
                          <Users className="h-4 w-4 text-er-300" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <p className="font-medium text-body-sm text-ink-50 truncate">{s.name}</p>
                          <p className="text-caption text-ink-400 truncate flex items-center gap-1.5">
                            {s.branch && <span>{s.branch}</span>}
                            {s.branch && s.year && <span aria-hidden="true">·</span>}
                            {s.year && <span>Year {s.year}</span>}
                            {(s.branch || s.year) && s.availability && <span aria-hidden="true">·</span>}
                            {s.availability && (
                              <span className="inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-micro font-medium text-emerald-300 bg-emerald-500/12">
                                <span className="relative h-1 w-1 rounded-full bg-emerald-400" aria-hidden="true" />
                                {s.availability}
                              </span>
                            )}
                          </p>
                        </div>
                      </div>
                      <Badge variant="default" size="sm">#{s.id}</Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Panel>

          {/* Recent Projects */}
          <Panel className="lg:col-span-2">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <IconChip icon={FolderKanban} fill="ghost" size="md" />
                <h3 className="font-display font-semibold text-[16px] text-ink-50">Recent Projects</h3>
              </div>
            </div>
            {dashboardLoading ? (
              <div className="space-y-2"><SkeletonCard /><SkeletonCard /><SkeletonCard /></div>
            ) : dashboard.recentProjects?.length === 0 ? (
              <p className="text-body-sm text-ink-400 py-4 text-center">No projects yet</p>
            ) : (
              <div className="space-y-2">
                {dashboard.recentProjects.map((p, i) => (
                  <div
                    key={p.id}
                    className={cn(
                      'rounded-xl border p-3 transition-colors',
                      i === 0 ? 'border-er-500/25 bg-er-500/5' : 'border-white/10 bg-er-800 hover:bg-white/[0.04]'
                    )}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-er-900 border border-white/10 flex-shrink-0">
                          <FolderKanban className="h-4 w-4 text-er-300" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <p className="font-medium text-body-sm text-ink-50 truncate">{p.name}</p>
                          <p className="text-caption text-ink-400 truncate flex items-center gap-1.5">
                            {p.domain && <span>{p.domain}</span>}
                            {p.domain && <span aria-hidden="true">·</span>}
                            {statusBadge(p.status)}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-caption text-ink-400">Owner: {p.ownerName ?? 'Unknown'}</p>
                        <Badge variant="default" size="sm">#{p.id}</Badge>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Panel>

          {/* Recent Events */}
          <Panel className="lg:col-span-2 mt-4">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <IconChip icon={CalendarDays} fill="ghost" size="md" />
                <h3 className="font-display font-semibold text-[16px] text-ink-50">Recent Events</h3>
              </div>
            </div>
            {dashboardLoading ? (
              <div className="space-y-2"><SkeletonCard /><SkeletonCard /><SkeletonCard /></div>
            ) : dashboard.recentEvents?.length === 0 ? (
              <p className="text-body-sm text-ink-400 py-4 text-center">No events yet</p>
            ) : (
              <div className="space-y-2">
                {dashboard.recentEvents.map((e, i) => (
                  <div
                    key={e.id}
                    className={cn(
                      'rounded-xl border p-3 transition-colors',
                      i === 0 ? 'border-er-500/25 bg-er-500/5' : 'border-white/10 bg-er-800 hover:bg-white/[0.04]'
                    )}
                  >
                    <div className="flex items-center justify-between gap-3 flex-wrap">
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-er-900 border border-white/10 flex-shrink-0">
                          <CalendarDays className="h-4 w-4 text-er-300" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <p className="font-medium text-body-sm text-ink-50 truncate">{e.title}</p>
                          <p className="text-caption text-ink-400 truncate flex items-center gap-1.5">
                            {e.eventDate && (
                              <span className="flex items-center gap-1">
                                <Clock className="h-3 w-3 flex-shrink-0" aria-hidden="true" />
                                {new Date(e.eventDate).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}
                              </span>
                            )}
                            <span aria-hidden="true">·</span>
                            {typeIcon(e.type)}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 flex-wrap">
                        {statusBadge(e.status)}
                        <Badge variant="default" size="sm">#{e.id}</Badge>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Panel>
        </div>
      ) : null}

      <section aria-label="Moderation queue" className="rounded-2xl border border-white/10 bg-er-800 shadow-card overflow-hidden mb-5">
        <div className="px-5 pt-5 pb-4 border-b border-white/10 bg-white/[0.04]">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div>
              <p className="font-display font-semibold text-[16px] text-ink-50 flex items-center gap-2">
                <Flag className="h-4 w-4 text-er-300" aria-hidden="true" /> Reports
              </p>
              <p className="text-caption text-ink-400 mt-0.5">Review flagged content — resolve with an action and note</p>
            </div>
            <div className="flex gap-1.5 flex-wrap" role="group" aria-label="Filter reports">
              {REPORT_FILTERS.map(s => (
                <button
                  key={s || 'all'}
                  onClick={() => setReportStatus(s)}
                  aria-pressed={reportStatus === s}
                  className={cn(
                    'rounded-lg px-2.5 py-1.5 text-body-sm font-semibold transition-all focus:outline-none focus:ring-2 focus:ring-er-500',
                    reportStatus === s ? 'bg-gradient-to-br from-er-500 to-er-600 text-white' : 'text-ink-400 hover:text-ink-100 hover:bg-er-900'
                  )}
                >
                  {s || 'All'}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="p-4 sm:p-5">
          {isLoading ? (
            <div className="space-y-3"><SkeletonCard /><SkeletonCard /></div>
          ) : error ? (
            <ErrorState message={(error as Error).message} onRetry={() => refetch()} />
          ) : reports.length === 0 ? (
            <EmptyState
              icon={ShieldCheck}
              title={reportStatus === 'OPEN' ? 'Queue is clear' : 'No reports here'}
              hint="Flagged posts land here for review — nothing to action right now."
            />
          ) : (
            <div className="space-y-2.5 stagger">
              {reports.map((r, i) => (
                <div
                  key={r.id}
                  style={{ ['--stagger' as string]: Math.min(i, 8) }}
                  className={cn(
                    'rounded-xl border p-4',
                    r.status === 'OPEN' ? 'border-amber-500/25 bg-amber-500/12' : 'border-white/10 bg-er-800'
                  )}
                >
                  <div className="flex items-center gap-2 flex-wrap">
                    <ShieldAlert className="h-4 w-4 text-er-300 flex-shrink-0" aria-hidden="true" />
                    <Badge variant="outline" size="sm">{r.targetType} #{r.targetId}</Badge>
                    <Badge variant="default" size="sm">{r.reason}</Badge>
                    <Badge variant={r.status === 'OPEN' ? 'warning' : 'success'} size="sm">{r.status}</Badge>
                    <span className="text-caption text-ink-400 ml-auto">by {r.reporterName ?? `#${r.reporterId}`}</span>
                  </div>
                  {r.details && <p className="text-body-sm text-ink-300 mt-2 leading-relaxed">{r.details}</p>}
                  {r.resolution && <p className="text-body-sm text-ink-400 mt-1.5 italic">Resolution: {r.resolution}</p>}
                  {r.status === 'OPEN' && (
                    resolvingId === r.id ? (
                      <div className="mt-3 flex gap-2 flex-wrap animate-slide-down">
                        <div className="flex-1 min-w-[180px]">
                          <Input
                            value={resolution}
                            onChange={e => setResolution(e.target.value)}
                            placeholder="Resolution note…"
                            aria-label={`Resolution note for report ${r.id}`}
                          />
                        </div>
                        <Button size="sm" variant="accent" disabled={resolveMutation.isPending}
                          onClick={() => resolveMutation.mutate({ id: r.id, action: 'RESOLVED', resolutionText: resolution.trim() })}>
                          Resolve
                        </Button>
                        <Button size="sm" variant="outline" disabled={resolveMutation.isPending}
                          onClick={() => resolveMutation.mutate({ id: r.id, action: 'DISMISSED', resolutionText: resolution.trim() })}>
                          Dismiss
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => { setResolvingId(null); setResolution('') }}>Cancel</Button>
                      </div>
                    ) : (
                      <Button size="sm" variant="outline" className="mt-3" onClick={() => { setResolvingId(r.id); setResolution('') }}>
                        Review
                      </Button>
                    )
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <section aria-label="Event approvals" className="rounded-2xl border border-white/10 bg-er-800 shadow-card overflow-hidden mb-5">
        <div className="px-5 pt-5 pb-4 border-b border-white/10">
          <p className="font-display font-semibold text-[16px] text-ink-50 flex items-center gap-2">
            <CalendarPlus className="h-4 w-4 text-er-300" aria-hidden="true" /> Event approvals
          </p>
          <p className="text-caption text-ink-400 mt-0.5">
            New events start pending — approve to publish, hide to unpublish ·{' '}
            {adminEvents.filter(e => e.hidden).length} pending
          </p>
        </div>
        <div className="p-4 sm:p-5">
          {adminEventsLoading ? (
            <div className="space-y-2"><SkeletonCard /><SkeletonCard /></div>
          ) : adminEvents.length === 0 ? (
            <EmptyState icon={CalendarPlus} title="No events" hint="Created events appear here for approval." />
          ) : (
            <div className="space-y-1.5">
              {adminEvents.map(e => (
                <div key={e.id} className="flex items-center gap-3 rounded-xl px-3 py-2.5 hover:bg-white/[0.04] transition-colors">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-er-800 flex-shrink-0" aria-hidden="true">
                    <CalendarPlus className="h-4 w-4 text-ink-400" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-ink-100 text-body-sm truncate">{e.title}</p>
                    <p className="text-micro text-ink-400 truncate">{e.type} · {e.eventDate}{e.location ? ` · ${e.location}` : ''}</p>
                    {e.hidden
                      ? <Badge variant="warning" size="sm" className="mt-0.5">Pending approval</Badge>
                      : <Badge variant="success" size="sm" className="mt-0.5">Published</Badge>}
                  </div>
                  {e.hidden ? (
                    <Button size="sm" variant="accent" disabled={eventVisibilityMutation.isPending}
                      onClick={() => eventVisibilityMutation.mutate({ id: e.id, hidden: false })}>
                      Approve
                    </Button>
                  ) : (
                    <button
                      onClick={() => eventVisibilityMutation.mutate({ id: e.id, hidden: true })}
                      aria-label={`Hide ${e.title}`}
                      title="Hide"
                      className="p-2 rounded-lg text-ink-400 hover:text-er-300 hover:bg-white/[0.06] transition-colors focus:outline-none focus:ring-2 focus:ring-er-500"
                    >
                      <EyeOff className="h-4 w-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <section aria-label="Document curation" className="rounded-2xl border border-white/10 bg-er-800 shadow-card overflow-hidden">
        <div className="px-5 pt-5 pb-4 border-b border-white/10">
          <p className="font-display font-semibold text-[16px] text-ink-50">Documents</p>
          <p className="text-caption text-ink-400 mt-0.5">All uploads including hidden — toggle visibility or delete · {docs.length} total</p>
        </div>
        <div className="p-4 sm:p-5">
          {docsLoading ? (
            <div className="space-y-2"><SkeletonCard /><SkeletonCard /></div>
          ) : docs.length === 0 ? (
            <EmptyState icon={FileText} title="No documents" hint="Uploaded and created documents appear here for curation." />
          ) : (
            <div className="space-y-1.5">
              {docs.map(d => (
                <div key={d.id} className="flex items-center gap-3 rounded-xl px-3 py-2.5 hover:bg-white/[0.04] transition-colors">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-er-800 flex-shrink-0" aria-hidden="true">
                    <FileText className="h-4 w-4 text-ink-400" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-ink-100 text-body-sm truncate">{d.title}</p>
                    {d.hidden && <Badge variant="warning" size="sm" className="mt-0.5">Hidden from AI</Badge>}
                  </div>
                  <button
                    onClick={() => visibilityMutation.mutate({ id: d.id, hidden: !d.hidden })}
                    aria-label={d.hidden ? `Unhide ${d.title}` : `Hide ${d.title}`}
                    title={d.hidden ? 'Unhide' : 'Hide'}
                    className="p-2 rounded-lg text-ink-400 hover:text-er-300 hover:bg-white/[0.06] transition-colors focus:outline-none focus:ring-2 focus:ring-er-500"
                  >
                    {d.hidden ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                  </button>
                  <button
                    onClick={() => setPendingDelete({ id: d.id, title: d.title })}
                    aria-label={`Delete ${d.title}`}
                    title="Delete"
                    className="p-2 rounded-lg text-ink-500 hover:text-red-300 hover:bg-red-500/12 transition-colors focus:outline-none focus:ring-2 focus:ring-er-500"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <ConfirmDialog
        open={pendingDelete !== null}
        title={`Delete "${pendingDelete?.title ?? ''}"?`}
        body="This removes the document and every chunk the AI embedded from it. Answers that cited it will stop finding it."
        confirmLabel="Delete"
        pending={deleteDocMutation.isPending}
        onCancel={() => setPendingDelete(null)}
        onConfirm={async () => {
          if (!pendingDelete) return
          // Same deal as the Library page: hold the dialog open through the
          // round-trip so the spinner is visible. Errors land in `anyError`.
          try {
            await deleteDocMutation.mutateAsync(pendingDelete.id)
          } catch {
            /* shown by the page-level alert */
          } finally {
            setPendingDelete(null)
          }
        }}
      />
    </PageContainer>
  )
}
