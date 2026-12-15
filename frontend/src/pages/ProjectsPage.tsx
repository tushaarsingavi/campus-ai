import { useState, useCallback } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../api/client'
import { PageContainer } from '../components/ui/PageContainer'
import { PageHeader, EmptyState, ErrorState, SkeletonCard } from '../components/ui/PageState'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { Badge } from '../components/ui/Badge'
import { TabRow } from '../components/ui/TabRow'
import { FolderKanban, Plus, X, Cpu, Globe, Leaf, Palette, Cog, FlaskConical, Search, Users, Clock, Archive, Mail } from 'lucide-react'
import { cn } from '../utils/cn'
import DiscoverTab from './DiscoverTab'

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

interface InviteDto {
  id: number
  projectId: number
  projectName: string
  inviterId: number
  inviterName: string
  inviteeId: number
  inviteeName: string
  status: string
  createdAt: string
}

interface StudentDto {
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
  if (s === 'ACTIVE') return <Badge variant="success" size="sm">Active</Badge>
  if (s === 'ENDED' || s === 'COMPLETED') return <Badge variant="outline" size="sm">{s}</Badge>
  return <Badge variant="info" size="sm">{s}</Badge>
}

function SkillChip({ skill }: { skill: string }) {
  return <span className="rounded-full bg-er-900 border border-white/10 px-2.5 py-0.5 text-micro font-medium text-er-300">{skill}</span>
}

