import type { Firestore } from 'firebase/firestore'
import { collection } from 'firebase/firestore'

export const COLLECTIONS = {
  shifts: 'shifts',
  settings: 'settings',
  memories: 'memories',
  dateIdeas: 'dateIdeas',
  plans: 'plans',
} as const

export function memoriesCollection(db: Firestore) {
  return collection(db, COLLECTIONS.memories)
}

export function dateIdeasCollection(db: Firestore) {
  return collection(db, COLLECTIONS.dateIdeas)
}

export function plansCollection(db: Firestore) {
  return collection(db, COLLECTIONS.plans)
}






