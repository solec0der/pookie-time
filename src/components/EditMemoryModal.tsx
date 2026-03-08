'use client'

import { useState, useCallback, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Save, User, Calendar, Tag, MapPin, FileText, Star, AlertCircle } from 'lucide-react'
import { format } from 'date-fns'
import { doc, updateDoc, Timestamp, deleteField } from 'firebase/firestore'
import { db } from '@/lib/firebase'
import { Memory, MemoryLocation } from '@/types'
import { Button, Input } from '@/components/ui'
import { LocationPicker } from '@/components/LocationPicker'

interface EditMemoryModalProps {
  memory: Memory
  isOpen: boolean
  onClose: () => void
  onSave: (updatedMemory: Memory) => void
  currentUserId: string
  currentUserName: string
  partnerId?: string
  partnerName?: string
}

function parseTags(input: string): string[] {
  return input
    .split(',')
    .map(t => t.trim())
    .filter(Boolean)
    .filter((t, i, arr) => arr.indexOf(t) === i)
}

export function EditMemoryModal({
  memory,
  isOpen,
  onClose,
  onSave,
  currentUserId,
  currentUserName,
  partnerId,
  partnerName,
}: EditMemoryModalProps) {
  const [title, setTitle] = useState(memory.title)
  const [note, setNote] = useState(memory.note || '')
  const [tagsInput, setTagsInput] = useState(memory.tags?.join(', ') || '')
  const [dateInput, setDateInput] = useState(format(memory.date.toDate(), 'yyyy-MM-dd'))
  const [favorite, setFavorite] = useState(memory.favorite)
  const [location, setLocation] = useState<MemoryLocation | null>(memory.location || null)
  const [createdBy, setCreatedBy] = useState(memory.createdBy || currentUserId)
  const [createdByName, setCreatedByName] = useState(memory.createdByName || currentUserName)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (isOpen) {
      setTitle(memory.title)
      setNote(memory.note || '')
      setTagsInput(memory.tags?.join(', ') || '')
      setDateInput(format(memory.date.toDate(), 'yyyy-MM-dd'))
      setFavorite(memory.favorite)
      setLocation(memory.location || null)
      setCreatedBy(memory.createdBy || currentUserId)
      setCreatedByName(memory.createdByName || currentUserName)
      setError(null)
    }
  }, [memory, isOpen, currentUserId, currentUserName])

  const handleSave = useCallback(async () => {
    if (!title.trim()) {
      setError('Title is required')
      return
    }

    setSaving(true)
    setError(null)

    try {
      const tags = parseTags(tagsInput)
      const date = Timestamp.fromDate(new Date(`${dateInput}T12:00:00`))
      const now = Timestamp.now()

      const firestoreData: Record<string, unknown> = {
        title: title.trim(),
        date,
        favorite,
        createdBy,
        createdByName,
        updatedAt: now,
        note: note.trim() || deleteField(),
        tags: tags.length > 0 ? tags : deleteField(),
        location: location || deleteField(),
      }

      const memoryRef = doc(db, 'memories', memory.id)
      await updateDoc(memoryRef, firestoreData)

      const updatedMemory: Memory = {
        ...memory,
        title: title.trim(),
        date,
        favorite,
        createdBy,
        createdByName,
        updatedAt: now,
        note: note.trim() || undefined,
        tags: tags.length > 0 ? tags : undefined,
        location: location || undefined,
      }

      onSave(updatedMemory)
      onClose()
    } catch (err) {
      console.error('Error updating memory:', err)
      setError('Failed to save changes. Please try again.')
    } finally {
      setSaving(false)
    }
  }, [memory, title, note, tagsInput, dateInput, favorite, location, createdBy, createdByName, onSave, onClose])

  const creatorOptions = [
    { id: currentUserId, name: currentUserName, label: 'You 💁' },
  ]
  if (partnerId) {
    const pName = partnerName || 'Your pookie'
    creatorOptions.push({ id: partnerId, name: pName, label: `${pName} 💕` })
  }

  if (!isOpen) return null

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[80] flex items-end lg:items-center justify-center">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            onClick={onClose}
          />

          {/* Modal - Bottom sheet on mobile, centered on desktop */}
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
              <h2 className="font-display font-bold text-lg text-sage-800">Edit Memory ✨</h2>
              <button
                onClick={onClose}
                className="p-2 -mr-2 rounded-xl hover:bg-cream-100 transition-colors"
              >
                <X className="w-5 h-5 text-sage-500" />
              </button>
            </div>

            {/* Scrollable Content */}
            <div className="flex-1 overflow-y-auto overscroll-contain">
              <div className="p-5 space-y-5">
                {error && (
                  <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-xl text-red-600 text-sm">
                    <AlertCircle className="w-4 h-4 flex-shrink-0" />
                    {error}
                  </div>
                )}

                {/* Title */}
                <div>
                  <label className="flex items-center gap-1.5 text-sm font-medium text-sage-600 mb-2">
                    <FileText className="w-4 h-4" />
                    Title
                  </label>
                  <Input
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="What happened?"
                  />
                </div>

                {/* Date & Favorite Row */}
                <div className="flex gap-3">
                  <div className="flex-1">
                    <label className="flex items-center gap-1.5 text-sm font-medium text-sage-600 mb-2">
                      <Calendar className="w-4 h-4" />
                      Date
                    </label>
                    <input
                      type="date"
                      value={dateInput}
                      onChange={(e) => setDateInput(e.target.value)}
                      className="w-full px-3 py-2.5 bg-cream-50 border border-cream-200 rounded-xl text-sage-800 text-sm focus:outline-none focus:ring-2 focus:ring-peach-300"
                    />
                  </div>
                  <div className="flex items-end">
                    <button
                      type="button"
                      onClick={() => setFavorite(!favorite)}
                      className={`p-3 rounded-xl border-2 transition-all ${
                        favorite 
                          ? 'bg-gradient-to-br from-amber-100 to-orange-100 border-amber-300' 
                          : 'bg-cream-50 border-cream-200 hover:border-cream-300'
                      }`}
                    >
                      <Star className={`w-5 h-5 ${favorite ? 'text-amber-500 fill-amber-400' : 'text-sage-400'}`} />
                    </button>
                  </div>
                </div>

                {/* Note */}
                <div>
                  <label className="flex items-center gap-1.5 text-sm font-medium text-sage-600 mb-2">
                    <FileText className="w-4 h-4" />
                    Note
                  </label>
                  <textarea
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Add some details..."
                    rows={2}
                    className="w-full px-3 py-2.5 bg-cream-50 border border-cream-200 rounded-xl text-sage-800 text-sm placeholder:text-sage-400 focus:outline-none focus:ring-2 focus:ring-peach-300 resize-none"
                  />
                </div>

                {/* Tags */}
                <div>
                  <label className="flex items-center gap-1.5 text-sm font-medium text-sage-600 mb-2">
                    <Tag className="w-4 h-4" />
                    Tags
                  </label>
                  <Input
                    value={tagsInput}
                    onChange={(e) => setTagsInput(e.target.value)}
                    placeholder="date, travel, special..."
                  />
                  {tagsInput && (
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {parseTags(tagsInput).map(tag => (
                        <span key={tag} className="px-2 py-0.5 bg-lavender-100 text-lavender-700 text-xs rounded-full">
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Location */}
                <div>
                  <label className="flex items-center gap-1.5 text-sm font-medium text-sage-600 mb-2">
                    <MapPin className="w-4 h-4" />
                    Location
                  </label>
                  <LocationPicker value={location} onChange={setLocation} />
                </div>

                {/* Creator Selection */}
                <div className="pt-3 border-t border-cream-100">
                  <label className="flex items-center gap-1.5 text-sm font-medium text-sage-600 mb-3">
                    <User className="w-4 h-4" />
                    Who made this memory?
                  </label>
                  <div className="flex gap-2">
                    {creatorOptions.map(option => (
                      <button
                        key={option.id}
                        type="button"
                        onClick={() => {
                          setCreatedBy(option.id)
                          setCreatedByName(option.name)
                        }}
                        className={`flex-1 py-3 px-4 rounded-xl text-sm font-medium transition-all ${
                          createdBy === option.id
                            ? 'bg-gradient-to-br from-peach-200 to-coral-200 text-coral-800 shadow-sm ring-2 ring-coral-300'
                            : 'bg-cream-50 text-sage-600 hover:bg-cream-100'
                        }`}
                      >
                        {option.label}
                      </button>
                    ))}
                  </div>
                  <p className="text-xs text-sage-400 mt-2 text-center">
                    Useful for migrating memories from another app
                  </p>
                </div>
              </div>
            </div>

            {/* Fixed Footer */}
            <div className="flex-shrink-0 px-5 py-4 border-t border-cream-100 bg-gradient-to-t from-cream-50/80 to-transparent">
              <div className="flex gap-3">
                <Button onClick={onClose} variant="secondary" className="flex-1" disabled={saving}>
                  Cancel
                </Button>
                <Button
                  onClick={handleSave}
                  className="flex-1"
                  disabled={!title.trim() || saving}
                  isLoading={saving}
                >
                  <Save className="w-4 h-4" />
                  Save
                </Button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
