'use client'

import { useState, useCallback, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Save, Calendar, MapPin, FileText, Clock, Camera } from 'lucide-react'
import { format } from 'date-fns'
import { doc, updateDoc, Timestamp, deleteField } from 'firebase/firestore'
import { db } from '@/lib/firebase'
import { Plan, MemoryLocation } from '@/types'
import { Button, Input } from '@/components/ui'
import { LocationPicker } from '@/components/LocationPicker'

interface EditPlanModalProps {
  plan: Plan
  isOpen: boolean
  onClose: () => void
  onSave: (updatedPlan: Plan) => void
  onCreateMemory?: (plan: Plan) => void
}

export function EditPlanModal({
  plan,
  isOpen,
  onClose,
  onSave,
  onCreateMemory,
}: EditPlanModalProps) {
  const [title, setTitle] = useState(plan.title)
  const [note, setNote] = useState(plan.note || '')
  const [dateInput, setDateInput] = useState(format(plan.date.toDate(), 'yyyy-MM-dd'))
  const [timeInput, setTimeInput] = useState(format(plan.date.toDate(), 'HH:mm'))
  const [location, setLocation] = useState<MemoryLocation | null>(plan.location || null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const planDate = plan.date.toDate()
  const isPast = planDate < new Date()

  useEffect(() => {
    if (isOpen) {
      setTitle(plan.title)
      setNote(plan.note || '')
      setDateInput(format(plan.date.toDate(), 'yyyy-MM-dd'))
      setTimeInput(format(plan.date.toDate(), 'HH:mm'))
      setLocation(plan.location || null)
      setError(null)
    }
  }, [plan, isOpen])

  const handleSave = useCallback(async () => {
    if (!title.trim()) {
      setError('Title is required')
      return
    }

    setSaving(true)
    setError(null)

    try {
      const dt = new Date(`${dateInput}T${timeInput}:00`)
      const date = Timestamp.fromDate(dt)
      const now = Timestamp.now()

      const firestoreData: Record<string, unknown> = {
        title: title.trim(),
        date,
        updatedAt: now,
        note: note.trim() || deleteField(),
        location: location || deleteField(),
      }

      const planRef = doc(db, 'plans', plan.id)
      await updateDoc(planRef, firestoreData)

      const updatedPlan: Plan = {
        ...plan,
        title: title.trim(),
        date,
        updatedAt: now,
        note: note.trim() || undefined,
        location: location || undefined,
      }

      onSave(updatedPlan)
      onClose()
    } catch (err) {
      console.error('Error updating plan:', err)
      setError('Failed to save changes. Please try again.')
    } finally {
      setSaving(false)
    }
  }, [plan, title, note, dateInput, timeInput, location, onSave, onClose])

  if (!isOpen) return null

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[80] flex items-end lg:items-center justify-center">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            onClick={onClose}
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
              <h2 className="font-display font-bold text-lg text-sage-800">Edit Plan ✨</h2>
              <button
                onClick={onClose}
                className="p-2 -mr-2 rounded-xl hover:bg-cream-100 transition-colors"
              >
                <X className="w-5 h-5 text-sage-500" />
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              {error && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-600 text-sm">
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
                  placeholder="Date night 💕"
                />
              </div>

              {/* Date & Time */}
              <div className="grid grid-cols-2 gap-3">
                <div>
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
                <div>
                  <label className="flex items-center gap-1.5 text-sm font-medium text-sage-600 mb-2">
                    <Clock className="w-4 h-4" />
                    Time
                  </label>
                  <input
                    type="time"
                    value={timeInput}
                    onChange={(e) => setTimeInput(e.target.value)}
                    className="w-full px-3 py-2.5 bg-cream-50 border border-cream-200 rounded-xl text-sage-800 text-sm focus:outline-none focus:ring-2 focus:ring-peach-300"
                  />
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
                  placeholder="Anything to remember..."
                  rows={3}
                  className="w-full px-3 py-2.5 bg-cream-50 border border-cream-200 rounded-xl text-sage-800 text-sm placeholder:text-sage-400 focus:outline-none focus:ring-2 focus:ring-peach-300 resize-none"
                />
              </div>

              {/* Location */}
              <div>
                <label className="flex items-center gap-1.5 text-sm font-medium text-sage-600 mb-2">
                  <MapPin className="w-4 h-4" />
                  Location
                </label>
                <LocationPicker value={location} onChange={setLocation} />
              </div>

              {/* Create Memory from Plan (only for past plans) */}
              {isPast && onCreateMemory && (
                <div className="pt-4 border-t border-cream-100">
                  <button
                    onClick={() => {
                      onCreateMemory(plan)
                      onClose()
                    }}
                    className="w-full flex items-center justify-center gap-2 p-4 bg-gradient-to-r from-amber-50 to-peach-50 border-2 border-dashed border-amber-200 rounded-xl text-amber-700 font-medium hover:border-amber-300 hover:bg-amber-100/50 transition-all"
                  >
                    <Camera className="w-5 h-5" />
                    Create Memory from this Date
                  </button>
                  <p className="text-xs text-sage-400 text-center mt-2">
                    Turn this past date into a memory to preserve it forever 💕
                  </p>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="flex-shrink-0 px-5 py-4 border-t border-cream-100 bg-gradient-to-t from-cream-50/80 to-transparent">
              <div className="flex gap-3">
                <Button variant="secondary" onClick={onClose} className="flex-1" disabled={saving}>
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



