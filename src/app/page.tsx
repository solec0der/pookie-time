'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { 
  Heart, 
  Calendar, 
  Upload, 
  Link2, 
  LogOut, 
  Clock, 
  MapPin,
  ChevronRight,
  Sparkles,
  Dice5,
  CalendarCheck,
  Image as ImageIcon,
  HeartHandshake
} from 'lucide-react'
import { useAuth } from '@/components/providers/AuthProvider'
import { useUserProfile } from '@/components/providers/UserProfileProvider'
import { Button, Card, Badge } from '@/components/ui'
import { collection, query, orderBy, limit, getDocs, where, Timestamp } from 'firebase/firestore'
import { db } from '@/lib/firebase'
import { Plan, Shift } from '@/types'
import { format, isToday, isTomorrow, startOfDay } from 'date-fns'
import Link from 'next/link'

export default function HomePage() {
  const { user, loading, signOut } = useAuth()
  const { getText, isLinked, isPookie, partner, ensureProfile } = useUserProfile()
  const router = useRouter()
  const [upcomingShifts, setUpcomingShifts] = useState<Shift[]>([])
  const [loadingShifts, setLoadingShifts] = useState(true)
  const [upcomingPlans, setUpcomingPlans] = useState<Plan[]>([])
  const [loadingPlans, setLoadingPlans] = useState(true)

  // Ensure user profile exists when they first load the page
  useEffect(() => {
    if (user && !loading) {
      ensureProfile()
    }
  }, [user, loading, ensureProfile])

  useEffect(() => {
    if (!loading && !user) {
      router.push('/login')
    }
  }, [user, loading, router])

  useEffect(() => {
    async function fetchUpcomingShifts() {
      if (!user || typeof window === 'undefined') return

      try {
        const shiftsRef = collection(db, 'shifts')
        const today = startOfDay(new Date())
        const q = query(
          shiftsRef,
          where('date', '>=', Timestamp.fromDate(today)),
          orderBy('date', 'asc'),
          limit(5)
        )
        const snapshot = await getDocs(q)
        const shifts = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        })) as Shift[]
        setUpcomingShifts(shifts)
      } catch (error) {
        console.error('Error fetching shifts:', error)
      } finally {
        setLoadingShifts(false)
      }
    }

    if (user) {
      fetchUpcomingShifts()
    }
  }, [user])

  useEffect(() => {
    async function fetchUpcomingPlans() {
      if (!user || typeof window === 'undefined') return

      try {
        const plansRef = collection(db, 'plans')
        const now = new Date()
        const q = query(
          plansRef,
          where('date', '>=', Timestamp.fromDate(now)),
          orderBy('date', 'asc'),
          limit(3)
        )
        const snapshot = await getDocs(q)
        const plans = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        })) as Plan[]
        setUpcomingPlans(plans)
      } catch (error) {
        console.error('Error fetching plans:', error)
      } finally {
        setLoadingPlans(false)
      }
    }

    if (user) {
      fetchUpcomingPlans()
    }
  }, [user])

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
        >
          <Heart className="w-12 h-12 text-peach-400" fill="currentColor" />
        </motion.div>
      </div>
    )
  }

  if (!user) return null

  const getDateLabel = (timestamp: Timestamp) => {
    const date = timestamp.toDate()
    if (isToday(date)) return 'Today'
    if (isTomorrow(date)) return 'Tomorrow'
    return format(date, 'EEE, MMM d')
  }

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="sticky top-0 z-50 glass border-b border-cream-200/50">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <div className="bg-gradient-to-br from-peach-100 to-coral-100 p-2 rounded-xl">
              <Heart className="w-6 h-6 text-coral-500" fill="currentColor" />
            </div>
            <span className="font-display font-bold text-xl gradient-text">pookie-time</span>
          </Link>
          
          <div className="flex items-center gap-3">
            {user.photoURL && (
              <img 
                src={user.photoURL} 
                alt={user.displayName || 'User'} 
                className="w-9 h-9 rounded-full border-2 border-peach-200"
              />
            )}
            <Button variant="ghost" size="sm" onClick={signOut}>
              <LogOut className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4 py-8">
        {/* Welcome Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="heading-2 mb-2">
            Hey there, {user.displayName?.split(' ')[0]} 💕
          </h1>
          <p className="text-sage-600">
            {getText(
              `Here's what's coming up for ${partner?.displayName || 'your pookie'}`,
              "Here's what's coming up for you"
            )}
          </p>
        </motion.div>

        {/* Quick Actions */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8"
        >
          <Link href="/upload">
            <Card hover className="h-full">
              <div className="flex items-center gap-4">
                <div className="bg-gradient-to-br from-peach-100 to-coral-100 p-3 rounded-2xl">
                  <Upload className="w-6 h-6 text-coral-500" />
                </div>
                <div>
                  <h3 className="font-semibold text-sage-800">Upload Schedule</h3>
                  <p className="text-sm text-sage-500">Add new PDF</p>
                </div>
                <ChevronRight className="w-5 h-5 text-sage-400 ml-auto" />
              </div>
            </Card>
          </Link>

          <Link href="/calendar">
            <Card hover className="h-full">
              <div className="flex items-center gap-4">
                <div className="bg-gradient-to-br from-lavender-100 to-lavender-200 p-3 rounded-2xl">
                  <Calendar className="w-6 h-6 text-lavender-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-sage-800">Calendar</h3>
                  <p className="text-sm text-sage-500">View all shifts</p>
                </div>
                <ChevronRight className="w-5 h-5 text-sage-400 ml-auto" />
              </div>
            </Card>
          </Link>

          <Link href="/settings">
            <Card hover className="h-full">
              <div className="flex items-center gap-4">
                <div className="bg-gradient-to-br from-sage-100 to-sage-200 p-3 rounded-2xl">
                  <Link2 className="w-6 h-6 text-sage-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-sage-800">iCal Link</h3>
                  <p className="text-sm text-sage-500">Sync calendar</p>
                </div>
                <ChevronRight className="w-5 h-5 text-sage-400 ml-auto" />
              </div>
            </Card>
          </Link>

          <Link href="/planner">
            <Card hover className="h-full">
              <div className="flex items-center gap-4">
                <div className="bg-gradient-to-br from-sage-100 to-sage-200 p-3 rounded-2xl">
                  <CalendarCheck className="w-6 h-6 text-sage-700" />
                </div>
                <div>
                  <h3 className="font-semibold text-sage-800">Planner</h3>
                  <p className="text-sm text-sage-500">Find a good day</p>
                </div>
                <ChevronRight className="w-5 h-5 text-sage-400 ml-auto" />
              </div>
            </Card>
          </Link>

          <Link href="/date-jar">
            <Card hover className="h-full">
              <div className="flex items-center gap-4">
                <div className="bg-gradient-to-br from-lavender-100 to-lavender-200 p-3 rounded-2xl">
                  <Dice5 className="w-6 h-6 text-lavender-700" />
                </div>
                <div>
                  <h3 className="font-semibold text-sage-800">Date Jar</h3>
                  <p className="text-sm text-sage-500">Pick an idea</p>
                </div>
                <ChevronRight className="w-5 h-5 text-sage-400 ml-auto" />
              </div>
            </Card>
          </Link>

          <Link href="/memories">
            <Card hover className="h-full">
              <div className="flex items-center gap-4">
                <div className="bg-gradient-to-br from-peach-100 to-lavender-100 p-3 rounded-2xl">
                  <ImageIcon className="w-6 h-6 text-coral-500" />
                </div>
                <div>
                  <h3 className="font-semibold text-sage-800">Memories</h3>
                  <p className="text-sm text-sage-500">Your timeline</p>
                </div>
                <ChevronRight className="w-5 h-5 text-sage-400 ml-auto" />
              </div>
            </Card>
          </Link>

          {/* Link with Pookie - only show if not linked and is owner */}
          {!isLinked && !isPookie && (
            <Link href="/link-pookie">
              <Card hover className="h-full bg-gradient-to-br from-coral-50 to-peach-50 border-coral-200/50">
                <div className="flex items-center gap-4">
                  <div className="bg-gradient-to-br from-coral-100 to-peach-100 p-3 rounded-2xl">
                    <HeartHandshake className="w-6 h-6 text-coral-500" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-sage-800">Link with Pookie</h3>
                    <p className="text-sm text-coral-500">Invite your love 💕</p>
                  </div>
                  <ChevronRight className="w-5 h-5 text-coral-400 ml-auto" />
                </div>
              </Card>
            </Link>
          )}
        </motion.div>

        {/* Upcoming Shifts */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <div className="flex items-center justify-between mb-4">
            <h2 className="heading-3 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-lavender-400" />
              {getText(
                `${partner?.displayName || 'Pookie'}'s Upcoming Shifts`,
                'Your Upcoming Shifts'
              )}
            </h2>
            <Link href="/calendar" className="link text-sm">
              View all
            </Link>
          </div>

          {loadingShifts ? (
            <Card>
              <div className="flex items-center justify-center py-8">
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
                >
                  <Heart className="w-8 h-8 text-peach-300" fill="currentColor" />
                </motion.div>
              </div>
            </Card>
          ) : upcomingShifts.length > 0 ? (
            <div className="space-y-3">
              {upcomingShifts.map((shift, index) => (
                <motion.div
                  key={shift.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.1 * index }}
                >
                  <Card hover>
                    <div className="flex items-center gap-4">
                      <div className="text-center min-w-[60px]">
                        <p className="text-xs text-sage-500 uppercase tracking-wide">
                          {getDateLabel(shift.date)}
                        </p>
                        <p className="text-2xl font-bold text-sage-800">
                          {format(shift.date.toDate(), 'd')}
                        </p>
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <Clock className="w-4 h-4 text-sage-400" />
                          <span className="font-medium text-sage-800">
                            {shift.startTime} - {shift.endTime}
                          </span>
                          <Badge variant={shift.shiftType}>
                            {shift.shiftType === 'früh' ? 'Early' : 'Late'}
                          </Badge>
                        </div>
                        <div className="flex items-center gap-2 text-sm text-sage-500">
                          <MapPin className="w-4 h-4" />
                          <span>{shift.location}</span>
                          {shift.role && (
                            <span className="text-sage-400">• {shift.role}</span>
                          )}
                        </div>
                      </div>
                    </div>
                  </Card>
                </motion.div>
              ))}
            </div>
          ) : (
            <Card>
              <div className="text-center py-8">
                <div className="inline-flex items-center justify-center w-16 h-16 bg-cream-100 rounded-full mb-4">
                  <Calendar className="w-8 h-8 text-sage-400" />
                </div>
                <h3 className="font-semibold text-sage-700 mb-2">No upcoming shifts</h3>
                <p className="text-sage-500 text-sm mb-4">
                  Upload a schedule PDF to get started
                </p>
                <Link href="/upload">
                  <Button size="sm">
                    <Upload className="w-4 h-4" />
                    Upload Schedule
                  </Button>
                </Link>
              </div>
            </Card>
          )}
        </motion.div>

        {/* Upcoming Plans */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
          className="mt-6"
        >
          <div className="flex items-center justify-between mb-4">
            <h2 className="heading-3 flex items-center gap-2">
              <CalendarCheck className="w-5 h-5 text-sage-500" />
              Upcoming Plans
            </h2>
            <Link href="/planner" className="link text-sm">
              Open planner
            </Link>
          </div>

          {loadingPlans ? (
            <Card>
              <div className="flex items-center justify-center py-8">
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
                >
                  <Heart className="w-8 h-8 text-peach-300" fill="currentColor" />
                </motion.div>
              </div>
            </Card>
          ) : upcomingPlans.length > 0 ? (
            <div className="space-y-3">
              {upcomingPlans.map((plan, index) => (
                <motion.div
                  key={plan.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.1 * index }}
                >
                  <Card hover>
                    <div className="flex items-center gap-4">
                      <div className="text-center min-w-[60px]">
                        <p className="text-xs text-sage-500 uppercase tracking-wide">
                          {getDateLabel(plan.date)}
                        </p>
                        <p className="text-2xl font-bold text-sage-800">
                          {format(plan.date.toDate(), 'd')}
                        </p>
                      </div>
                      <div className="flex-1">
                        <p className="font-medium text-sage-800">{plan.title}</p>
                        <div className="flex items-center gap-2 text-sm text-sage-500 mt-1">
                          <Clock className="w-4 h-4" />
                          <span>{format(plan.date.toDate(), 'HH:mm')}</span>
                        </div>
                      </div>
                    </div>
                  </Card>
                </motion.div>
              ))}
            </div>
          ) : (
            <Card>
              <div className="text-center py-8">
                <h3 className="font-semibold text-sage-700 mb-2">No plans yet</h3>
                <p className="text-sage-500 text-sm mb-4">Schedule a cute date in the planner ✨</p>
                <Link href="/planner">
                  <Button size="sm">
                    <CalendarCheck className="w-4 h-4" />
                    Open Planner
                  </Button>
                </Link>
              </div>
            </Card>
          )}
        </motion.div>

        {/* Partner Info Card */}
        {isLinked && partner && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="mt-8"
          >
            <Card variant="glass" className="bg-gradient-to-br from-peach-50/80 to-lavender-50/80">
              <div className="flex items-center gap-4">
                {partner.photoURL ? (
                  <img 
                    src={partner.photoURL} 
                    alt={partner.displayName} 
                    className="w-16 h-16 rounded-2xl shadow-soft object-cover"
                  />
                ) : (
                  <div className="bg-white/80 p-4 rounded-2xl shadow-soft">
                    <Heart className="w-10 h-10 text-coral-400" fill="currentColor" />
                  </div>
                )}
                <div>
                  <h3 className="font-display font-bold text-lg text-sage-800">{partner.displayName}</h3>
                  <p className="text-sage-600 text-sm">
                    {getText('Your pookie 💕', 'Your love 💕')}
                  </p>
                  <p className="text-sage-500 text-xs mt-1">Connected together on pookie-time</p>
                </div>
              </div>
            </Card>
          </motion.div>
        )}
      </main>
    </div>
  )
}

