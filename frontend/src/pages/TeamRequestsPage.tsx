import { useState } from 'react'
import { PageContainer } from '../components/ui/PageContainer'
import { PageHeader, EmptyState, ErrorState, SkeletonCard } from '../components/ui/PageState'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../api/client'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { Badge } from '../components/ui/Badge'
import { cn } from '../utils/cn'
import { Search, Plus, X, Users, Mail, AlertTriangle, Send, XCircle, CheckCircle, Clock, UserCheck, FileText, FolderOpen } from 'lucide-react'

// ============ Types ============

interface TeamRequestPost {
  id: number
  studentId: number
  studentName: string
  studentBranch: string | null
  studentYear: number | null
  eventId: number | null
  eventName: string | null
  eventType: string | null
  requirement: string
  skills: string | null
  status: string
  teamSize: number
  applicantsCount: number
  teamCode: string | null
  createdAt: string | null
  updatedAt: string | null
}

interface CreateTeamRequestBody {
  eventId?: number
  eventName: string
  requirement: string
  skills?: string
  teamSize?: number
}

interface TeamApplication {
  id: number
  studentId: number
  studentName: string
  studentBranch: string | null
  studentYear: number | null
  studentSkills: string | null
  status: string // APPLIED, ACCEPTED, REJECTED, WITHDRAWN
  message: string | null
  createdAt: string | null
  postId: number
  postTitle: string
  eventName: string | null
  postAuthorName: string
  postAuthorBranch: string | null
  postAuthorYear: number | null
}

interface MyApplication {
  id: number
  postId: number
  postTitle: string
  eventName: string | null
  postAuthorName: string
  postAuthorBranch: string | null
  postAuthorYear: number | null
  status: string // APPLIED, ACCEPTED, REJECTED, WITHDRAWN
  message: string | null
  createdAt: string | null
  teamCode: string | null
}

type Tab = 'open' | 'my-applications' | 'my-teams' | 'my-posts'

// ============ Helpers ============

function teamSizeBlock(teamSize: number, applicantsCount: number, status: string) {
  const filled = applicantsCount + 1 // +1 for the poster
  const isFull = filled >= teamSize
  const isOpen = status === 'OPEN'

  return {
    filled,
    teamSize,
    isFull,
    isOpen,
    label: isFull ? 'Team full' : `${filled}/${teamSize} members`,
    variant: isFull ? 'bg-emerald-500/12 border-emerald-500/25 text-emerald-300'
      : isOpen ? 'bg-sky-500/12 border-sky-500/25 text-sky-300'
      : 'bg-er-900 border-white/10 text-ink-400',
  }
}

function statusBadge(status: string) {
  const configs: Record<string, { label: string; variant: string; icon: React.ReactNode }> = {
    APPLIED: { label: 'Applied', variant: 'bg-sky-500/12 border-sky-500/25 text-sky-300', icon: <Clock className="h-3 w-3" /> },
    ACCEPTED: { label: 'Accepted', variant: 'bg-emerald-500/12 border-emerald-500/25 text-emerald-300', icon: <CheckCircle className="h-3 w-3" /> },
    REJECTED: { label: 'Rejected', variant: 'bg-red-500/12 border-red-500/25 text-red-300', icon: <XCircle className="h-3 w-3" /> },
    WITHDRAWN: { label: 'Withdrawn', variant: 'bg-er-900 border-white/10 text-ink-400', icon: <XCircle className="h-3 w-3" /> },
  }
  const cfg = configs[status] ?? { label: status, variant: 'bg-er-900 border-white/10 text-ink-400', icon: <Clock className="h-3 w-3" /> }
  return (
    <Badge variant="outline" size="sm" className={cn('flex items-center gap-1', cfg.variant)}>
      {cfg.icon} {cfg.label}
    </Badge>
  )
}

function eventTag(eventName: string | null) {
  if (!eventName) return null
  return (
    <span className={cn(
      'rounded-full border px-2 py-0.5 text-micro font-semibold',
      'bg-er-900 text-er-300 border-white/10'
    )}>
      {eventName}
    </span>
  )
}

// ============ Components ============

