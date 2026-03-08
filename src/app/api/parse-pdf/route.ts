import { NextRequest, NextResponse } from 'next/server'
import pdf from 'pdf-parse'
import { parsePDF } from '@/lib/pdf-parser'
import { getAdminDb } from '@/lib/firebase-admin'
import { Timestamp } from 'firebase-admin/firestore'

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const file = formData.get('file') as File | null
    const previewOnly = formData.get('previewOnly') === 'true'

    if (!file) {
      return NextResponse.json(
        { error: 'No file provided' },
        { status: 400 }
      )
    }

    if (!file.name.toLowerCase().endsWith('.pdf')) {
      return NextResponse.json(
        { error: 'File must be a PDF' },
        { status: 400 }
      )
    }

    // Convert file to buffer
    const arrayBuffer = await file.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)

    // Parse PDF text
    const pdfData = await pdf(buffer)
    const text = pdfData.text

    // Parse shifts from text
    const parsedShifts = parsePDF(text, file.name)

    if (parsedShifts.length === 0) {
      return NextResponse.json(
        { error: 'No shifts found in PDF. Make sure it\'s a valid schedule.' },
        { status: 400 }
      )
    }

    // Get existing shifts to check for duplicates
    const db = getAdminDb()
    const shiftsCollection = db.collection('shifts')
    const existingShiftsSnapshot = await shiftsCollection.get()
    const existingKeys = new Set<string>()
    
    existingShiftsSnapshot.docs.forEach(doc => {
      const data = doc.data()
      const date = data.date.toDate()
      const key = `${date.toISOString().split('T')[0]}-${data.startTime}-${data.endTime}`
      existingKeys.add(key)
    })

    // Mark duplicates
    const shiftsWithStatus = parsedShifts.map(shift => {
      const dateStr = shift.date.toISOString().split('T')[0]
      const key = `${dateStr}-${shift.startTime}-${shift.endTime}`
      return {
        date: shift.date.toISOString(),
        startTime: shift.startTime,
        endTime: shift.endTime,
        location: shift.location,
        role: shift.role,
        shiftType: shift.shiftType,
        source: shift.source,
        isDuplicate: existingKeys.has(key),
      }
    })

    // If preview only, return without saving
    if (previewOnly) {
      return NextResponse.json({
        success: true,
        message: 'Preview generated',
        shifts: shiftsWithStatus,
        duplicateCount: shiftsWithStatus.filter(s => s.isDuplicate).length,
        newCount: shiftsWithStatus.filter(s => !s.isDuplicate).length,
      })
    }

    // Otherwise save to database (legacy behavior for backwards compatibility)
    const batch = db.batch()
    let addedCount = 0
    let skippedCount = 0

    for (const shift of parsedShifts) {
      const dateStr = shift.date.toISOString().split('T')[0]
      const key = `${dateStr}-${shift.startTime}-${shift.endTime}`
      
      if (existingKeys.has(key)) {
        skippedCount++
        continue
      }

      const docRef = shiftsCollection.doc()
      const now = Timestamp.now()
      
      batch.set(docRef, {
        date: Timestamp.fromDate(shift.date),
        startTime: shift.startTime,
        endTime: shift.endTime,
        location: shift.location,
        role: shift.role,
        shiftType: shift.shiftType,
        source: shift.source,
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
      message: `Successfully processed PDF`,
      added: addedCount,
      skipped: skippedCount,
      total: parsedShifts.length,
      shifts: shiftsWithStatus,
    })
  } catch (error) {
    console.error('Error parsing PDF:', error)
    return NextResponse.json(
      { error: 'Failed to parse PDF. Please try again.' },
      { status: 500 }
    )
  }
}
