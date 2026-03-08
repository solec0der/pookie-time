'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ArrowLeft,
  CalendarCheck,
  Clock,
  Heart,
  Sparkles,
  Trash2,
  Edit,
  MapPin,
  Camera,
  ChevronDown,
  ChevronUp,
} from 'lucide-react'
import { useAuth } from '@/components/providers/AuthProvider'
import { Badge, Button, Card, Input } from '@/components/ui'
import { db } from '@/lib/firebase'
import { dateIdeasCollection, plansCollection } from '@/lib/firestore-collections'
import {
  Timestamp,
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  orderBy,
  query,
} from 'firebase/firestore'
import type { DateIdea, Plan, Shift, MemoryLocation, Memory } from '@/types'
import {
  addDays,
  format,
  startOfDay,
  isPast,
} from 'date-fns'
import { LocationPicker } from '@/components/LocationPicker'
import { EditPlanModal } from '@/components/EditPlanModal'

function toDateKey(d: Date) {
  return format(d, 'yyyy-MM-dd')
}

function parseTimeToMinutes(time: string): number | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(time.trim())
  if (!m) return null
  const hh = Number(m[1])
  const mm = Number(m[2])
  if (!Number.isFinite(hh) || !Number.isFinite(mm)) return null
  if (hh < 0 || hh > 23 || mm < 0 || mm > 59) return null
  return hh * 60 + mm
}

type DayStatus = 'free' | 'goodEvening' | 'busy'

function computeDayStatus(shift: Shift | null): { status: DayStatus; label: string } {
  if (!shift) return { status: 'free', label: 'Free day' }
  if (shift.shiftType === 'spät') return { status: 'busy', label: 'Late shift' }
  const endMins = parseTimeToMinutes(shift.endTime)
  if (endMins !== null && endMins <= 15 * 60) return { status: 'goodEvening', label: 'Good evening' }
  return { status: 'busy', label: 'Early shift' }
}

function toDate(dateValue: Timestamp | Date | string | unknown): Date {
  if (dateValue instanceof Timestamp) return dateValue.toDate()
  if (dateValue instanceof Date) return dateValue
  return new Date(dateValue as string)
}

