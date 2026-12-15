import { useState, useEffect, useCallback } from 'react'
import { useSearchParams } from 'react-router-dom'
import { PageContainer } from '../components/ui/PageContainer'
import { PageHeader, EmptyState, SkeletonCard } from '../components/ui/PageState'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../api/client'
import { Button } from '../components/ui/Button'
import { Badge } from '../components/ui/Badge'
import { Input } from '../components/ui/Input'
import { cn } from '../utils/cn'
import {
  UserPlus,
  UserCheck,
  Users,
  Search,
  X,
  Filter,
  GraduationCap,
  Briefcase,
  UserMinus,
  Loader2,
} from 'lucide-react'

// ============ Types ============

interface Peer {
  studentId: number
  name: string
  branch: string
  year: number
  skills: string
  availability: string
  followedAt?: string
}

interface StudentSearchResult {
  id: number
  name: string
  branch: string
  year: number
  skills: string
  availability: string
  suspended: boolean
  interests?: string
  bio?: string
  githubUrl?: string
  linkedinUrl?: string
}

type ConnectTab = 'network' | 'grow'

// ============ Helpers ============

const SKILL_COLORS = [
  'bg-er-500/12 border-er-500/25 text-er-300',
  'bg-sky-500/12 border-sky-500/25 text-sky-300',
  'bg-emerald-500/12 border-emerald-500/25 text-emerald-300',
  'bg-amber-500/12 border-amber-500/25 text-amber-300',
  'bg-rose-500/12 border-rose-500/25 text-rose-300',
  'bg-violet-500/12 border-violet-500/25 text-violet-300',
]

function getSkillColor(index: number) {
  return SKILL_COLORS[index % SKILL_COLORS.length]
}

function parseSkills(skillsCsv: string): string[] {
  if (!skillsCsv) return []
  return skillsCsv.split(',').map(s => s.trim()).filter(Boolean)
}

function availabilityBadge(availability: string) {
  const configs: Record<string, { label: string; variant: string; icon: React.ReactNode }> = {
    AVAILABLE: { label: 'Available', variant: 'bg-emerald-500/12 border-emerald-500/25 text-emerald-300', icon: <UserCheck className="h-2.5 w-2.5" /> },
    BUSY: { label: 'Busy', variant: 'bg-amber-500/12 border-amber-500/25 text-amber-300', icon: <Briefcase className="h-2.5 w-2.5" /> },
    OFFLINE: { label: 'Offline', variant: 'bg-er-900 border-white/10 text-ink-400', icon: <UserMinus className="h-2.5 w-2.5" /> },
  }
  const cfg = configs[availability?.toUpperCase()] ?? { label: availability, variant: 'bg-er-900 border-white/10 text-ink-400', icon: <UserMinus className="h-2.5 w-2.5" /> }
  return (
    <Badge variant="outline" size="sm" className={cn('flex items-center gap-1', cfg.variant)}>
      {cfg.icon} {cfg.label}
    </Badge>
  )
}

// ============ Components ============

