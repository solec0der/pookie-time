'use client'

import { useMemo } from 'react'
import { motion } from 'framer-motion'
import { Clock, MapPin, Calendar } from 'lucide-react'
import { format, isToday, isTomorrow, isPast, startOfDay } from 'date-fns'
import { Shift } from '@/types'
import { Badge, Card } from '@/components/ui'
import { Timestamp } from 'firebase/firestore'

interface ShiftListProps {
  shifts: Shift[]
  showPast?: boolean
}

export function ShiftList({ shifts, showPast = false }: ShiftListProps) {
  const groupedShifts = useMemo(() => {
    const today = startOfDay(new Date())
    
    const filtered = shifts
      .filter(shift => {
        const date = shift.date instanceof Timestamp 
          ? shift.date.toDate() 
          : new Date(shift.date)
        if (showPast) return true
        return date >= today
      })
      .sort((a, b) => {
        const dateA = a.date instanceof Timestamp ? a.date.toDate() : new Date(a.date)
        const dateB = b.date instanceof Timestamp ? b.date.toDate() : new Date(b.date)
        return dateA.getTime() - dateB.getTime()
      })

    // Group by month
    const groups = new Map<string, Shift[]>()
    filtered.forEach(shift => {
      const date = shift.date instanceof Timestamp 
        ? shift.date.toDate() 
        : new Date(shift.date)
      const key = format(date, 'MMMM yyyy')
      if (!groups.has(key)) {
        groups.set(key, [])
      }
      groups.get(key)!.push(shift)
    })

    return groups
  }, [shifts, showPast])

  const getDateLabel = (date: Date) => {
    if (isToday(date)) return 'Today'
    if (isTomorrow(date)) return 'Tomorrow'
    return format(date, 'EEE, MMM d')
  }

  const isShiftPast = (date: Date) => {
    return isPast(startOfDay(date)) && !isToday(date)
  }

  if (shifts.length === 0) {
    return (
      <Card className="text-center py-12">
        <div className="inline-flex items-center justify-center w-16 h-16 bg-cream-100 rounded-full mb-4">
          <Calendar className="w-8 h-8 text-sage-400" />
        </div>
        <h3 className="font-semibold text-sage-700 mb-2">No shifts yet</h3>
        <p className="text-sage-500 text-sm">
          Upload a schedule PDF to see shifts here
        </p>
      </Card>
    )
  }

  if (groupedShifts.size === 0) {
    return (
      <Card className="text-center py-12">
        <div className="inline-flex items-center justify-center w-16 h-16 bg-sage-100 rounded-full mb-4">
          <Calendar className="w-8 h-8 text-sage-500" />
        </div>
        <h3 className="font-semibold text-sage-700 mb-2">All caught up!</h3>
        <p className="text-sage-500 text-sm">
          No upcoming shifts scheduled
        </p>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      {Array.from(groupedShifts.entries()).map(([month, monthShifts], groupIndex) => (
        <motion.div
          key={month}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: groupIndex * 0.1 }}
        >
          <h3 className="text-sm font-medium text-sage-500 mb-3 uppercase tracking-wide">
            {month}
          </h3>
          <div className="space-y-2">
            {monthShifts.map((shift, index) => {
              const date = shift.date instanceof Timestamp 
                ? shift.date.toDate() 
                : new Date(shift.date)
              const isPastShift = isShiftPast(date)
              const isTodayShift = isToday(date)

              return (
                <motion.div
                  key={shift.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.05 }}
                >
                  <Card 
                    hover
                    className={`
                      ${isPastShift ? 'opacity-50' : ''}
                      ${isTodayShift ? 'border-peach-300 bg-peach-50/30' : ''}
                    `}
                  >
                    <div className="flex items-center gap-4">
                      <div className={`
                        text-center min-w-[70px] py-2 px-3 rounded-xl
                        ${isTodayShift 
                          ? 'bg-gradient-to-br from-peach-400 to-coral-400 text-white' 
                          : 'bg-cream-100'
                        }
                      `}>
                        <p className={`text-xs uppercase tracking-wide ${isTodayShift ? 'text-white/80' : 'text-sage-500'}`}>
                          {format(date, 'EEE')}
                        </p>
                        <p className={`text-2xl font-bold ${isTodayShift ? 'text-white' : 'text-sage-800'}`}>
                          {format(date, 'd')}
                        </p>
                      </div>
                      
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1 flex-wrap">
                          <div className="flex items-center gap-1.5">
                            <Clock className="w-4 h-4 text-sage-400 flex-shrink-0" />
                            <span className="font-medium text-sage-800">
                              {shift.startTime} - {shift.endTime}
                            </span>
                          </div>
                          <Badge variant={shift.shiftType}>
                            {shift.shiftType === 'früh' ? 'Early' : 'Late'}
                          </Badge>
                          {isTodayShift && (
                            <Badge variant="warning">Today</Badge>
                          )}
                        </div>
                        <div className="flex items-center gap-2 text-sm text-sage-500">
                          <MapPin className="w-4 h-4 flex-shrink-0" />
                          <span className="truncate">{shift.location}</span>
                          {shift.role && (
                            <span className="text-sage-400 flex-shrink-0">• {shift.role}</span>
                          )}
                        </div>
                      </div>
                    </div>
                  </Card>
                </motion.div>
              )
            })}
          </div>
        </motion.div>
      ))}
    </div>
  )
}

