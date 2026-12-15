import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { api } from '../api/client'
import { useSession } from '../utils/identity'
import { PageContainer } from '../components/ui/PageContainer'
import { PageHeader, SkeletonCard, ErrorState } from '../components/ui/PageState'
import { Badge } from '../components/ui/Badge'
import { Card } from '../components/ui/Card'
import { StatGrid, StatTile } from '../components/ui/Stat'
import {
  Users, CalendarDays, FolderKanban,
  Bell, Inbox, ArrowUpRight, Sparkles, Briefcase,
  Award, Network,
} from 'lucide-react'

// —————————— Types ——————————
interface FeedPost { id: number; authorName: string | null; content: string; likeCount: number; commentCount: number; createdAt: string | null }
interface CampusEvent { id: number; title: string; type: string; eventDate: string; location?: string }
interface Conversation { peerId: number; unreadCount: number }
interface Notification { id: number; readFlag: boolean }

// Dashboard types from backend
interface DashboardData {
  identity?: { name: string; branch: string; year: number; availability: string }
  projects?: { count: number; items: any[] }
  pendingInvites?: { count: number; items: any[] }
  sentRequests?: { count: number; items: any[] }
  events?: { count: number; items: any[] }
  connections?: { followers: number; following: number }
  reputation?: { reviewCount: number; averageRating: number | null }
  skillRecommendations?: { recommendations: any[] }
  unreadNotifications?: number
  unreadMessages?: number
  posts?: { count: number }
  bookmarks?: any
}

interface QuickAction {
  to: string
  icon: React.ComponentType<{ className?: string }>
  label: string
  hint: string
  tint: string
  badge?: 'inbox' | 'notif'
}

// —————————— Constants ——————————
const QUICK_ACTIONS: QuickAction[] = [
  { to: '/connect', icon: Network, label: 'Connect', hint: 'Network & Grow', tint: 'bg-gradient-to-br from-er-500 to-er-600 text-white' },
  { to: '/community', icon: Users, label: 'Community', hint: 'Join the wall', tint: 'bg-er-900 text-er-300 border border-white/10' },
  { to: '/projects', icon: FolderKanban, label: 'Projects', hint: 'Ship together', tint: 'bg-teal-500/12 text-teal-300 border border-teal-500/25' },
  { to: '/events', icon: CalendarDays, label: 'Events', hint: 'Show up', tint: 'bg-er-900 text-er-200 border border-er-500/25' },
  { to: '/team-requests', icon: Users, label: 'Team Requests', hint: 'Find teammates', tint: 'bg-sky-500/12 text-sky-300 border border-sky-500/25', badge: 'inbox' },
]

function greeting(): string {
  const h = new Date().getHours()
  if (h < 5) return 'Up late'
  if (h < 12) return 'Good morning'
  if (h < 17) return 'Good afternoon'
  return 'Good evening'
}

// —————————— Components ——————————
function UnreadBadge({ kind, account }: { kind: 'inbox' | 'notif'; account: string | null }) {
  const queryKey = kind === 'inbox' ? ['badge-inbox', account] : ['badge-notif', account]
  const queryFn = kind === 'inbox'
    ? () => api.get<{ unreadCount: number }>('/messages/unread-count')
    : () => api.get<{ unreadCount: number }>('/notifications/unread-count')

  const { data } = useQuery({
    queryKey,
    queryFn,
    enabled: !!account,
    refetchInterval: 60_000,
  })

  const count = data?.unreadCount ?? 0
  if (count === 0) return null

  return (
    <span className="ml-auto min-w-[20px] px-1.5 py-0.5 text-micro font-semibold text-white bg-er-500 rounded-full text-center tabular-nums">
      {count > 99 ? '99+' : count}
    </span>
  )
}

