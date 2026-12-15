import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { api } from '../api/client'
import type { Event as CampusEvent } from '../types'
import { Button } from '../components/ui/Button'
import { Badge } from '../components/ui/Badge'
import { PageHeader, EmptyState, ErrorState, SkeletonCard } from '../components/ui/PageState'
import { PageContainer } from '../components/ui/PageContainer'
import { CalendarDays, MapPin, Clock, Award } from 'lucide-react'
import { cn } from '../utils/cn'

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
  return 'bg-sky-500/12 text-sky-300 border-sky-500/25'
}

export default function PastEventsPage() {
  const { data: events = [], isLoading, error, refetch } = useQuery({
    queryKey: ['events', 'past'],
    queryFn: () => api.get<CampusEvent[]>('/events/past'),
  })

  const { data: myRsvps = [] } = useQuery({
    queryKey: ['my-rsvps'],
    queryFn: () => api.get<{ eventId: number }[]>('/events/my'),
  })

  const myEventIds = new Set(myRsvps.map(r => r.eventId))
  const attendedCount = events.filter(e => myEventIds.has(e.id)).length

  return (
    <PageContainer width="standard">
      <PageHeader
        title="Past Events"
        sub={attendedCount > 0 ? `You attended ${attendedCount} of ${events.length} events` : `${events.length} completed events`}
        actions={
          <Link to="/events" className="inline-flex items-center gap-1.5 text-body-sm font-medium text-er-300 hover:text-er-300">
            <CalendarDays className="h-4 w-4" aria-hidden="true" />
            View Upcoming
          </Link>
        }
      />

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2"><SkeletonCard /><SkeletonCard /><SkeletonCard /><SkeletonCard /></div>
      ) : error ? (
        <ErrorState message={(error as Error).message} onRetry={() => refetch()} />
      ) : events.length === 0 ? (
        <EmptyState
          icon={Clock}
          title="No past events"
          hint="Events you've attended or that have ended will appear here."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 stagger">
          {events.map((e, i) => {
            const attended = myEventIds.has(e.id)
            const { month, day, weekday } = dateBlock(e.eventDate)
            return (
              <article
                key={e.id}
                style={{ ['--stagger' as string]: Math.min(i, 8) }}
                className={cn(
                  'rounded-2xl border bg-er-800 shadow-card transition-all duration-200 overflow-hidden',
                  attended ? 'border-emerald-500/40 ring-1 ring-emerald-500/20' : 'border-white/10'
                )}
              >
                <Link to={`/events/${e.id}`} className="block">
                  <div
                    className={cn(
                      'flex flex-col items-center justify-center rounded-2xl w-[68px] h-[76px] flex-shrink-0 border',
                      attended ? 'bg-gradient-to-br from-emerald-500 to-emerald-600 text-white border-transparent' : 'bg-er-900 border-white/10'
                    )}
                    aria-label={`Event date ${e.eventDate}`}
                  >
                    <span className={cn('text-micro font-bold tracking-widest', attended ? 'text-emerald-200' : 'text-er-300')}>{month}</span>
                    <span className={cn('font-display font-bold text-[26px] leading-none tabular-nums', attended ? 'text-white' : 'text-ink-50')}>{day}</span>
                    <span className={cn('text-micro', attended ? 'text-white/60' : 'text-ink-400')}>{weekday}</span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <p className="font-display font-semibold text-[16px] text-ink-50 tracking-tight leading-tight">{e.title}</p>
                      <Badge variant="outline" className="ml-auto">
                        <Clock className="h-3 w-3 mr-1" aria-hidden="true" />
                        Ended
                      </Badge>
                    </div>
                    <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                      <span className={cn('rounded-full border px-2 py-0.5 text-micro font-semibold', typeStyle(e.type))}>{e.type}</span>
                      {attended && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/12 border border-emerald-500/25 px-2 py-0.5 text-micro font-semibold text-emerald-300">
                          <Award className="h-3 w-3" aria-hidden="true" /> Attended
                        </span>
                      )}
                    </div>
                    {e.description && <p className="text-body-sm text-ink-300 mt-2 line-clamp-2 leading-relaxed">{e.description}</p>}
                    {e.location && (
                      <p className="text-caption text-ink-400 mt-1.5 flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 flex-shrink-0" aria-hidden="true" /> {e.location}
                      </p>
                    )}
                    <div className="mt-3 flex items-center gap-2">
                      <span className="flex-1" />
                      <Button size="sm" variant="ghost" disabled>
                        <Clock className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
                        Event Ended
                      </Button>
                    </div>
                  </div>
                </Link>
              </article>
            )
          })}
        </div>
      )}
    </PageContainer>
  )
}