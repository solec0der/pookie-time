'use client'

import { useEffect, useMemo, useState, useCallback } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ArrowLeft,
  Heart,
  Sparkles,
  Star,
  Tag,
  Trash2,
  Plus,
  X,
  Camera,
  Calendar,
  ImageIcon,
  Smile,
  User,
  Quote,
  MapPin,
  Map,
  Edit3,
} from 'lucide-react'
import { useAuth } from '@/components/providers/AuthProvider'
import { useUserProfile } from '@/components/providers/UserProfileProvider'
import { Button, Card, Input } from '@/components/ui'
import { MemoryDetail } from '@/components/MemoryDetail'
import { LocationPicker } from '@/components/LocationPicker'
import { MemoryMap } from '@/components/MemoryMap'
import { db, storage } from '@/lib/firebase'
import { memoriesCollection } from '@/lib/firestore-collections'
import {
  Timestamp,
  addDoc,
  deleteDoc,
  doc,
  getDocs,
  orderBy,
  query,
  updateDoc,
} from 'firebase/firestore'
import { deleteObject, getDownloadURL, ref, uploadBytes } from 'firebase/storage'
import type { Memory, MemoryLocation } from '@/types'
import {
  endOfWeek,
  format,
  isWithinInterval,
  startOfWeek,
  subYears,
  getYear,
  getMonth,
} from 'date-fns'
import { v4 as uuidv4 } from 'uuid'
import { useReducedMotion } from '@/hooks/useReducedMotion'

function parseTags(input: string): string[] {
  return input
    .split(',')
    .map(t => t.trim())
    .filter(Boolean)
    .filter((t, i, arr) => arr.indexOf(t) === i)
}

function dateKey(d: Date) {
  return format(d, 'yyyy-MM-dd')
}

// Romantic polaroid rotation patterns - more varied
const rotations = [-4, 2.5, -1.5, 3.5, -2.5, 1, -3, 2, -1, 4, -2, 3]

// Curated emoji options for memories
const EMOJI_OPTIONS = [
  '💕', '❤️', '🥰', '😘', '💖', '💗', '💓', '💞',
  '🌸', '🌺', '🌷', '🌹', '🌻', '✨', '🎉', '🎊',
  '🍰', '🧁', '☕', '🍷', '🍕', '🍝', '🍣', '🍦',
  '🎬', '🎭', '🎨', '🎸', '🎹', '📚', '🎮', '🎯',
  '✈️', '🚗', '🏖️', '⛰️', '🏕️', '🌅', '🌄', '🌈',
  '🏠', '🛋️', '🛁', '😴', '🤗', '😊', '🥳', '🎂',
]

// Month names for romantic headers
const monthNames = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
]

// Season colors
const seasonGradients: Record<string, string> = {
  winter: 'from-blue-50 via-lavender-50 to-white',
  spring: 'from-pink-50 via-peach-50 to-cream-50',
  summer: 'from-amber-50 via-peach-50 to-coral-50',
  autumn: 'from-orange-50 via-amber-50 to-cream-50',
}

function getSeason(month: number): string {
  if (month >= 2 && month <= 4) return 'spring'
  if (month >= 5 && month <= 7) return 'summer'
  if (month >= 8 && month <= 10) return 'autumn'
  return 'winter'
}