function HorizontalConnectionCard({
  peer,
  isFollowing,
  onFollow,
  onUnfollow,
  isLoading,
}: {
  peer: Peer
  isFollowing: boolean
  onFollow: () => void
  onUnfollow: () => void
  isLoading: boolean
}) {
  const skillList = parseSkills(peer.skills)

  return (
    <article className="rounded-2xl border border-white/10 bg-er-800 shadow-card hover:shadow-card-hover hover:border-er-500/30 transition-all duration-200 p-4">
      <div className="flex items-center gap-4">
        {/* Avatar - Left */}
        <div className="h-12 w-12 rounded-full bg-gradient-to-br from-er-500 to-er-600 flex items-center justify-center text-white font-display font-bold text-[16px] flex-shrink-0" aria-hidden="true">
          {peer.name.charAt(0).toUpperCase()}
        </div>

        {/* Info - Middle */}
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="font-display font-semibold text-[15px] text-ink-50 truncate">{peer.name}</p>
              <p className="text-caption text-ink-400 mt-0.5 flex items-center gap-1.5">
                <GraduationCap className="h-3 w-3" /> {peer.branch} · {peer.year ? `${peer.year} Year` : 'N/A'}
              </p>
            </div>

            {/* Follow/Following Button - Right */}
            {isFollowing ? (
              <Button
                variant="outline"
                size="sm"
                onClick={onUnfollow}
                disabled={isLoading}
                className="h-8 px-3 flex-shrink-0 whitespace-nowrap"
              >
                <UserMinus className="h-3.5 w-3.5 mr-1" /> Following
              </Button>
            ) : (
              <Button
                variant="accent"
                size="sm"
                onClick={onFollow}
                disabled={isLoading}
                className="h-8 px-3 flex-shrink-0 whitespace-nowrap"
              >
                <UserPlus className="h-3.5 w-3.5 mr-1" /> Follow
              </Button>
            )}
          </div>

          {/* Skills - Bottom middle */}
          {skillList.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {skillList.slice(0, 5).map((skill, idx) => (
                <span
                  key={skill}
                  className={cn(
                    'rounded-full px-2 py-0.5 text-micro font-medium border whitespace-nowrap',
                    getSkillColor(idx)
                  )}
                >
                  {skill}
                </span>
              ))}
              {skillList.length > 5 && (
                <span className="rounded-full bg-er-900 border border-white/10 px-2 py-0.5 text-micro font-medium text-ink-400 whitespace-nowrap">
                  +{skillList.length - 5}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Status & Connection Date - Right aligned bottom */}
        <div className="flex flex-col items-end gap-1 flex-shrink-0 min-w-[140px]">
          {availabilityBadge(peer.availability)}
          {peer.followedAt && (
            <span className="text-micro text-ink-500 flex items-center gap-1 whitespace-nowrap">
              <Loader2 className="h-2.5 w-2.5" />
              Connected {new Date(peer.followedAt).toLocaleDateString()}
            </span>
          )}
        </div>
      </div>
    </article>
  )
}

function HorizontalSearchResultCard({
  student,
  isFollowing,
  onFollow,
  isLoading,
}: {
  student: StudentSearchResult
  isFollowing: boolean
  onFollow: () => void
  isLoading: boolean
}) {
  const skillList = parseSkills(student.skills)

  return (
    <article className="rounded-2xl border border-white/10 bg-er-800 shadow-card hover:shadow-card-hover hover:border-er-500/30 transition-all duration-200 p-4">
      <div className="flex items-center gap-4">
        {/* Avatar - Left */}
        <div className="h-12 w-12 rounded-full bg-gradient-to-br from-er-500 to-er-600 flex items-center justify-center text-white font-display font-bold text-[16px] flex-shrink-0" aria-hidden="true">
          {student.name.charAt(0).toUpperCase()}
        </div>

        {/* Info - Middle */}
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="font-display font-semibold text-[15px] text-ink-50 truncate">{student.name}</p>
              <p className="text-caption text-ink-400 mt-0.5 flex items-center gap-1.5">
                <GraduationCap className="h-3 w-3" /> {student.branch} · {student.year ? `${student.year} Year` : 'N/A'}
              </p>
            </div>

            {/* Follow Button - Right */}
            <Button
              variant={isFollowing ? 'outline' : 'accent'}
              size="sm"
              onClick={onFollow}
              disabled={isLoading}
              className="h-8 px-3 flex-shrink-0 whitespace-nowrap"
            >
              {isFollowing ? (
                <>
                  <UserCheck className="h-3.5 w-3.5 mr-1" /> Following
                </>
              ) : (
                <>
                  <UserPlus className="h-3.5 w-3.5 mr-1" /> Follow
                </>
              )}
            </Button>
          </div>

          {/* Skills - Bottom middle */}
          {skillList.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {skillList.slice(0, 5).map((skill, idx) => (
                <span
                  key={skill}
                  className={cn(
                    'rounded-full px-2 py-0.5 text-micro font-medium border whitespace-nowrap',
                    getSkillColor(idx)
                  )}
                >
                  {skill}
                </span>
              ))}
              {skillList.length > 5 && (
                <span className="rounded-full bg-er-900 border border-white/10 px-2 py-0.5 text-micro font-medium text-ink-400 whitespace-nowrap">
                  +{skillList.length - 5}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Availability - Right aligned bottom */}
        <div className="flex flex-col items-end gap-1 flex-shrink-0 min-w-[120px]">
          {availabilityBadge(student.availability)}
        </div>
      </div>
    </article>
  )
}

function FilterPanel({
  search,
  setSearch,
  branch,
  setBranch,
  skill,
  setSkill,
  availability,
  setAvailability,
  year,
  setYear,
}: {
  search: string
  setSearch: (v: string) => void
  branch: string
  setBranch: (v: string) => void
  skill: string
  setSkill: (v: string) => void
  availability: string
  setAvailability: (v: string) => void
  year: string
  setYear: (v: string) => void
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-er-900/50 p-4 sm:p-5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-display font-semibold text-[15px] text-ink-50 flex items-center gap-2">
          <Filter className="h-4 w-4 text-er-400" />
          Filters
        </h3>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-1.5">
          <label className="text-micro font-semibold text-ink-400 uppercase tracking-wide">Search</label>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-400" />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Name, skill, branch..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-white/10 bg-er-800 text-body-sm focus:outline-none focus:ring-2 focus:ring-er-500"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-micro font-semibold text-ink-400 uppercase tracking-wide">Branch</label>
          <select
            value={branch}
            onChange={e => setBranch(e.target.value)}
            className="w-full rounded-xl border border-white/10 bg-er-800 px-4 py-2.5 text-body-sm focus:outline-none focus:ring-2 focus:ring-er-500"
          >
            <option value="">All branches</option>
            <option value="CSE">CSE</option>
            <option value="ECE">ECE</option>
            <option value="ME">Mechanical</option>
            <option value="CE">Civil</option>
            <option value="EEE">EEE</option>
            <option value="IT">IT</option>
          </select>
        </div>

        <div className="space-y-1.5">
          <label className="text-micro font-semibold text-ink-400 uppercase tracking-wide">Skill</label>
          <Input
            value={skill}
            onChange={e => setSkill(e.target.value)}
            placeholder="e.g. React, Python, ML"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-micro font-semibold text-ink-400 uppercase tracking-wide">Availability</label>
          <select
            value={availability}
            onChange={e => setAvailability(e.target.value)}
            className="w-full rounded-xl border border-white/10 bg-er-800 px-4 py-2.5 text-body-sm focus:outline-none focus:ring-2 focus:ring-er-500"
          >
            <option value="">All</option>
            <option value="AVAILABLE">Available</option>
            <option value="BUSY">Busy</option>
            <option value="OFFLINE">Offline</option>
          </select>
        </div>

        <div className="space-y-1.5 lg:col-span-2">
          <label className="text-micro font-semibold text-ink-400 uppercase tracking-wide">Year</label>
          <select
            value={year}
            onChange={e => setYear(e.target.value)}
            className="w-full rounded-xl border border-white/10 bg-er-800 px-4 py-2.5 text-body-sm focus:outline-none focus:ring-2 focus:ring-er-500"
          >
            <option value="">All years</option>
            <option value="1">1st Year</option>
            <option value="2">2nd Year</option>
            <option value="3">3rd Year</option>
            <option value="4">4th Year</option>
          </select>
        </div>
      </div>
    </div>
  )
}

// ============ Main Page ============

export default function ConnectPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const queryClient = useQueryClient()

  // Tab state
  const initialTab: ConnectTab = searchParams.get('tab') === 'grow' ? 'grow' : 'network'
  const [activeTab, setActiveTab] = useState<ConnectTab>(initialTab)

  // Sync with URL
  useEffect(() => {
    const wanted = searchParams.get('tab')
    if (wanted && wanted !== activeTab && (wanted === 'network' || wanted === 'grow')) {
      setActiveTab(wanted)
    }
  }, [searchParams, activeTab])

  const selectTab = useCallback((tab: ConnectTab) => {
    setActiveTab(tab)
    setSearchParams(tab === 'network' ? {} : { tab }, { replace: true })
  }, [setSearchParams])

  // Filter state (Grow tab)
  const [search, setSearch] = useState('')
  const [branch, setBranch] = useState('')
  const [skill, setSkill] = useState('')
  const [availability, setAvailability] = useState('')
  const [year, setYear] = useState('')

  // Debounced search params for API
  const [debouncedFilters, setDebouncedFilters] = useState({
    search: '',
    branch: '',
    skill: '',
    availability: '',
    year: '',
  })

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedFilters({ search, branch, skill, availability, year })
    }, 300)
    return () => clearTimeout(timer)
  }, [search, branch, skill, availability, year])

  // ============ Queries ============

  // Network tab: following + followers
  const { data: following = [], isLoading: followingLoading, refetch: refetchFollowing } = useQuery({
    queryKey: ['follow', 'following'],
    queryFn: () => api.get<Peer[]>('/follow/following'),
    staleTime: 30_000,
  })

  const { data: followers = [], isLoading: followersLoading } = useQuery({
    queryKey: ['follow', 'followers'],
    queryFn: () => api.get<Peer[]>('/follow/followers'),
    staleTime: 30_000,
  })

  // Grow tab: search students (backend supports skill, branch, availability)
  const { data: allStudents = [], isLoading: searchLoading, isError: searchError } = useQuery({
    queryKey: ['students', 'search', debouncedFilters],
    queryFn: () => {
      const params = new URLSearchParams()
      if (debouncedFilters.skill) params.set('skill', debouncedFilters.skill)
      if (debouncedFilters.branch) params.set('branch', debouncedFilters.branch)
      if (debouncedFilters.availability) params.set('availability', debouncedFilters.availability)
      const query = params.toString()
      return api.get<StudentSearchResult[]>(`/students${query ? `?${query}` : ''}`)
    },
    staleTime: 30_000,
    enabled: activeTab === 'grow',
  })

  // Client-side filter for search text and year (backend doesn't support these)
  const searchResults = allStudents.filter(student => {
    const searchLower = debouncedFilters.search.toLowerCase()
    const matchesSearch = !searchLower ||
      (student.name ?? '').toLowerCase().includes(searchLower) ||
      (student.skills ?? '').toLowerCase().includes(searchLower) ||
      (student.branch ?? '').toLowerCase().includes(searchLower)
    const matchesYear = !debouncedFilters.year || student.year === parseInt(debouncedFilters.year, 10)
    return matchesSearch && matchesYear
  })

  // ============ Mutations ============

  const followMutation = useMutation({
    mutationFn: (followingId: number) => api.post<{ status: string }>(`/follow/${followingId}`, {}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['follow'] })
      queryClient.invalidateQueries({ queryKey: ['students', 'search'] })
    },
  })

  const unfollowMutation = useMutation({
    mutationFn: (followingId: number) => api.post<{ status: string }>(`/follow/${followingId}/unfollow`, {}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['follow'] })
      queryClient.invalidateQueries({ queryKey: ['students', 'search'] })
    },
  })

  // ============ Helpers ============

  const isFollowing = (studentId: number) => following.some(f => f.studentId === studentId)

  const handleFollow = (followingId: number) => {
    followMutation.mutate(followingId)
  }

  const handleUnfollow = (followingId: number) => {
    unfollowMutation.mutate(followingId)
  }

  const clearFilters = () => {
    setSearch('')
    setBranch('')
    setSkill('')
    setAvailability('')
    setYear('')
  }

  const hasActiveFilters = Boolean(search || branch || skill || availability || year)

  // ============ Render ============

  return (
    <PageContainer width="reading">
      <PageHeader
        title="Connect"
        sub="Build your professional network and find growth opportunities"
      />

      {/* Tab Navigation */}
      <div className="flex items-center gap-2 mb-6 p-1 bg-er-800 rounded-2xl w-fit">
        {(['network', 'grow'] as const).map(tab => (
          <button
            key={tab}
            onClick={() => selectTab(tab)}
            className={cn(
              'px-5 py-2.5 rounded-xl text-body-sm font-medium transition-all',
              activeTab === tab
                ? 'bg-er-800 text-er-300 shadow-sm'
                : 'text-ink-400 hover:text-er-300'
            )}
          >
            {tab.charAt(0).toUpperCase() + tab.slice(1)}
          </button>
        ))}
      </div>

      {activeTab === 'network' && (
        <NetworkTab
          following={following}
          followers={followers}
          followingLoading={followingLoading}
          followersLoading={followersLoading}
          isFollowing={isFollowing}
          onFollow={handleFollow}
          onUnfollow={handleUnfollow}
          isLoading={followMutation.isPending || unfollowMutation.isPending}
          refetchFollowing={refetchFollowing}
        />
      )}

      {activeTab === 'grow' && (
        <GrowTab
          searchResults={searchResults}
          searchLoading={searchLoading}
          searchError={searchError}
          search={search}
          setSearch={setSearch}
          branch={branch}
          setBranch={setBranch}
          skill={skill}
          setSkill={setSkill}
          availability={availability}
          setAvailability={setAvailability}
          year={year}
          setYear={setYear}
          hasActiveFilters={hasActiveFilters}
          clearFilters={clearFilters}
          isFollowing={isFollowing}
          onFollow={handleFollow}
          isLoading={followMutation.isPending}
        />
      )}
    </PageContainer>
  )
}

