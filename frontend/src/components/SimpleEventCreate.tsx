import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../api/client'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { Select } from '../components/ui/Select'
import { Loader2, X, Calendar, Clock, MapPin, FileText, UserPlus, Globe } from 'lucide-react'
import type { Event } from '../types'
import { cn } from '../utils/cn'

interface SimpleEventForm {
  title: string
  type: string
  eventDate: string
  startTime: string
  endTime: string
  description: string
  location: string
  isOnline: boolean
  registrationLink: string
  maxParticipants: string
  organizerName: string
  contactEmail: string
}

const EVENT_TYPES = [
  { value: 'HACKATHON', label: 'Hackathon' },
  { value: 'WORKSHOP', label: 'Workshop' },
  { value: 'SEMINAR', label: 'Seminar' },
  { value: 'NETWORKING', label: 'Networking' },
  { value: 'PLACEMENT', label: 'Placement Drive' },
]

interface SimpleEventCreateProps {
  onSubmit?: () => void
}

function useSimpleEventForm() {
  const [form, setForm] = useState<SimpleEventForm>({
    title: '',
    type: 'HACKATHON',
    eventDate: '',
    startTime: '',
    endTime: '',
    description: '',
    location: '',
    isOnline: false,
    registrationLink: '',
    maxParticipants: '',
    organizerName: '',
    contactEmail: '',
  })

  return { form, setForm }
}

