'use client'

import { createContext, useContext, useEffect, useState, useCallback, useRef, ReactNode } from 'react'
import { doc, onSnapshot, setDoc, getDoc, Timestamp } from 'firebase/firestore'
import { db } from '@/lib/firebase'
import { useAuth } from './AuthProvider'
import { UserProfile, UserRole } from '@/types'

interface PartnerInfo {
  displayName: string
  email: string
  photoURL?: string
}

interface UserProfileContextType {
  profile: UserProfile | null
  partner: PartnerInfo | null
  loading: boolean
  isOwner: boolean
  isPookie: boolean
  isLinked: boolean
  // Helper function for role-aware text
  getText: (ownerText: string, pookieText: string) => string
  // Ensure user profile exists (creates if needed)
  ensureProfile: () => Promise<void>
}

const UserProfileContext = createContext<UserProfileContextType | undefined>(undefined)

export function UserProfileProvider({ children }: { children: ReactNode }) {
  const { user, loading: authLoading } = useAuth()
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [partner, setPartner] = useState<PartnerInfo | null>(null)
  const [loading, setLoading] = useState(true)
  const hasEnsuredProfile = useRef(false)

  // Reset the ensureProfile flag when user changes
  useEffect(() => {
    hasEnsuredProfile.current = false
  }, [user?.uid])

  // Listen to user profile changes
  useEffect(() => {
    if (authLoading) return
    if (!user) {
      setProfile(null)
      setPartner(null)
      setLoading(false)
      return
    }

    const profileRef = doc(db, 'users', user.uid)
    const unsubscribe = onSnapshot(profileRef, async (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.data() as UserProfile
        setProfile(data)

        // Fetch partner info if linked
        if (data.linkedTo) {
          const partnerRef = doc(db, 'users', data.linkedTo)
          const partnerUnsubscribe = onSnapshot(partnerRef, (partnerSnapshot) => {
            if (partnerSnapshot.exists()) {
              const partnerData = partnerSnapshot.data()
              setPartner({
                displayName: partnerData.displayName || 'Your Pookie',
                email: partnerData.email || '',
                photoURL: partnerData.photoURL,
              })
            }
          })
          // Clean up partner listener when main listener changes
          return () => partnerUnsubscribe()
        } else {
          setPartner(null)
        }
      } else {
        // Profile doesn't exist yet - will be created on first interaction
        setProfile(null)
        setPartner(null)
      }
      setLoading(false)
    })

    return () => unsubscribe()
  }, [user, authLoading])

  // Function to ensure user profile exists - memoized to prevent infinite loops
  const ensureProfile = useCallback(async () => {
    if (!user) return
    
    // Only run once per user session
    if (hasEnsuredProfile.current) return
    hasEnsuredProfile.current = true

    const profileRef = doc(db, 'users', user.uid)
    const now = Timestamp.now()
    
    try {
      // Check if profile already exists to preserve role and linked status
      const existingProfile = await getDoc(profileRef)
      
      if (existingProfile.exists()) {
        // Profile exists - don't update anything to avoid unnecessary writes
        // The profile is already being listened to via onSnapshot
        return
      } else {
        // New profile - set as owner by default
        await setDoc(profileRef, {
          uid: user.uid,
          email: user.email || '',
          displayName: user.displayName || 'User',
          photoURL: user.photoURL || null,
          role: 'owner' as UserRole,
          createdAt: now,
          updatedAt: now,
        })
      }
    } catch (error) {
      console.error('Error ensuring profile:', error)
      hasEnsuredProfile.current = false // Allow retry on error
    }
  }, [user])

  const isOwner = profile?.role === 'owner'
  const isPookie = profile?.role === 'pookie'
  const isLinked = !!profile?.linkedTo

  // Helper function for role-aware text
  const getText = (ownerText: string, pookieText: string) => {
    if (isPookie) return pookieText
    return ownerText
  }

  return (
    <UserProfileContext.Provider 
      value={{ 
        profile, 
        partner,
        loading: loading || authLoading, 
        isOwner, 
        isPookie,
        isLinked,
        getText,
        ensureProfile,
      }}
    >
      {children}
    </UserProfileContext.Provider>
  )
}

export function useUserProfile() {
  const context = useContext(UserProfileContext)
  if (context === undefined) {
    throw new Error('useUserProfile must be used within a UserProfileProvider')
  }
  return context
}