// ============ Tab Components ============

function NetworkTab({
  following,
  followers,
  followingLoading,
  followersLoading,
  isFollowing,
  onFollow,
  onUnfollow,
  isLoading,
  refetchFollowing,
}: {
  following: Peer[]
  followers: Peer[]
  followingLoading: boolean
  followersLoading: boolean
  isFollowing: (id: number) => boolean
  onFollow: (id: number) => void
  onUnfollow: (id: number) => void
  isLoading: boolean
  refetchFollowing: () => void
}) {
  const loading = followingLoading || followersLoading

  if (loading) {
    return (
      <div className="space-y-3">
        <SkeletonCard /><SkeletonCard /><SkeletonCard />
        <SkeletonCard /><SkeletonCard /><SkeletonCard />
      </div>
    )
  }

  return (
    <div className="space-y-8">
      {/* Your Connections */}
      <section aria-label="Your connections">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-display font-semibold text-[18px] text-ink-50">Your Connections</h3>
            <p className="text-caption text-ink-400 mt-0.5">{following.length} following · {followers.length} followers</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={refetchFollowing}>
              <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" /> Refresh
            </Button>
          </div>
        </div>

        {following.length === 0 && followers.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No connections yet"
            hint="Start building your network by following peers in the Grow tab."
          />
        ) : (
          <>
            {following.length > 0 && (
              <div className="mb-6">
                <p className="text-micro font-semibold text-ink-400 tracking-wide mb-3">Following ({following.length})</p>
                <div className="space-y-3">
                  {following.map(peer => (
                    <HorizontalConnectionCard
                      key={peer.studentId}
                      peer={peer}
                      isFollowing={true}
                      onFollow={() => {}}
                      onUnfollow={() => onUnfollow(peer.studentId)}
                      isLoading={isLoading}
                    />
                  ))}
                </div>
              </div>
            )}

            {followers.length > 0 && (
              <div>
                <p className="text-micro font-semibold text-ink-400 tracking-wide mb-3">Followers ({followers.length})</p>
                <div className="space-y-3">
                  {followers.map(peer => (
                    <HorizontalConnectionCard
                      key={peer.studentId}
                      peer={peer}
                      isFollowing={isFollowing(peer.studentId)}
                      onFollow={() => onFollow(peer.studentId)}
                      onUnfollow={() => onUnfollow(peer.studentId)}
                      isLoading={isLoading}
                    />
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  )
}

function GrowTab({
  searchResults,
  searchLoading,
  searchError,
  search,
  setSearch,
  branch,
  setBranch,
  skill,
  setSkill,
  availability,
  setAvailability,
  year,
  setYear,
  hasActiveFilters,
  clearFilters,
  isFollowing,
  onFollow,
  isLoading,
}: {
  searchResults: StudentSearchResult[]
  searchLoading: boolean
  searchError: boolean
  search: string
  setSearch: (v: string) => void
  branch: string
  setBranch: (v: string) => void
  skill: string
  setSkill: (v: string) => void
  availability: string
  setAvailability: (v: string) => void
  year: string
  setYear: (v: string) => void
  hasActiveFilters: boolean
  clearFilters: () => void
  isFollowing: (id: number) => boolean
  onFollow: (id: number) => void
  isLoading: boolean
}) {
  if (searchLoading) {
    return (
      <div className="space-y-3">
        <SkeletonCard /><SkeletonCard /><SkeletonCard />
        <SkeletonCard /><SkeletonCard /><SkeletonCard />
      </div>
    )
  }

  if (searchError) {
    return (
      <EmptyState
        icon={Users}
        title="Could not load suggestions"
        hint="Check your connection and try again."
      />
    )
  }

  return (
    <div className="space-y-6">
      {/* Filter Panel */}
      <FilterPanel
        search={search}
        setSearch={setSearch}
        branch={branch}
        setBranch={setBranch}
        skill={skill}
        setSkill={setSkill}
        availability={availability}
        setAvailability={setAvailability}
        year={year}
        setYear={setYear}
      />

      {hasActiveFilters && (
        <div className="flex items-center gap-2 text-caption text-ink-400">
          <span>Active filters applied</span>
          <Button variant="ghost" size="sm" onClick={clearFilters}>
            <X className="h-3 w-3 mr-1" /> Clear all
          </Button>
        </div>
      )}

      {/* Results */}
      {searchResults.length === 0 ? (
        <EmptyState
          icon={Users}
          title={hasActiveFilters ? 'No matches found' : 'Discover peers'}
          hint={hasActiveFilters
            ? 'Try adjusting your filters or search terms.'
            : 'Use the filters above to find students by skill, branch, year, or availability.'}
        />
      ) : (
        <>
          <p className="text-micro font-semibold text-ink-400 tracking-wide mb-3">
            Suggestions ({searchResults.length})
          </p>
          <div className="space-y-3 stagger">
            {searchResults.map(student => (
              <HorizontalSearchResultCard
                key={student.id}
                student={student}
                isFollowing={isFollowing(student.id)}
                onFollow={() => onFollow(student.id)}
                isLoading={isLoading}
              />
            ))}
          </div>
        </>
      )}
    </div>
  )
}