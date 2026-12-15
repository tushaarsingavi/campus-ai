import { useState } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../api/client'
import { PageContainer } from '../components/ui/PageContainer'
import { PageHeader, SkeletonCard, ErrorState } from '../components/ui/PageState'
import { Badge } from '../components/ui/Badge'
import { Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { cn } from '../utils/cn'
import {
  ArrowLeft, UserPlus, X, Search, Cpu, Globe, Leaf,
  Palette, Cog, FlaskConical, Award, CheckCircle,
  Clock, AlertTriangle
} from 'lucide-react'

interface ProjectDto {
  id: number
  name: string
  description: string
  domain: string
  requiredSkills: string
  status: string
  ownerName: string
  ownerId: number
  endedAt: string | null
  endedByName: string | null
  isOwner: boolean
  members: { studentId: number; name: string; role: string }[]
}

interface InviteStudent {
  id: number
  name: string
  branch: string
  year: number
  skills: string
  availability: string
}

function domainStyle(domain: string) {
  const d = (domain ?? '').toUpperCase()
  if (d.includes('AI') || d.includes('ML') || d.includes('DATA')) return { Icon: Cpu, bar: 'from-er-500 to-er-600', chip: 'bg-er-900 text-er-300 border-white/10' }
  if (d.includes('WEB') || d.includes('APP') || d.includes('SOFTWARE')) return { Icon: Globe, bar: 'from-sky-400 to-sky-600', chip: 'bg-sky-500/12 text-sky-300 border-sky-500/25' }
  if (d.includes('ENV') || d.includes('GREEN') || d.includes('AGRI')) return { Icon: Leaf, bar: 'from-emerald-400 to-emerald-600', chip: 'bg-emerald-500/12 text-emerald-300 border-emerald-500/25' }
  if (d.includes('DESIGN') || d.includes('UI') || d.includes('MEDIA')) return { Icon: Palette, bar: 'from-er-400 to-er-600', chip: 'bg-er-900 text-er-200 border-er-500/25' }
  if (d.includes('ROBOT') || d.includes('IOT') || d.includes('HARDWARE')) return { Icon: Cog, bar: 'from-er-400 to-er-600', chip: 'bg-teal-500/12 text-teal-300 border border-teal-500/25' }
  return { Icon: FlaskConical, bar: 'from-amber-400 to-amber-600', chip: 'bg-amber-500/12 text-amber-200 border-amber-500/25' }
}

function statusBadge(status: string) {
  const s = (status ?? '').toUpperCase()
  if (s === 'ACTIVE') return <Badge variant="success" size="sm"><CheckCircle className="h-3 w-3 mr-1" /> Active</Badge>
  if (s === 'ENDED' || s === 'COMPLETED') return <Badge variant="outline" size="sm"><Award className="h-3 w-3 mr-1" /> {s}</Badge>
  return <Badge variant="info" size="sm">{s}</Badge>
}

function SkillChip({ skill }: { skill: string }) {
  return <span className="rounded-full bg-er-900 border border-white/10 px-2.5 py-0.5 text-micro font-medium text-er-300">{skill}</span>
}

export default function ProjectDetailsPage() {
  const { projectId } = useParams<{ projectId: string }>()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const pid = projectId ? parseInt(projectId, 10) : null

  const [showInviteModal, setShowInviteModal] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState<InviteStudent[]>([])
  const [invitePending, setInvitePending] = useState<number | null>(null)
  const [showEndConfirm, setShowEndConfirm] = useState(false)

  const { data: project, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['project', pid],
    queryFn: () => api.get<ProjectDto>(`/projects/${pid}`),
    enabled: !!pid,
  })

  const searchMutation = useMutation({
    mutationFn: (q: string) => api.get<InviteStudent[]>(`/projects/search-students?q=${encodeURIComponent(q)}`),
    onSuccess: (data) => setSearchResults(data),
  })

  const inviteMutation = useMutation({
    mutationFn: ({ projectId, inviteeId }: { projectId: number; inviteeId: number }) =>
      api.post(`/projects/${projectId}/invite`, { inviteeId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project', pid] })
      queryClient.invalidateQueries({ queryKey: ['project-invites', 'my'] })
      setInvitePending(null)
      setSearchResults([])
      setSearchQuery('')
    },
  })

  const endProjectMutation = useMutation({
    mutationFn: (projectId: number) => api.post(`/projects/${projectId}/end`, {}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project', pid] })
      queryClient.invalidateQueries({ queryKey: ['my-projects'] })
      queryClient.invalidateQueries({ queryKey: ['completed-projects'] })
      setShowEndConfirm(false)
      navigate('/projects')
    },
  })

  const handleSearch = (q: string) => {
    setSearchQuery(q)
    if (q.trim().length >= 2) {
      searchMutation.mutate(q)
    } else {
      setSearchResults([])
    }
  }

  const handleInvite = (studentId: number) => {
    if (!pid) return
    setInvitePending(studentId)
    inviteMutation.mutate({ projectId: pid, inviteeId: studentId })
  }

  const isMember = (studentId: number) => project?.members.some(m => m.studentId === studentId) ?? false

  if (!pid) return null

  if (isLoading) {
    return (
      <PageContainer width="standard">
        <PageHeader title="Project" sub="Loading..." />
        <div className="grid gap-4"><SkeletonCard /><SkeletonCard /><SkeletonCard /></div>
      </PageContainer>
    )
  }

  if (isError) {
    return (
      <PageContainer width="standard">
        <ErrorState message={(error as Error)?.message || 'Failed to load project'} onRetry={() => refetch()} />
      </PageContainer>
    )
  }

  if (!project) {
    return (
      <PageContainer width="standard">
        <ErrorState message="Project not found" onRetry={() => refetch()} />
      </PageContainer>
    )
  }

  const { Icon, bar, chip } = domainStyle(project.domain)
  const skillList = (project.requiredSkills ?? '').split(',').map(s => s.trim()).filter(Boolean)
  const isEnded = project.status === 'ENDED' || project.status === 'COMPLETED'
  const isOwner = project.isOwner

  return (
    <PageContainer width="standard">
      <PageHeader
        title={project.name}
        sub={project.domain}
        actions={
          <div className="flex items-center gap-2">
            <Link to="/projects" className="inline-flex items-center gap-1.5 text-body-sm font-medium text-ink-400 hover:text-er-300">
              <ArrowLeft className="h-4 w-4" /> Back
            </Link>
          </div>
        }
      />

      {/* Project Header Card */}
      <div className="rounded-2xl border border-white/10 bg-er-800 shadow-card overflow-hidden mb-6">
        <div className={cn('h-1.5 bg-gradient-to-r', bar)} aria-hidden="true" />
        <div className="p-6">
          <div className="flex items-start gap-4">
            <span className={cn('flex h-14 w-14 items-center justify-center rounded-xl border flex-shrink-0', chip)}>
              <Icon className="h-6 w-6" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap mb-2">
                <p className="font-display font-bold text-[22px] tracking-tight text-ink-50">{project.name}</p>
                {statusBadge(project.status)}
              </div>
              <p className="text-body-sm text-ink-400">by {project.ownerName}</p>
            </div>
            {isOwner && !isEnded && (
              <Button variant="destructive" size="sm" onClick={() => setShowEndConfirm(true)}>
                <AlertTriangle className="h-4 w-4 mr-1.5" /> End Project
              </Button>
            )}
          </div>

          {project.description && <p className="text-body text-ink-300 mt-4 leading-relaxed">{project.description}</p>}

          {skillList.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-4">
              {skillList.map(s => <SkillChip key={s} skill={s} />)}
            </div>
          )}

          {(project.endedAt || project.endedByName) && (
            <div className="mt-4 pt-4 border-t border-white/10 flex items-center gap-3 text-body-sm text-ink-400">
              <Clock className="h-4 w-4 flex-shrink-0" />
              <span>
                Ended by <strong className="text-ink-200">{project.endedByName}</strong>
                {project.endedAt && (
                  <> on <strong className="text-ink-200">{new Date(project.endedAt).toLocaleDateString()}</strong></>
                )}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Team Members */}
      <section className="mb-6">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-display font-semibold text-[16px] text-ink-50">Team Members ({project.members.length})</h3>
          {isOwner && !isEnded && (
            <Button variant="accent" size="sm" onClick={() => setShowInviteModal(true)}>
              <UserPlus className="h-4 w-4 mr-1.5" /> Invite Members
            </Button>
          )}
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {project.members.map(m => (
            <Card key={m.studentId} className="p-4 flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-er-500 to-er-600 text-white font-display font-bold text-sm flex-shrink-0">
                {m.name.charAt(0).toUpperCase()}
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-body text-ink-50 truncate">{m.name}</p>
                <p className="text-caption text-ink-400 capitalize">{m.role.toLowerCase()}</p>
              </div>
              {m.role === 'OWNER' && <Badge variant="info" size="sm">Owner</Badge>}
            </Card>
          ))}
        </div>
      </section>

      {/* End Project Confirm Dialog */}
      <ConfirmDialog
        open={showEndConfirm}
        onCancel={() => setShowEndConfirm(false)}
        onConfirm={() => pid && endProjectMutation.mutate(pid)}
        title="End Project?"
        body="Are you sure you want to end this project? All project members will be notified that the owner has officially ended the project."
        confirmLabel="End Project"
        cancelLabel="Cancel"
        destructive
        pending={endProjectMutation.isPending}
      />

      {/* Invite Members Modal */}
      {showInviteModal && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4" role="presentation" onClick={() => setShowInviteModal(false)}>
          <div className="absolute inset-0 bg-black/60 backdrop-blur-[2px] animate-fade-in" aria-hidden="true" />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="invite-modal-title"
            onClick={e => e.stopPropagation()}
            className="relative w-full max-w-2xl max-h-[80vh] rounded-2xl border border-white/10 bg-er-800 shadow-elevated overflow-hidden animate-scale-in flex flex-col"
          >
            <div className="p-5 border-b border-white/10 flex items-center justify-between">
              <p id="invite-modal-title" className="font-display font-semibold text-[17px] text-ink-50">Invite Members</p>
              <Button variant="ghost" size="sm" onClick={() => setShowInviteModal(false)}>
                <X className="h-4 w-4" />
              </Button>
            </div>
            <div className="p-5 overflow-y-auto flex-1">
              <div className="relative mb-4">
                <input
                  value={searchQuery}
                  onChange={e => handleSearch(e.target.value)}
                  placeholder="Search by name, skills, or department..."
                  className="w-full rounded-lg border border-white/12 px-4 py-2.5 text-body pl-10 focus:outline-none focus:ring-2 focus:ring-er-500"
                />
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-400" />
              </div>

              {searchMutation.isPending && (
                <div className="text-center py-8 text-ink-400">Searching...</div>
              )}

              {searchResults.length === 0 && searchQuery.trim().length >= 2 && !searchMutation.isPending && (
                <div className="text-center py-8 text-ink-400">No students found matching your search</div>
              )}

              {searchResults.length > 0 && (
                <div className="space-y-2">
                  {searchResults.map(s => {
                    const member = isMember(s.id)
                    const pending = invitePending === s.id || inviteMutation.isPending
                    return (
                      <div
                        key={s.id}
                        className="flex items-center gap-3 rounded-xl bg-white/[0.04] border border-white/10 px-3 py-2.5"
                      >
                        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/[0.06] text-er-300 font-bold text-sm flex-shrink-0">
                          {s.name.charAt(0).toUpperCase()}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold text-body-sm text-ink-50 truncate">{s.name}</p>
                          <p className="text-caption text-ink-400 truncate">{s.branch} · Year {s.year}</p>
                          {s.skills && (
                            <div className="flex flex-wrap gap-1 mt-1">
                              {s.skills.split(',').slice(0, 3).map(sk => (
                                <span key={sk.trim()} className="rounded-full bg-er-900 border border-white/10 px-1.5 py-0.5 text-micro text-er-300">{sk.trim()}</span>
                              ))}
                            </div>
                          )}
                        </div>
                        <div className="flex items-center gap-2 flex-shrink-0">
                          {member ? (
                            <Badge variant="outline" size="sm">Member</Badge>
                          ) : pending ? (
                            <Button size="sm" variant="ghost" disabled>Inviting...</Button>
                          ) : (
                            <Button size="sm" variant="accent" onClick={() => handleInvite(s.id)}>
                              Invite
                            </Button>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
            <div className="p-4 border-t border-white/10 flex justify-end">
              <Button variant="ghost" onClick={() => setShowInviteModal(false)}>Close</Button>
            </div>
          </div>
        </div>
      )}
    </PageContainer>
  )
}