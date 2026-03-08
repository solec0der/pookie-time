'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { 
  Heart, 
  Calendar as CalendarIcon, 
  List,
  ArrowLeft
} from 'lucide-react'
import { useAuth } from '@/components/providers/AuthProvider'
import { Button, Card } from '@/components/ui'
import { Calendar } from '@/components/Calendar'
import { ShiftList } from '@/components/ShiftList'
import { collection, query, orderBy, getDocs } from 'firebase/firestore'
import { db } from '@/lib/firebase'
import { Shift, Plan, Memory } from '@/types'
import Link from 'next/link'

type ViewMode = 'calendar' | 'list'

export default function CalendarPage() {
  const { user, loading } = useAuth()
  const router = useRouter()
  const [shifts, setShifts] = useState<Shift[]>([])
  const [plans, setPlans] = useState<Plan[]>([])
  const [memories, setMemories] = useState<Memory[]>([])
  const [loadingData, setLoadingData] = useState(true)
  const [viewMode, setViewMode] = useState<ViewMode>('calendar')

  useEffect(() => {
    if (!loading && !user) {
      router.push('/login')
    }
  }, [user, loading, router])

  useEffect(() => {
    async function fetchAllData() {
      if (!user || typeof window === 'undefined') return

      try {
        const shiftsRef = query(collection(db, 'shifts'), orderBy('date', 'asc'))
        const plansRef = query(collection(db, 'plans'), orderBy('date', 'asc'))
        const memoriesRef = query(collection(db, 'memories'), orderBy('date', 'asc'))

        const [shiftsSnapshot, plansSnapshot, memoriesSnapshot] = await Promise.all([
          getDocs(shiftsRef),
          getDocs(plansRef),
          getDocs(memoriesRef),
        ])

        setShifts(shiftsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Shift[])
        setPlans(plansSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Plan[])
        setMemories(memoriesSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Memory[])
      } catch (error) {
        console.error('Error fetching data:', error)
      } finally {
        setLoadingData(false)
      }
    }

    if (user) {
      fetchAllData()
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

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="sticky top-0 z-50 glass border-b border-cream-200/50">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/">
              <Button variant="ghost" size="sm">
                <ArrowLeft className="w-4 h-4" />
              </Button>
            </Link>
            <div className="flex items-center gap-2">
              <div className="bg-gradient-to-br from-lavender-100 to-lavender-200 p-2 rounded-xl">
                <CalendarIcon className="w-5 h-5 text-lavender-600" />
              </div>
              <span className="font-display font-semibold text-lg text-sage-800">Schedule</span>
            </div>
          </div>

          {/* View Toggle */}
          <div className="flex bg-cream-100 rounded-xl p-1">
            <button
              onClick={() => setViewMode('calendar')}
              className={`
                px-3 py-1.5 rounded-lg text-sm font-medium transition-all
                ${viewMode === 'calendar' 
                  ? 'bg-white text-sage-800 shadow-soft' 
                  : 'text-sage-500 hover:text-sage-700'
                }
              `}
            >
              <CalendarIcon className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`
                px-3 py-1.5 rounded-lg text-sm font-medium transition-all
                ${viewMode === 'list' 
                  ? 'bg-white text-sage-800 shadow-soft' 
                  : 'text-sage-500 hover:text-sage-700'
                }
              `}
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4 py-6">
        {loadingData ? (
          <Card>
            <div className="flex items-center justify-center py-12">
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
              >
                <Heart className="w-8 h-8 text-peach-300" fill="currentColor" />
              </motion.div>
            </div>
          </Card>
        ) : (
          <motion.div
            key={viewMode}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
          >
            {viewMode === 'calendar' ? (
              <Calendar shifts={shifts} plans={plans} memories={memories} />
            ) : (
              <ShiftList shifts={shifts} />
            )}
          </motion.div>
        )}
      </main>
    </div>
  )
}
