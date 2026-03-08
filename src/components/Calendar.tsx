'use client'

import { useState, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  ChevronLeft, 
  ChevronRight, 
  Clock,
  MapPin,
  Heart,
  Sparkles,
  Camera,
  CalendarDays,
  CalendarRange,
} from 'lucide-react'
import { 
  format, 
  startOfMonth, 
  endOfMonth, 
  startOfWeek, 
  endOfWeek, 
  eachDayOfInterval,
  isSameMonth,
  isSameDay,
  isToday,
  addMonths,
  subMonths,
  addWeeks,
  subWeeks,
} from 'date-fns'
import { Shift, Plan, Memory } from '@/types'
import { Badge, Button, Card } from '@/components/ui'
import { Timestamp } from 'firebase/firestore'

interface CalendarProps {
  shifts: Shift[]
  plans?: Plan[]
  memories?: Memory[]
}

type ViewMode = 'month' | 'week'

// Helper to safely convert date
function toDate(dateValue: Timestamp | Date | string | unknown): Date {
  if (dateValue instanceof Timestamp) return dateValue.toDate()
  if (dateValue instanceof Date) return dateValue
  return new Date(dateValue as string)
}

export function Calendar({ shifts, plans = [], memories = [] }: CalendarProps) {
  const [currentDate, setCurrentDate] = useState(new Date())
  const [selectedDate, setSelectedDate] = useState<Date | null>(null)
  const [viewMode, setViewMode] = useState<ViewMode>('month')

  const monthStart = startOfMonth(currentDate)
  const monthEnd = endOfMonth(currentDate)
  const calendarStart = startOfWeek(monthStart, { weekStartsOn: 1 })
  const calendarEnd = endOfWeek(monthEnd, { weekStartsOn: 1 })

  const weekStart = startOfWeek(currentDate, { weekStartsOn: 1 })
  const weekEnd = endOfWeek(currentDate, { weekStartsOn: 1 })

  const monthDays = eachDayOfInterval({ start: calendarStart, end: calendarEnd })
  const weekDays = eachDayOfInterval({ start: weekStart, end: weekEnd })

  const shiftsByDate = useMemo(() => {
    const map = new Map<string, Shift[]>()
    shifts.forEach(shift => {
      const date = toDate(shift.date)
      const key = format(date, 'yyyy-MM-dd')
      if (!map.has(key)) map.set(key, [])
      map.get(key)!.push(shift)
    })
    return map
  }, [shifts])

  const plansByDate = useMemo(() => {
    const map = new Map<string, Plan[]>()
    plans.forEach(plan => {
      const date = toDate(plan.date)
      const key = format(date, 'yyyy-MM-dd')
      if (!map.has(key)) map.set(key, [])
      map.get(key)!.push(plan)
    })
    return map
  }, [plans])

  const memoriesByDate = useMemo(() => {
    const map = new Map<string, Memory[]>()
    memories.forEach(memory => {
      const date = toDate(memory.date)
      const key = format(date, 'yyyy-MM-dd')
      if (!map.has(key)) map.set(key, [])
      map.get(key)!.push(memory)
    })
    return map
  }, [memories])

  const selectedDateShifts = useMemo(() => {
    if (!selectedDate) return []
    const key = format(selectedDate, 'yyyy-MM-dd')
    return shiftsByDate.get(key) || []
  }, [selectedDate, shiftsByDate])

  const selectedDatePlans = useMemo(() => {
    if (!selectedDate) return []
    const key = format(selectedDate, 'yyyy-MM-dd')
    return plansByDate.get(key) || []
  }, [selectedDate, plansByDate])

  const selectedDateMemories = useMemo(() => {
    if (!selectedDate) return []
    const key = format(selectedDate, 'yyyy-MM-dd')
    return memoriesByDate.get(key) || []
  }, [selectedDate, memoriesByDate])

  const goToPrev = () => {
    if (viewMode === 'month') {
      setCurrentDate(subMonths(currentDate, 1))
    } else {
      setCurrentDate(subWeeks(currentDate, 1))
    }
  }
  
  const goToNext = () => {
    if (viewMode === 'month') {
      setCurrentDate(addMonths(currentDate, 1))
    } else {
      setCurrentDate(addWeeks(currentDate, 1))
    }
  }

  const goToToday = () => {
    setCurrentDate(new Date())
    setSelectedDate(new Date())
  }

  const weekDayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

  const hasAnyEvents = selectedDateShifts.length > 0 || selectedDatePlans.length > 0 || selectedDateMemories.length > 0

  const getHeaderText = () => {
    if (viewMode === 'month') {
      return format(currentDate, 'MMMM yyyy')
    }
    return `${format(weekStart, 'MMM d')} - ${format(weekEnd, 'MMM d, yyyy')}`
  }

  // Render day events for week view
  const renderDayEvents = (day: Date) => {
    const dateKey = format(day, 'yyyy-MM-dd')
    const dayShifts = shiftsByDate.get(dateKey) || []
    const dayPlans = plansByDate.get(dateKey) || []
    const dayMemories = memoriesByDate.get(dateKey) || []
    const hasEvents = dayShifts.length > 0 || dayPlans.length > 0 || dayMemories.length > 0

    if (!hasEvents) {
      return (
        <p className="text-xs text-sage-400 italic py-2">No events</p>
      )
    }

    return (
      <div className="space-y-1.5">
        {dayShifts.map((shift) => (
          <div
            key={shift.id}
            className={`text-xs p-2 rounded-lg ${
              shift.shiftType === 'früh' 
                ? 'bg-lavender-100 text-lavender-700 border border-lavender-200' 
                : 'bg-coral-100 text-coral-700 border border-coral-200'
            }`}
          >
            <div className="font-medium flex items-center gap-1">
              <Clock className="w-3 h-3" />
              {shift.startTime} - {shift.endTime}
            </div>
            <div className="text-[10px] opacity-80 mt-0.5 flex items-center gap-1">
              <MapPin className="w-2.5 h-2.5" />
              {shift.location}
            </div>
          </div>
        ))}
        {dayPlans.map((plan) => (
          <div
            key={plan.id}
            className="text-xs p-2 rounded-lg bg-emerald-100 text-emerald-700 border border-emerald-200"
          >
            <div className="font-medium flex items-center gap-1">
              <Heart className="w-3 h-3" />
              {plan.title}
            </div>
            <div className="text-[10px] opacity-80 mt-0.5">
              {format(toDate(plan.date), 'h:mm a')}
            </div>
          </div>
        ))}
        {dayMemories.map((memory) => (
          <div
            key={memory.id}
            className="text-xs p-2 rounded-lg bg-amber-100 text-amber-700 border border-amber-200"
          >
            <div className="font-medium flex items-center gap-1">
              {memory.emoji && <span>{memory.emoji}</span>}
              <span className="truncate">{memory.title}</span>
              {memory.favorite && <span>⭐</span>}
            </div>
          </div>
        ))}
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Calendar Header */}
      <div className="flex items-center justify-between mb-4">
        <Button variant="ghost" size="sm" onClick={goToPrev}>
          <ChevronLeft className="w-5 h-5" />
        </Button>
        
        <div className="text-center">
          <h2 className="heading-3">{getHeaderText()}</h2>
          <button 
            onClick={goToToday}
            className="text-sm text-peach-500 hover:text-peach-600 transition-colors"
          >
            Today
          </button>
        </div>
        
        <Button variant="ghost" size="sm" onClick={goToNext}>
          <ChevronRight className="w-5 h-5" />
        </Button>
      </div>

      {/* View Mode Toggle */}
      <div className="flex justify-center">
        <div className="inline-flex bg-cream-100 rounded-xl p-1">
          <button
            onClick={() => setViewMode('month')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
              viewMode === 'month'
                ? 'bg-white text-sage-800 shadow-soft'
                : 'text-sage-500 hover:text-sage-700'
            }`}
          >
            <CalendarDays className="w-4 h-4" />
            Month
          </button>
          <button
            onClick={() => setViewMode('week')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
              viewMode === 'week'
                ? 'bg-white text-sage-800 shadow-soft'
                : 'text-sage-500 hover:text-sage-700'
            }`}
          >
            <CalendarRange className="w-4 h-4" />
            Week
          </button>
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-sage-500">
        <div className="flex items-center gap-1.5">
          <div className="w-2 h-2 rounded-full bg-lavender-400" />
          <span>Early Shift</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-2 h-2 rounded-full bg-coral-400" />
          <span>Late Shift</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-2 h-2 rounded-full bg-emerald-400" />
          <span>Date</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-2 h-2 rounded-full bg-amber-400" />
          <span>Memory</span>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {viewMode === 'month' ? (
          <motion.div
            key="month"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            transition={{ duration: 0.2 }}
          >
            {/* Month View */}
            <Card>
              {/* Week day headers */}
              <div className="grid grid-cols-7 mb-2">
                {weekDayNames.map(day => (
                  <div 
                    key={day} 
                    className="text-center text-xs font-medium text-sage-500 py-2"
                  >
                    {day}
                  </div>
                ))}
              </div>

              {/* Days grid */}
              <div className="grid grid-cols-7 gap-1">
                {monthDays.map((day, index) => {
                  const dateKey = format(day, 'yyyy-MM-dd')
                  const dayShifts = shiftsByDate.get(dateKey) || []
                  const dayPlans = plansByDate.get(dateKey) || []
                  const dayMemories = memoriesByDate.get(dateKey) || []
                  const hasEvents = dayShifts.length > 0 || dayPlans.length > 0 || dayMemories.length > 0
                  const isCurrentMonth = isSameMonth(day, currentDate)
                  const isSelected = selectedDate && isSameDay(day, selectedDate)
                  const isTodayDate = isToday(day)

                  return (
                    <motion.button
                      key={dateKey}
                      onClick={() => setSelectedDate(day)}
                      className={`
                        relative aspect-square p-1 rounded-xl
                        transition-all duration-200
                        ${!isCurrentMonth ? 'opacity-30' : ''}
                        ${isSelected 
                          ? 'bg-gradient-to-br from-peach-400 to-coral-400 text-white shadow-glow' 
                          : isTodayDate 
                            ? 'bg-peach-100 text-peach-700' 
                            : 'hover:bg-cream-100'
                        }
                      `}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: isCurrentMonth ? 1 : 0.3, scale: 1 }}
                      transition={{ delay: index * 0.01 }}
                    >
                      <span className={`text-sm font-medium ${isSelected ? 'text-white' : ''}`}>
                        {format(day, 'd')}
                      </span>
                      
                      {hasEvents && (
                        <div className="absolute bottom-1 left-1/2 transform -translate-x-1/2 flex gap-0.5">
                          {dayShifts.slice(0, 2).map((shift, i) => (
                            <div
                              key={`shift-${i}`}
                              className={`w-1.5 h-1.5 rounded-full ${
                                isSelected 
                                  ? 'bg-white' 
                                  : shift.shiftType === 'früh' 
                                    ? 'bg-lavender-400' 
                                    : 'bg-coral-400'
                              }`}
                            />
                          ))}
                          {dayPlans.length > 0 && (
                            <div className={`w-1.5 h-1.5 rounded-full ${isSelected ? 'bg-white' : 'bg-emerald-400'}`} />
                          )}
                          {dayMemories.length > 0 && (
                            <div className={`w-1.5 h-1.5 rounded-full ${isSelected ? 'bg-white' : 'bg-amber-400'}`} />
                          )}
                        </div>
                      )}
                    </motion.button>
                  )
                })}
              </div>
            </Card>
          </motion.div>
        ) : (
          <motion.div
            key="week"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.2 }}
          >
            {/* Week View */}
            <Card className="overflow-hidden">
              <div className="grid grid-cols-7 divide-x divide-cream-200">
                {weekDays.map((day) => {
                  const isTodayDate = isToday(day)
                  const isSelected = selectedDate && isSameDay(day, selectedDate)

                  return (
                    <div key={format(day, 'yyyy-MM-dd')} className="min-h-[200px]">
                      {/* Day Header */}
                      <button
                        onClick={() => setSelectedDate(day)}
                        className={`w-full p-2 text-center border-b border-cream-200 transition-colors ${
                          isSelected
                            ? 'bg-gradient-to-br from-peach-400 to-coral-400 text-white'
                            : isTodayDate
                              ? 'bg-peach-100'
                              : 'hover:bg-cream-50'
                        }`}
                      >
                        <div className={`text-xs font-medium ${isSelected ? 'text-white/80' : 'text-sage-500'}`}>
                          {format(day, 'EEE')}
                        </div>
                        <div className={`text-lg font-bold ${
                          isSelected ? 'text-white' : isTodayDate ? 'text-peach-600' : 'text-sage-800'
                        }`}>
                          {format(day, 'd')}
                        </div>
                      </button>
                      
                      {/* Day Events */}
                      <div className="p-2 overflow-y-auto max-h-[250px]">
                        {renderDayEvents(day)}
                      </div>
                    </div>
                  )
                })}
              </div>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Selected Day Details (only in month view) */}
      {viewMode === 'month' && (
        <AnimatePresence mode="wait">
          {selectedDate && (
            <motion.div
              key={format(selectedDate, 'yyyy-MM-dd')}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              <Card>
                <h3 className="font-semibold text-sage-800 mb-3">
                  {format(selectedDate, 'EEEE, MMMM d, yyyy')}
                </h3>
                
                {hasAnyEvents ? (
                  <div className="space-y-4">
                    {/* Shifts */}
                    {selectedDateShifts.length > 0 && (
                      <div>
                        <h4 className="text-sm font-medium text-sage-600 mb-2 flex items-center gap-2">
                          <Clock className="w-4 h-4" />
                          Work Shifts
                        </h4>
                        <div className="space-y-2">
                          {selectedDateShifts.map((shift, i) => (
                            <motion.div
                              key={shift.id}
                              initial={{ opacity: 0, x: -10 }}
                              animate={{ opacity: 1, x: 0 }}
                              transition={{ delay: i * 0.1 }}
                              className="bg-lavender-50 rounded-xl p-3 border border-lavender-100"
                            >
                              <div className="flex items-center gap-2 mb-1">
                                <span className="font-medium text-sage-800">
                                  {shift.startTime} - {shift.endTime}
                                </span>
                                <Badge variant={shift.shiftType}>
                                  {shift.shiftType === 'früh' ? 'Early' : 'Late'}
                                </Badge>
                              </div>
                              <div className="flex items-center gap-2 text-sm text-sage-500">
                                <MapPin className="w-3 h-3" />
                                <span>{shift.location}</span>
                                {shift.role && (
                                  <span className="text-sage-400">• {shift.role}</span>
                                )}
                              </div>
                            </motion.div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Plans */}
                    {selectedDatePlans.length > 0 && (
                      <div>
                        <h4 className="text-sm font-medium text-sage-600 mb-2 flex items-center gap-2">
                          <Heart className="w-4 h-4 text-coral-400" />
                          Planned Dates
                        </h4>
                        <div className="space-y-2">
                          {selectedDatePlans.map((plan, i) => (
                            <motion.div
                              key={plan.id}
                              initial={{ opacity: 0, x: -10 }}
                              animate={{ opacity: 1, x: 0 }}
                              transition={{ delay: i * 0.1 }}
                              className="bg-emerald-50 rounded-xl p-3 border border-emerald-100"
                            >
                              <div className="flex items-center gap-2 mb-1">
                                <Sparkles className="w-4 h-4 text-emerald-500" />
                                <span className="font-medium text-sage-800">{plan.title}</span>
                              </div>
                              <div className="text-sm text-sage-500">
                                {format(toDate(plan.date), 'h:mm a')}
                              </div>
                              {plan.note && (
                                <p className="text-sm text-sage-600 mt-1">{plan.note}</p>
                              )}
                            </motion.div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Memories */}
                    {selectedDateMemories.length > 0 && (
                      <div>
                        <h4 className="text-sm font-medium text-sage-600 mb-2 flex items-center gap-2">
                          <Camera className="w-4 h-4 text-amber-500" />
                          Memories
                        </h4>
                        <div className="space-y-2">
                          {selectedDateMemories.map((memory, i) => (
                            <motion.div
                              key={memory.id}
                              initial={{ opacity: 0, x: -10 }}
                              animate={{ opacity: 1, x: 0 }}
                              transition={{ delay: i * 0.1 }}
                              className="bg-amber-50 rounded-xl p-3 border border-amber-100"
                            >
                              <div className="flex items-center gap-2">
                                {memory.emoji && <span className="text-lg">{memory.emoji}</span>}
                                <span className="font-medium text-sage-800">{memory.title}</span>
                                {memory.favorite && <span>⭐</span>}
                              </div>
                              {memory.note && (
                                <p className="text-sm text-sage-600 mt-1 line-clamp-2">{memory.note}</p>
                              )}
                              {memory.tags && memory.tags.length > 0 && (
                                <div className="flex flex-wrap gap-1 mt-2">
                                  {memory.tags.slice(0, 3).map(tag => (
                                    <span key={tag} className="text-xs px-2 py-0.5 bg-amber-100 text-amber-700 rounded-full">
                                      {tag}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </motion.div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-sage-500 text-center py-4">
                    No events on this day ✨
                  </p>
                )}
              </Card>
            </motion.div>
          )}
        </AnimatePresence>
      )}
    </div>
  )
}
