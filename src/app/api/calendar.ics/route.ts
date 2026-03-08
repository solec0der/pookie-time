import { NextRequest, NextResponse } from 'next/server'
import { getAdminDb } from '@/lib/firebase-admin'
import { generateICalFeed } from '@/lib/ical-generator'
import { Shift, ICalLink, Plan } from '@/types'

export const dynamic = 'force-dynamic'
export const revalidate = 0

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const token = searchParams.get('token')

    // Validate token
    if (!token) {
      return NextResponse.json(
        { error: 'Missing token parameter' },
        { status: 401 }
      )
    }

    const db = getAdminDb()
    
    // Look up token in icalLinks collection (token is the document ID)
    const linkDoc = await db.collection('icalLinks').doc(token).get()
    
    let calendarName = 'Pookie Schedule'
    let includeShifts = true
    let includePlans = true
    
    if (linkDoc.exists) {
      // New system: use icalLinks config
      const linkData = linkDoc.data() as Omit<ICalLink, 'id'>
      calendarName = linkData.calendarName || calendarName
      includeShifts = linkData.dataSources?.shifts ?? true
      includePlans = linkData.dataSources?.plans ?? true
    } else {
      // Fallback: check old settings.icalToken for backward compatibility
      const settingsDoc = await db.collection('settings').doc('main').get()
      
      if (!settingsDoc.exists || settingsDoc.data()?.icalToken !== token) {
        return NextResponse.json(
          { error: 'Invalid token' },
          { status: 401 }
        )
      }
      // Use defaults for legacy tokens
    }

    // Fetch data based on config
    let shifts: Shift[] = []
    let plans: Plan[] = []

    if (includeShifts) {
      const shiftsSnapshot = await db
        .collection('shifts')
        .orderBy('date', 'asc')
        .get()

      shifts = shiftsSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Shift[]
    }

    if (includePlans) {
      const plansSnapshot = await db
        .collection('plans')
        .orderBy('date', 'asc')
        .get()

      plans = plansSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
      })) as Plan[]
    }

    // Generate iCal feed with configured calendar name
    const icalContent = generateICalFeed(shifts, calendarName, plans)

    // Return iCal response
    return new NextResponse(icalContent, {
      status: 200,
      headers: {
        'Content-Type': 'text/calendar; charset=utf-8',
        'Content-Disposition': 'attachment; filename="pookie-schedule.ics"',
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0',
      },
    })
  } catch (error) {
    console.error('Error generating iCal feed:', error)
    return NextResponse.json(
      { error: 'Failed to generate calendar feed' },
      { status: 500 }
    )
  }
}
