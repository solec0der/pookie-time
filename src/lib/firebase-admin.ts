import { initializeApp, getApps, cert, App, ServiceAccount } from 'firebase-admin/app'
import { getFirestore, Firestore } from 'firebase-admin/firestore'

let adminApp: App
let adminDb: Firestore

function initAdmin() {
  if (getApps().length === 0) {
    // Support full JSON service account key
    const serviceAccountKey = process.env.FIREBASE_SERVICE_ACCOUNT_KEY
    
    let credential
    if (serviceAccountKey) {
      // Parse the JSON service account key
      const serviceAccount = JSON.parse(serviceAccountKey) as ServiceAccount
      credential = cert(serviceAccount)
    } else {
      // Fallback to individual env vars
      credential = cert({
        projectId: process.env.FIREBASE_ADMIN_PROJECT_ID,
        clientEmail: process.env.FIREBASE_ADMIN_CLIENT_EMAIL,
        privateKey: process.env.FIREBASE_ADMIN_PRIVATE_KEY?.replace(/\\n/g, '\n'),
      })
    }
    
    adminApp = initializeApp({ credential })
  } else {
    adminApp = getApps()[0]
  }
  adminDb = getFirestore(adminApp)
  return { adminApp, adminDb }
}

export function getAdminDb(): Firestore {
  if (!adminDb) {
    initAdmin()
  }
  return adminDb
}

export { adminApp, adminDb }