function HorizontalRequestCard({ post, onApply }: { post: TeamRequestPost; onApply: () => void }) {
  const skillList = (post.skills ?? '').split(',').map(s => s.trim()).filter(Boolean)
  const teamInfo = teamSizeBlock(post.teamSize, post.applicantsCount, post.status)

  return (
    <article
      className={cn(
        'rounded-2xl border bg-er-800 shadow-card hover:shadow-card-hover hover:border-er-500/30 transition-all duration-200 p-4',
        post.status === 'OPEN' ? 'border-white/10' : 'border-white/5 opacity-70'
      )}
    >
      <div className="flex items-start gap-4">
        {/* Leader Avatar - Left */}
        <div className="h-12 w-12 rounded-full bg-gradient-to-br from-er-500 to-er-600 flex items-center justify-center text-white font-display font-bold text-[16px] flex-shrink-0" aria-hidden="true">
          {post.studentName.charAt(0).toUpperCase()}
        </div>

        {/* Content - Middle */}
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="min-w-0">
                <p className="text-body-sm font-bold text-ink-50 truncate">{post.studentName}</p>
                <p className="text-caption text-ink-400 flex items-center gap-1.5">
                  <Users className="h-3 w-3" />
                  {post.studentBranch ?? 'N/A'} · {post.studentYear ? `${post.studentYear} Year` : 'N/A'}
                </p>
              </div>
            </div>

            {/* Team Size Badge - Right */}
            <span className={cn(
              'rounded-full border px-2 py-0.5 text-micro font-semibold flex-shrink-0 whitespace-nowrap',
              teamInfo.variant
            )}>
              {teamInfo.label}
            </span>
          </div>

          {/* Event Tag */}
          {post.eventName && (
            <div className="mb-2 flex items-center gap-1.5 flex-wrap">
              {eventTag(post.eventName)}
            </div>
          )}

          {/* Requirement */}
          <div className="mb-3">
            <p className="text-body-sm font-semibold text-ink-50 mb-1 flex items-center gap-1.5">
              <Mail className="h-3.5 w-3.5 text-er-400" /> Looking for:
            </p>
            <p className="text-body-sm text-ink-300 leading-relaxed line-clamp-2">{post.requirement}</p>
          </div>

          {/* Skills */}
          {skillList.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mb-3">
              {skillList.map(s => (
                <span key={s} className="rounded-full bg-er-900 border border-white/10 px-2 py-0.5 text-micro font-medium text-er-300 whitespace-nowrap">
                  {s}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Apply Button - Right */}
        <div className="flex flex-col items-end flex-shrink-0 min-w-[140px]">
          <Button
            size="sm"
            variant={post.status === 'OPEN' ? 'accent' : 'outline'}
            className="w-full whitespace-nowrap"
            onClick={onApply}
            disabled={post.status !== 'OPEN'}
          >
            {post.status === 'OPEN' ? 'Apply to Team' : 'Closed'}
          </Button>
        </div>
      </div>
    </article>
  )
}

function HorizontalMyPostCard({ post, onViewApplications }: { post: TeamRequestPost; onViewApplications: () => void }) {
  const skillList = (post.skills ?? '').split(',').map(s => s.trim()).filter(Boolean)
  const teamInfo = teamSizeBlock(post.teamSize, post.applicantsCount, post.status)

  return (
    <article
      className={cn(
        'rounded-2xl border bg-er-800 shadow-card hover:shadow-card-hover hover:border-er-500/30 transition-all duration-200 p-4',
        post.status === 'OPEN' ? 'border-white/10' : 'border-white/5 opacity-70'
      )}
    >
      <div className="flex items-start gap-4">
        {/* Avatar - Left */}
        <div className="h-12 w-12 rounded-full bg-gradient-to-br from-er-500 to-er-600 flex items-center justify-center text-white font-display font-bold text-[16px] flex-shrink-0" aria-hidden="true">
          {post.studentName.charAt(0).toUpperCase()}
        </div>

        {/* Content - Middle */}
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="min-w-0">
                <p className="text-body-sm font-bold text-ink-50 truncate">{post.studentName} <span className="font-normal text-ink-400">(You)</span></p>
                <p className="text-caption text-ink-400 flex items-center gap-1.5">
                  <Users className="h-3 w-3" />
                  {post.studentBranch ?? 'N/A'} · {post.studentYear ? `${post.studentYear} Year` : 'N/A'}
                </p>
              </div>
            </div>

            {/* Team Size Badge - Right */}
            <span className={cn(
              'rounded-full border px-2 py-0.5 text-micro font-semibold flex-shrink-0 whitespace-nowrap',
              teamInfo.variant
            )}>
              {teamInfo.label}
            </span>
          </div>

          {/* Event Tag */}
          {post.eventName && (
            <div className="mb-2 flex items-center gap-1.5 flex-wrap">
              {eventTag(post.eventName)}
            </div>
          )}

          {/* Requirement */}
          <div className="mb-3">
            <p className="text-body-sm font-semibold text-ink-50 mb-1 flex items-center gap-1.5">
              <Mail className="h-3.5 w-3.5 text-er-400" /> Looking for:
            </p>
            <p className="text-body-sm text-ink-300 leading-relaxed line-clamp-2">{post.requirement}</p>
          </div>

          {/* Skills */}
          {skillList.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mb-3">
              {skillList.map(s => (
                <span key={s} className="rounded-full bg-er-900 border border-white/10 px-2 py-0.5 text-micro font-medium text-er-300 whitespace-nowrap">
                  {s}
                </span>
              ))}
            </div>
          )}

          {/* Team Code - Show when post has been accepted/filled */}
          {post.teamCode && (
            <div className="mb-3 p-3 rounded-xl bg-emerald-500/12 border border-emerald-500/25">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-emerald-300" />
                  <span className="text-body-sm font-medium text-emerald-300">Team Code</span>
                </div>
                <code className="font-mono text-body-sm font-bold text-emerald-200 bg-emerald-500/20 px-2 py-1 rounded">{post.teamCode}</code>
              </div>
              <p className="text-caption text-emerald-300/80 mt-1">Share this code with teammates to join via Events page</p>
            </div>
          )}
        </div>

        {/* Actions - Right */}
        <div className="flex flex-col items-end gap-2 flex-shrink-0 min-w-[160px]">
          <Button
            size="sm"
            variant={post.applicantsCount > 0 ? 'accent' : 'outline'}
            className="w-full whitespace-nowrap"
            onClick={onViewApplications}
            disabled={post.applicantsCount === 0}
          >
            <FileText className="h-4 w-4 mr-1" /> Applications ({post.applicantsCount})
          </Button>
          {post.status === 'OPEN' && (
            <Button
              size="sm"
              variant="outline"
              className="w-full whitespace-nowrap"
              onClick={() => {}}
            >
              <XCircle className="h-4 w-4 mr-1" /> Close
            </Button>
          )}
        </div>
      </div>
    </article>
  )
}

function HorizontalMyApplicationCard({ app, onWithdraw, onViewTeam }: { app: MyApplication; onWithdraw: () => void; onViewTeam?: () => void }) {
  const canWithdraw = app.status === 'APPLIED'
  const isAccepted = app.status === 'ACCEPTED'

  return (
    <article className="rounded-2xl border border-white/10 bg-er-800 shadow-card hover:border-white/15 hover:border-er-500/20 transition-all duration-200 p-4">
      <div className="flex items-start gap-4">
        {/* Team Leader Avatar - Left */}
        <div className="h-12 w-12 rounded-full bg-gradient-to-br from-er-500 to-er-600 flex items-center justify-center text-white font-display font-bold text-[16px] flex-shrink-0" aria-hidden="true">
          {app.postAuthorName.charAt(0).toUpperCase()}
        </div>

        {/* Content - Middle */}
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="min-w-0">
                <p className="text-body-sm font-bold text-ink-50 truncate">{app.postAuthorName}</p>
                <p className="text-caption text-ink-400 flex items-center gap-1.5">
                  <Users className="h-3 w-3" />
                  {app.postAuthorBranch ?? 'N/A'} · {app.postAuthorYear ? `${app.postAuthorYear} Year` : 'N/A'}
                </p>
              </div>
            </div>

            {/* Status Badge - Right */}
            {statusBadge(app.status)}
          </div>

          {/* Event Tag */}
          {app.eventName && (
            <div className="mb-2 flex items-center gap-1.5 flex-wrap">
              {eventTag(app.eventName)}
            </div>
          )}

          {/* Post Title */}
          <p className="text-body-sm font-semibold text-ink-50 mb-1">{app.postTitle}</p>

          {/* Message */}
          {app.message && (
            <div className="mt-2 p-2 rounded-xl bg-er-900 border border-white/5">
              <p className="text-micro text-ink-500 mb-0.5">Your message:</p>
              <p className="text-body-sm text-ink-300 line-clamp-2">{app.message}</p>
            </div>
          )}
        </div>

        {/* Actions - Right */}
        <div className="flex flex-col items-end gap-1 flex-shrink-0 min-w-[140px]">
          <span className="text-caption text-ink-400 flex items-center gap-1 whitespace-nowrap">
            <Clock className="h-3 w-3" /> Applied {app.createdAt ? new Date(app.createdAt).toLocaleDateString() : 'recently'}
          </span>
          <div className="flex items-center gap-2 w-full">
            {canWithdraw && (
              <Button size="sm" variant="outline" onClick={onWithdraw} className="flex-1 whitespace-nowrap">
                <XCircle className="h-3 w-3 mr-1" /> Withdraw
              </Button>
            )}
            {isAccepted && onViewTeam && (
              <Button size="sm" variant="accent" onClick={onViewTeam} className="flex-1 whitespace-nowrap">
                <UserCheck className="h-3 w-3 mr-1" /> View Team
              </Button>
            )}
          </div>
        </div>
      </div>
    </article>
  )
}

function TeamMemberCard({ app }: { app: TeamApplication }) {
  const skillList = (app.studentSkills ?? '').split(',').map(s => s.trim()).filter(Boolean)

  return (
    <div className="flex items-center gap-3 p-3 rounded-xl bg-er-900 border border-white/5">
      <div className="h-10 w-10 rounded-full bg-gradient-to-br from-er-500 to-er-600 flex items-center justify-center text-white font-display font-bold text-body-sm flex-shrink-0" aria-hidden="true">
        {app.studentName.charAt(0).toUpperCase()}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-body-sm font-bold text-ink-50 truncate">{app.studentName}</p>
        <p className="text-caption text-ink-400 flex items-center gap-1.5">
          <Users className="h-3 w-3" />
          {app.studentBranch ?? 'N/A'} · {app.studentYear ? `${app.studentYear} Year` : 'N/A'}
        </p>
        {skillList.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-1">
            {skillList.slice(0, 3).map(s => (
              <span key={s} className="rounded-full bg-er-800 border border-white/10 px-2 py-0.5 text-micro text-er-300">
                {s}
              </span>
            ))}
            {skillList.length > 3 && <span className="text-micro text-ink-400">+{skillList.length - 3}</span>}
          </div>
        )}
      </div>
      {statusBadge(app.status)}
    </div>
  )
}

function ApplicationManagementModal({ post, applications, onClose, onAccept, onReject, isLoading }: {
  post: TeamRequestPost
  applications: TeamApplication[]
  onClose: () => void
  onAccept: (applicationId: number) => void
  onReject: (applicationId: number) => void
  isLoading: boolean
}) {
  const pendingApps = applications.filter(a => a.status === 'APPLIED')
  const acceptedApps = applications.filter(a => a.status === 'ACCEPTED')
  const rejectedApps = applications.filter(a => a.status === 'REJECTED')

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/60 backdrop-blur-[2px] animate-fade-in" aria-hidden="true" />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="apps-modal-title"
        onClick={e => e.stopPropagation()}
        className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-white/10 bg-er-800 shadow-elevated p-5 sm:p-6 animate-scale-in"
      >
        <div className="flex items-center justify-between mb-4">
          <p id="apps-modal-title" className="font-display font-semibold text-[17px] text-ink-50 tracking-tight">Applications for: {post.requirement.slice(0, 50)}...</p>
          <Button variant="ghost" size="sm" onClick={onClose} disabled={isLoading}>
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="space-y-6">
          {/* Pending Applications */}
          {pendingApps.length > 0 && (
            <section>
              <h4 className="font-semibold text-ink-50 mb-3 flex items-center gap-2">
                <Clock className="h-4 w-4 text-sky-300" /> Pending ({pendingApps.length})
              </h4>
              <div className="space-y-2">
                {pendingApps.map(app => (
                  <div key={app.id} className="flex items-center justify-between gap-3 p-3 rounded-xl bg-er-900 border border-white/5">
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <div className="h-10 w-10 rounded-full bg-gradient-to-br from-er-500 to-er-600 flex items-center justify-center text-white font-display font-bold text-body-sm flex-shrink-0">
                        {app.studentName.charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="text-body-sm font-bold text-ink-50 truncate">{app.studentName}</p>
                        <p className="text-caption text-ink-400 flex items-center gap-1.5">
                          <Users className="h-3 w-3" />
                          {app.studentBranch ?? 'N/A'} · {app.studentYear ? `${app.studentYear} Year` : 'N/A'}
                        </p>
                        {app.message && (
                          <p className="text-micro text-ink-300 mt-1 line-clamp-2">{app.message}</p>
                        )}
                      </div>
                    </div>
                    <div className="flex gap-2 flex-shrink-0">
                      <Button size="sm" variant="accent" onClick={() => onAccept(app.id)} disabled={isLoading} loading={isLoading}>
                        <CheckCircle className="h-3 w-3 mr-1" /> Accept
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => onReject(app.id)} disabled={isLoading} loading={isLoading}>
                        <XCircle className="h-3 w-3 mr-1" /> Reject
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Accepted Applications */}
          {acceptedApps.length > 0 && (
            <section>
              <h4 className="font-semibold text-ink-50 mb-3 flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-emerald-300" /> Accepted ({acceptedApps.length})
              </h4>
              <div className="space-y-2">
                {acceptedApps.map(app => (
                  <TeamMemberCard key={app.id} app={app} />
                ))}
              </div>
            </section>
          )}

          {/* Rejected Applications */}
          {rejectedApps.length > 0 && (
            <section>
              <h4 className="font-semibold text-ink-50 mb-3 flex items-center gap-2">
                <XCircle className="h-4 w-4 text-red-300" /> Rejected ({rejectedApps.length})
              </h4>
              <div className="space-y-2">
                {rejectedApps.map(app => (
                  <TeamMemberCard key={app.id} app={app} />
                ))}
              </div>
            </section>
          )}

          {applications.length === 0 && (
            <div className="text-center py-8 text-ink-400">
              <FolderOpen className="h-12 w-12 mx-auto mb-3 text-ink-500" />
              <p>No applications yet</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function CreateRequestModal({ onClose, onSubmit }: {
  onClose: () => void
  onSubmit: (data: CreateTeamRequestBody) => void
}) {
  const [eventName, setEventName] = useState('')
  const [requirement, setRequirement] = useState('')
  const [skills, setSkills] = useState('')
  const [teamSize, setTeamSize] = useState(4)
  const [errors, setErrors] = useState<Record<string, string>>({})

  const validate = () => {
    const errs: Record<string, string> = {}
    if (!eventName.trim()) errs.eventName = 'Event name is required'
    if (!requirement.trim()) errs.requirement = 'Requirement is required'
    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (validate()) {
      onSubmit({
        eventName: eventName.trim(),
        requirement: requirement.trim(),
        skills: skills.trim() || undefined,
        teamSize,
      })
    }
  }

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/60 backdrop-blur-[2px] animate-fade-in" aria-hidden="true" />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-modal-title"
        onClick={e => e.stopPropagation()}
        className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-white/10 bg-er-800 shadow-elevated p-5 sm:p-6 animate-scale-in"
      >
        <div className="flex items-center justify-between mb-4">
          <p id="create-modal-title" className="font-display font-semibold text-[17px] text-ink-50 tracking-tight">Create Team Request</p>
          <Button variant="ghost" size="sm" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-2">
            <label className="text-micro font-semibold text-ink-400 uppercase tracking-wide">Event Name</label>
            <Input
              value={eventName}
              onChange={e => setEventName(e.target.value)}
              placeholder="e.g. AutoHack 2026, Smart Campus Challenge"
              error={errors.eventName}
            />
          </div>

          <div className="space-y-2">
            <label className="text-micro font-semibold text-ink-400 uppercase tracking-wide">Requirements</label>
            <textarea
              rows={4}
              value={requirement}
              onChange={e => setRequirement(e.target.value)}
              placeholder="Describe who you are looking for, what you're building, what skills you need..."
              className="w-full rounded-xl border border-white/10 bg-er-900 px-4 py-3 text-body-sm resize-none focus:outline-none focus:ring-2 focus:ring-er-500"
            />
            {errors.requirement && <p className="text-caption text-red-400">{errors.requirement}</p>}
          </div>

          <div className="space-y-2">
            <label className="text-micro font-semibold text-ink-400 uppercase tracking-wide">Required Skills (comma separated)</label>
            <Input
              value={skills}
              onChange={e => setSkills(e.target.value)}
              placeholder="React, Tailwind, Figma, Python"
            />
          </div>

          <div className="space-y-2">
            <label className="text-micro font-semibold text-ink-400 uppercase tracking-wide">Team Size (including you)</label>
            <select
              value={teamSize}
              onChange={e => setTeamSize(Number(e.target.value))}
              className="w-full rounded-xl border border-white/10 bg-er-900 px-4 py-2.5 text-body-sm focus:outline-none focus:ring-2 focus:ring-er-500"
            >
              {[2, 3, 4, 5, 6].map(n => <option key={n} value={n}>{n}</option>)}
            </select>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-white/10">
            <Button variant="ghost" size="sm" type="button" onClick={onClose}>Cancel</Button>
            <Button variant="accent" size="sm" type="submit">
              <Plus className="h-4 w-4 mr-2" /> Post to Campus
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}

function ApplyModal({ post, onClose, onSubmit, isLoading, message, onMessageChange }: {
  post: TeamRequestPost
  onClose: () => void
  onSubmit: () => void
  isLoading: boolean
  message: string
  onMessageChange: (message: string) => void
}) {
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/60 backdrop-blur-[2px] animate-fade-in" aria-hidden="true" />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="apply-modal-title"
        onClick={e => e.stopPropagation()}
        className="relative w-full max-w-md rounded-2xl border border-white/10 bg-er-800 shadow-elevated p-5 sm:p-6 animate-scale-in"
      >
        <div className="flex items-center justify-between mb-4">
          <p id="apply-modal-title" className="font-display font-semibold text-[17px] text-ink-50 tracking-tight">Apply to Team</p>
          <Button variant="ghost" size="sm" onClick={onClose} disabled={isLoading}>
            <X className="h-4 w-4" />
          </Button>
        </div>

        <form onSubmit={e => { e.preventDefault(); onSubmit() }} className="space-y-5">
          <div className="space-y-1.5">
            <p className="text-body-sm text-ink-400">Applying to <span className="font-semibold text-ink-50">{post.studentName}</span>'s team</p>
            {post.eventName && (
              <p className="text-caption text-er-400 flex items-center gap-1">
                <Mail className="h-3 w-3" /> for <span className="font-medium">{post.eventName}</span>
              </p>
            )}
          </div>

          <div className="space-y-2">
            <label className="text-micro font-semibold text-ink-400 uppercase tracking-wide">Message (optional)</label>
            <textarea
              rows={4}
              value={message}
              onChange={e => onMessageChange(e.target.value)}
              placeholder="Introduce yourself, mention relevant experience, why you'd be a good fit..."
              className="w-full rounded-xl border border-white/10 bg-er-900 px-4 py-3 text-body-sm resize-none focus:outline-none focus:ring-2 focus:ring-er-500"
              disabled={isLoading}
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-white/10">
            <Button variant="ghost" size="sm" type="button" onClick={onClose} disabled={isLoading}>Cancel</Button>
            <Button variant="accent" size="sm" type="submit" loading={isLoading} disabled={isLoading}>
              <Send className="h-4 w-4 mr-2" /> Submit Application
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ============ Main Page ============

export default function TeamRequestsPage() {
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [showCreate, setShowCreate] = useState(false)
  const [activeTab, setActiveTab] = useState<Tab>('open')
  const [appsModalOpen, setAppsModalOpen] = useState<{ post: TeamRequestPost; applications: TeamApplication[] } | null>(null)

  // Queries
  const { data: posts = [], isLoading, error, refetch } = useQuery({
    queryKey: ['team-requests', search],
    queryFn: () => api.get<TeamRequestPost[]>(`/team-requests${search ? `?search=${encodeURIComponent(search)}` : ''}`),
    staleTime: 30_000,
  })

  const { data: myApplications = [], isLoading: myAppsLoading } = useQuery({
    queryKey: ['team-requests', 'my-applications'],
    queryFn: () => api.get<MyApplication[]>('/team-requests/applications/mine'),
    staleTime: 30_000,
  })

  const { data: myPosts = [], isLoading: myPostsLoading } = useQuery({
    queryKey: ['team-requests', 'mine'],
    queryFn: () => api.get<TeamRequestPost[]>('/team-requests/mine'),
    staleTime: 30_000,
  })

  // Mutations
  const createMutation = useMutation({
    mutationFn: (body: CreateTeamRequestBody) => api.post<TeamRequestPost>('/team-requests', body),
    onSuccess: () => {
      setShowCreate(false)
      queryClient.invalidateQueries({ queryKey: ['team-requests'] })
    },
  })

  const applyMutation = useMutation({
    mutationFn: ({ postId, message }: { postId: number; message?: string }) =>
      api.post<{ applicationId: number; status: string; message: string }>(`/team-requests/${postId}/apply`, { message }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['team-requests'] })
    },
  })

  const withdrawMutation = useMutation({
    mutationFn: (applicationId: number) => api.post(`/team-requests/applications/${applicationId}/withdraw`, {}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['team-requests', 'my-applications'] })
      queryClient.invalidateQueries({ queryKey: ['team-requests'] })
    },
  })

  const acceptMutation = useMutation({
    mutationFn: (applicationId: number) => api.post(`/team-requests/applications/${applicationId}/status`, { status: 'ACCEPTED' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['team-requests'] })
      queryClient.invalidateQueries({ queryKey: ['team-requests', 'my-applications'] })
      queryClient.invalidateQueries({ queryKey: ['team-requests', 'mine'] })
    },
  })

  const rejectMutation = useMutation({
    mutationFn: (applicationId: number) => api.post(`/team-requests/applications/${applicationId}/status`, { status: 'REJECTED' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['team-requests'] })
      queryClient.invalidateQueries({ queryKey: ['team-requests', 'my-applications'] })
      queryClient.invalidateQueries({ queryKey: ['team-requests', 'mine'] })
    },
  })

  // Fetch applications for a post when opening modal
  const fetchApplications = async (postId: number) => {
    const apps = await api.get<TeamApplication[]>(`/team-requests/${postId}/applications`)
    return apps
  }

  // State
  const [applyModalOpen, setApplyModalOpen] = useState<{ post: TeamRequestPost; open: boolean }>({ post: null as any, open: false })
  const [applyMessage, setApplyMessage] = useState('')

  const filteredPosts = posts.filter(p => p.status === 'OPEN')
  const myTeams = myApplications.filter(app => app.status === 'ACCEPTED')

  // Handlers
  const handleApply = (post: TeamRequestPost) => {
    setApplyMessage('')
    setApplyModalOpen({ post, open: true })
  }

  const handleApplySubmit = () => {
    if (!applyModalOpen.post) return
    applyMutation.mutate({
      postId: applyModalOpen.post.id,
      message: applyMessage.trim() || undefined
    })
    setApplyModalOpen({ post: null as any, open: false })
    setApplyMessage('')
  }

  const handleViewApplications = async (post: TeamRequestPost) => {
    const apps = await fetchApplications(post.id)
    setAppsModalOpen({ post, applications: apps })
  }

  const handleAccept = (applicationId: number) => {
    acceptMutation.mutate(applicationId)
  }

  const handleReject = (applicationId: number) => {
    rejectMutation.mutate(applicationId)
  }

  const handleWithdraw = (applicationId: number) => {
    withdrawMutation.mutate(applicationId)
  }

  const tabs: { id: Tab; label: string; icon: React.ReactNode; count?: number }[] = [
    { id: 'open', label: 'Open Requests', icon: <Users className="h-4 w-4" />, count: filteredPosts.length },
    { id: 'my-applications', label: 'My Applications', icon: <FileText className="h-4 w-4" />, count: myApplications.length },
    { id: 'my-teams', label: 'My Teams', icon: <UserCheck className="h-4 w-4" />, count: myTeams.length },
    { id: 'my-posts', label: 'My Posts', icon: <FolderOpen className="h-4 w-4" />, count: myPosts.length },
  ]

  return (
    <PageContainer width="reading">
      <PageHeader
        title="Team Requests"
        sub="Find a team or post your requirements for upcoming events"
      />

      {/* Tab Navigation */}
      <div className="mb-6 border-b border-white/10">
        <nav className="flex gap-1 overflow-x-auto pb-1" aria-label="Team request tabs">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                'flex items-center gap-2 px-4 py-2.5 rounded-xl text-body-sm font-medium whitespace-nowrap transition-all duration-150',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-er-500',
                activeTab === tab.id
                  ? 'bg-gradient-to-br from-er-500 to-er-600 text-white shadow-card'
                  : 'bg-er-800 border border-white/10 text-ink-400 hover:text-ink-100 hover:border-white/20'
              )}
              aria-selected={activeTab === tab.id}
              role="tab"
            >
              {tab.icon}
              {tab.label}
              {tab.count !== undefined && tab.count > 0 && (
                <span className={cn(
                  'px-2 py-0.5 rounded-full text-micro font-semibold',
                  activeTab === tab.id ? 'bg-white/20 text-white' : 'bg-er-900 text-er-300'
                )}>
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </nav>
      </div>

      {showCreate && (
        <CreateRequestModal
          onClose={() => setShowCreate(false)}
          onSubmit={data => createMutation.mutate(data)}
        />
      )}

      {applyModalOpen.open && applyModalOpen.post && (
        <ApplyModal
          post={applyModalOpen.post}
          onClose={() => setApplyModalOpen({ post: null as any, open: false })}
          onSubmit={handleApplySubmit}
          isLoading={applyMutation.isPending}
          message={applyMessage}
          onMessageChange={setApplyMessage}
        />
      )}

      {appsModalOpen && (
        <ApplicationManagementModal
          post={appsModalOpen.post}
          applications={appsModalOpen.applications}
          onClose={() => setAppsModalOpen(null)}
          onAccept={handleAccept}
          onReject={handleReject}
          isLoading={acceptMutation.isPending || rejectMutation.isPending}
        />
      )}

      {/* Error toasts */}
      {createMutation.isError && (
        <div className="mb-6 p-4 rounded-xl border border-red-500/25 bg-red-500/10" role="alert">
          <p className="text-body-sm text-red-200 flex items-center gap-2">
            <AlertTriangle className="h-4 w-4" />
            {(createMutation.error as Error).message}
          </p>
        </div>
      )}
      {applyMutation.isError && (
        <div className="mb-6 p-4 rounded-xl border border-red-500/25 bg-red-500/10" role="alert">
          <p className="text-body-sm text-red-200 flex items-center gap-2">
            <AlertTriangle className="h-4 w-4" />
            {(applyMutation.error as Error).message}
          </p>
        </div>
      )}
      {withdrawMutation.isError && (
        <div className="mb-6 p-4 rounded-xl border border-red-500/25 bg-red-500/10" role="alert">
          <p className="text-body-sm text-red-200 flex items-center gap-2">
            <AlertTriangle className="h-4 w-4" />
            {(withdrawMutation.error as Error).message}
          </p>
        </div>
      )}
      {acceptMutation.isError && (
        <div className="mb-6 p-4 rounded-xl border border-red-500/25 bg-red-500/10" role="alert">
          <p className="text-body-sm text-red-200 flex items-center gap-2">
            <AlertTriangle className="h-4 w-4" />
            {(acceptMutation.error as Error).message}
          </p>
        </div>
      )}
      {rejectMutation.isError && (
        <div className="mb-6 p-4 rounded-xl border border-red-500/25 bg-red-500/10" role="alert">
          <p className="text-body-sm text-red-200 flex items-center gap-2">
            <AlertTriangle className="h-4 w-4" />
            {(rejectMutation.error as Error).message}
          </p>
        </div>
      )}

      {/* Tab Content */}
      {activeTab === 'open' && (
        <>
          <div className="flex items-center justify-between mb-8 flex-wrap gap-4">
            <div className="relative flex-1 min-w-[250px] max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-400" />
              <input
                type="text"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search by skill, event, or requirement..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-white/10 bg-er-900 text-body-sm focus:outline-none focus:ring-2 focus:ring-er-500"
              />
            </div>
            <Button variant="accent" size="md" onClick={() => setShowCreate(true)}>
              <Plus className="h-4 w-4 mr-2" /> Post Request
            </Button>
          </div>

          {isLoading ? (
            <div className="space-y-3">
              <SkeletonCard /><SkeletonCard /><SkeletonCard />
              <SkeletonCard /><SkeletonCard /><SkeletonCard />
            </div>
          ) : error ? (
            <ErrorState message={(error as Error).message} onRetry={() => refetch()} />
          ) : filteredPosts.length === 0 ? (
            <EmptyState
              icon={Users}
              title={search ? 'No matching requests' : 'No team requests yet'}
              hint={search ? 'Try different keywords or post your own request.' : 'Be the first to post a team request for an upcoming hackathon!'}
            />
          ) : (
            <div className="space-y-3 stagger">
              {filteredPosts.map((post) => (
                <HorizontalRequestCard
                  key={post.id}
                  post={post}
                  onApply={() => handleApply(post)}
                />
              ))}
            </div>
          )}
        </>
      )}

      {activeTab === 'my-applications' && (
        <div className="space-y-3 stagger">
          {myAppsLoading ? (
            <div className="space-y-3"><SkeletonCard /><SkeletonCard /><SkeletonCard /></div>
          ) : myApplications.length === 0 ? (
            <EmptyState
              icon={FileText}
              title="No applications yet"
              hint="Apply to open team requests to see them here."
            />
          ) : (
            <>
              {myApplications.map((app) => (
                <HorizontalMyApplicationCard
                  key={app.id}
                  app={app}
                  onWithdraw={() => handleWithdraw(app.id)}
                  onViewTeam={() => {}}
                />
              ))}
            </>
          )}
        </div>
      )}

      {activeTab === 'my-teams' && (
        <div className="space-y-3 stagger">
          {myAppsLoading ? (
            <div className="space-y-3"><SkeletonCard /><SkeletonCard /><SkeletonCard /></div>
          ) : myTeams.length === 0 ? (
            <EmptyState
              icon={UserCheck}
              title="No teams yet"
              hint="When your applications are accepted, your teams will appear here."
            />
          ) : (
            <>
              {myTeams.map((app) => (
                <article
                  key={app.id}
                  className="rounded-2xl border border-white/10 bg-er-800 shadow-card hover:border-white/15 hover:border-er-500/20 transition-all duration-200 p-4"
                >
                  <div className="flex items-start gap-4">
                    <div className="h-12 w-12 rounded-full bg-gradient-to-br from-emerald-500 to-emerald-600 flex items-center justify-center text-white font-display font-bold text-[16px] flex-shrink-0" aria-hidden="true">
                      <UserCheck className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-3 mb-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="min-w-0">
                            <p className="text-body-sm font-bold text-ink-50 truncate">{app.postTitle}</p>
                            <p className="text-caption text-ink-400 flex items-center gap-1.5">
                              <Users className="h-3 w-3" />
                              {app.postAuthorName} · {app.eventName ?? 'No event'}
                            </p>
                          </div>
                        </div>
                        {statusBadge(app.status)}
                      </div>

                      {app.eventName && (
                        <div className="mb-3 flex items-center gap-1.5 flex-wrap">
                          {eventTag(app.eventName)}
                        </div>
                      )}

                      <p className="text-body-sm text-ink-300 mb-3">{app.postAuthorName}'s team</p>

                      <div className="flex items-center gap-2 pt-3 border-t border-white/10">
                        <span className="text-caption text-emerald-300 flex items-center gap-1">
                          <CheckCircle className="h-3 w-3" /> Accepted on {app.createdAt ? new Date(app.createdAt).toLocaleDateString() : 'recently'}
                        </span>
                      </div>

                      {/* Team Code - Show if available from the post */}
                      {app.teamCode && (
                        <div className="mt-3 p-3 rounded-xl bg-emerald-500/12 border border-emerald-500/25">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <Users className="h-4 w-4 text-emerald-300" />
                              <span className="text-body-sm font-medium text-emerald-300">Team Code</span>
                            </div>
                            <code className="font-mono text-body-sm font-bold text-emerald-200 bg-emerald-500/20 px-2 py-1 rounded">{app.teamCode}</code>
                          </div>
                          <p className="text-caption text-emerald-300/80 mt-1">Share this code with teammates to join via Events page</p>
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </>
          )}
        </div>
      )}

      {activeTab === 'my-posts' && (
        <div>
          <div className="flex items-center justify-between mb-6">
            <h3 className="font-display font-semibold text-[18px] text-ink-50">Your Team Requests</h3>
            <Button variant="accent" size="md" onClick={() => setShowCreate(true)}>
              <Plus className="h-4 w-4 mr-2" /> New Post
            </Button>
          </div>

          {myPostsLoading ? (
            <div className="space-y-3">
              <SkeletonCard /><SkeletonCard /><SkeletonCard />
              <SkeletonCard /><SkeletonCard /><SkeletonCard />
            </div>
          ) : myPosts.length === 0 ? (
            <EmptyState
              icon={FolderOpen}
              title="No posts yet"
              hint="Create your first team request to find teammates."
            />
          ) : (
            <div className="space-y-3 stagger">
              {myPosts.map((post) => (
                <HorizontalMyPostCard
                  key={post.id}
                  post={post}
                  onViewApplications={() => handleViewApplications(post)}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </PageContainer>
  )
}