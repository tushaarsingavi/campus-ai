import { useState, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../api/client'
import type { Event as CampusEvent } from '../types'
import { Button } from '../components/ui/Button'
import { Badge } from '../components/ui/Badge'
import { Select } from '../components/ui/Select'
import { PageHeader, EmptyState, ErrorState, SkeletonCard } from '../components/ui/PageState'
import { PageContainer } from '../components/ui/PageContainer'
import { CalendarDays, MapPin, Plus, X, Check, CalendarPlus, Search, Filter, ChevronDown, SlidersHorizontal } from 'lucide-react'
import { cn } from '../utils/cn'
import { SimpleEventCreate } from '../components/SimpleEventCreate'

function dateBlock(iso: string) {
  try {
    const d = new Date(iso)
    return {
      month: d.toLocaleDateString([], { month: 'short' }).toUpperCase(),
      day: String(d.getDate()).padStart(2, '0'),
      weekday: d.toLocaleDateString([], { weekday: 'short' }),
    }
  } catch {
    return { month: '—', day: '—', weekday: '' }
  }
}

function typeStyle(type: string) {
  const t = (type ?? '').toUpperCase()
  if (t.includes('HACK')) return 'bg-er-900 text-er-200 border-er-500/25'
  if (t.includes('WORKSHOP')) return 'bg-er-900 text-er-300 border-white/10'
  if (t.includes('SEMINAR')) return 'bg-teal-500/12 text-teal-300 border border-teal-500/25'
  if (t.includes('NETWORK')) return 'bg-sky-500/12 text-sky-300 border-sky-500/25'
  if (t.includes('PLACEMENT')) return 'bg-amber-500/12 text-amber-300 border-amber-500/25'
  return 'bg-sky-500/12 text-sky-300 border-sky-500/25'
}

const EVENT_TYPES = [
  { value: '', label: 'All Types' },
  { value: 'HACKATHON', label: 'Hackathon' },
  { value: 'WORKSHOP', label: 'Workshop' },
  { value: 'SEMINAR', label: 'Seminar' },
  { value: 'NETWORKING', label: 'Networking' },
  { value: 'PLACEMENT', label: 'Placement Drive' },
]

const DATE_FILTERS = [
  { value: '', label: 'All Dates' },
  { value: 'today', label: 'Today' },
  { value: 'week', label: 'This Week' },
  { value: 'month', label: 'This Month' },
  { value: 'upcoming', label: 'Upcoming' },
  { value: 'past', label: 'Past' },
]

export default function EventsPage() {
  const queryClient = useQueryClient()
  const [showCreate, setShowCreate] = useState(false)
  const [justSubmitted, setJustSubmitted] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [typeFilter, setTypeFilter] = useState('')
  const [dateFilter, setDateFilter] = useState('')
  const [showFilters, setShowFilters] = useState(false)

  // Build query params
  const buildParams = useCallback(() => {
    const params = new URLSearchParams()
    if (searchQuery.trim()) params.set('q', searchQuery.trim())
    if (typeFilter) params.set('type', typeFilter)
    if (dateFilter) params.set('date', dateFilter)
    return params.toString()
  }, [searchQuery, typeFilter, dateFilter])

  const { data: events = [], isLoading, error, refetch } = useQuery({
    queryKey: ['events', searchQuery, typeFilter, dateFilter],
    queryFn: () => api.get<CampusEvent[]>(`/events?${buildParams()}`),
  })

  const { data: myRsvps = [] } = useQuery({
    queryKey: ['my-rsvps'],
    queryFn: () => api.get<{ eventId: number }[]>('/events/my'),
  })

  const myEventIds = new Set(myRsvps.map(r => r.eventId))
  const hasActiveFilters = searchQuery.trim() || typeFilter || dateFilter

  const joinMutation = useMutation({
    mutationFn: (eventId: number) => api.post(`/events/${eventId}/join`, {}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['events'] })
      queryClient.invalidateQueries({ queryKey: ['my-rsvps'] })
    },
  })

  const leaveMutation = useMutation({
    mutationFn: (eventId: number) => api.post(`/events/${eventId}/leave`, {}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['events'] })
      queryClient.invalidateQueries({ queryKey: ['my-rsvps'] })
    },
  })

  const handleSearch = useCallback((q: string) => {
    setSearchQuery(q)
  }, [])

  const clearFilters = useCallback(() => {
    setSearchQuery('')
    setTypeFilter('')
    setDateFilter('')
  }, [])

  return (
    <PageContainer width="standard">
      <PageHeader
        title="Discover Events"
        sub="Explore hackathons, workshops, seminars, and campus gatherings"
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant={hasActiveFilters ? 'accent' : 'ghost'}
              size="sm"
              onClick={() => setShowFilters(!showFilters)}
              aria-expanded={showFilters}
            >
              <SlidersHorizontal className="h-4 w-4 mr-1.5" />
              Filters {hasActiveFilters && <span className="ml-1.5 px-1.5 py-0.5 rounded-full bg-er-500/20 text-er-300 text-[10px] font-bold">Active</span>}
            </Button>
            <Button size="sm" variant="accent" onClick={() => setShowCreate(!showCreate)} aria-expanded={showCreate}>
              {showCreate ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
              New Event
            </Button>
          </div>
        }
      />

      {justSubmitted && (
        <div className="rounded-2xl border border-amber-500/25 bg-amber-500/12 px-4 py-3 mb-4 flex items-start gap-2.5" role="status">
          <p className="text-body-sm text-amber-200 leading-relaxed">
            <strong className="font-semibold">Submitted for approval.</strong>{' '}
            Your event is pending admin review and will appear here once approved.
          </p>
          <button
            onClick={() => setJustSubmitted(false)}
            aria-label="Dismiss notice"
            className="ml-auto p-1 rounded-lg text-amber-200 hover:text-amber-200 hover:bg-amber-500/12 transition-colors focus:outline-none focus:ring-2 focus:ring-amber-500"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {showCreate && (
        <SimpleEventCreate onSubmit={() => { setJustSubmitted(true); setShowCreate(false); }} />
      )}

      {/* Search & Filters Bar */}
      <div className={cn('space-y-4 mb-6 transition-all duration-200', showFilters ? 'opacity-100' : 'opacity-0 pointer-events-none h-0')}>
        <div className="rounded-2xl border border-white/10 bg-er-800 shadow-card p-5">
          {/* Search Input */}
          <div className="relative">
            <input
              value={searchQuery}
              onChange={e => handleSearch(e.target.value)}
              placeholder="Search events by title, description, location..."
              className="w-full rounded-lg border border-white/12 px-4 py-3 text-body pl-10 focus:outline-none focus:ring-2 focus:ring-er-500"
            />
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-ink-400" />
          </div>

          {/* Filters Row */}
          <div className="flex flex-wrap gap-3 pt-2">
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-ink-400" />
              <span className="text-caption text-ink-400">Filters:</span>
            </div>

            {/* Type Filter */}
            <div className="relative">
              <Select
                options={EVENT_TYPES}
                value={typeFilter}
                onChange={(e) => setTypeFilter((e.target as HTMLSelectElement).value)}
                className="w-auto min-w-[150px] rounded-lg border border-white/12 bg-er-900 px-3 py-2 text-body focus:outline-none focus:ring-2 focus:ring-er-500 appearance-none pr-8"
              />
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-400 pointer-events-none" />
            </div>

            {/* Date Filter */}
            <div className="relative">
              <Select
                options={DATE_FILTERS}
                value={dateFilter}
                onChange={(e) => setDateFilter((e.target as HTMLSelectElement).value)}
                className="w-auto min-w-[150px] rounded-lg border border-white/12 bg-er-900 px-3 py-2 text-body focus:outline-none focus:ring-2 focus:ring-er-500 appearance-none pr-8"
              />
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-400 pointer-events-none" />
            </div>

            {hasActiveFilters && (
              <Button variant="ghost" size="sm" onClick={clearFilters}>
                <X className="h-3.5 w-3.5 mr-1.5" /> Clear All
              </Button>
            )}
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2"><SkeletonCard /><SkeletonCard /><SkeletonCard /><SkeletonCard /></div>
      ) : error ? (
        <ErrorState message={(error as Error).message} onRetry={() => refetch()} />
      ) : events.length === 0 ? (
        <EmptyState
          icon={CalendarPlus}
          title={hasActiveFilters ? 'No matching events' : 'No events yet'}
          hint={hasActiveFilters ? 'Try adjusting your search or filters' : 'Create the first event — a hackathon, workshop, or meetup.'}
          action={hasActiveFilters ? (
            <Button variant="ghost" onClick={clearFilters}>Clear Filters</Button>
          ) : (
            <Button variant="accent" onClick={() => setShowCreate(true)}><Plus className="h-4 w-4 mr-1.5" /> Create Event</Button>
          )}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 stagger">
          {events.map((e, i) => {
            const joined = myEventIds.has(e.id)
            const { month, day, weekday } = dateBlock(e.eventDate)
            const isToday = e.eventDate ? new Date(e.eventDate).toDateString() === new Date().toDateString() : false
            return (
              <article
                key={e.id}
                style={{ ['--stagger' as string]: Math.min(i, 8) }}
                className={cn(
                  'rounded-2xl border bg-er-800 shadow-card hover:shadow-card-hover hover:-translate-y-[2px] transition-all duration-200 overflow-hidden',
                  joined ? 'border-er-500/40 ring-1 ring-er-500/20' :
                  isToday ? 'border-emerald-500/30' : 'border-white/10'
                )}
              >
                <Link to={`/events/${e.id}`} className="block">
                  <div
                    className={cn(
                      'flex flex-col items-center justify-center rounded-2xl w-[68px] h-[76px] flex-shrink-0 border',
                      joined ? 'bg-gradient-to-br from-er-500 to-er-600 text-white border-transparent' :
                      isToday ? 'bg-emerald-500/15 border-emerald-500/30' : 'bg-er-900 border-white/10'
                    )}
                    aria-label={`Event date ${e.eventDate}`}
                  >
                    <span className={cn('text-micro font-bold tracking-widest', joined ? 'text-er-200' : isToday ? 'text-emerald-300' : 'text-er-300')}>{month}</span>
                    <span className={cn('font-display font-bold text-[26px] leading-none tabular-nums', joined ? 'text-white' : isToday ? 'text-emerald-300' : 'text-ink-50')}>{day}</span>
                    <span className={cn('text-micro', joined ? 'text-white/60' : isToday ? 'text-emerald-300/60' : 'text-ink-400')}>{weekday}</span>
                    {isToday && !joined && <span className="text-[9px] font-bold text-emerald-300 mt-1">TODAY</span>}
                  </div>
                  <div className="min-w-0 flex-1 p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-display font-semibold text-[16px] text-ink-50 tracking-tight leading-tight">{e.title}</p>
                      </div>
                      <span className={cn('rounded-full border px-2 py-0.5 text-micro font-semibold flex-shrink-0', typeStyle(e.type))}>{e.type}</span>
                    </div>

                    {e.description && <p className="text-body-sm text-ink-300 mt-2 line-clamp-2 leading-relaxed">{e.description}</p>}

                    {e.location && (
                      <p className="text-caption text-ink-400 mt-2 flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 flex-shrink-0" aria-hidden="true" /> {e.location}
                      </p>
                    )}

                    {joined && (
                      <div className="mt-2 inline-flex items-center gap-1 rounded-full bg-emerald-500/12 border border-emerald-500/25 px-2 py-0.5 text-micro font-semibold text-emerald-300">
                        <Check className="h-3 w-3" aria-hidden="true" /> Joined
                      </div>
                    )}

                    <div className="flex items-center justify-between mt-4 pt-3 border-t border-white/10">
                      <span className="text-caption text-ink-400">
                        {e.eventDate && (
                          <>
                            <CalendarDays className="h-3.5 w-3.5 inline mr-1" />{' '}
                            {new Date(e.eventDate).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
                          </>
                        )}
                      </span>
                      <div className="flex gap-2">
                        {joined ? (
                          <Button size="sm" variant="outline" disabled={leaveMutation.isPending} onClick={() => leaveMutation.mutate(e.id)}>
                            Leave
                          </Button>
                        ) : (
                          <Button size="sm" variant="accent" disabled={joinMutation.isPending} onClick={() => joinMutation.mutate(e.id)}>
                            <CalendarDays className="h-3.5 w-3.5 mr-1.5" /> Join
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                </Link>
              </article>
            )
          })}
        </div>
      )}

      {(joinMutation.isError || leaveMutation.isError) && (
        <p className="mt-4" role="alert"><Badge variant="danger">{((joinMutation.error ?? leaveMutation.error) as Error)?.message}</Badge></p>
      )}
    </PageContainer>
  )
}