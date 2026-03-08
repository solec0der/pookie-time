'use client'

import { useEffect, useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  Heart, 
  Settings,
  Link2,
  Copy,
  Check,
  ArrowLeft,
  Plus,
  Trash2,
  Calendar,
  Sparkles,
  X,
  Briefcase,
  Users,
} from 'lucide-react'
import { useAuth } from '@/components/providers/AuthProvider'
import { Button, Card, Input } from '@/components/ui'
import { doc, getDoc, setDoc, collection, getDocs, deleteDoc, Timestamp } from 'firebase/firestore'
import { db } from '@/lib/firebase'
import { v4 as uuidv4 } from 'uuid'
import Link from 'next/link'
import { ICalLink, ICalLinkDataSources } from '@/types'

// Calendar name presets
const CALENDAR_PRESETS = [
  { label: 'Work', value: 'Work', description: 'For Björn' },
  { label: 'Björn Work', value: 'Björn Work', description: 'For Yannick' },
  { label: "Björn's Schedule", value: "Björn's Schedule", description: 'For family' },
]

export default function SettingsPage() {
  const { user, loading } = useAuth()
  const router = useRouter()
  const [links, setLinks] = useState<ICalLink[]>([])
  const [loadingLinks, setLoadingLinks] = useState(true)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  // Create form state
  const [newName, setNewName] = useState('')
  const [newCalendarName, setNewCalendarName] = useState('')
  const [newDataSources, setNewDataSources] = useState<ICalLinkDataSources>({
    shifts: true,
    plans: true,
  })
  const [creating, setCreating] = useState(false)

  useEffect(() => {
    if (!loading && !user) {
      router.push('/login')
    }
  }, [user, loading, router])

  // Fetch links and handle migration
  const fetchLinks = useCallback(async () => {
    if (!user) return

    try {
      const linksSnapshot = await getDocs(collection(db, 'icalLinks'))
      const fetchedLinks = linksSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as ICalLink[]

      // Check for migration: if no links exist but old token does
      if (fetchedLinks.length === 0) {
        const settingsDoc = await getDoc(doc(db, 'settings', 'main'))
        if (settingsDoc.exists() && settingsDoc.data()?.icalToken) {
          // Migrate old token to new system
          const oldToken = settingsDoc.data().icalToken
          const now = Timestamp.now()
          const migratedLink: Omit<ICalLink, 'id'> = {
            name: 'Default Calendar',
            calendarName: "Björn's Schedule",
            dataSources: { shifts: true, plans: true },
            createdBy: user.uid,
            createdAt: now,
            updatedAt: now,
          }
          await setDoc(doc(db, 'icalLinks', oldToken), migratedLink)
          setLinks([{ id: oldToken, ...migratedLink }])
          return
        }
      }

      setLinks(fetchedLinks)
    } catch (error) {
      console.error('Error fetching links:', error)
    } finally {
      setLoadingLinks(false)
    }
  }, [user])

  useEffect(() => {
    if (user) {
      fetchLinks()
    }
  }, [user, fetchLinks])

  const getIcalUrl = (token: string) => {
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || (typeof window !== 'undefined' ? window.location.origin : '')
    return `${baseUrl}/api/calendar.ics?token=${token}`
  }

  const copyToClipboard = async (token: string) => {
    const url = getIcalUrl(token)
    await navigator.clipboard.writeText(url)
    setCopiedId(token)
    setTimeout(() => setCopiedId(null), 2000)
  }

  const createLink = async () => {
    if (!user || !newName.trim() || !newCalendarName.trim()) return
    
    setCreating(true)
    try {
      const token = uuidv4()
      const now = Timestamp.now()
      const newLink: Omit<ICalLink, 'id'> = {
        name: newName.trim(),
        calendarName: newCalendarName.trim(),
        dataSources: newDataSources,
        createdBy: user.uid,
        createdAt: now,
        updatedAt: now,
      }
      
      await setDoc(doc(db, 'icalLinks', token), newLink)
      setLinks(prev => [...prev, { id: token, ...newLink }])
      
      // Reset form
      setNewName('')
      setNewCalendarName('')
      setNewDataSources({ shifts: true, plans: true })
      setShowCreateModal(false)
    } catch (error) {
      console.error('Error creating link:', error)
    } finally {
      setCreating(false)
    }
  }

  const deleteLink = async (id: string) => {
    setDeletingId(id)
    try {
      await deleteDoc(doc(db, 'icalLinks', id))
      setLinks(prev => prev.filter(l => l.id !== id))
    } catch (error) {
      console.error('Error deleting link:', error)
    } finally {
      setDeletingId(null)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
        >
          <Heart className="w-12 h-12 text-peach-400" fill="currentColor" />
        </motion.div>
      </div>
    )
  }

  if (!user) return null

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="sticky top-0 z-50 glass border-b border-cream-200/50">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center gap-4">
          <Link href="/">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="w-4 h-4" />
            </Button>
          </Link>
          <div className="flex items-center gap-2">
            <div className="bg-gradient-to-br from-sage-100 to-sage-200 p-2 rounded-xl">
              <Settings className="w-5 h-5 text-sage-600" />
            </div>
            <span className="font-display font-semibold text-lg text-sage-800">Settings</span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-2xl mx-auto px-4 py-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-6"
        >
          {/* iCal Links */}
          <Card>
            <div className="flex items-start justify-between gap-4 mb-4">
              <div className="flex items-start gap-4">
                <div className="bg-gradient-to-br from-lavender-100 to-lavender-200 p-3 rounded-2xl">
                  <Link2 className="w-6 h-6 text-lavender-600" />
                </div>
                <div>
                  <h2 className="heading-3 mb-1">Calendar Links</h2>
                  <p className="text-sage-500 text-sm">
                    Create subscription links for different calendar apps
                  </p>
                </div>
              </div>
              <Button
                variant="primary"
                size="sm"
                onClick={() => setShowCreateModal(true)}
              >
                <Plus className="w-4 h-4" />
                New Link
              </Button>
            </div>

            {loadingLinks ? (
              <div className="flex items-center justify-center py-8">
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
                >
                  <Heart className="w-6 h-6 text-peach-300" fill="currentColor" />
                </motion.div>
              </div>
            ) : links.length === 0 ? (
              <div className="text-center py-8">
                <div className="inline-flex items-center justify-center w-12 h-12 bg-cream-100 rounded-2xl mb-3">
                  <Calendar className="w-6 h-6 text-sage-400" />
                </div>
                <p className="text-sage-500 text-sm mb-4">No calendar links yet</p>
                <Button variant="secondary" onClick={() => setShowCreateModal(true)}>
                  <Plus className="w-4 h-4" />
                  Create your first link
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                {links.map((link) => (
                  <motion.div
                    key={link.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-cream-50 rounded-2xl p-4"
                  >
                    <div className="flex items-start justify-between gap-3 mb-3">
                      <div>
                        <h4 className="font-semibold text-sage-800">{link.name}</h4>
                        <p className="text-sm text-sage-500">
                          Calendar name: <span className="text-sage-700">{link.calendarName}</span>
                        </p>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => copyToClipboard(link.id)}
                          className="p-2 rounded-xl hover:bg-cream-200 transition-colors"
                          title="Copy link"
                        >
                          {copiedId === link.id ? (
                            <Check className="w-4 h-4 text-emerald-500" />
                          ) : (
                            <Copy className="w-4 h-4 text-sage-500" />
                          )}
                        </button>
                        <button
                          onClick={() => deleteLink(link.id)}
                          disabled={deletingId === link.id}
                          className="p-2 rounded-xl hover:bg-red-50 text-sage-400 hover:text-red-500 transition-colors disabled:opacity-50"
                          title="Delete link"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    
                    {/* Data sources badges */}
                    <div className="flex flex-wrap gap-2 mb-3">
                      {link.dataSources.shifts && (
                        <span className="inline-flex items-center gap-1 px-2 py-1 bg-lavender-100 text-lavender-700 text-xs rounded-lg">
                          <Briefcase className="w-3 h-3" />
                          Shifts
                        </span>
                      )}
                      {link.dataSources.plans && (
                        <span className="inline-flex items-center gap-1 px-2 py-1 bg-peach-100 text-coral-700 text-xs rounded-lg">
                          <Heart className="w-3 h-3" />
                          Dates
                        </span>
                      )}
                    </div>

                    {/* URL preview */}
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={getIcalUrl(link.id)}
                        readOnly
                        className="flex-1 px-3 py-2 bg-white border border-cream-200 rounded-xl text-xs font-mono text-sage-600 truncate"
                      />
                    </div>
                  </motion.div>
                ))}
              </div>
            )}

            {/* Instructions (collapsible) */}
            {links.length > 0 && (
              <details className="mt-6">
                <summary className="cursor-pointer text-sm font-medium text-sage-600 hover:text-sage-700 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-lavender-500" />
                  How to subscribe to a calendar
                </summary>
                <div className="mt-4 bg-cream-50 rounded-2xl p-4 space-y-3 text-sm text-sage-600">
                  <div>
                    <p className="font-medium text-sage-700 mb-1">📱 iPhone / iPad</p>
                    <p className="text-sage-500">Settings → Calendar → Accounts → Add Account → Other → Add Subscribed Calendar</p>
                  </div>
                  <div>
                    <p className="font-medium text-sage-700 mb-1">🖥️ Mac</p>
                    <p className="text-sage-500">Calendar app → File → New Calendar Subscription</p>
                  </div>
                  <div>
                    <p className="font-medium text-sage-700 mb-1">📅 Google Calendar</p>
                    <p className="text-sage-500">Settings → Add calendar → From URL</p>
                  </div>
                </div>
              </details>
            )}
          </Card>

          {/* About Pookie */}
          <Card variant="glass" className="bg-gradient-to-br from-peach-50/80 to-lavender-50/80">
            <div className="flex items-center gap-4 mb-4">
              <div className="bg-white/80 p-3 rounded-2xl shadow-soft">
                <Heart className="w-8 h-8 text-coral-400" fill="currentColor" />
              </div>
              <div>
                <h3 className="font-display font-bold text-lg text-sage-800">Björn Kunz</h3>
                <p className="text-sage-600 text-sm">Your pookie 💕</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-sage-500">Birthday</p>
                <p className="font-medium text-sage-700">March 30, 2001</p>
              </div>
              <div>
                <p className="text-sage-500">Anniversary</p>
                <p className="font-medium text-sage-700">May 16, 2024</p>
              </div>
              <div>
                <p className="text-sage-500">Matched on Hinge</p>
                <p className="font-medium text-sage-700">April 1, 2024</p>
              </div>
              <div>
                <p className="text-sage-500">Location</p>
                <p className="font-medium text-sage-700">Thun, Bern (3604)</p>
              </div>
            </div>
          </Card>

          {/* App Info */}
          <Card>
            <div className="text-center">
              <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-peach-100 to-coral-100 rounded-3xl mb-3">
                <Heart className="w-8 h-8 text-coral-500" fill="currentColor" />
              </div>
              <h3 className="font-display font-bold text-xl gradient-text mb-1">pookie-time</h3>
              <p className="text-sage-500 text-sm mb-4">Made with love for pookies everywhere 💕</p>
              <p className="text-sage-400 text-xs">Version 1.0.0</p>
            </div>
          </Card>
        </motion.div>
      </main>

      {/* Create Link Modal */}
      <AnimatePresence>
        {showCreateModal && (
          <div className="fixed inset-0 z-[80] flex items-end lg:items-center justify-center">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/50 backdrop-blur-sm"
              onClick={() => setShowCreateModal(false)}
            />
            
            <motion.div
              initial={{ y: '100%', opacity: 0.5 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: '100%', opacity: 0 }}
              transition={{ type: 'spring', damping: 30, stiffness: 400 }}
              className="relative w-full lg:w-[480px] lg:max-w-[90vw] max-h-[92vh] lg:max-h-[85vh] bg-white rounded-t-3xl lg:rounded-3xl shadow-2xl flex flex-col"
            >
              {/* Drag handle (mobile) */}
              <div className="lg:hidden flex justify-center pt-3 pb-1">
                <div className="w-10 h-1 bg-sage-300 rounded-full" />
              </div>

              {/* Header */}
              <div className="flex items-center justify-between px-5 py-3 border-b border-cream-100">
                <h2 className="font-display font-bold text-lg text-sage-800">Create Calendar Link ✨</h2>
                <button
                  onClick={() => setShowCreateModal(false)}
                  className="p-2 -mr-2 rounded-xl hover:bg-cream-100 transition-colors"
                >
                  <X className="w-5 h-5 text-sage-500" />
                </button>
              </div>

              {/* Content */}
              <div className="flex-1 overflow-y-auto p-5 space-y-5">
                {/* Internal Name */}
                <div>
                  <label className="block text-sm font-medium text-sage-600 mb-2">
                    Link Name (for your reference)
                  </label>
                  <Input
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="e.g., For Björn's mom, My calendar..."
                  />
                </div>

                {/* Calendar Name with Presets */}
                <div>
                  <label className="block text-sm font-medium text-sage-600 mb-2">
                    Calendar Name (shows in calendar apps)
                  </label>
                  
                  {/* Presets */}
                  <div className="flex flex-wrap gap-2 mb-3">
                    {CALENDAR_PRESETS.map((preset) => (
                      <button
                        key={preset.value}
                        type="button"
                        onClick={() => setNewCalendarName(preset.value)}
                        className={`px-3 py-2 rounded-xl text-sm font-medium transition-all ${
                          newCalendarName === preset.value
                            ? 'bg-gradient-to-br from-lavender-200 to-peach-200 text-sage-800 shadow-sm'
                            : 'bg-cream-100 text-sage-600 hover:bg-cream-200'
                        }`}
                      >
                        {preset.label}
                        <span className="block text-xs font-normal opacity-70">{preset.description}</span>
                      </button>
                    ))}
                  </div>
                  
                  {/* Custom input */}
                  <Input
                    value={newCalendarName}
                    onChange={(e) => setNewCalendarName(e.target.value)}
                    placeholder="Or enter a custom name..."
                  />
                </div>

                {/* Data Sources */}
                <div>
                  <label className="block text-sm font-medium text-sage-600 mb-3">
                    What to include
                  </label>
                  <div className="space-y-2">
                    <label className="flex items-center gap-3 p-3 bg-cream-50 rounded-xl cursor-pointer hover:bg-cream-100 transition-colors">
                      <input
                        type="checkbox"
                        checked={newDataSources.shifts}
                        onChange={(e) => setNewDataSources(prev => ({ ...prev, shifts: e.target.checked }))}
                        className="w-5 h-5 rounded-lg border-cream-300 text-lavender-500 focus:ring-lavender-300"
                      />
                      <div className="flex items-center gap-2">
                        <Briefcase className="w-4 h-4 text-lavender-500" />
                        <span className="text-sage-700 font-medium">Björn&apos;s Work Shifts</span>
                      </div>
                    </label>
                    
                    <label className="flex items-center gap-3 p-3 bg-cream-50 rounded-xl cursor-pointer hover:bg-cream-100 transition-colors">
                      <input
                        type="checkbox"
                        checked={newDataSources.plans}
                        onChange={(e) => setNewDataSources(prev => ({ ...prev, plans: e.target.checked }))}
                        className="w-5 h-5 rounded-lg border-cream-300 text-peach-500 focus:ring-peach-300"
                      />
                      <div className="flex items-center gap-2">
                        <Heart className="w-4 h-4 text-coral-400" />
                        <span className="text-sage-700 font-medium">Planned Dates</span>
                      </div>
                    </label>
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div className="flex-shrink-0 px-5 py-4 border-t border-cream-100 bg-gradient-to-t from-cream-50/80 to-transparent">
                <div className="flex gap-3">
                  <Button
                    variant="secondary"
                    onClick={() => setShowCreateModal(false)}
                    className="flex-1"
                    disabled={creating}
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={createLink}
                    className="flex-1"
                    disabled={!newName.trim() || !newCalendarName.trim() || creating}
                    isLoading={creating}
                  >
                    <Plus className="w-4 h-4" />
                    Create Link
                  </Button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  )
}
