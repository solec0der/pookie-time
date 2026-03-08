import { NextRequest, NextResponse } from 'next/server'
import { getAdminDb } from '@/lib/firebase-admin'
import { Timestamp } from 'firebase-admin/firestore'

interface ShiftToSave {
  date: string
  startTime: string
  endTime: string
  location: string
  role: string
  shiftType: 'früh' | 'spät'
  source: string
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const shifts: ShiftToSave[] = body.shifts

    if (!shifts || !Array.isArray(shifts) || shifts.length === 0) {
      return NextResponse.json(
        { error: 'No shifts provided' },
        { status: 400 }
      )
    }

    const db = getAdminDb()
    const shiftsCollection = db.collection('shifts')

    // Get existing shifts to check for duplicates
    const existingShiftsSnapshot = await shiftsCollection.get()
    const existingKeys = new Set<string>()
    
    existingShiftsSnapshot.docs.forEach(doc => {
      const data = doc.data()
      const date = data.date.toDate()
      const key = `${date.toISOString().split('T')[0]}-${data.startTime}-${data.endTime}`
      existingKeys.add(key)
    })

    const batch = db.batch()
    let addedCount = 0
    let skippedCount = 0

    for (const shift of shifts) {
      const shiftDate = new Date(shift.date)
      const dateStr = shiftDate.toISOString().split('T')[0]
      const key = `${dateStr}-${shift.startTime}-${shift.endTime}`
      
      if (existingKeys.has(key)) {
        skippedCount++
        continue
      }

      const docRef = shiftsCollection.doc()
      const now = Timestamp.now()
      
      batch.set(docRef, {
        date: Timestamp.fromDate(shiftDate),
        startTime: shift.startTime,
        endTime: shift.endTime,
        location: shift.location,
        role: shift.role || '',
        shiftType: shift.shiftType,
        source: shift.source || 'manual',
        createdAt: now,
        updatedAt: now,
      })
      
      addedCount++
      existingKeys.add(key)
    }

    if (addedCount > 0) {
      await batch.commit()
    }

    return NextResponse.json({
      success: true,
      message: `Successfully saved ${addedCount} shift${addedCount !== 1 ? 's' : ''}`,
      added: addedCount,
      skipped: skippedCount,
    })
  } catch (error) {
    console.error('Error saving shifts:', error)
    return NextResponse.json(
      { error: 'Failed to save shifts. Please try again.' },
      { status: 500 }
    )
  }
}