export function SimpleEventCreate({ onSubmit }: SimpleEventCreateProps) {
  const { form, setForm } = useSimpleEventForm()
  const queryClient = useQueryClient()
  const [errors, setErrors] = useState<Partial<Record<keyof SimpleEventForm, string>>>({})

  const createMutation = useMutation({
    mutationFn: (body: SimpleEventForm) => api.post<Event>('/events', body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['events'] })
      setForm({
        title: '',
        type: 'HACKATHON',
        eventDate: '',
        startTime: '',
        endTime: '',
        description: '',
        location: '',
        isOnline: false,
        registrationLink: '',
        maxParticipants: '',
        organizerName: '',
        contactEmail: '',
      })
      setErrors({})
      if (onSubmit) {
        onSubmit()
      }
    },
  })

  const validateForm = (): boolean => {
    const newErrors: Partial<Record<keyof SimpleEventForm, string>> = {}

    if (!form.title.trim()) newErrors.title = 'Event title is required'
    if (!form.eventDate.trim()) newErrors.eventDate = 'Event date is required'
    if (!form.startTime.trim()) newErrors.startTime = 'Start time is required'
    if (!form.endTime.trim()) newErrors.endTime = 'End time is required'
    if (!form.description.trim()) newErrors.description = 'Description is required'
    if (!form.location.trim() && !form.isOnline) newErrors.location = 'Location is required for offline events'
    if (form.contactEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.contactEmail)) {
      newErrors.contactEmail = 'Please enter a valid email address'
    }
    if (form.maxParticipants && (parseInt(form.maxParticipants) < 1 || isNaN(parseInt(form.maxParticipants)))) {
      newErrors.maxParticipants = 'Must be at least 1'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!validateForm()) return

    const body = {
      title: form.title.trim(),
      type: form.type.trim() || 'HACKATHON',
      eventDate: form.eventDate.trim(),
      startTime: form.startTime.trim(),
      endTime: form.endTime.trim(),
      description: form.description.trim(),
      location: form.location.trim(),
      isOnline: form.isOnline,
      registrationLink: form.registrationLink.trim(),
      maxParticipants: form.maxParticipants ? String(form.maxParticipants) : '',
      organizerName: form.organizerName.trim(),
      contactEmail: form.contactEmail.trim(),
    }
    createMutation.mutate(body)
  }

  if (createMutation.isPending) {
    return (
      <div className="rounded-2xl border border-white/10 bg-er-800 shadow-card p-8 text-center">
        <Loader2 className="h-8 w-8 mx-auto animate-spin text-er-400" aria-hidden="true" />
        <p className="mt-4 text-body-sm text-ink-400">Creating event…</p>
      </div>
    )
  }

  const inputClassName = (hasError: boolean) =>
    cn(
      'w-full rounded-lg border bg-er-900 px-3 py-2 text-body focus:outline-none focus:ring-2 focus:ring-er-500 transition-colors',
      hasError ? 'border-red-500/50' : 'border-white/12'
    )

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-3xl mx-auto">
      {/* Section: Basic Information */}
      <section className="rounded-2xl border border-white/10 bg-er-800 shadow-card p-5 sm:p-6">
        <div className="flex items-center gap-2.5 mb-5">
          <FileText className="h-5 w-5 text-er-400" />
          <h3 className="font-display font-semibold text-[16px] text-ink-50">Basic Information</h3>
        </div>

        <div className="space-y-4">
          <div>
            <label htmlFor="event-title" className="block text-body-sm font-medium text-ink-200 mb-1.5">
              Event Title <span className="text-er-400">*</span>
            </label>
            <Input
              id="event-title"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g., AI Hackathon 2026"
              className={inputClassName(!!errors.title)}
              error={errors.title}
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="event-type" className="block text-body-sm font-medium text-ink-200 mb-1.5">
                Event Type <span className="text-er-400">*</span>
              </label>
              <Select
                id="event-type"
                options={EVENT_TYPES}
                value={form.type}
                onChange={(e) => setForm({ ...form, type: (e.target as HTMLSelectElement).value })}
                className="w-full rounded-lg border border-white/12 bg-er-900 px-3 py-2 text-body focus:outline-none focus:ring-2 focus:ring-er-500 appearance-none"
              />
            </div>

            <div>
              <label htmlFor="event-date" className="block text-body-sm font-medium text-ink-200 mb-1.5">
                Event Date <span className="text-er-400">*</span>
              </label>
              <div className="relative">
                <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-400 pointer-events-none" />
                <Input
                  id="event-date"
                  type="date"
                  value={form.eventDate}
                  onChange={(e) => setForm({ ...form, eventDate: e.target.value })}
                  className={cn(inputClassName(!!errors.eventDate), 'pl-10')}
                  error={errors.eventDate}
                />
              </div>
            </div>
          </div>

          <div>
            <label htmlFor="event-description" className="block text-body-sm font-medium text-ink-200 mb-1.5">
              Description <span className="text-er-400">*</span>
            </label>
            <textarea
              id="event-description"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Describe what attendees can expect, the agenda, speakers, activities..."
              rows={4}
              className={cn(inputClassName(!!errors.description), 'resize-y min-h-[100px]')}
            />
            {errors.description && <p className="mt-1.5 text-body-sm text-red-400">{errors.description}</p>}
          </div>
        </div>
      </section>

      {/* Section: Schedule */}
      <section className="rounded-2xl border border-white/10 bg-er-800 shadow-card p-5 sm:p-6">
        <div className="flex items-center gap-2.5 mb-5">
          <Clock className="h-5 w-5 text-er-400" />
          <h3 className="font-display font-semibold text-[16px] text-ink-50">Schedule</h3>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="start-time" className="block text-body-sm font-medium text-ink-200 mb-1.5">
              Start Time <span className="text-er-400">*</span>
            </label>
            <Input
              id="start-time"
              type="time"
              value={form.startTime}
              onChange={(e) => setForm({ ...form, startTime: e.target.value })}
              className={inputClassName(!!errors.startTime)}
              error={errors.startTime}
            />
          </div>

          <div>
            <label htmlFor="end-time" className="block text-body-sm font-medium text-ink-200 mb-1.5">
              End Time <span className="text-er-400">*</span>
            </label>
            <Input
              id="end-time"
              type="time"
              value={form.endTime}
              onChange={(e) => setForm({ ...form, endTime: e.target.value })}
              className={inputClassName(!!errors.endTime)}
              error={errors.endTime}
            />
          </div>

          <div>
            <label htmlFor="reg-deadline" className="block text-body-sm font-medium text-ink-200 mb-1.5">
              Registration Deadline
            </label>
            <div className="relative">
              <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-400 pointer-events-none" />
              <Input
                id="reg-deadline"
                type="datetime-local"
                value={form.registrationLink} // reusing field temporarily, should add new field
                onChange={(e) => setForm({ ...form, registrationLink: e.target.value })}
                className={cn(inputClassName(false), 'pl-10')}
              />
            </div>
          </div>

          <div>
            <label htmlFor="max-participants" className="block text-body-sm font-medium text-ink-200 mb-1.5">
              Max Participants
            </label>
            <Input
              id="max-participants"
              type="number"
              min="1"
              value={form.maxParticipants}
              onChange={(e) => setForm({ ...form, maxParticipants: e.target.value })}
              placeholder="Optional"
              className={cn(inputClassName(!!errors.maxParticipants), 'text-body')}
              error={errors.maxParticipants}
            />
          </div>
        </div>
      </section>

      {/* Section: Location */}
      <section className="rounded-2xl border border-white/10 bg-er-800 shadow-card p-5 sm:p-6">
        <div className="flex items-center gap-2.5 mb-5">
          <MapPin className="h-5 w-5 text-er-400" />
          <h3 className="font-display font-semibold text-[16px] text-ink-50">Location</h3>
        </div>

        <div className="space-y-4">
          <label className="inline-flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={form.isOnline}
              onChange={(e) => setForm({ ...form, isOnline: e.target.checked, location: e.target.checked ? '' : form.location })}
              className="h-4 w-4 rounded border-white/12 bg-er-900 text-er-500 focus:ring-er-500 focus:ring-2"
            />
            <span className="text-body text-ink-200">Online Event</span>
          </label>

          {!form.isOnline && (
            <div>
              <label htmlFor="event-location" className="block text-body-sm font-medium text-ink-200 mb-1.5">
                Venue <span className="text-er-400">*</span>
              </label>
              <div className="relative">
                <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-400 pointer-events-none" />
                <Input
                  id="event-location"
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                  placeholder="e.g., Innovation Hall A, Campus Center"
                  className={cn(inputClassName(!!errors.location), 'pl-10')}
                  error={errors.location}
                />
              </div>
            </div>
          )}

          {form.isOnline && (
            <div>
              <label htmlFor="meeting-link" className="block text-body-sm font-medium text-ink-200 mb-1.5">
                Meeting Link
              </label>
              <div className="relative">
                <Globe className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-400 pointer-events-none" />
                <Input
                  id="meeting-link"
                  type="url"
                  value={form.registrationLink}
                  onChange={(e) => setForm({ ...form, registrationLink: e.target.value })}
                  placeholder="https://meet.google.com/... or https://zoom.us/..."
                  className={cn(inputClassName(false), 'pl-10')}
                />
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Section: Registration Details */}
      <section className="rounded-2xl border border-white/10 bg-er-800 shadow-card p-5 sm:p-6">
        <div className="flex items-center gap-2.5 mb-5">
          <UserPlus className="h-5 w-5 text-er-400" />
          <h3 className="font-display font-semibold text-[16px] text-ink-50">Registration Details</h3>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="reg-link" className="block text-body-sm font-medium text-ink-200 mb-1.5">
              Registration Link
            </label>
            <div className="relative">
              <Globe className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-400 pointer-events-none" />
              <Input
                id="reg-link"
                type="url"
                value={form.registrationLink}
                onChange={(e) => setForm({ ...form, registrationLink: e.target.value })}
                placeholder="https://your-registration-form.com"
                className={cn(inputClassName(false), 'pl-10')}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Section: Organizer Info */}
      <section className="rounded-2xl border border-white/10 bg-er-800 shadow-card p-5 sm:p-6">
        <div className="flex items-center gap-2.5 mb-5">
          <UserPlus className="h-5 w-5 text-er-400" />
          <h3 className="font-display font-semibold text-[16px] text-ink-50">Organizer Information</h3>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="organizer-name" className="block text-body-sm font-medium text-ink-200 mb-1.5">
              Organizer Name
            </label>
            <Input
              id="organizer-name"
              value={form.organizerName}
              onChange={(e) => setForm({ ...form, organizerName: e.target.value })}
              placeholder="Your name or organization"
              className={inputClassName(false)}
            />
          </div>

          <div>
            <label htmlFor="contact-email" className="block text-body-sm font-medium text-ink-200 mb-1.5">
              Contact Email
            </label>
            <Input
              id="contact-email"
              type="email"
              value={form.contactEmail}
              onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
              placeholder="contact@example.com"
              className={cn(inputClassName(!!errors.contactEmail))}
              error={errors.contactEmail}
            />
          </div>
        </div>
      </section>

      {/* Actions */}
      <div className="flex items-center justify-end gap-3 pt-2 border-t border-white/10">
        <Button
          type="button"
          variant="ghost"
          onClick={() => {
            setForm({
              title: '', type: 'HACKATHON', eventDate: '', startTime: '', endTime: '',
              description: '', location: '', isOnline: false, registrationLink: '',
              maxParticipants: '', organizerName: '', contactEmail: ''
            })
            setErrors({})
            onSubmit?.()
          }}
        >
          <X className="h-4 w-4 mr-1.5" /> Cancel
        </Button>
        <Button
          type="submit"
          variant="accent"
          disabled={createMutation.isPending}
          loading={createMutation.isPending}
        >
          Create Event
        </Button>
      </div>
    </form>
  )
}