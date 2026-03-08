import { Timestamp } from 'firebase/firestore'

export interface Shift {
  id: string
  date: Timestamp
  startTime: string
  endTime: string
  location: string
  role: string
  shiftType: 'früh' | 'spät'
  source: string
  createdAt: Timestamp
  updatedAt: Timestamp
}

export interface ParsedShift {
  date: Date
  startTime: string
  endTime: string
  location: string
  role: string
  shiftType: 'früh' | 'spät'
  source: string
}

export interface Settings {
  pookieName: string
  birthday: Timestamp
  anniversary: Timestamp
  hingeMatch: Timestamp
  icalToken: string
}

export interface User {
  uid: string
  email: string | null
  displayName: string | null
  photoURL: string | null
}

export interface MemoryLocation {
  lat: number
  lng: number
  name: string             // e.g., "Central Park, NYC"
  address?: string         // Full address if available
}

export interface Memory {
  id: string
  title: string
  note?: string
  tags?: string[]          // Optional tags
  date: Timestamp
  favorite: boolean
  images?: Array<{
    url: string
    path: string
  }>
  emoji?: string
  location?: MemoryLocation // Optional location
  createdBy?: string       // User ID of creator
  createdByName?: string   // Display name of creator
  createdAt: Timestamp
  updatedAt: Timestamp
}

export interface MemoryMessage {
  id: string
  memoryId: string
  text: string
  senderId: string
  senderName: string
  createdAt: Timestamp
  reaction?: string        // Optional emoji reaction
}

export type DateIdeaCost = 'free' | 'cheap' | 'splurge'

export interface DateIdea {
  id: string
  title: string
  durationMins?: number
  tags: string[]
  cost?: DateIdeaCost
  createdAt: Timestamp
  updatedAt: Timestamp
}

export interface Plan {
  id: string
  date: Timestamp
  title: string
  note?: string
  location?: MemoryLocation
  sourceIdeaId?: string
  createdAt: Timestamp
  updatedAt: Timestamp
}

// Pookie Linking Types
export type UserRole = 'owner' | 'pookie'

export interface UserProfile {
  uid: string
  email: string
  displayName: string
  photoURL?: string
  role: UserRole
  linkedTo?: string      // Partner's user ID
  linkedAt?: Timestamp
  createdAt: Timestamp
  updatedAt: Timestamp
}

export interface Invite {
  id: string             // The invite token
  creatorId: string      // Creator's user ID
  creatorEmail: string   // Creator's email (for display during onboarding)
  creatorName: string    // Creator's display name
  createdAt: Timestamp
  expiresAt: Timestamp   // 7 days from creation
  usedAt?: Timestamp
  usedBy?: string        // Claimer's user ID when used
}

// iCal Link Types
export interface ICalLinkDataSources {
  shifts: boolean        // Björn's work shifts
  plans: boolean         // Planned dates
}

export interface ICalLink {
  id: string              // UUID token (also used as doc ID)
  name: string            // Internal label: "For Björn's mom", "My personal"
  calendarName: string    // What appears in calendar apps: "Work", "Björn Work"
  dataSources: ICalLinkDataSources
  createdBy: string       // User ID
  createdAt: Timestamp
  updatedAt: Timestamp
}