export default function ProjectsPage() {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState<'mine' | 'discover' | 'invitations' | 'completed'>('mine')
  const [showCreate, setShowCreate] = useState(false)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [domain, setDomain] = useState('AI')
  const [skills, setSkills] = useState('')

  // Fetch data based on active tab
  const { data: myProjects = [], isLoading: myLoading, error: myError, refetch: refetchMine } = useQuery({
    queryKey: ['my-projects'],
    queryFn: () => api.get<ProjectDto[]>('/projects/mine'),
    enabled: activeTab === 'mine',
  })

  const { data: completedProjects = [], isLoading: completedLoading, error: completedError, refetch: refetchCompleted } = useQuery({
    queryKey: ['completed-projects'],
    queryFn: () => api.get<ProjectDto[]>('/projects/completed'),
    enabled: activeTab === 'completed',
  })

  const { data: myInvites = [], isLoading: invitesLoading, error: invitesError, refetch: refetchInvites } = useQuery({
    queryKey: ['project-invites', 'my'],
    queryFn: () => api.get<InviteDto[]>('/project-invites/my'),
    enabled: activeTab === 'invitations',
  })

  // Discover projects - for now, we'll show a searchable list of students to invite
  // In a full implementation, this would be a separate endpoint for discoverable projects
  const [discoverQuery, setDiscoverQuery] = useState('')
  const [discoverResults, setDiscoverResults] = useState<StudentDto[]>([])
  const [invitePending, setInvitePending] = useState<number | null>(null)

  const searchMutation = useMutation({
    mutationFn: (q: string) => api.get<StudentDto[]>(`/projects/search-students?q=${encodeURIComponent(q)}`),
    onSuccess: (data) => setDiscoverResults(data),
  })

  const inviteMutation = useMutation({
    mutationFn: ({ projectId, inviteeId }: { projectId: number; inviteeId: number }) =>
      api.post(`/projects/${projectId}/invite`, { inviteeId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project-invites', 'my'] })
      queryClient.invalidateQueries({ queryKey: ['my-projects'] })
      setInvitePending(null)
      setDiscoverResults([])
      setDiscoverQuery('')
    },
  })

  const handleInvite = (studentId: number) => {
    const project = myProjects[0] // Use first project for now; ideally show a project picker
    if (!project) return
    setInvitePending(studentId)
    inviteMutation.mutate({ projectId: project.id, inviteeId: studentId })
  }

  const handleSearch = useCallback((q: string) => {
    setDiscoverQuery(q)
    if (q.trim().length >= 2) {
      searchMutation.mutate(q)
    } else {
      setDiscoverResults([])
    }
  }, [searchMutation])

  const createMutation = useMutation({
    mutationFn: (body: Record<string, string>) => api.post<ProjectDto>('/projects', body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-projects'] })
      setName(''); setDescription(''); setDomain('AI'); setSkills(''); setShowCreate(false)
    },
  })

  const respondInviteMutation = useMutation({
    mutationFn: ({ inviteId, action }: { inviteId: number; action: 'ACCEPT' | 'REJECT' }) =>
      api.post(`/project-invites/${inviteId}/respond`, { action }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project-invites', 'my'] })
      queryClient.invalidateQueries({ queryKey: ['my-projects'] })
    },
  })

  const allProjects = activeTab === 'mine' ? myProjects : activeTab === 'completed' ? completedProjects : []
  const loading = activeTab === 'mine' ? myLoading : activeTab === 'completed' ? completedLoading : invitesLoading
  const error = activeTab === 'mine' ? myError : activeTab === 'completed' ? completedError : invitesError
  const activeCount = myProjects.filter(p => p.status === 'ACTIVE').length
  const pendingInvites = myInvites.filter(i => i.status === 'PENDING').length

  const tabs = [
    { id: 'mine' as const, label: 'My Projects', count: myProjects.length, icon: <FolderKanban className="h-4 w-4" /> },
    { id: 'discover' as const, label: 'Discover', icon: <Search className="h-4 w-4" /> },
    { id: 'invitations' as const, label: 'Invitations', count: pendingInvites, icon: <Mail className="h-4 w-4" /> },
    { id: 'completed' as const, label: 'Completed', count: completedProjects.length, icon: <Archive className="h-4 w-4" /> },
  ]

  return (
    <PageContainer width="standard">
      <PageHeader
        title="Projects"
        sub={activeTab === 'mine' && myProjects.length > 0
          ? `${activeCount} active · ${myProjects.length} total`
          : activeTab === 'completed' && completedProjects.length > 0
            ? `${completedProjects.length} completed project${completedProjects.length === 1 ? '' : 's'}`
            : activeTab === 'invitations'
              ? `${pendingInvites} pending invitation${pendingInvites === 1 ? '' : 's'}`
              : 'Build together, ship together'}
        actions={
          <Button size="sm" variant="accent" onClick={() => setShowCreate(!showCreate)} aria-expanded={showCreate}>
            {showCreate ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            New project
          </Button>
        }
      />

      <TabRow
        tabs={tabs}
        value={activeTab}
        onChange={setActiveTab}
      />

      {showCreate && (
        <div className="rounded-2xl border border-white/10 bg-er-800 shadow-elevated p-5 sm:p-6 mb-6 animate-slide-down">
          <p className="font-display font-semibold text-[17px] text-ink-50">Start a project</p>
          <p className="text-body-sm text-ink-400 mt-0.5">Names are unique across campus — pick one that sticks</p>
          <div className="grid gap-3 sm:grid-cols-2 mt-4">
            <Input label="Name" value={name} onChange={e => setName(e.target.value)} placeholder="Campus AI" />
            <div className="w-full">
              <label htmlFor="proj-domain" className="block text-body-sm font-medium text-ink-200 mb-1.5">Domain</label>
              <select
                id="proj-domain"
                value={domain}
                onChange={e => setDomain(e.target.value)}
                className="w-full rounded-lg border border-white/12 bg-er-900 px-3 py-2 text-body focus:outline-none focus:ring-2 focus:ring-er-500 transition-colors"
              >
                <option value="AI">AI / Machine Learning</option>
                <option value="Web">Web Development</option>
                <option value="Mobile">Mobile App</option>
                <option value="Design">UI/UX Design</option>
                <option value="IoT">IoT / Hardware</option>
                <option value="Green">Environment / Green Tech</option>
                <option value="Research">Research / Academic</option>
              </select>
            </div>
            <Input label="Skills needed" value={skills} onChange={e => setSkills(e.target.value)} placeholder="Java, React" helperText="Separate skills with commas" />
            <div>
              <label htmlFor="proj-desc" className="block text-body-sm font-medium text-ink-200 mb-1.5">What are you building?</label>
              <textarea
                id="proj-desc"
                value={description}
                onChange={e => setDescription(e.target.value)}
                rows={2}
                placeholder="One sharp paragraph — goal, stack, who you need…"
                className="w-full rounded-xl border border-white/12 px-3 py-2 text-body-sm focus:outline-none focus:ring-2 focus:ring-er-500 resize-none"
              />
            </div>
          </div>
          {createMutation.isError && (
            <p className="text-body-sm text-red-300 mt-3" role="alert">{(createMutation.error as Error).message}</p>
          )}
          <div className="flex gap-2 mt-4">
            <Button size="sm" variant="accent" disabled={!name.trim() || createMutation.isPending} loading={createMutation.isPending}
              onClick={() => createMutation.mutate({ name: name.trim(), description: description.trim(), domain: domain.trim(), requiredSkills: skills.trim() })}>
              Create project
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setShowCreate(false)}>Cancel</Button>
          </div>
        </div>
      )}

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2"><SkeletonCard /><SkeletonCard /><SkeletonCard /><SkeletonCard /></div>
      ) : error ? (
        <ErrorState message={(error as Error).message} onRetry={() => activeTab === 'mine' ? refetchMine() : activeTab === 'completed' ? refetchCompleted() : refetchInvites()} />
      ) : activeTab === 'mine' && allProjects.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="No active projects"
          hint="Create your first project above — teammates, skills, and momentum start here."
        />
      ) : activeTab === 'completed' && allProjects.length === 0 ? (
        <EmptyState
          icon={Archive}
          title="No completed projects"
          hint="Projects you've completed will appear here for reference."
        />
      ) : activeTab === 'invitations' && myInvites.length === 0 ? (
        <EmptyState
          icon={Mail}
          title="No invitations"
          hint="When someone invites you to a project, it'll show up here."
        />
      ) : activeTab === 'discover' ? (
        <DiscoverTab
          query={discoverQuery}
          setQuery={handleSearch}
          results={discoverResults}
          searchMutation={searchMutation}
          myProjects={myProjects}
          myInvites={myInvites}
          invitePending={invitePending}
          navigate={navigate}
          handleInvite={handleInvite}
        />
      ) : activeTab === 'invitations' ? (
        <div className="grid gap-4 sm:grid-cols-2 stagger">
          {myInvites.map((inv, i) => (
            <article
              key={inv.id}
              style={{ ['--stagger' as string]: i }}
              className="group rounded-2xl border border-white/10 bg-er-800 shadow-card hover:shadow-card-hover hover:-translate-y-[2px] transition-all duration-200 overflow-hidden"
            >
              <div className="p-5">
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <p className="font-display font-semibold text-[16px] text-ink-50 tracking-tight">{inv.projectName}</p>
                      <Badge variant={inv.status === 'PENDING' ? 'accent' : inv.status === 'ACCEPTED' ? 'success' : 'outline'} size="sm">{inv.status}</Badge>
                    </div>
                    <p className="text-caption text-ink-400">Invited by {inv.inviterName} · {new Date(inv.createdAt).toLocaleDateString()}</p>
                  </div>
                </div>

                {inv.status === 'PENDING' && (
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="accent"
                      onClick={() => respondInviteMutation.mutate({ inviteId: inv.id, action: 'ACCEPT' })}
                      disabled={respondInviteMutation.isPending}
                      loading={respondInviteMutation.isPending}
                    >
                      <Users className="h-3.5 w-3.5 mr-1.5" /> Accept
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => respondInviteMutation.mutate({ inviteId: inv.id, action: 'REJECT' })}
                      disabled={respondInviteMutation.isPending}
                      loading={respondInviteMutation.isPending}
                    >
                      <X className="h-3.5 w-3.5 mr-1.5" /> Reject
                    </Button>
                  </div>
                )}

                {inv.status === 'ACCEPTED' && (
                  <div className="mt-3 pt-3 border-t border-white/10">
                    <Link to={`/projects/${inv.projectId}`} className="inline-flex items-center gap-1.5 text-body-sm font-semibold text-er-300 hover:text-er-200">
                      View Project <Clock className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                )}

                {inv.status === 'REJECTED' && (
                  <p className="text-body-sm text-ink-400 mt-3">Invitation declined</p>
                )}
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 stagger">
          {allProjects.map((p, i) => {
            const { Icon, bar, chip } = domainStyle(p.domain)
            const skillList = (p.requiredSkills ?? '').split(',').map(s => s.trim()).filter(Boolean)
            const isEnded = p.status === 'ENDED' || p.status === 'COMPLETED'
            return (
              <article
                key={p.id}
                style={{ ['--stagger' as string]: Math.min(i, 8) }}
                className="group rounded-2xl border border-white/10 bg-er-800 shadow-card hover:shadow-card-hover hover:-translate-y-[2px] transition-all duration-200 overflow-hidden"
              >
                <div className={cn('h-1.5 bg-gradient-to-r', bar)} aria-hidden="true" />
                <div className="p-5">
                  <div className="flex items-start gap-3">
                    <span className={cn('flex h-11 w-11 items-center justify-center rounded-xl border flex-shrink-0', chip)} aria-hidden="true">
                      <Icon className="h-5 w-5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Link to={`/projects/${p.id}`} className="font-display font-semibold text-[16px] text-ink-50 tracking-tight hover:text-er-300">
                          {p.name}
                        </Link>
                        {statusBadge(p.status)}
                      </div>
                      <p className="text-caption text-ink-400 mt-0.5">{p.domain} · by {p.ownerName}</p>
                    </div>
                  </div>
                  {p.description && <p className="text-body-sm text-ink-300 mt-3 leading-relaxed line-clamp-2">{p.description}</p>}
                  {skillList.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-3">
                      {skillList.slice(0, 5).map(s => (
                        <SkillChip key={s} skill={s} />
                      ))}
                      {skillList.length > 5 && (
                        <span className="text-micro text-ink-400 px-1 py-0.5">+{skillList.length - 5}</span>
                      )}
                    </div>
                  )}
                  <div className="flex items-center justify-between mt-4 pt-3.5 border-t border-white/10">
                    <div className="flex items-center" aria-label={`${p.members.length} members`}>
                      {p.members.slice(0, 4).map(m => (
                        <span
                          key={m.studentId}
                          title={m.name}
                          className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-er-500 to-er-600 text-white text-micro font-bold ring-2 ring-white -ml-1.5 first:ml-0"
                          aria-hidden="true"
                        >
                          {m.name.charAt(0).toUpperCase()}
                        </span>
                      ))}
                      <span className="text-caption text-ink-400 ml-2 tabular-nums">
                        {p.members.length} member{p.members.length === 1 ? '' : 's'}
                      </span>
                    </div>
                    <Link
                      to={`/projects/${p.id}`}
                      className="inline-flex items-center gap-1 text-body-sm font-semibold text-ink-400 hover:text-er-300 transition-colors focus:outline-none focus:ring-2 focus:ring-er-500 rounded-lg px-2 py-1"
                    >
                      View
                    </Link>
                  </div>
                  {isEnded && p.endedAt && (
                    <div className="mt-3 pt-3 border-t border-white/10 flex items-center gap-2 text-caption text-ink-400">
                      <Clock className="h-3.5 w-3.5 flex-shrink-0" />
                      <span>
                        Ended {p.endedByName ? `by ${p.endedByName} ` : ''}on {new Date(p.endedAt).toLocaleDateString()}
                      </span>
                    </div>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      )}
    </PageContainer>
  )
}