export default function PlannerPage() {
  const { user, loading } = useAuth()
  const router = useRouter()

  const [shifts, setShifts] = useState<Shift[]>([])
  const [plans, setPlans] = useState<Plan[]>([])
  const [ideas, setIdeas] = useState<DateIdea[]>([])
  const [loadingData, setLoadingData] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [dateInput, setDateInput] = useState(() => format(new Date(), 'yyyy-MM-dd'))
  const [timeInput, setTimeInput] = useState('19:00')
  const [ideaId, setIdeaId] = useState<string>('')
  const [title, setTitle] = useState('')
  const [note, setNote] = useState('')
  const [location, setLocation] = useState<MemoryLocation | null>(null)
  const [saving, setSaving] = useState(false)

  const [editingPlan, setEditingPlan] = useState<Plan | null>(null)
  const [showPastPlans, setShowPastPlans] = useState(false)

  useEffect(() => {
    if (!loading && !user) router.push('/login')
  }, [user, loading, router])

  useEffect(() => {
    async function fetchAll() {
      if (!user || typeof window === 'undefined') return
      setLoadingData(true)
      setError(null)

      try {
        const shiftsRef = query(
          collection(db, 'shifts'),
          orderBy('date', 'asc')
        )
        const plansRef = query(plansCollection(db), orderBy('date', 'asc'))
        const ideasRef = query(dateIdeasCollection(db), orderBy('createdAt', 'desc'))

        const [shiftsSnapshot, plansSnapshot, ideasSnapshot] = await Promise.all([
          getDocs(shiftsRef),
          getDocs(plansRef),
          getDocs(ideasRef),
        ])

        const fetchedShifts = shiftsSnapshot.docs.map(d => ({ id: d.id, ...d.data() })) as Shift[]
        const fetchedPlans = plansSnapshot.docs.map(d => ({ id: d.id, ...d.data() })) as Plan[]
        const fetchedIdeas = ideasSnapshot.docs.map(d => ({ id: d.id, ...d.data() })) as DateIdea[]

        setShifts(fetchedShifts)
        setPlans(fetchedPlans)
        setIdeas(fetchedIdeas)
      } catch (e) {
        console.error('Error fetching planner data:', e)
        setError('Failed to load planner data.')
      } finally {
        setLoadingData(false)
      }
    }

    if (user) fetchAll()
  }, [user])

  const shiftsByDay = useMemo(() => {
    const map = new Map<string, Shift[]>()
    for (const s of shifts) {
      const d = toDate(s.date)
      const key = toDateKey(d)
      if (!map.has(key)) map.set(key, [])
      map.get(key)!.push(s)
    }
    return map
  }, [shifts])

  const plansByDay = useMemo(() => {
    const map = new Map<string, Plan[]>()
    for (const p of plans) {
      const d = toDate(p.date)
      const key = toDateKey(d)
      if (!map.has(key)) map.set(key, [])
      map.get(key)!.push(p)
    }
    return map
  }, [plans])

  const days = useMemo(() => {
    const start = startOfDay(new Date())
    return Array.from({ length: 31 }, (_, i) => addDays(start, i))
  }, [])

  const { upcomingPlans, pastPlans } = useMemo(() => {
    const now = new Date()
    const upcoming: Plan[] = []
    const past: Plan[] = []
    
    plans.forEach(p => {
      const planDate = toDate(p.date)
      if (planDate >= now) {
        upcoming.push(p)
      } else {
        past.push(p)
      }
    })
    
    upcoming.sort((a, b) => {
      const aDate = toDate(a.date).getTime()
      const bDate = toDate(b.date).getTime()
      return aDate - bDate
    })
    
    past.sort((a, b) => {
      const aDate = toDate(a.date).getTime()
      const bDate = toDate(b.date).getTime()
      return bDate - aDate // Most recent first
    })
    
    return { upcomingPlans: upcoming.slice(0, 5), pastPlans: past }
  }, [plans])

  useEffect(() => {
    const selected = ideas.find(i => i.id === ideaId)
    if (selected) setTitle(prev => (prev.trim() ? prev : selected.title))
  }, [ideaId, ideas])

  const schedulePlan = async () => {
    if (!user) return
    if (!title.trim()) return
    if (!dateInput) return
    if (!timeInput) return

    setSaving(true)
    setError(null)
    try {
      const dt = new Date(`${dateInput}T${timeInput}:00`)
      const when = Timestamp.fromDate(dt)
      const now = Timestamp.now()

      const payload: Record<string, unknown> = {
        date: when,
        title: title.trim(),
        createdAt: now,
        updatedAt: now,
      }
      if (note.trim()) payload.note = note.trim()
      if (ideaId) payload.sourceIdeaId = ideaId
      if (location) payload.location = location

      const ref = await addDoc(plansCollection(db), payload)
      const newPlan: Plan = { 
        id: ref.id, 
        date: when,
        title: title.trim(),
        note: note.trim() || undefined,
        location: location || undefined,
        sourceIdeaId: ideaId || undefined,
        createdAt: now,
        updatedAt: now,
      }
      setPlans(prev => [...prev, newPlan].sort((a, b) => {
        const aDate = toDate(a.date).getTime()
        const bDate = toDate(b.date).getTime()
        return aDate - bDate
      }))

      setIdeaId('')
      setTitle('')
      setNote('')
      setLocation(null)
    } catch (e) {
      console.error('Error scheduling plan:', e)
      setError('Failed to schedule plan.')
    } finally {
      setSaving(false)
    }
  }

  const removePlan = async (p: Plan) => {
    const ok = window.confirm('Delete this plan?')
    if (!ok) return
    try {
      await deleteDoc(doc(db, 'plans', p.id))
      setPlans(prev => prev.filter(x => x.id !== p.id))
    } catch (e) {
      console.error('Error deleting plan:', e)
      setError('Failed to delete plan.')
    }
  }

  const handleUpdatePlan = (updatedPlan: Plan) => {
    setPlans(prev => prev.map(p => p.id === updatedPlan.id ? updatedPlan : p))
  }

  const handleCreateMemoryFromPlan = async (plan: Plan) => {
    // Navigate to memories page with pre-filled data
    const params = new URLSearchParams({
      title: plan.title,
      date: format(toDate(plan.date), 'yyyy-MM-dd'),
      note: plan.note || '',
    })
    if (plan.location) {
      params.set('location', JSON.stringify(plan.location))
    }
    router.push(`/memories?createFrom=plan&${params.toString()}`)
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <motion.div animate={{ rotate: 360 }} transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}>
          <Heart className="w-12 h-12 text-peach-400" fill="currentColor" />
        </motion.div>
      </div>
    )
  }

  if (!user) return null

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-50 glass border-b border-cream-200/50">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center gap-4">
          <Link href="/">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="w-4 h-4" />
            </Button>
          </Link>
          <div className="flex items-center gap-2">
            <div className="bg-gradient-to-br from-sage-100 to-sage-200 p-2 rounded-xl">
              <CalendarCheck className="w-5 h-5 text-sage-700" />
            </div>
            <span className="font-display font-semibold text-lg text-sage-800">Planner</span>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8 space-y-6">
        <Card variant="glass" className="bg-gradient-to-br from-peach-50/80 to-lavender-50/80">
          <h2 className="heading-2 mb-1">Find a good day</h2>
          <p className="text-sage-600 text-sm">
            Uses Björn&apos;s shifts to gently highlight free days and good evenings.
          </p>
        </Card>

        <Card>
          <h3 className="heading-3 mb-4 flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-lavender-500" />
            Schedule a date
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <Input
              id="plan-date"
              label="Date"
              type="date"
              value={dateInput}
              onChange={e => setDateInput(e.target.value)}
            />
            <Input
              id="plan-time"
              label="Time"
              type="time"
              value={timeInput}
              onChange={e => setTimeInput(e.target.value)}
            />
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-sage-600 mb-1.5">Pick from Date Jar (optional)</label>
              <div className="inline-flex items-center gap-2 bg-cream-50 rounded-2xl px-4 py-3 border border-cream-200 w-full">
                <Sparkles className="w-4 h-4 text-sage-500" />
                <select
                  value={ideaId}
                  onChange={e => {
                    const id = e.target.value
                    setIdeaId(id)
                    const selected = ideas.find(i => i.id === id)
                    if (selected) setTitle(selected.title)
                  }}
                  className="bg-transparent text-sm text-sage-700 focus:outline-none w-full"
                >
                  <option value="">No idea selected</option>
                  {ideas.map(i => (
                    <option key={i.id} value={i.id}>
                      {i.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="md:col-span-2">
              <Input
                id="plan-title"
                label="Title"
                placeholder="Date night 💕"
                value={title}
                onChange={e => setTitle(e.target.value)}
              />
            </div>
            <div className="md:col-span-2">
              <label htmlFor="plan-note" className="block text-sm font-medium text-sage-600 mb-1.5">
                Note (optional)
              </label>
              <textarea
                id="plan-note"
                value={note}
                onChange={e => setNote(e.target.value)}
                placeholder="Anything we should remember?"
                className="w-full px-4 py-3 bg-white/80 backdrop-blur-sm border border-cream-300 rounded-xl text-sage-800 placeholder:text-sage-400 focus:outline-none focus:ring-2 focus:ring-peach-300 focus:border-peach-300 transition-all duration-200 min-h-[80px] resize-none"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-sage-600 mb-1.5">
                <MapPin className="w-4 h-4 inline mr-1" />
                Location (optional)
              </label>
              <LocationPicker value={location} onChange={setLocation} />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-sage-500">{plans.length} plan(s) saved</p>
            <Button onClick={schedulePlan} disabled={!title.trim()} isLoading={saving}>
              <CalendarCheck className="w-4 h-4" />
              Schedule
            </Button>
          </div>

          {error && <p className="mt-3 text-sm text-coral-600">{error}</p>}
        </Card>

        {/* Upcoming Plans */}
        <Card>
          <h3 className="heading-3 mb-4">Upcoming plans</h3>
          {loadingData ? (
            <div className="flex items-center justify-center py-10">
              <motion.div animate={{ rotate: 360 }} transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}>
                <Heart className="w-8 h-8 text-peach-300" fill="currentColor" />
              </motion.div>
            </div>
          ) : upcomingPlans.length === 0 ? (
            <p className="text-sage-600 text-sm">No planned dates yet. Add one above ✨</p>
          ) : (
            <div className="space-y-3">
              {upcomingPlans.map(p => {
                const d = toDate(p.date)
                return (
                  <div key={p.id} className="bg-cream-50 rounded-2xl p-4 border border-cream-200/60">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-sage-800 truncate">{p.title}</p>
                        <div className="flex items-center gap-2 text-sm text-sage-500 mt-1">
                          <Clock className="w-4 h-4" />
                          <span>{format(d, 'EEE, MMM d • HH:mm')}</span>
                        </div>
                        {p.location && (
                          <div className="flex items-center gap-2 text-sm text-sage-500 mt-1">
                            <MapPin className="w-4 h-4" />
                            <span>{p.location.name}</span>
                          </div>
                        )}
                        {p.note && <p className="text-sm text-sage-700 mt-2 whitespace-pre-wrap">{p.note}</p>}
                      </div>
                      <div className="flex items-center gap-1">
                        <Button variant="ghost" size="sm" onClick={() => setEditingPlan(p)}>
                          <Edit className="w-4 h-4 text-sage-500" />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => removePlan(p)}>
                          <Trash2 className="w-4 h-4 text-sage-500" />
                        </Button>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </Card>

        {/* Past Plans */}
        {pastPlans.length > 0 && (
          <Card>
            <button 
              onClick={() => setShowPastPlans(!showPastPlans)}
              className="w-full flex items-center justify-between"
            >
              <h3 className="heading-3">Past dates ({pastPlans.length})</h3>
              {showPastPlans ? <ChevronUp className="w-5 h-5 text-sage-500" /> : <ChevronDown className="w-5 h-5 text-sage-500" />}
            </button>
            
            <AnimatePresence>
              {showPastPlans && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden"
                >
                  <div className="space-y-3 mt-4">
                    {pastPlans.map(p => {
                      const d = toDate(p.date)
                      return (
                        <div key={p.id} className="bg-sage-50 rounded-2xl p-4 border border-sage-100/60">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0 flex-1">
                              <p className="font-semibold text-sage-700 truncate">{p.title}</p>
                              <div className="flex items-center gap-2 text-sm text-sage-500 mt-1">
                                <Clock className="w-4 h-4" />
                                <span>{format(d, 'EEE, MMM d, yyyy • HH:mm')}</span>
                              </div>
                              {p.location && (
                                <div className="flex items-center gap-2 text-sm text-sage-500 mt-1">
                                  <MapPin className="w-4 h-4" />
                                  <span>{p.location.name}</span>
                                </div>
                              )}
                              {p.note && <p className="text-sm text-sage-600 mt-2 whitespace-pre-wrap">{p.note}</p>}
                            </div>
                            <div className="flex items-center gap-1">
                              <Button 
                                variant="ghost" 
                                size="sm" 
                                onClick={() => handleCreateMemoryFromPlan(p)}
                                title="Create memory from this date"
                              >
                                <Camera className="w-4 h-4 text-amber-500" />
                              </Button>
                              <Button variant="ghost" size="sm" onClick={() => setEditingPlan(p)}>
                                <Edit className="w-4 h-4 text-sage-500" />
                              </Button>
                              <Button variant="ghost" size="sm" onClick={() => removePlan(p)}>
                                <Trash2 className="w-4 h-4 text-sage-500" />
                              </Button>
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </Card>
        )}

        {/* Next 30 Days */}
        <Card>
          <h3 className="heading-3 mb-4">Next 30 days</h3>
          {loadingData ? (
            <div className="flex items-center justify-center py-10">
              <motion.div animate={{ rotate: 360 }} transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}>
                <Heart className="w-8 h-8 text-peach-300" fill="currentColor" />
              </motion.div>
            </div>
          ) : (
            <div className="space-y-2">
              {days.map(day => {
                const key = toDateKey(day)
                const dayShift = (shiftsByDay.get(key) || [])[0] || null
                const dayPlans = plansByDay.get(key) || []
                const { status, label } = computeDayStatus(dayShift)

                const badgeVariant =
                  status === 'free' ? 'success' : status === 'goodEvening' ? 'warning' : 'default'

                return (
                  <button
                    key={key}
                    onClick={() => setDateInput(key)}
                    className="w-full text-left"
                  >
                    <div className="bg-white/70 rounded-2xl p-4 border border-cream-200/60 hover:border-peach-200/70 hover:shadow-soft transition-all">
                      <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="font-medium text-sage-800">
                            {format(day, 'EEE, MMM d')}
                          </p>
                          <p className="text-xs text-sage-500 mt-1">
                            {dayShift
                              ? `${label} • ${dayShift.startTime}-${dayShift.endTime} • ${dayShift.location}`
                              : label}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant={badgeVariant as 'default' | 'success' | 'warning'}>{label}</Badge>
                          {dayPlans.length > 0 && (
                            <Badge variant="success">{dayPlans.length} plan{dayPlans.length > 1 ? 's' : ''}</Badge>
                          )}
                        </div>
                      </div>
                    </div>
                  </button>
                )
              })}
            </div>
          )}
        </Card>
      </main>

      {/* Edit Plan Modal */}
      {editingPlan && (
        <EditPlanModal
          plan={editingPlan}
          isOpen={!!editingPlan}
          onClose={() => setEditingPlan(null)}
          onSave={handleUpdatePlan}
          onCreateMemory={handleCreateMemoryFromPlan}
        />
      )}
    </div>
  )
}
