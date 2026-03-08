import { NextRequest, NextResponse } from 'next/server'
import { getAdminDb } from '@/lib/firebase-admin'
import { Timestamp } from 'firebase-admin/firestore'

// POST: Claim an invite and link users
export async function POST(request: NextRequest) {
  try {
    const { token, userId, userEmail, userName, photoURL } = await request.json()

    if (!token || !userId || !userEmail) {
      return NextResponse.json(
        { error: 'Token, user ID, and email are required' },
        { status: 400 }
      )
    }

    const db = getAdminDb()
    const inviteRef = db.collection('invites').doc(token)
    const inviteDoc = await inviteRef.get()

    if (!inviteDoc.exists) {
      return NextResponse.json(
        { error: 'Invite not found' },
        { status: 404 }
      )
    }

    const invite = inviteDoc.data()
    
    // Check if already used
    if (invite?.usedAt) {
      return NextResponse.json(
        { error: 'This invite has already been used' },
        { status: 400 }
      )
    }

    // Check if expired
    const expiresAt = invite?.expiresAt?.toDate()
    if (expiresAt && expiresAt < new Date()) {
      return NextResponse.json(
        { error: 'This invite has expired' },
        { status: 400 }
      )
    }

    // Prevent self-linking
    if (invite?.creatorId === userId) {
      return NextResponse.json(
        { error: 'You cannot link with yourself' },
        { status: 400 }
      )
    }

    const now = Timestamp.now()
    const batch = db.batch()

    // Mark invite as used
    batch.update(inviteRef, {
      usedAt: now,
      usedBy: userId,
    })

    // Create/update the new user's profile (pookie)
    const pookieProfileRef = db.collection('users').doc(userId)
    batch.set(pookieProfileRef, {
      uid: userId,
      email: userEmail,
      displayName: userName || 'Pookie',
      photoURL: photoURL || null,
      role: 'pookie',
      linkedTo: invite?.creatorId,
      linkedAt: now,
      createdAt: now,
      updatedAt: now,
    }, { merge: true })

    // Update the creator's profile (owner)
    const ownerProfileRef = db.collection('users').doc(invite?.creatorId)
    batch.set(ownerProfileRef, {
      linkedTo: userId,
      linkedAt: now,
      updatedAt: now,
    }, { merge: true })

    await batch.commit()

    return NextResponse.json({
      success: true,
      linkedTo: invite?.creatorId,
      partnerName: invite?.creatorName,
    })
  } catch (error) {
    console.error('Error claiming invite:', error)
    return NextResponse.json(
      { error: 'Failed to claim invite' },
      { status: 500 }
    )
  }
}





