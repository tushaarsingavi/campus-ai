import { useState } from 'react'
import { Search, Filter, User, GraduationCap, Zap, Loader2, X, Users, UserPlus, Cpu } from 'lucide-react'
import { Button } from '../components/ui/Button'
import { Badge } from '../components/ui/Badge'
import { cn } from '../utils/cn'

interface StudentDto {
  id: number
  name: string
  branch: string
  year: number
  skills: string
  availability: string
}

interface DiscoverTabProps {
  query: string
  setQuery: (q: string) => void
  results: StudentDto[]
  searchMutation: { isPending: boolean }
  myProjects: { members: { studentId: number }[] }[]
  myInvites: { inviteeId: number; status: string }[]
  invitePending: number | null
  navigate: (path: string) => void
  handleInvite: (id: number) => void
}

function FilterChip({ label, icon: Icon, active, onClick }: { label: string; icon: any; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-caption font-medium transition-all',
        active
          ? 'bg-er-500/20 text-er-300 border border-er-500/30'
          : 'bg-white/[0.04] text-ink-300 border border-white/10 hover:bg-white/[0.08] hover:border-white/20'
      )}
    >
      <Icon className={cn('h-3 w-3', active ? 'text-er-400' : 'text-ink-400')} />
      {label}
    </button>
  )
}

function StudentCard({ student, isMember, isPending, isInviting, onInvite, onViewProfile }: {
  student: StudentDto
  isMember: boolean
  isPending: boolean
  isInviting: boolean
  onInvite: () => void
  onViewProfile: () => void
}) {
  return (
    <div className="flex items-center gap-3 rounded-xl bg-white/[0.04] border border-white/10 px-3 py-2.5 hover:bg-white/[0.06] transition-colors">
      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/[0.06] text-er-300 font-bold text-sm flex-shrink-0">
        {student.name.charAt(0).toUpperCase()}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 mb-1">
          <p className="font-semibold text-body-sm text-ink-50 truncate">{student.name}</p>
          {student.availability === 'AVAILABLE' && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-xs font-medium">
              <Zap className="h-2.5 w-2.5" /> Available
            </span>
          )}
          {student.availability === 'BUSY' && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 text-xs font-medium">
              Busy
            </span>
          )}
        </div>
        <p className="text-caption text-ink-400 truncate">{student.branch} · Year {student.year}</p>
        {student.skills && (
          <div className="flex flex-wrap gap-1 mt-1.5">
            {student.skills.split(',').slice(0, 5).map(sk => (
              <span key={sk.trim()} className="rounded-full bg-er-900 border border-white/10 px-2 py-0.5 text-micro text-er-300">{sk.trim()}</span>
            ))}
            {student.skills.split(',').length > 5 && (
              <span className="text-micro text-ink-400 px-1 py-0.5">+{student.skills.split(',').length - 5}</span>
            )}
          </div>
        )}
      </div>
      <div className="flex items-center gap-2 flex-shrink-0">
        {isMember ? (
          <Badge variant="outline" size="sm">Member</Badge>
        ) : isPending ? (
          <Badge variant="accent" size="sm">Invited</Badge>
        ) : isInviting ? (
          <Button size="sm" variant="ghost" disabled>
            <span className="inline-block animate-spin">⏳</span>
          </Button>
        ) : (
          <>
            <Button size="sm" variant="ghost" onClick={onViewProfile}>
              <User className="h-3.5 w-3.5" />
            </Button>
            <Button size="sm" variant="accent" onClick={onInvite}>
              <UserPlus className="h-3.5 w-3.5 mr-1.5" /> Invite
            </Button>
          </>
        )}
      </div>
    </div>
  )
}

