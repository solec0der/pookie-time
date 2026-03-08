import { NextRequest, NextResponse } from 'next/server'
import { getAdminDb } from '@/lib/firebase-admin'
import { Timestamp } from 'firebase-admin/firestore'

// POST: Create a new invite
export async function POST(request: NextRequest) {
  try {
    const { userId, userEmail, userName } = await request.json()

    if (!userId || !userEmail) {
      return NextResponse.json(
        { error: 'User ID and email are required' },
        { status: 400 }
      )
    }

    const db = getAdminDb()
    
    // Check if user already has an active invite
    const existingInvites = await db
      .collection('invites')
      .where('creatorId', '==', userId)
      .where('usedAt', '==', null)
      .get()

    // Delete old unused invites
    const batch = db.batch()
    existingInvites.docs.forEach(doc => {
      batch.delete(doc.ref)
    })
    await batch.commit()

    // Generate a unique token
    const token = crypto.randomUUID()
    
    // Create invite with 7-day expiration
    const now = Timestamp.now()
    const expiresAt = Timestamp.fromDate(
      new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
    )

    const invite = {
      id: token,
      creatorId: userId,
      creatorEmail: userEmail,
      creatorName: userName || 'Your special someone',
      createdAt: now,
      expiresAt,
      usedAt: null,
      usedBy: null,
    }

    await db.collection('invites').doc(token).set(invite)

    return NextResponse.json({ 
      success: true, 
      token,
      expiresAt: expiresAt.toDate().toISOString()
    })
  } catch (error) {
    console.error('Error creating invite:', error)
    return NextResponse.json(
      { error: 'Failed to create invite' },
      { status: 500 }
    )
  }
}

// GET: Validate an invite token
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const token = searchParams.get('token')

    if (!token) {
      return NextResponse.json(
        { error: 'Token is required' },
        { status: 400 }
      )
    }

    const db = getAdminDb()
    const inviteDoc = await db.collection('invites').doc(token).get()

    if (!inviteDoc.exists) {
      return NextResponse.json(
        { error: 'Invite not found', valid: false },
        { status: 404 }
      )
    }

    const invite = inviteDoc.data()
    
    // Check if already used
    if (invite?.usedAt) {
      return NextResponse.json(
        { error: 'This invite has already been used', valid: false },
        { status: 400 }
      )
    }

    // Check if expired
    const expiresAt = invite?.expiresAt?.toDate()
    if (expiresAt && expiresAt < new Date()) {
      return NextResponse.json(
        { error: 'This invite has expired', valid: false },
        { status: 400 }
      )
    }

    return NextResponse.json({
      valid: true,
      creatorName: invite?.creatorName,
      creatorEmail: invite?.creatorEmail,
    })
  } catch (error) {
    console.error('Error validating invite:', error)
    return NextResponse.json(
      { error: 'Failed to validate invite' },
      { status: 500 }
    )
  }
}





