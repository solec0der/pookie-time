import ICalGenerator, { ICalCalendar } from 'ical-generator'
import { Shift } from '@/types'
import { Timestamp } from 'firebase-admin/firestore'

type PlanLike = {
  id: string
  date: any
  title: string
  note?: string
}

function toJsDate(value: any): Date {
  if (!value) return new Date()
  if (value instanceof Date) return value
  if (typeof value?.toDate === 'function') return value.toDate()
  if (typeof value === 'string') return new Date(value)
  return new Date(value as any)
}

export function generateICalFeed(
  shifts: Shift[],
  calendarName: string = 'Pookie Schedule',
  plans: PlanLike[] = []
): string {
  const calendar: ICalCalendar = ICalGenerator({
    name: calendarName,
    timezone: 'Europe/Zurich',
    prodId: {
      company: 'pookie-time',
      product: 'pookie-time',
      language: 'EN',
    },
  })

  for (const shift of shifts) {
    // Convert Firestore Timestamp to Date
    const shiftDate = shift.date instanceof Timestamp 
      ? shift.date.toDate() 
      : new Date(shift.date as unknown as string)
    
    // Parse start and end times
    const [startHour, startMinute] = shift.startTime.split(':').map(Number)
    const [endHour, endMinute] = shift.endTime.split(':').map(Number)
    
    const startDate = new Date(shiftDate)
    startDate.setHours(startHour, startMinute, 0, 0)
    
    const endDate = new Date(shiftDate)
    endDate.setHours(endHour, endMinute, 0, 0)
    
    // Handle overnight shifts (end time is next day)
    if (endHour < startHour) {
      endDate.setDate(endDate.getDate() + 1)
    }

    const shiftTypeLabel = shift.shiftType === 'früh' ? '🌅 Early' : '🌙 Late'
    const summary = `${shiftTypeLabel} - ${shift.location}`
    
    let description = `Björn's work shift\n`
    description += `Time: ${shift.startTime} - ${shift.endTime}\n`
    description += `Location: ${shift.location}\n`
    if (shift.role) {
      description += `Role: ${shift.role}\n`
    }
    description += `Type: ${shift.shiftType === 'früh' ? 'Frühdienst (Early)' : 'Spätdienst (Late)'}`

    calendar.createEvent({
      id: shift.id,
      start: startDate,
      end: endDate,
      summary,
      description,
      location: shift.location,
      timezone: 'Europe/Zurich',
      categories: [{ name: shift.shiftType === 'früh' ? 'Early Shift' : 'Late Shift' }],
    })
  }

  for (const plan of plans) {
    const start = toJsDate(plan.date)
    const end = new Date(start)
    end.setMinutes(end.getMinutes() + 90)

    const summary = `💖 ${plan.title}`
    let description = `Planned date\n`
    if (plan.note) description += `Note: ${plan.note}\n`
    description += `Made with pookie-time`

    calendar.createEvent({
      id: `plan-${plan.id}`,
      start,
      end,
      summary,
      description,
      timezone: 'Europe/Zurich',
      categories: [{ name: 'Plan' }],
    })
  }

  return calendar.toString()
}