export default function DiscoverTab({
  query,
  setQuery,
  results,
  searchMutation,
  myProjects,
  myInvites,
  invitePending,
  navigate,
  handleInvite
}: DiscoverTabProps) {
  const [availabilityFilter, setAvailabilityFilter] = useState<string | null>(null)
  const [branchFilter, setBranchFilter] = useState<string | null>(null)
  const [skillFilter, setSkillFilter] = useState<string | null>(null)

  const filteredResults = results.filter(s => {
    if (availabilityFilter && s.availability !== availabilityFilter) return false
    if (branchFilter && s.branch !== branchFilter) return false
    if (skillFilter && !s.skills?.toLowerCase().includes(skillFilter.toLowerCase())) return false
    return true
  })

  const hasActiveFilters = availabilityFilter || branchFilter || skillFilter

  return (
    <div className="space-y-6">
      {/* Search & Filters */}
      <div className="rounded-2xl border border-white/10 bg-er-800 shadow-card p-5">
        <h3 className="font-display font-semibold text-[16px] text-ink-50 mb-4">Find Teammates</h3>

        <div className="space-y-4">
          {/* Main Search */}
          <div className="relative">
            <input
              value={query}
              onChange={e => {
                setQuery(e.target.value)
              }}
              placeholder="Search by name, skills, branch, or year..."
              className="w-full rounded-lg border border-white/12 px-4 py-3 text-body pl-10 focus:outline-none focus:ring-2 focus:ring-er-500"
            />
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-ink-400" />
          </div>

          {/* Filters */}
          <div className="flex flex-wrap gap-3 pt-2">
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-ink-400" />
              <span className="text-caption text-ink-400">Filters:</span>
            </div>
            <div className="flex flex-wrap gap-2">
              <FilterChip
                label="Available"
                icon={Zap}
                active={availabilityFilter === 'AVAILABLE'}
                onClick={() => setAvailabilityFilter(availabilityFilter === 'AVAILABLE' ? null : 'AVAILABLE')}
              />
              <FilterChip
                label="CSE"
                icon={GraduationCap}
                active={branchFilter === 'CSE'}
                onClick={() => setBranchFilter(branchFilter === 'CSE' ? null : 'CSE')}
              />
              <FilterChip
                label="React"
                icon={Users}
                active={skillFilter === 'React'}
                onClick={() => setSkillFilter(skillFilter === 'React' ? null : 'React')}
              />
              <FilterChip
                label="Python"
                icon={Cpu}
                active={skillFilter === 'Python'}
                onClick={() => setSkillFilter(skillFilter === 'Python' ? null : 'Python')}
              />
              {hasActiveFilters && (
                <FilterChip
                  label="Clear all"
                  icon={X}
                  active={false}
                  onClick={() => { setAvailabilityFilter(null); setBranchFilter(null); setSkillFilter(null); }}
                />
              )}
            </div>
          </div>
        </div>

        {/* Results */}
        {searchMutation.isPending && (
          <div className="mt-4 flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-er-500" />
            <span className="ml-3 text-body-sm text-ink-400">Searching...</span>
          </div>
        )}

        {filteredResults.length > 0 && (
          <div className="mt-4 space-y-2 max-h-[500px] overflow-y-auto">
            {filteredResults.map(s => {
              const isMember = myProjects.some(p => p.members.some(m => m.studentId === s.id))
              const isInvited = myInvites.some(i => i.inviteeId === s.id && i.status === 'PENDING')
              const isInviting = invitePending === s.id
              return (
                <StudentCard
                  key={s.id}
                  student={s}
                  isMember={isMember}
                  isPending={isInvited}
                  isInviting={isInviting}
                  onInvite={() => handleInvite(s.id)}
                  onViewProfile={() => navigate(`/profiles/${s.id}`)}
                />
              )
            })}
          </div>
        )}

        {filteredResults.length === 0 && !searchMutation.isPending && query.trim().length >= 2 && (
          <div className="mt-8 text-center py-8">
            <Users className="h-12 w-12 mx-auto text-ink-300 mb-3" />
            <p className="text-body text-ink-300">No students found matching "{query}"</p>
            <p className="text-caption text-ink-400 mt-1">Try adjusting your search or filters</p>
          </div>
        )}

        {filteredResults.length === 0 && !searchMutation.isPending && query.trim().length < 2 && (
          <div className="mt-8 text-center py-8">
            <Users className="h-12 w-12 mx-auto text-ink-300 mb-3" />
            <p className="text-body text-ink-300">Start typing to find teammates</p>
            <p className="text-caption text-ink-400 mt-1">Search by name, skills, department, or availability</p>
          </div>
        )}
      </div>
    </div>
  )
}