export default function MemoriesPage() {
  const { user, loading } = useAuth()
  const { profile, partner } = useUserProfile()
  const router = useRouter()
  const searchParams = useSearchParams()
  const reduceMotion = useReducedMotion()

  const [memories, setMemories] = useState<Memory[]>([])
  const [loadingMemories, setLoadingMemories] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Form state
  const [showForm, setShowForm] = useState(false)
  const [title, setTitle] = useState('')
  const [note, setNote] = useState('')
  const [tagsInput, setTagsInput] = useState('')
  const [dateInput, setDateInput] = useState(() => format(new Date(), 'yyyy-MM-dd'))
  const [favorite, setFavorite] = useState(false)
  const [saving, setSaving] = useState(false)
  const [imageFiles, setImageFiles] = useState<File[]>([])
  const [imagePreviews, setImagePreviews] = useState<string[]>([])
  const [isDragging, setIsDragging] = useState(false)
  const [selectedEmoji, setSelectedEmoji] = useState<string>('')
  const [showEmojiPicker, setShowEmojiPicker] = useState(false)
  const [selectedLocation, setSelectedLocation] = useState<MemoryLocation | null>(null)

  // View mode
  const [viewMode, setViewMode] = useState<'timeline' | 'map'>('timeline')

  // Filters
  const [tagFilter, setTagFilter] = useState<string>('')
  const [favoritesOnly, setFavoritesOnly] = useState(false)

  // Memory detail view
  const [selectedMemory, setSelectedMemory] = useState<Memory | null>(null)

  // Success animation
  const [showSuccess, setShowSuccess] = useState(false)

  useEffect(() => {
    if (!loading && !user) {
      router.push('/login')
    }
  }, [user, loading, router])

  // Handle creating memory from plan URL params
  useEffect(() => {
    const createFrom = searchParams.get('createFrom')
    if (createFrom === 'plan') {
      const planTitle = searchParams.get('title')
      const planDate = searchParams.get('date')
      const planNote = searchParams.get('note')
      const planLocationStr = searchParams.get('location')
      
      if (planTitle) setTitle(planTitle)
      if (planDate) setDateInput(planDate)
      if (planNote) setNote(planNote)
      if (planLocationStr) {
        try {
          const loc = JSON.parse(planLocationStr) as MemoryLocation
          setSelectedLocation(loc)
        } catch {
          // Invalid JSON, ignore
        }
      }
      
      setShowForm(true)
      
      // Clear the URL params without refreshing
      router.replace('/memories', { scroll: false })
    }
  }, [searchParams, router])

  useEffect(() => {
    async function fetchMemories() {
      if (!user || typeof window === 'undefined') return
      setLoadingMemories(true)
      setError(null)

      try {
        const q = query(memoriesCollection(db), orderBy('date', 'desc'))
        const snapshot = await getDocs(q)
        const data = snapshot.docs.map(d => ({ id: d.id, ...d.data() })) as Memory[]
        setMemories(data)
      } catch (e) {
        console.error('Error fetching memories:', e)
        setError('Failed to load memories.')
      } finally {
        setLoadingMemories(false)
      }
    }

    if (user) fetchMemories()
  }, [user])

  const availableTags = useMemo(() => {
    const set = new Set<string>()
    for (const m of memories) {
      for (const t of m.tags || []) set.add(t)
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b))
  }, [memories])

  const filteredMemories = useMemo(() => {
    return memories.filter(m => {
      if (favoritesOnly && !m.favorite) return false
      if (tagFilter && !(m.tags || []).includes(tagFilter)) return false
      return true
    })
  }, [memories, favoritesOnly, tagFilter])

  // Group memories by year and month for a beautiful timeline
  const memoriesByYearAndMonth = useMemo(() => {
    const groups: Record<number, Record<number, Memory[]>> = {}
    for (const m of filteredMemories) {
      const date = m.date.toDate()
      const year = getYear(date)
      const month = getMonth(date)
      if (!groups[year]) groups[year] = {}
      if (!groups[year][month]) groups[year][month] = []
      groups[year][month].push(m)
    }
    
    return Object.entries(groups)
      .sort(([a], [b]) => Number(b) - Number(a))
      .map(([year, months]) => ({
        year: Number(year),
        months: Object.entries(months)
          .sort(([a], [b]) => Number(b) - Number(a))
          .map(([month, mems]) => ({
            month: Number(month),
            memories: mems
          }))
      }))
  }, [filteredMemories])

  const today = useMemo(() => new Date(), [])
  
  const onThisDay = useMemo(() => {
    const md = format(today, 'MM-dd')
    return memories
      .filter(m => format(m.date.toDate(), 'MM-dd') === md)
      .slice(0, 3)
  }, [memories, today])

  const thisWeekLastYear = useMemo(() => {
    const start = subYears(startOfWeek(today, { weekStartsOn: 1 }), 1)
    const end = subYears(endOfWeek(today, { weekStartsOn: 1 }), 1)
    return memories
      .filter(m => isWithinInterval(m.date.toDate(), { start, end }))
      .slice(0, 3)
  }, [memories, today])

  // Get display name for creator
  const getCreatorName = useCallback((memory: Memory) => {
    if (!memory.createdBy) return null
    if (memory.createdByName) return memory.createdByName
    if (memory.createdBy === user?.uid) return user?.displayName || 'You'
    if (memory.createdBy === profile?.linkedTo) return partner?.displayName || 'Your pookie'
    return null
  }, [user, profile, partner])

  // Drag and drop handlers
  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }, [])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
  }, [])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    const files = Array.from(e.dataTransfer.files).filter(f => f.type.startsWith('image/'))
    if (files.length > 0) {
      setImageFiles(prev => [...prev, ...files])
      setImagePreviews(prev => [...prev, ...files.map(f => URL.createObjectURL(f))])
      setSelectedEmoji('')
    }
  }, [])

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    if (files.length > 0) {
      setImageFiles(prev => [...prev, ...files])
      setImagePreviews(prev => [...prev, ...files.map(f => URL.createObjectURL(f))])
      setSelectedEmoji('')
    }
  }

  const removePreview = (index: number) => {
    URL.revokeObjectURL(imagePreviews[index])
    setImageFiles(prev => prev.filter((_, i) => i !== index))
    setImagePreviews(prev => prev.filter((_, i) => i !== index))
  }

  const resetForm = () => {
    setTitle('')
    setNote('')
    setTagsInput('')
    setDateInput(format(new Date(), 'yyyy-MM-dd'))
    setFavorite(false)
    setImageFiles([])
    imagePreviews.forEach(u => URL.revokeObjectURL(u))
    setImagePreviews([])
    setSelectedEmoji('')
    setShowEmojiPicker(false)
    setSelectedLocation(null)
  }

  const createMemory = async () => {
    if (!title.trim()) return
    if (!user) return

    setSaving(true)
    setError(null)
    try {
      const tags = parseTags(tagsInput)
      const date = Timestamp.fromDate(new Date(`${dateInput}T00:00:00`))
      const now = Timestamp.now()

      // Upload images if any
      const images: Array<{ url: string; path: string }> = []
      if (storage && imageFiles.length > 0) {
        for (const file of imageFiles) {
          const id = uuidv4()
          const safeName = file.name.replace(/[^\w.\-]+/g, '_')
          const path = `memories/${user.uid}/${dateKey(date.toDate())}/${id}-${safeName}`
          const storageRef = ref(storage, path)
          await uploadBytes(storageRef, file, { contentType: file.type || 'image/jpeg' })
          const url = await getDownloadURL(storageRef)
          images.push({ url, path })
        }
      }

      // Build the document data - only include optional fields if they have values
      const docData: Record<string, unknown> = {
        title: title.trim(),
        date,
        favorite,
        createdBy: user.uid,
        createdByName: user.displayName || 'Unknown',
        createdAt: now,
        updatedAt: now,
      }

      // Only add optional fields if they have values
      if (tags.length > 0) {
        docData.tags = tags
      }
      if (note.trim()) {
        docData.note = note.trim()
      }
      if (images.length > 0) {
        docData.images = images
      }
      if (selectedEmoji && images.length === 0) {
        docData.emoji = selectedEmoji
      }
      if (selectedLocation) {
        docData.location = selectedLocation
      }

      const memoryDocRef = await addDoc(memoriesCollection(db), docData)

      const newMemory: Memory = {
        id: memoryDocRef.id,
        title: title.trim(),
        date,
        favorite,
        createdBy: user.uid,
        createdByName: user.displayName || 'Unknown',
        createdAt: now,
        updatedAt: now,
        ...(tags.length > 0 && { tags }),
        ...(note.trim() && { note: note.trim() }),
        ...(images.length > 0 && { images }),
        ...(selectedEmoji && images.length === 0 && { emoji: selectedEmoji }),
        ...(selectedLocation && { location: selectedLocation }),
      }

      setMemories(prev => [newMemory, ...prev].sort((a, b) => b.date.toMillis() - a.date.toMillis()))
      resetForm()
      setShowForm(false)
      setShowSuccess(true)
      setTimeout(() => setShowSuccess(false), 2000)
    } catch (e) {
      console.error('Error creating memory:', e)
      setError('Failed to save memory.')
    } finally {
      setSaving(false)
    }
  }

  const toggleFavorite = async (m: Memory) => {
    try {
      const now = Timestamp.now()
      await updateDoc(doc(db, 'memories', m.id), { favorite: !m.favorite, updatedAt: now })
      setMemories(prev =>
        prev.map(x => (x.id === m.id ? { ...x, favorite: !x.favorite, updatedAt: now } : x))
      )
    } catch (e) {
      console.error('Error updating memory:', e)
      setError('Failed to update memory.')
    }
  }

  const removeMemory = async (m: Memory) => {
    const ok = window.confirm('Delete this memory?')
    if (!ok) return
    try {
      if (storage && m.images?.length) {
        await Promise.all(
          m.images
            .map(img => img?.path)
            .filter(Boolean)
            .map(path => deleteObject(ref(storage, path)))
        )
      }
      await deleteDoc(doc(db, 'memories', m.id))
      setMemories(prev => prev.filter(x => x.id !== m.id))
    } catch (e) {
      console.error('Error deleting memory:', e)
      setError('Failed to delete memory.')
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-cream-50 via-peach-50/30 to-lavender-50/30">
        <motion.div animate={{ rotate: 360 }} transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}>
          <Heart className="w-12 h-12 text-peach-400" fill="currentColor" />
        </motion.div>
      </div>
    )
  }

  if (!user) return null

  return (
    <div className="min-h-screen relative overflow-hidden bg-gradient-to-b from-cream-50 via-white to-cream-50">
      {/* Static or CSS-animated background - optimized for mobile */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        {/* Static floating decorations on mobile, animated on desktop */}
        {!reduceMotion ? (
          <>
            <div className="absolute top-20 left-[10%] text-4xl opacity-20 animate-float-slow">💕</div>
            <div className="absolute top-40 right-[15%] text-3xl opacity-15 animate-float-medium">✨</div>
            <div className="absolute top-60 left-[20%] text-2xl opacity-10 animate-float-fast">🌸</div>
          </>
        ) : (
          <>
            <div className="absolute top-20 left-[10%] text-4xl opacity-20">💕</div>
            <div className="absolute top-40 right-[15%] text-3xl opacity-15">✨</div>
            <div className="absolute top-60 left-[20%] text-2xl opacity-10">🌸</div>
          </>
        )}

        {/* Static gradient orbs - no animation for better performance */}
        <div className="absolute -top-40 -left-40 w-[600px] h-[600px] bg-gradient-to-br from-peach-200/30 to-coral-200/20 rounded-full blur-3xl" />
        <div className="absolute top-1/3 -right-40 w-[500px] h-[500px] bg-gradient-to-bl from-lavender-200/25 to-pink-200/15 rounded-full blur-3xl" />
        <div className="absolute bottom-20 left-1/4 w-[400px] h-[400px] bg-gradient-to-tr from-amber-100/20 to-peach-100/15 rounded-full blur-3xl" />

        {/* Film strip decoration on the sides */}
        <div className="absolute left-0 top-0 bottom-0 w-8 bg-gradient-to-r from-sage-900/5 to-transparent hidden lg:block" />
        <div className="absolute right-0 top-0 bottom-0 w-8 bg-gradient-to-l from-sage-900/5 to-transparent hidden lg:block" />
      </div>

      {/* Success celebration - simplified for better performance */}
      <AnimatePresence>
        {showSuccess && (
          <motion.div
            className="fixed inset-0 z-[100] pointer-events-none flex items-center justify-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            {!reduceMotion && [...Array(8)].map((_, i) => (
              <motion.div
                key={i}
                className="absolute text-2xl"
                initial={{ scale: 0, x: 0, y: 0, opacity: 1 }}
                animate={{
                  scale: 1,
                  x: Math.cos((i / 8) * Math.PI * 2) * 80,
                  y: Math.sin((i / 8) * Math.PI * 2) * 80,
                  opacity: 0,
                }}
                transition={{ duration: 0.8, ease: 'easeOut' }}
              >
                {['💕', '✨', '💖', '🌸'][i % 4]}
              </motion.div>
            ))}
            <motion.div
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.5, opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="text-6xl"
            >
              💕
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header - simplified without parallax */}
      <header className="sticky top-0 z-50 backdrop-blur-xl bg-white/70 border-b border-cream-200/50">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/">
              <Button variant="ghost" size="sm">
                <ArrowLeft className="w-4 h-4" />
              </Button>
            </Link>
            <div className="flex items-center gap-3">
              <div className="relative">
                <div className="absolute inset-0 bg-gradient-to-br from-coral-400 to-peach-400 rounded-xl blur-md opacity-50" />
                <div className="relative bg-gradient-to-br from-coral-400 to-peach-400 p-2.5 rounded-xl shadow-lg">
                  <Camera className="w-5 h-5 text-white" />
              </div>
              </div>
              <div>
                <h1 className="font-display font-bold text-lg text-sage-800">Memory Lane</h1>
                <p className="text-xs text-sage-500">Your love story in moments</p>
              </div>
            </div>
          </div>

          {/* Filters & View Toggle */}
          <div className="flex items-center gap-2">
            {/* View Mode Toggle */}
            <div className="flex items-center bg-white/80 backdrop-blur-sm rounded-xl p-1 shadow-soft border border-cream-200/50">
              <button
                onClick={() => setViewMode('timeline')}
                className={`p-2 rounded-lg transition-all ${
                  viewMode === 'timeline' 
                    ? 'bg-gradient-to-br from-coral-400 to-peach-400 text-white shadow-soft' 
                    : 'text-sage-500 hover:text-sage-700'
                }`}
              >
                <Calendar className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode('map')}
                className={`p-2 rounded-lg transition-all ${
                  viewMode === 'map' 
                    ? 'bg-gradient-to-br from-emerald-400 to-teal-400 text-white shadow-soft' 
                    : 'text-sage-500 hover:text-sage-700'
                }`}
              >
                <Map className="w-4 h-4" />
              </button>
            </div>

            <div className="hidden sm:flex items-center gap-2 bg-white/80 backdrop-blur-sm rounded-2xl px-3 py-2 shadow-soft border border-cream-200/50">
              <Tag className="w-4 h-4 text-sage-500" />
              <select
                value={tagFilter}
                onChange={e => setTagFilter(e.target.value)}
                className="bg-transparent text-sm text-sage-700 focus:outline-none cursor-pointer"
              >
                <option value="">All memories</option>
                {availableTags.map(t => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>

            <button
              onClick={() => setFavoritesOnly(v => !v)}
              className={`
                p-2.5 rounded-xl transition-all duration-300 shadow-soft border
                ${favoritesOnly 
                  ? 'bg-gradient-to-br from-coral-400 to-peach-400 text-white border-coral-300 shadow-glow' 
                  : 'bg-white/80 text-sage-500 hover:text-coral-500 border-cream-200/50'}
              `}
            >
              <Star className="w-5 h-5" fill={favoritesOnly ? 'currentColor' : 'none'} />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8 relative z-10">
        {/* Hero section with stats - simplified animation */}
        <div className="text-center mb-12 animate-fade-in-up">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-peach-100/80 to-lavender-100/80 rounded-full text-sage-600 text-sm mb-4 backdrop-blur-sm">
            <Sparkles className="w-4 h-4 text-coral-400" />
            <span>{filteredMemories.length} precious moments captured</span>
            <Sparkles className="w-4 h-4 text-lavender-400" />
          </div>
          <h2 className="font-display text-3xl md:text-4xl font-bold text-sage-800 mb-2">
            A Stroll Down Memory Lane
          </h2>
          <p className="text-sage-500 max-w-md mx-auto">
            Every moment together is a treasure worth keeping 💕
          </p>
        </div>

        {/* Recap Cards - simplified */}
        {(onThisDay.length > 0 || thisWeekLastYear.length > 0) && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-16 animate-fade-in">
            {onThisDay.length > 0 && (
              <div className="relative group">
                <div className="absolute inset-0 bg-gradient-to-br from-coral-400/30 to-peach-400/20 rounded-3xl blur-2xl group-hover:blur-3xl transition-all opacity-60" />
                <Card variant="glass" className="relative bg-gradient-to-br from-white/95 to-peach-50/90 border-peach-200/60 overflow-hidden">
                  {/* Decorative corner */}
                  <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-bl from-coral-200/30 to-transparent rounded-bl-full" />
                  
                  <div className="flex items-center gap-3 mb-5">
                    <div className="relative">
                      <div className="absolute inset-0 bg-gradient-to-br from-coral-400 to-peach-500 rounded-xl blur-md opacity-50" />
                      <div className="relative p-2.5 bg-gradient-to-br from-coral-400 to-peach-500 rounded-xl shadow-lg">
                      <Sparkles className="w-5 h-5 text-white" />
                      </div>
                    </div>
                    <div>
                      <h3 className="font-display font-bold text-sage-800">✨ On this day</h3>
                      <p className="text-xs text-sage-500">{format(today, 'MMMM d')}</p>
                    </div>
                  </div>
                  <div className="space-y-3">
                    {onThisDay.map((m) => (
                      <div
                        key={m.id}
                        className="flex items-center gap-3 p-3 bg-white/80 rounded-2xl border border-cream-200/50 shadow-soft hover:shadow-soft-lg transition-shadow"
                      >
                        {m.images?.[0] ? (
                          <div className="w-14 h-14 rounded-xl overflow-hidden flex-shrink-0 shadow-soft ring-2 ring-white">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={m.images[0].url} alt="" className="w-full h-full object-cover" />
                          </div>
                        ) : m.emoji ? (
                          <div className="w-14 h-14 rounded-xl flex-shrink-0 bg-gradient-to-br from-cream-100 to-peach-100 flex items-center justify-center text-3xl shadow-soft">
                            {m.emoji}
                          </div>
                        ) : null}
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold text-sage-800 truncate">{m.title}</p>
                          <p className="text-xs text-sage-500">{format(m.date.toDate(), 'yyyy')}</p>
                        </div>
                        {m.favorite && <Star className="w-4 h-4 text-coral-400 flex-shrink-0" fill="currentColor" />}
                      </div>
                    ))}
                  </div>
                </Card>
              </div>
            )}

            {thisWeekLastYear.length > 0 && (
              <div className="relative group">
                <div className="absolute inset-0 bg-gradient-to-br from-lavender-400/30 to-pink-400/20 rounded-3xl blur-2xl group-hover:blur-3xl transition-all opacity-60" />
                <Card variant="glass" className="relative bg-gradient-to-br from-white/95 to-lavender-50/90 border-lavender-200/60 overflow-hidden">
                  {/* Decorative corner */}
                  <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-bl from-lavender-200/30 to-transparent rounded-bl-full" />
                  
                  <div className="flex items-center gap-3 mb-5">
                    <div className="relative">
                      <div className="absolute inset-0 bg-gradient-to-br from-lavender-400 to-lavender-600 rounded-xl blur-md opacity-50" />
                      <div className="relative p-2.5 bg-gradient-to-br from-lavender-400 to-lavender-600 rounded-xl shadow-lg">
                      <Calendar className="w-5 h-5 text-white" />
                      </div>
                    </div>
                    <div>
                      <h3 className="font-display font-bold text-sage-800">📸 This week last year</h3>
                      <p className="text-xs text-sage-500">{getYear(today) - 1}</p>
                    </div>
                  </div>
                  <div className="space-y-3">
                    {thisWeekLastYear.map((m) => (
                      <div
                        key={m.id}
                        className="flex items-center gap-3 p-3 bg-white/80 rounded-2xl border border-cream-200/50 shadow-soft hover:shadow-soft-lg transition-shadow"
                      >
                        {m.images?.[0] ? (
                          <div className="w-14 h-14 rounded-xl overflow-hidden flex-shrink-0 shadow-soft ring-2 ring-white">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={m.images[0].url} alt="" className="w-full h-full object-cover" />
                          </div>
                        ) : m.emoji ? (
                          <div className="w-14 h-14 rounded-xl flex-shrink-0 bg-gradient-to-br from-cream-100 to-lavender-100 flex items-center justify-center text-3xl shadow-soft">
                            {m.emoji}
                          </div>
                        ) : null}
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold text-sage-800 truncate">{m.title}</p>
                          <p className="text-xs text-sage-500">{format(m.date.toDate(), 'MMM d, yyyy')}</p>
                        </div>
                        {m.favorite && <Star className="w-4 h-4 text-coral-400 flex-shrink-0" fill="currentColor" />}
                      </div>
                    ))}
                  </div>
                </Card>
              </div>
            )}
          </div>
        )}

        {/* Map View */}
        {viewMode === 'map' && !loadingMemories && (
          <div className="mb-8 animate-fade-in">
            <div className="relative rounded-3xl overflow-hidden shadow-soft-lg border border-cream-200/50">
              <MemoryMap
                memories={filteredMemories}
                onMemoryClick={(m) => setSelectedMemory(m)}
                className="h-[500px] lg:h-[600px]"
              />
              
              {/* Map Legend */}
              <div className="absolute bottom-4 left-4 bg-white/95 backdrop-blur-sm rounded-2xl p-3 shadow-soft">
                <div className="flex items-center gap-2 text-sm">
                  <MapPin className="w-4 h-4 text-peach-500" />
                  <span className="text-sage-600">
                    {filteredMemories.filter(m => m.location).length} memories with locations
                  </span>
          </div>
              </div>
            </div>
            
            {/* Memories without locations hint */}
            {filteredMemories.filter(m => !m.location).length > 0 && (
              <p className="text-center text-sage-400 text-sm mt-4">
                {filteredMemories.filter(m => !m.location).length} memories don&apos;t have locations yet
              </p>
            )}
          </div>
        )}

        {/* Timeline View */}
        {viewMode === 'timeline' && loadingMemories ? (
          <div className="flex flex-col items-center justify-center py-20 gap-4">
            <div className="animate-spin-slow">
              <Heart className="w-12 h-12 text-peach-400" fill="currentColor" />
            </div>
            <p className="text-sage-500 animate-pulse">Loading your memories...</p>
          </div>
        ) : viewMode === 'timeline' && filteredMemories.length === 0 ? (
          <div className="text-center py-20 animate-fade-in">
            <div className="relative inline-block mb-8">
              <div className="absolute inset-0 bg-gradient-to-br from-peach-300/40 to-lavender-300/40 rounded-full blur-3xl scale-150" />
              <div className="relative p-10 bg-gradient-to-br from-cream-50 to-white rounded-full shadow-soft-lg border border-cream-200/50">
                <Camera className="w-20 h-20 text-sage-300" />
              </div>
            </div>
            <h3 className="font-display font-bold text-3xl text-sage-700 mb-3">Start Your Story</h3>
            <p className="text-sage-500 mb-8 max-w-sm mx-auto">
              Every love story deserves to be remembered. Add your first memory and start your journey together 💕
            </p>
            <Button onClick={() => setShowForm(true)} className="shadow-glow">
              <Plus className="w-4 h-4" />
              Add your first memory
            </Button>
          </div>
        ) : viewMode === 'timeline' ? (
          <div className="space-y-16">
            {memoriesByYearAndMonth.map(({ year, months }, yearIdx) => (
              <div key={year}>
                {/* Year header - big and romantic - simplified */}
                <div className="flex items-center justify-center gap-6 mb-10">
                  <div className="h-px flex-1 bg-gradient-to-r from-transparent via-cream-300 to-transparent" />
                  <div className="relative">
                    <div className="absolute inset-0 bg-gradient-to-br from-coral-400/30 to-lavender-400/30 rounded-2xl blur-xl" />
                    <div className="relative px-8 py-4 bg-gradient-to-br from-white to-cream-50 rounded-2xl shadow-soft-lg border border-cream-200/50">
                      <span className="font-display font-bold text-4xl bg-gradient-to-r from-coral-500 via-peach-500 to-lavender-500 bg-clip-text text-transparent">
                        {year}
                      </span>
                    </div>
                  </div>
                  <div className="h-px flex-1 bg-gradient-to-l from-transparent via-cream-300 to-transparent" />
                </div>

                {/* Months within the year */}
                {months.map(({ month, memories: monthMemories }, monthIdx) => (
                  <div key={`${year}-${month}`} className="mb-12">
                    {/* Month header - simplified */}
                    <div className={`flex items-center gap-4 mb-6 p-4 rounded-2xl bg-gradient-to-r ${seasonGradients[getSeason(month)]} border border-white/50`}>
                      <div className="flex items-center gap-3 flex-1">
                        <div className="w-12 h-12 rounded-xl bg-white/80 shadow-soft flex items-center justify-center">
                          <span className="font-display font-bold text-xl text-sage-700">
                            {String(month + 1).padStart(2, '0')}
                          </span>
                        </div>
                        <div>
                          <span className="font-display font-semibold text-lg text-sage-800">{monthNames[month]}</span>
                          <p className="text-xs text-sage-500">{monthMemories.length} {monthMemories.length === 1 ? 'memory' : 'memories'}</p>
                        </div>
                      </div>
                      <div className="text-2xl opacity-50">
                        {getSeason(month) === 'winter' && '❄️'}
                        {getSeason(month) === 'spring' && '🌸'}
                        {getSeason(month) === 'summer' && '☀️'}
                        {getSeason(month) === 'autumn' && '🍂'}
                      </div>
                    </div>

                    {/* Memories grid - polaroid/scrapbook style - optimized */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8 px-2">
                      {monthMemories.map((m, idx) => {
                        const creatorName = getCreatorName(m)
                        const isOwnMemory = m.createdBy === user?.uid
                        const rotation = reduceMotion ? 0 : rotations[(yearIdx * 12 + monthIdx * 3 + idx) % rotations.length]
                        
                        return (
                          <div
                      key={m.id}
                            className="group relative will-change-transform"
                            style={{ 
                              transform: `rotate(${rotation}deg)`,
                              transition: 'transform 0.3s ease'
                            }}
                            onMouseEnter={(e) => {
                              if (!reduceMotion) {
                                e.currentTarget.style.transform = 'rotate(0deg) scale(1.02) translateY(-4px)'
                                e.currentTarget.style.zIndex = '10'
                              }
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.transform = `rotate(${rotation}deg)`
                              e.currentTarget.style.zIndex = 'auto'
                            }}
                          >
                            {/* Tape decoration at top */}
                            <div className="absolute -top-3 left-1/2 -translate-x-1/2 w-16 h-6 bg-gradient-to-b from-amber-100/90 to-amber-200/80 rounded-sm rotate-0 shadow-sm z-10 opacity-70 group-hover:opacity-90 transition-opacity" />
                            
                      {/* Polaroid card */}
                          <div 
                              className="bg-white rounded-lg shadow-soft-lg hover:shadow-2xl transition-all duration-500 overflow-hidden border-4 border-white ring-1 ring-cream-200/50 cursor-pointer"
                              onClick={() => setSelectedMemory(m)}
                          >
                              {/* Image/Emoji area - polaroid style */}
                              {m.images && m.images.length > 0 ? (
                                <div className="relative aspect-square bg-sage-100 overflow-hidden">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={m.images[0].url}
                              alt={m.title}
                                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                            />
                            {m.images.length > 1 && (
                                    <div className="absolute bottom-3 right-3 px-2.5 py-1.5 bg-black/60 backdrop-blur-sm rounded-xl text-white text-xs font-medium flex items-center gap-1.5 shadow-lg">
                                      <ImageIcon className="w-3.5 h-3.5" />
                                +{m.images.length - 1}
                              </div>
                            )}
                                  {/* Hover overlay with view prompt */}
                                  <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end justify-center pb-4">
                                    <span className="text-white text-sm font-medium">Open memory 💕</span>
                                  </div>
                          </div>
                        ) : m.emoji ? (
                                <div className="aspect-square bg-gradient-to-br from-cream-50 via-peach-50/50 to-lavender-50/50 flex items-center justify-center relative overflow-hidden">
                                  {/* Static background patterns - removed animation for performance */}
                                  <div className="absolute inset-0">
                                    <div className="absolute top-6 left-6 w-24 h-24 bg-peach-200/40 rounded-full blur-2xl" />
                                    <div className="absolute bottom-6 right-6 w-28 h-28 bg-lavender-200/40 rounded-full blur-2xl" />
                            </div>
                                  <span className="text-8xl relative z-10 drop-shadow-lg transition-transform duration-300 group-hover:scale-110">
                              {m.emoji}
                                  </span>
                          </div>
                        ) : (
                                <div className="aspect-square bg-gradient-to-br from-cream-100 via-peach-50 to-lavender-50 flex items-center justify-center">
                                  <div className="text-center p-4">
                                    <Camera className="w-12 h-12 text-sage-300 mx-auto mb-2" />
                                    <p className="text-xs text-sage-400">No photo yet</p>
                            </div>
                          </div>
                        )}

                              {/* Content - handwritten style feel */}
                              <div className="p-5 bg-gradient-to-b from-white to-cream-50/30">
                                {/* Title and favorite */}
                          <div className="flex items-start justify-between gap-2 mb-2">
                                  <h3 className="font-display font-semibold text-sage-800 leading-snug line-clamp-2">{m.title}</h3>
                            <button
                              onClick={() => toggleFavorite(m)}
                                    className="flex-shrink-0 p-1.5 -m-1 rounded-lg hover:bg-cream-100 transition-colors"
                            >
                              <Star
                                      className={`w-5 h-5 transition-all duration-300 ${m.favorite ? 'text-coral-400 scale-110' : 'text-sage-300 hover:text-coral-300'}`}
                                fill={m.favorite ? 'currentColor' : 'none'}
                              />
                            </button>
                          </div>

                                {/* Date */}
                                <p className="text-sm text-sage-500 mb-3 flex items-center gap-1.5">
                                  <Calendar className="w-3.5 h-3.5" />
                                  {format(m.date.toDate(), 'EEEE, MMM d')}
                                </p>

                                {/* Note with quote styling */}
                          {m.note && (
                                  <div className="mb-3 relative">
                                    <Quote className="w-4 h-4 text-peach-300 absolute -left-1 -top-1" />
                                    <p className="text-sm text-sage-600 italic pl-4 line-clamp-2">{m.note}</p>
                                  </div>
                          )}

                          {/* Tags */}
                                {(m.tags?.length ?? 0) > 0 && (
                            <div className="flex flex-wrap gap-1.5 mb-3">
                                    {m.tags?.slice(0, 3).map(t => (
                                <span
                                  key={`${m.id}-${t}`}
                                        className="px-2.5 py-1 bg-gradient-to-r from-cream-100 to-peach-50 text-sage-600 text-xs rounded-full border border-cream-200/50"
                                >
                                  {t}
                                </span>
                              ))}
                                    {(m.tags?.length ?? 0) > 3 && (
                                      <span className="px-2 py-1 text-sage-400 text-xs">+{m.tags!.length - 3}</span>
                              )}
                            </div>
                          )}

                                {/* Location */}
                                {m.location && (
                                  <div className="flex items-center gap-1.5 mb-3 text-xs text-emerald-600">
                                    <MapPin className="w-3.5 h-3.5" />
                                    <span className="truncate">{m.location.name}</span>
                                  </div>
                                )}

                                {/* Creator badge and actions */}
                                <div className="flex items-center justify-between pt-3 border-t border-cream-200/50">
                                  {/* Creator badge */}
                                  {creatorName && (
                                    <div className={`
                                      flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium
                                      ${isOwnMemory 
                                        ? 'bg-lavender-100/80 text-lavender-700' 
                                        : 'bg-peach-100/80 text-coral-600'}
                                    `}>
                                      <User className="w-3 h-3" />
                                      <span>{isOwnMemory ? 'You' : creatorName}</span>
                                      {!isOwnMemory && <span className="ml-0.5">💕</span>}
                                    </div>
                                  )}
                                  
                                  {/* Action buttons */}
                                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                    {/* Edit button */}
                            <button
                                      onClick={(e) => {
                                        e.stopPropagation()
                                        setSelectedMemory(m)
                                      }}
                                      className="p-2 rounded-lg text-sage-400 hover:text-lavender-600 hover:bg-lavender-50 transition-colors"
                                      title="Edit memory"
                                    >
                                      <Edit3 className="w-4 h-4" />
                                    </button>
                                    {/* Delete button */}
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation()
                                        removeMemory(m)
                                      }}
                              className="p-2 rounded-lg text-sage-400 hover:text-coral-500 hover:bg-coral-50 transition-colors"
                                      title="Delete memory"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                            </div>
                          </div>
                        )
                      })}
                </div>
              </div>
            ))}
          </div>
            ))}
          </div>
        ) : null}

        {error && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="fixed bottom-24 left-1/2 -translate-x-1/2 px-4 py-2 bg-coral-500 text-white rounded-2xl shadow-lg z-50"
          >
            {error}
          </motion.div>
        )}
      </main>

      {/* Floating Add Button - simplified */}
      <button
        onClick={() => setShowForm(true)}
        className="fixed bottom-6 right-6 z-40 group transition-transform duration-200 active:scale-95 hover:scale-105"
      >
        <div className="absolute inset-0 bg-gradient-to-br from-coral-400 to-peach-400 rounded-full blur-lg opacity-60 group-hover:opacity-80 transition-opacity" />
        <div className="relative w-16 h-16 bg-gradient-to-br from-coral-400 to-peach-400 rounded-full shadow-lg flex items-center justify-center text-white">
          <Plus className="w-7 h-7" />
        </div>
      </button>

      {/* Add Memory Modal */}
      <AnimatePresence>
        {showForm && (
          <>
            {/* Backdrop */}
            <motion.div
              className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowForm(false)}
            />

            {/* Modal */}
            <motion.div
              className="fixed inset-x-4 bottom-4 z-50 max-w-lg mx-auto"
              initial={{ opacity: 0, y: 100 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 100 }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            >
              <div className="bg-white rounded-3xl shadow-2xl overflow-hidden max-h-[85vh] flex flex-col">
                {/* Header */}
                <div className="flex items-center justify-between p-4 border-b border-cream-100 bg-gradient-to-r from-peach-50 to-lavender-50">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-gradient-to-br from-coral-400 to-peach-400 rounded-xl shadow-soft">
                      <Sparkles className="w-5 h-5 text-white" />
                    </div>
                    <div>
                    <h2 className="font-display font-bold text-lg text-sage-800">New Memory</h2>
                      <p className="text-xs text-sage-500">Capture a moment together 💕</p>
                    </div>
                  </div>
                  <button
                    onClick={() => { setShowForm(false); resetForm() }}
                    className="p-2 rounded-xl hover:bg-white/80 transition-colors"
                  >
                    <X className="w-5 h-5 text-sage-500" />
                  </button>
                </div>

                {/* Form content */}
                <div className="flex-1 overflow-y-auto p-4 space-y-4">
                  {/* Image upload zone */}
                  <div
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                    className={`
                      relative border-2 border-dashed rounded-2xl p-6 transition-all duration-300 cursor-pointer
                      ${isDragging
                        ? 'border-coral-400 bg-coral-50'
                        : 'border-cream-300 hover:border-peach-300 hover:bg-cream-50/50'
                      }
                    `}
                  >
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handleFileSelect}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    />
                    <div className="text-center">
                      <Camera className={`w-10 h-10 mx-auto mb-2 ${isDragging ? 'text-coral-400' : 'text-sage-300'}`} />
                      <p className="text-sm font-medium text-sage-600">
                        {isDragging ? 'Drop your photos here!' : 'Add photos'}
                      </p>
                      <p className="text-xs text-sage-400 mt-1">Drag & drop or click to browse</p>
                    </div>
                  </div>

                  {/* Image previews - simplified */}
                  {imagePreviews.length > 0 && (
                    <div className="grid grid-cols-4 gap-2">
                      {imagePreviews.map((src, i) => (
                        <div key={src} className="relative aspect-square group">
                          <div className="w-full h-full rounded-xl overflow-hidden border-2 border-white shadow-soft">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={src} alt={`preview ${i + 1}`} className="w-full h-full object-cover" />
                          </div>
                          <button
                            onClick={() => removePreview(i)}
                            className="absolute -top-1 -right-1 w-5 h-5 bg-coral-500 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-lg"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Emoji picker - only show when no images */}
                  {imagePreviews.length === 0 && (
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <label className="text-sm font-medium text-sage-600">Or pick an emoji</label>
                        {selectedEmoji && (
                          <button
                            onClick={() => setSelectedEmoji('')}
                            className="text-xs text-sage-400 hover:text-sage-600"
                          >
                            Clear
                          </button>
                        )}
                      </div>
                      
                      {/* Selected emoji display - simplified */}
                      {selectedEmoji ? (
                        <div className="flex items-center gap-3 p-3 bg-gradient-to-br from-cream-50 to-peach-50 rounded-2xl border border-cream-200">
                          <span className="text-4xl">{selectedEmoji}</span>
                          <div className="flex-1">
                            <p className="text-sm font-medium text-sage-700">Looking good!</p>
                            <p className="text-xs text-sage-500">This will show instead of a photo</p>
                          </div>
                          <button
                            onClick={() => setShowEmojiPicker(true)}
                            className="px-3 py-1.5 bg-white rounded-xl text-xs font-medium text-sage-600 hover:bg-cream-100 transition-colors"
                          >
                            Change
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => setShowEmojiPicker(true)}
                          className="w-full p-4 bg-cream-50 hover:bg-cream-100 rounded-2xl border-2 border-dashed border-cream-200 hover:border-peach-300 transition-all flex items-center justify-center gap-2 text-sage-500 hover:text-sage-700"
                        >
                          <Smile className="w-5 h-5" />
                          <span className="text-sm font-medium">Choose an emoji</span>
                        </button>
                      )}

                      {/* Emoji grid */}
                      <AnimatePresence>
                        {showEmojiPicker && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            className="mt-3 overflow-hidden"
                          >
                            <div className="p-3 bg-cream-50 rounded-2xl border border-cream-200 space-y-3">
                              {/* Curated emoji grid - simplified */}
                              <div className="grid grid-cols-8 gap-1">
                                {EMOJI_OPTIONS.map(emoji => (
                                  <button
                                    key={emoji}
                                    onClick={() => {
                                      setSelectedEmoji(emoji)
                                      setShowEmojiPicker(false)
                                    }}
                                    className={`
                                      aspect-square rounded-xl text-2xl flex items-center justify-center transition-transform duration-150 active:scale-90
                                      ${selectedEmoji === emoji 
                                        ? 'bg-peach-200 scale-105' 
                                        : 'hover:bg-cream-200 hover:scale-105'}
                                    `}
                                  >
                                    {emoji}
                                  </button>
                                ))}
                              </div>

                              {/* Divider */}
                              <div className="flex items-center gap-3">
                                <div className="flex-1 h-px bg-cream-200" />
                                <span className="text-xs text-sage-400">or use any emoji</span>
                                <div className="flex-1 h-px bg-cream-200" />
                              </div>

                              {/* Custom emoji input */}
                              <div className="flex items-center gap-2">
                                <div className="relative flex-1">
                                  <input
                                    type="text"
                                    placeholder="Type or paste emoji..."
                                    value={selectedEmoji}
                                    onChange={e => {
                                      const value = e.target.value
                                      if (value === '') {
                                        setSelectedEmoji('')
                                      } else {
                                        const chars = Array.from(value)
                                        const lastChar = chars[chars.length - 1]
                                        if (lastChar && lastChar.charCodeAt(0) > 255) {
                                          setSelectedEmoji(lastChar)
                                        } else if (chars.length > 1) {
                                          setSelectedEmoji(chars[0])
                                        }
                                      }
                                    }}
                                    className="w-full px-4 py-2.5 bg-white border border-cream-200 rounded-xl text-center text-2xl focus:outline-none focus:ring-2 focus:ring-peach-300 focus:border-peach-300 transition-all"
                                  />
                                </div>
                                <button
                                  onClick={() => {
                                    if (selectedEmoji) setShowEmojiPicker(false)
                                  }}
                                  disabled={!selectedEmoji}
                                  className="px-4 py-2.5 bg-gradient-to-r from-peach-400 to-coral-400 text-white rounded-xl font-medium text-sm disabled:opacity-50 disabled:cursor-not-allowed hover:shadow-soft transition-all"
                                >
                                  Done
                                </button>
                              </div>

                              {/* Hint for system emoji picker */}
                              <p className="text-xs text-sage-400 text-center">
                                💡 Press{' '}
                                <kbd className="px-1.5 py-0.5 bg-cream-200 rounded text-sage-600 font-mono text-[10px]">
                                  {typeof navigator !== 'undefined' && navigator.platform?.includes('Mac') 
                                    ? '⌘ ⌃ Space' 
                                    : 'Win + .'}
                                </kbd>
                                {' '}to open system emoji picker
                              </p>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  )}

                  <Input
                    id="memory-title"
                    label="What happened?"
                    placeholder="Our first trip to..."
                    value={title}
                    onChange={e => setTitle(e.target.value)}
                  />

                  <div className="grid grid-cols-2 gap-3">
                    <Input
                      id="memory-date"
                      label="When"
                      type="date"
                      value={dateInput}
                      onChange={e => setDateInput(e.target.value)}
                    />
                    <Input
                      id="memory-tags"
                      label="Tags"
                      placeholder="trip, dinner..."
                      value={tagsInput}
                      onChange={e => setTagsInput(e.target.value)}
                    />
                  </div>

                  <div>
                    <label htmlFor="memory-note" className="block text-sm font-medium text-sage-600 mb-1.5">
                      Notes (optional)
                    </label>
                    <textarea
                      id="memory-note"
                      value={note}
                      onChange={e => setNote(e.target.value)}
                      placeholder="What made it special?"
                      rows={3}
                      className="w-full px-4 py-3 bg-white/80 backdrop-blur-sm border border-cream-300 rounded-xl text-sage-800 placeholder:text-sage-400 focus:outline-none focus:ring-2 focus:ring-peach-300 focus:border-peach-300 transition-all duration-200 resize-none"
                    />
                  </div>

                  <label className="flex items-center gap-3 p-3 bg-cream-50 rounded-xl cursor-pointer hover:bg-cream-100 transition-colors">
                    <input
                      type="checkbox"
                      checked={favorite}
                      onChange={e => setFavorite(e.target.checked)}
                      className="sr-only"
                    />
                    <div className={`w-6 h-6 rounded-lg flex items-center justify-center transition-all ${favorite ? 'bg-gradient-to-br from-coral-400 to-peach-400' : 'bg-cream-200'}`}>
                      <Star className={`w-4 h-4 ${favorite ? 'text-white' : 'text-sage-400'}`} fill={favorite ? 'currentColor' : 'none'} />
                    </div>
                    <span className="text-sm font-medium text-sage-700">Mark as favorite ⭐</span>
                  </label>

                  {/* Location Picker */}
                  <LocationPicker
                    value={selectedLocation}
                    onChange={setSelectedLocation}
                  />
                </div>

                {/* Footer */}
                <div className="p-4 border-t border-cream-100 bg-gradient-to-r from-cream-50 to-peach-50/30">
                  <Button
                    onClick={createMemory}
                    disabled={!title.trim()}
                    isLoading={saving}
                    className="w-full shadow-soft"
                  >
                    <Heart className="w-4 h-4" />
                    Save this memory
                  </Button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Memory Detail View */}
      {selectedMemory && (
        <MemoryDetail
          memory={selectedMemory}
          isOpen={!!selectedMemory}
          onClose={() => setSelectedMemory(null)}
          currentUserId={user?.uid || ''}
          currentUserName={user?.displayName || 'You'}
          partnerId={profile?.linkedTo}
          partnerName={partner?.displayName}
          onToggleFavorite={(m) => {
            toggleFavorite(m)
            // Update selected memory state too
            setSelectedMemory(prev => prev ? { ...prev, favorite: !prev.favorite } : null)
          }}
          onUpdate={(updatedMemory) => {
            // Update the memories list
            setMemories(prev => prev.map(m => m.id === updatedMemory.id ? updatedMemory : m))
            // Update the selected memory
            setSelectedMemory(updatedMemory)
          }}
        />
      )}
    </div>
  )
}