function IdentityStrip({ name, branch, year, availability, initial }: {
  name: string
  branch?: string
  year?: number
  availability?: string
  initial: string
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-er-800 shadow-card p-4 mb-5">
      <div className="flex items-center gap-4">
        <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-er-500 to-er-600 text-white font-display font-bold text-xl flex-shrink-0">
          {initial}
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-display font-bold text-[20px] tracking-tight text-ink-50 truncate">{name}</p>
          <div className="flex flex-wrap items-center gap-2 mt-1.5 text-body-sm text-ink-400">
            {branch && <span>{branch}</span>}
            {branch && year && <span aria-hidden="true">·</span>}
            {year && <span>Year {year}</span>}
            {(branch || year) && availability && <span aria-hidden="true">·</span>}
            {availability && (
              <Badge variant="info" size="sm" className="gap-1">
                <span className="relative h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
                {availability}
              </Badge>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

function StatCards({ data, loading }: { data: DashboardData | undefined; loading: boolean }) {
  const projectCount = data?.projects?.count ?? 0
  const inviteCount = data?.pendingInvites?.count ?? 0
  const rsvpCount = data?.events?.count ?? 0
  const reviewCount = data?.reputation?.reviewCount ?? 0
  const avgRating = data?.reputation?.averageRating

  if (loading) {
    return (
      <StatGrid>
        {[0, 1, 2, 3].map(i => <SkeletonCard key={i} />)}
      </StatGrid>
    )
  }

  return (
    <StatGrid className="mb-6">
      <StatTile icon={Briefcase} tint="brand" label="Active projects" value={projectCount} />
      <StatTile
        icon={Bell}
        tint="amber"
        label="Pending invites"
        value={inviteCount}
        hint={inviteCount ? 'Waiting on your reply' : 'Nothing pending'}
      />
      <StatTile icon={CalendarDays} tint="sky" label="Event RSVPs" value={rsvpCount} />
      <StatTile
        icon={Award}
        tint="teal"
        label="Peer reviews"
        value={reviewCount}
        hint={avgRating ? `${avgRating.toFixed(1)}★ average` : 'No rating yet'}
      />
    </StatGrid>
  )
}

function QuickActions({ account }: { account: string | null }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 mb-6" aria-label="Quick actions">
      {QUICK_ACTIONS.map(q => (
        <Link
          key={q.to}
          to={q.to}
          className="group rounded-2xl border border-white/10 bg-er-800 shadow-card hover:shadow-card-hover hover:-translate-y-[2px] transition-all duration-200 p-4 focus:outline-none focus:ring-2 focus:ring-er-500"
        >
          <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${q.tint}`} aria-hidden="true">
            <q.icon className="h-5 w-5" />
          </span>
          <span className="block font-semibold text-body-sm text-ink-50 mt-2.5">{q.label}</span>
          <span className="block text-caption text-ink-400 mt-0.5">{q.hint}</span>
          {q.badge && <UnreadBadge kind={q.badge} account={account} />}
        </Link>
      ))}
    </div>
  )
}

function UpcomingEventsSection({ events }: { events: CampusEvent[] | undefined }) {
  const eventList = (events ?? []).slice(0, 3)
  return (
    <section aria-label="Upcoming events" className="rounded-2xl border border-white/10 bg-er-800 shadow-card p-5">
      <div className="flex items-center justify-between mb-3.5">
        <p className="font-display font-semibold text-[16px] text-ink-50">Coming up</p>
        <Link to="/events" className="text-body-sm font-semibold text-er-300 hover:text-er-200 inline-flex items-center gap-0.5">
          All events <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>
      {eventList.length === 0 ? (
        <p className="text-body-sm text-ink-400 py-4 text-center">Nothing scheduled — check back soon.</p>
      ) : (
        <div className="space-y-2">
          {eventList.map(e => (
            <div key={e.id} className="flex items-center gap-3 rounded-xl bg-white/[0.04] border border-white/10 px-3.5 py-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-er-500 to-er-600 text-white flex-shrink-0" aria-hidden="true">
                <CalendarDays className="h-4 w-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-body-sm text-ink-50 truncate">{e.title}</p>
                <p className="text-caption text-ink-400 truncate">{e.eventDate}{e.location ? ` · ${e.location}` : ''}</p>
              </div>
              <Badge variant="info" size="sm">{e.type}</Badge>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}

function CommunityFeedSection({ feed }: { feed: FeedPost[] | undefined }) {
  const postList = feed ?? []
  return (
    <section aria-label="Latest on the wall" className="rounded-2xl border border-white/10 bg-er-800 shadow-card p-5">
      <div className="flex items-center justify-between mb-3.5">
        <p className="font-display font-semibold text-[16px] text-ink-50">On the wall</p>
        <Link to="/community" className="text-body-sm font-semibold text-er-300 hover:text-er-200 inline-flex items-center gap-0.5">
          Community <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>
      {postList.length === 0 ? (
        <p className="text-body-sm text-ink-400 py-4 text-center">The wall is quiet — start a conversation.</p>
      ) : (
        <div className="space-y-2.5">
          {postList.map(p => (
            <div key={p.id}>
              <p className="text-body-sm font-semibold text-ink-50 truncate">{p.authorName ?? 'Someone'}</p>
              <p className="text-body-sm text-ink-300 line-clamp-2 mt-0.5 leading-relaxed">{p.content}</p>
              <p className="text-micro text-ink-400 mt-1 tabular-nums">{p.likeCount} likes · {p.commentCount} replies</p>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}

function MyProjectsSection({ projects }: { projects: any[] | undefined }) {
  const items = projects ?? []
  return (
    <Card className="p-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-display font-semibold text-[14px] text-ink-50">My projects</h3>
        <Link to="/projects" className="text-body-sm font-semibold text-er-300 hover:text-er-200 inline-flex items-center gap-0.5">
          View all <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>
      {items.length > 0 ? (
        <ul className="space-y-2">
          {items.slice(0, 4).map((p: any, i: number) => (
            <li key={p.id ?? i} className="flex items-center justify-between gap-2 rounded-xl bg-white/[0.04] border border-white/10 px-3 py-2">
              <span className="text-body-sm font-medium text-ink-50 truncate">{p.name ?? `Project ${i + 1}`}</span>
              <Badge variant="outline" size="sm">{p.status ?? 'Active'}</Badge>
            </li>
          ))}
          {items.length > 4 && (
            <li className="text-center text-caption text-ink-400 py-1">
              +{items.length - 4} more
            </li>
          )}
        </ul>
      ) : (
        <p className="text-body-sm text-ink-400">No projects yet</p>
      )}
    </Card>
  )
}

function PendingInvitesSection({ invites }: { invites: any[] | undefined }) {
  const items = invites ?? []
  return (
    <Card className="p-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-display font-semibold text-[14px] text-ink-50">Pending invites</h3>
        <Link to="/team-requests" className="text-body-sm font-semibold text-er-300 hover:text-er-200 inline-flex items-center gap-0.5">
          View all <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>
      {items.length > 0 ? (
        <ul className="space-y-2">
          {items.slice(0, 3).map((inv: any, i: number) => (
            <li key={inv.id ?? i} className="rounded-xl bg-amber-500/12 border border-amber-500/25 px-3 py-2">
              <p className="text-body-sm font-medium text-ink-50 truncate">{inv.projectName ?? `Invite ${i + 1}`}</p>
              <p className="text-caption text-ink-400">awaiting your response</p>
            </li>
          ))}
          {items.length > 3 && (
            <li className="text-center text-caption text-ink-400 py-1">
              +{items.length - 3} more
            </li>
          )}
        </ul>
      ) : (
        <p className="text-body-sm text-ink-400">No pending invites</p>
      )}
    </Card>
  )
}

function UnreadAlerts({ unreadMsg, unreadNotif }: { unreadMsg: number; unreadNotif: number }) {
  if (unreadMsg === 0 && unreadNotif === 0) return null

  return (
    <div className="grid gap-2.5 sm:grid-cols-2 mb-5">
      {unreadNotif > 0 && (
        <Link to="/notifications" className="flex items-center gap-3 rounded-2xl border border-white/10 bg-er-800 shadow-card px-4 py-3.5 hover:shadow-card-hover hover:-translate-y-[1px] transition-all">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-er-900 border border-er-500/25 flex-shrink-0" aria-hidden="true">
            <Bell className="h-[18px] w-[18px] text-er-300" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-semibold text-body-sm text-ink-50">{unreadNotif} unread notification{unreadNotif === 1 ? '' : 's'}</span>
            <span className="block text-caption text-ink-400">Catch up on what you missed</span>
          </span>
          <ArrowUpRight className="h-4 w-4 text-ink-500 flex-shrink-0" aria-hidden="true" />
        </Link>
      )}
      {unreadMsg > 0 && (
        <Link to="/messages" className="flex items-center gap-3 rounded-2xl border border-white/10 bg-er-800 shadow-card px-4 py-3.5 hover:shadow-card-hover hover:-translate-y-[1px] transition-all">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-er-900 border border-white/10 flex-shrink-0" aria-hidden="true">
            <Inbox className="h-[18px] w-[18px] text-er-300" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-semibold text-body-sm text-ink-50">{unreadMsg} unread message{unreadMsg === 1 ? '' : 's'}</span>
            <span className="block text-caption text-ink-400">Your peers are waiting</span>
          </span>
          <ArrowUpRight className="h-4 w-4 text-ink-500 flex-shrink-0" aria-hidden="true" />
        </Link>
      )}
    </div>
  )
}

// —————————— Main Page ——————————
export default function HomePage() {
  const session = useSession()
  const account = session?.userId ?? null
  const meName = session?.name ? `, ${session.name.split(' ')[0]}` : ''
  const firstName = session?.name?.split(' ')[0] ?? 'Student'
  const initial = firstName.charAt(0).toUpperCase()

  // Fetch dashboard data (single comprehensive call)
  const { data: dash, isLoading: dashLoading, isError: dashError, error: dashErr, refetch: refetchDash } = useQuery({
    queryKey: ['dashboard', account],
    queryFn: () => api.get<DashboardData>('/dashboard/student'),
    staleTime: 30_000,
    enabled: !!account,
  })

  // Fetch lighter data for sections not in dashboard
  const events = useQuery({
    queryKey: ['home', 'events', account],
    queryFn: () => api.get<CampusEvent[]>('/events?upcoming=true'),
    enabled: !!account,
    staleTime: 60_000,
  })
  const feed = useQuery({
    queryKey: ['home', 'feed', account],
    queryFn: () => api.get<FeedPost[]>('/community/feed?limit=3'),
    enabled: !!account,
    staleTime: 60_000,
  })
  const inbox = useQuery({
    queryKey: ['home', 'inbox', account],
    queryFn: () => api.get<Conversation[]>('/messages/inbox'),
    enabled: !!account,
    staleTime: 60_000,
  })
  const notifs = useQuery({
    queryKey: ['home', 'notifs', account],
    queryFn: () => api.get<Notification[]>('/notifications'),
    enabled: !!account,
    staleTime: 60_000,
  })

  const unreadMsg = (inbox.data ?? []).reduce((s, c) => s + (c.unreadCount ?? 0), 0)
  const unreadNotif = (notifs.data ?? []).filter(n => !n.readFlag).length
  const loading = dashLoading || events.isLoading || feed.isLoading

  if (!account) {
    return (
      <PageContainer width="standard">
        <PageHeader title={`${greeting()}${meName}`} sub="Everything happening on your campus, in one glance" />
        <div className="rounded-2xl border border-amber-500/25 bg-amber-500/12 px-5 py-4">
          <p className="text-body-sm text-amber-200">No profile selected. Pick one from the sign-in page to see your dashboard.</p>
        </div>
      </PageContainer>
    )
  }

  if (dashError) {
    return (
      <PageContainer width="standard">
        <ErrorState
          title="Could not load dashboard"
          message={(dashErr as Error)?.message || 'An unexpected error occurred'}
          onRetry={() => refetchDash()}
        />
      </PageContainer>
    )
  }

  const identity = dash?.identity
  const name = identity?.name || session?.name || 'Student'

  return (
    <PageContainer width="standard">
      <PageHeader
        title={`${greeting()}${meName}`}
        sub="Everything happening on your campus, in one glance"
        actions={
          (unreadMsg > 0 || unreadNotif > 0) ? (
            <div className="flex gap-1.5">
              {unreadNotif > 0 && <Badge variant="accent">{unreadNotif} unread</Badge>}
              {unreadMsg > 0 && <Badge variant="default">{unreadMsg} messages</Badge>}
            </div>
          ) : undefined
        }
      />

      {/* Hero / Identity strip */}
      <IdentityStrip
        name={name}
        branch={identity?.branch}
        year={identity?.year}
        availability={identity?.availability}
        initial={initial}
      />

      {/* Stats grid */}
      <StatCards data={dash} loading={dashLoading} />

      {/* Unread alerts */}
      <UnreadAlerts unreadMsg={unreadMsg} unreadNotif={unreadNotif} />

      {/* Quick actions */}
      <QuickActions account={account} />

      {/* Two-column content */}
      {loading ? (
        <div className="grid gap-4 lg:grid-cols-2"><SkeletonCard /><SkeletonCard /></div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2 stagger">
          <UpcomingEventsSection events={events.data} />
          <CommunityFeedSection feed={feed.data} />
        </div>
      )}

      {/* Additional sections from dashboard data */}
      <div className="grid gap-4 mt-6">
        <MyProjectsSection projects={dash?.projects?.items} />
        <PendingInvitesSection invites={dash?.pendingInvites?.items} />
      </div>

      {/* Chat CTA */}
      <Link
        to="/chat"
        className="inline-flex items-center gap-3 rounded-2xl border border-white/10 bg-er-800 shadow-card hover:shadow-card-hover hover:-translate-y-[2px] transition-all duration-200 p-4 mt-6 w-full"
      >
        <Sparkles className="h-5 w-5" aria-hidden="true" />
        <span>
          <span className="block font-display font-semibold text-[14px] text-ink-50">Ask Campus AI anything</span>
          <span className="block text-body-sm text-ink-400 mt-0.5">Handbooks, calendars, policies — answered with citations</span>
        </span>
        <ArrowUpRight className="h-4 w-4 text-ink-500 group-hover:text-er-300 transition-colors" aria-hidden="true" />
      </Link>
    </PageContainer>
  )
}