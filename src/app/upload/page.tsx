'use client'

import { useState, useCallback, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  Heart, 
  Upload, 
  FileText, 
  Check, 
  X, 
  AlertCircle,
  ArrowLeft,
  Sparkles,
  Pencil,
  Trash2,
  Plus,
  Clock,
  MapPin,
  Calendar,
  ChevronDown,
  AlertTriangle,
  CheckCircle2,
  Eye,
  Save,
} from 'lucide-react'
import { useAuth } from '@/components/providers/AuthProvider'
import { Button, Card, Input, Badge } from '@/components/ui'
import Link from 'next/link'
import { format } from 'date-fns'

interface PreviewShift {
  id: string
  date: string
  startTime: string
  endTime: string
  location: string
  role: string
  shiftType: 'früh' | 'spät'
  source: string
  isDuplicate: boolean
  isSelected: boolean
  isEditing: boolean
}

type Step = 'upload' | 'preview' | 'success'

export default function UploadPage() {
  const { user, loading } = useAuth()
  const router = useRouter()
  
  // Upload state
  const [isDragging, setIsDragging] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  
  // Preview state
  const [step, setStep] = useState<Step>('upload')
  const [shifts, setShifts] = useState<PreviewShift[]>([])
  const [isSaving, setIsSaving] = useState(false)
  const [savedCount, setSavedCount] = useState(0)
  
  // Add/Edit modal state
  const [showAddModal, setShowAddModal] = useState(false)
  const [editingShift, setEditingShift] = useState<PreviewShift | null>(null)

  useEffect(() => {
    if (!loading && !user) {
      router.push('/login')
    }
  }, [user, loading, router])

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
    
    const files = Array.from(e.dataTransfer.files)
    const pdfFiles = files.filter(f => f.type === 'application/pdf')
    
    if (pdfFiles.length > 0) {
      handleUpload(pdfFiles)
    } else {
      setError('Please drop PDF files only')
    }
  }, [])

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (files && files.length > 0) {
      handleUpload(Array.from(files))
    }
  }, [])

  const handleUpload = async (files: File[]) => {
    setIsProcessing(true)
    setError(null)

    try {
      const allShifts: PreviewShift[] = []
      
      for (const file of files) {
        const formData = new FormData()
        formData.append('file', file)
        formData.append('previewOnly', 'true')

        const response = await fetch('/api/parse-pdf', {
          method: 'POST',
          body: formData,
        })

        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.error || 'Upload failed')
        }

        // Add parsed shifts with unique IDs
        const newShifts = data.shifts.map((s: Omit<PreviewShift, 'id' | 'isSelected' | 'isEditing'>, i: number) => ({
          ...s,
          id: `${file.name}-${i}-${Date.now()}`,
          isSelected: !s.isDuplicate, // Auto-select non-duplicates
          isEditing: false,
        }))
        
        allShifts.push(...newShifts)
      }

      // Sort by date
      allShifts.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
      
      setShifts(allShifts)
      setStep('preview')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed')
    } finally {
      setIsProcessing(false)
    }
  }

  const toggleShift = (id: string) => {
    setShifts(prev => prev.map(s => 
      s.id === id ? { ...s, isSelected: !s.isSelected } : s
    ))
  }

  const selectAll = () => {
    setShifts(prev => prev.map(s => ({ ...s, isSelected: true })))
  }

  const selectNonDuplicates = () => {
    setShifts(prev => prev.map(s => ({ ...s, isSelected: !s.isDuplicate })))
  }

  const deselectAll = () => {
    setShifts(prev => prev.map(s => ({ ...s, isSelected: false })))
  }

  const deleteShift = (id: string) => {
    setShifts(prev => prev.filter(s => s.id !== id))
  }

  const updateShift = (id: string, updates: Partial<PreviewShift>) => {
    setShifts(prev => prev.map(s => 
      s.id === id ? { ...s, ...updates } : s
    ))
  }

  const addNewShift = (shift: Omit<PreviewShift, 'id' | 'isSelected' | 'isEditing' | 'isDuplicate'>) => {
    const newShift: PreviewShift = {
      ...shift,
      id: `manual-${Date.now()}`,
      isSelected: true,
      isEditing: false,
      isDuplicate: false,
    }
    setShifts(prev => [...prev, newShift].sort((a, b) => 
      new Date(a.date).getTime() - new Date(b.date).getTime()
    ))
  }

  const handleSave = async () => {
    const selectedShifts = shifts.filter(s => s.isSelected)
    if (selectedShifts.length === 0) {
      setError('Please select at least one shift to save')
      return
    }

    setIsSaving(true)
    setError(null)

    try {
      const response = await fetch('/api/save-shifts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          shifts: selectedShifts.map(s => ({
            date: s.date,
            startTime: s.startTime,
            endTime: s.endTime,
            location: s.location,
            role: s.role,
            shiftType: s.shiftType,
            source: s.source,
          }))
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to save')
      }

      setSavedCount(data.added)
      setStep('success')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save shifts')
    } finally {
      setIsSaving(false)
    }
  }

  const resetUpload = () => {
    setStep('upload')
    setShifts([])
    setError(null)
    setSavedCount(0)
  }

  const selectedCount = shifts.filter(s => s.isSelected).length
  const duplicateCount = shifts.filter(s => s.isDuplicate).length
  const newCount = shifts.filter(s => !s.isDuplicate).length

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
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/">
              <Button variant="ghost" size="sm">
                <ArrowLeft className="w-4 h-4" />
              </Button>
            </Link>
            <div className="flex items-center gap-2">
              <div className="bg-gradient-to-br from-peach-100 to-coral-100 p-2 rounded-xl">
                <Upload className="w-5 h-5 text-coral-500" />
              </div>
              <span className="font-display font-semibold text-lg text-sage-800">Upload Schedule</span>
            </div>
          </div>

          {/* Step indicator */}
          <div className="hidden sm:flex items-center gap-2">
            <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium transition-all ${
              step === 'upload' ? 'bg-peach-100 text-peach-700' : 'bg-cream-100 text-sage-500'
            }`}>
              <FileText className="w-4 h-4" />
              Upload
            </div>
            <ChevronDown className="w-4 h-4 text-sage-300 -rotate-90" />
            <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium transition-all ${
              step === 'preview' ? 'bg-peach-100 text-peach-700' : 'bg-cream-100 text-sage-500'
            }`}>
              <Eye className="w-4 h-4" />
              Preview
            </div>
            <ChevronDown className="w-4 h-4 text-sage-300 -rotate-90" />
            <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium transition-all ${
              step === 'success' ? 'bg-sage-100 text-sage-700' : 'bg-cream-100 text-sage-500'
            }`}>
              <Check className="w-4 h-4" />
              Done
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8">
        <AnimatePresence mode="wait">
          {/* Step 1: Upload */}
          {step === 'upload' && (
            <motion.div
              key="upload"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="max-w-2xl mx-auto"
            >
              <p className="text-sage-600 mb-6 text-center">
                Upload your pookie&apos;s work schedule PDFs and we&apos;ll extract all the shifts automatically ✨
              </p>

              <Card
                className={`
                  relative overflow-hidden cursor-pointer
                  transition-all duration-300
                  ${isDragging 
                    ? 'border-peach-400 bg-peach-50/50 shadow-glow' 
                    : 'border-dashed border-2 border-cream-300 hover:border-peach-300'
                  }
                `}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
              >
                <input
                  type="file"
                  accept=".pdf"
                  multiple
                  onChange={handleFileSelect}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  disabled={isProcessing}
                />
                
                <div className="py-12 text-center">
                  {isProcessing ? (
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
                      className="inline-block"
                    >
                      <Heart className="w-16 h-16 text-peach-400 mx-auto" fill="currentColor" />
                    </motion.div>
                  ) : (
                    <motion.div
                      animate={isDragging ? { scale: 1.1, y: -5 } : { scale: 1, y: 0 }}
                      transition={{ type: 'spring', stiffness: 300 }}
                    >
                      <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-peach-100 to-coral-100 rounded-3xl mb-4">
                        <FileText className="w-10 h-10 text-coral-500" />
                      </div>
                    </motion.div>
                  )}
                  
                  <h3 className="font-semibold text-sage-800 mt-4 mb-2">
                    {isProcessing 
                      ? 'Processing your PDFs...' 
                      : isDragging 
                        ? 'Drop it like it\'s hot! 💕' 
                        : 'Drop PDF files here'
                    }
                  </h3>
                  <p className="text-sage-500 text-sm">
                    {isProcessing 
                      ? 'Extracting shifts from the schedule'
                      : 'or click to browse your files'
                    }
                  </p>
                </div>
              </Card>

              {error && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-4"
                >
                  <Card className="border-coral-200 bg-coral-50">
                    <div className="flex items-center gap-3">
                      <AlertCircle className="w-5 h-5 text-coral-500 flex-shrink-0" />
                      <p className="text-coral-700">{error}</p>
                    </div>
                  </Card>
                </motion.div>
              )}

              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.3 }}
                className="mt-8"
              >
                <Card variant="glass" className="bg-lavender-50/50">
                  <h4 className="font-semibold text-sage-700 mb-2 flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-lavender-500" />
                    Tips
                  </h4>
                  <ul className="text-sm text-sage-600 space-y-1">
                    <li>• Works best with Einsatzplan PDFs from work</li>
                    <li>• You can upload multiple PDFs at once</li>
                    <li>• You&apos;ll be able to review and edit shifts before saving</li>
                    <li>• The app looks for Björn&apos;s schedule specifically</li>
                  </ul>
                </Card>
              </motion.div>
            </motion.div>
          )}

          {/* Step 2: Preview & Edit */}
          {step === 'preview' && (
            <motion.div
              key="preview"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              {/* Summary bar */}
              <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-2 px-3 py-2 bg-cream-100 rounded-xl">
                    <span className="text-sm text-sage-600">Found:</span>
                    <span className="font-bold text-sage-800">{shifts.length}</span>
                  </div>
                  <div className="flex items-center gap-2 px-3 py-2 bg-sage-100 rounded-xl">
                    <CheckCircle2 className="w-4 h-4 text-sage-600" />
                    <span className="text-sm text-sage-700">New: <strong>{newCount}</strong></span>
                  </div>
                  {duplicateCount > 0 && (
                    <div className="flex items-center gap-2 px-3 py-2 bg-amber-100 rounded-xl">
                      <AlertTriangle className="w-4 h-4 text-amber-600" />
                      <span className="text-sm text-amber-700">Duplicates: <strong>{duplicateCount}</strong></span>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={selectNonDuplicates}
                    className="px-3 py-1.5 text-sm text-sage-600 hover:text-sage-800 hover:bg-cream-100 rounded-lg transition-colors"
                  >
                    Select new only
                  </button>
                  <button
                    onClick={selectAll}
                    className="px-3 py-1.5 text-sm text-sage-600 hover:text-sage-800 hover:bg-cream-100 rounded-lg transition-colors"
                  >
                    Select all
                  </button>
                  <button
                    onClick={deselectAll}
                    className="px-3 py-1.5 text-sm text-sage-600 hover:text-sage-800 hover:bg-cream-100 rounded-lg transition-colors"
                  >
                    Deselect all
                  </button>
                </div>
              </div>

              {error && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mb-4"
                >
                  <Card className="border-coral-200 bg-coral-50">
                    <div className="flex items-center gap-3">
                      <AlertCircle className="w-5 h-5 text-coral-500 flex-shrink-0" />
                      <p className="text-coral-700">{error}</p>
                      <button onClick={() => setError(null)} className="ml-auto">
                        <X className="w-4 h-4 text-coral-500" />
                      </button>
                    </div>
                  </Card>
                </motion.div>
              )}

              {/* Shifts list */}
              <div className="space-y-3 mb-6">
                {shifts.map((shift, index) => (
                  <ShiftCard
                    key={shift.id}
                    shift={shift}
                    index={index}
                    onToggle={() => toggleShift(shift.id)}
                    onDelete={() => deleteShift(shift.id)}
                    onEdit={() => setEditingShift(shift)}
                  />
                ))}
              </div>

              {/* Add new shift button */}
              <motion.button
                onClick={() => setShowAddModal(true)}
                className="w-full p-4 border-2 border-dashed border-cream-300 hover:border-peach-300 rounded-2xl text-sage-500 hover:text-sage-700 flex items-center justify-center gap-2 transition-colors mb-8"
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.99 }}
              >
                <Plus className="w-5 h-5" />
                <span className="font-medium">Add shift manually</span>
              </motion.button>

              {/* Action buttons */}
              <div className="flex flex-col sm:flex-row gap-3 justify-between items-center">
                <Button variant="secondary" onClick={resetUpload}>
                  <ArrowLeft className="w-4 h-4" />
                  Upload different file
                </Button>

                <div className="flex items-center gap-3">
                  <span className="text-sm text-sage-500">
                    {selectedCount} shift{selectedCount !== 1 ? 's' : ''} selected
                  </span>
                  <Button
                    onClick={handleSave}
                    disabled={selectedCount === 0}
                    isLoading={isSaving}
                  >
                    <Save className="w-4 h-4" />
                    Save {selectedCount > 0 ? `${selectedCount} shift${selectedCount !== 1 ? 's' : ''}` : 'shifts'}
                  </Button>
                </div>
              </div>
            </motion.div>
          )}

          {/* Step 3: Success */}
          {step === 'success' && (
            <motion.div
              key="success"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="max-w-md mx-auto"
            >
              <Card className="text-center">
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', stiffness: 300, delay: 0.1 }}
                  className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-sage-100 to-sage-200 rounded-3xl mb-4"
                >
                  <Check className="w-10 h-10 text-sage-600" />
                </motion.div>

                <h3 className="heading-3 mb-2">Success! 🎉</h3>
                <p className="text-sage-600 mb-6">
                  Added {savedCount} shift{savedCount !== 1 ? 's' : ''} to the calendar
                </p>

                <div className="flex gap-3 justify-center">
                  <Button variant="secondary" onClick={resetUpload}>
                    Upload More
                  </Button>
                  <Link href="/calendar">
                    <Button>
                      <Sparkles className="w-4 h-4" />
                      View Calendar
                    </Button>
                  </Link>
                </div>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Edit Modal */}
      <AnimatePresence>
        {editingShift && (
          <ShiftEditModal
            shift={editingShift}
            onSave={(updates) => {
              updateShift(editingShift.id, updates)
              setEditingShift(null)
            }}
            onClose={() => setEditingShift(null)}
          />
        )}
      </AnimatePresence>

      {/* Add Modal */}
      <AnimatePresence>
        {showAddModal && (
          <ShiftAddModal
            onSave={(shift) => {
              addNewShift(shift)
              setShowAddModal(false)
            }}
            onClose={() => setShowAddModal(false)}
          />
        )}
      </AnimatePresence>
    </div>
  )
}

// Shift Card Component
function ShiftCard({ 
  shift, 
  index, 
  onToggle, 
  onDelete, 
  onEdit 
}: { 
  shift: PreviewShift
  index: number
  onToggle: () => void
  onDelete: () => void
  onEdit: () => void
}) {
  const shiftDate = new Date(shift.date)
  
  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 20 }}
      transition={{ delay: index * 0.03 }}
      className={`
        relative rounded-2xl border-2 transition-all duration-200
        ${shift.isSelected 
          ? 'border-peach-300 bg-white shadow-soft' 
          : 'border-cream-200 bg-cream-50/50'
        }
        ${shift.isDuplicate ? 'opacity-60' : ''}
      `}
    >
      <div className="p-4 flex items-center gap-4">
        {/* Checkbox */}
        <button
          onClick={onToggle}
          className={`
            w-6 h-6 rounded-lg border-2 flex items-center justify-center transition-all flex-shrink-0
            ${shift.isSelected 
              ? 'bg-gradient-to-br from-peach-400 to-coral-400 border-transparent' 
              : 'border-cream-300 hover:border-peach-300'
            }
          `}
        >
          {shift.isSelected && <Check className="w-4 h-4 text-white" />}
        </button>

        {/* Date */}
        <div className="text-center min-w-[70px]">
          <p className="text-xs text-sage-500 uppercase tracking-wide">
            {format(shiftDate, 'EEE')}
          </p>
          <p className="text-xl font-bold text-sage-800">
            {format(shiftDate, 'd')}
          </p>
          <p className="text-xs text-sage-500">
            {format(shiftDate, 'MMM')}
          </p>
        </div>

        {/* Details */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <Clock className="w-4 h-4 text-sage-400" />
            <span className="font-medium text-sage-800">
              {shift.startTime} - {shift.endTime}
            </span>
            <Badge variant={shift.shiftType}>
              {shift.shiftType === 'früh' ? 'Early' : 'Late'}
            </Badge>
            {shift.isDuplicate && (
              <span className="px-2 py-0.5 bg-amber-100 text-amber-700 text-xs rounded-full font-medium">
                Duplicate
              </span>
            )}
          </div>
          <div className="flex items-center gap-2 text-sm text-sage-500">
            <MapPin className="w-4 h-4" />
            <span className="truncate">{shift.location}</span>
            {shift.role && (
              <span className="text-sage-400">• {shift.role}</span>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1">
          <button
            onClick={onEdit}
            className="p-2 rounded-xl text-sage-400 hover:text-sage-600 hover:bg-cream-100 transition-colors"
          >
            <Pencil className="w-4 h-4" />
          </button>
          <button
            onClick={onDelete}
            className="p-2 rounded-xl text-sage-400 hover:text-coral-500 hover:bg-coral-50 transition-colors"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </motion.div>
  )
}

// Edit Modal Component
function ShiftEditModal({
  shift,
  onSave,
  onClose,
}: {
  shift: PreviewShift
  onSave: (updates: Partial<PreviewShift>) => void
  onClose: () => void
}) {
  const [date, setDate] = useState(shift.date.split('T')[0])
  const [startTime, setStartTime] = useState(shift.startTime)
  const [endTime, setEndTime] = useState(shift.endTime)
  const [location, setLocation] = useState(shift.location)
  const [role, setRole] = useState(shift.role)
  const [shiftType, setShiftType] = useState<'früh' | 'spät'>(shift.shiftType)

  const handleSave = () => {
    onSave({
      date: new Date(`${date}T00:00:00`).toISOString(),
      startTime,
      endTime,
      location,
      role,
      shiftType,
    })
  }

  return (
    <>
      <motion.div
        className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
      />
      <motion.div
        className="fixed inset-x-4 top-1/2 z-50 max-w-md mx-auto -translate-y-1/2"
        initial={{ opacity: 0, scale: 0.95, y: '-45%' }}
        animate={{ opacity: 1, scale: 1, y: '-50%' }}
        exit={{ opacity: 0, scale: 0.95, y: '-45%' }}
      >
        <Card className="shadow-2xl">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display font-bold text-lg text-sage-800">Edit Shift</h3>
            <button onClick={onClose} className="p-2 rounded-xl hover:bg-cream-100 transition-colors">
              <X className="w-5 h-5 text-sage-500" />
            </button>
          </div>

          <div className="space-y-4">
            <Input
              label="Date"
              type="date"
              value={date}
              onChange={e => setDate(e.target.value)}
            />

            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Start time"
                type="time"
                value={startTime}
                onChange={e => setStartTime(e.target.value)}
              />
              <Input
                label="End time"
                type="time"
                value={endTime}
                onChange={e => setEndTime(e.target.value)}
              />
            </div>

            <Input
              label="Location"
              value={location}
              onChange={e => setLocation(e.target.value)}
              placeholder="e.g. Kiosk, Store"
            />

            <Input
              label="Role (optional)"
              value={role}
              onChange={e => setRole(e.target.value)}
              placeholder="e.g. Cashier"
            />

            <div>
              <label className="block text-sm font-medium text-sage-600 mb-1.5">Shift Type</label>
              <div className="flex gap-2">
                <button
                  onClick={() => setShiftType('früh')}
                  className={`flex-1 py-2 px-4 rounded-xl font-medium transition-all ${
                    shiftType === 'früh'
                      ? 'bg-lavender-100 text-lavender-700 border-2 border-lavender-300'
                      : 'bg-cream-100 text-sage-600 border-2 border-transparent hover:border-cream-300'
                  }`}
                >
                  Early (Früh)
                </button>
                <button
                  onClick={() => setShiftType('spät')}
                  className={`flex-1 py-2 px-4 rounded-xl font-medium transition-all ${
                    shiftType === 'spät'
                      ? 'bg-peach-100 text-peach-700 border-2 border-peach-300'
                      : 'bg-cream-100 text-sage-600 border-2 border-transparent hover:border-cream-300'
                  }`}
                >
                  Late (Spät)
                </button>
              </div>
            </div>
          </div>

          <div className="flex gap-3 mt-6">
            <Button variant="secondary" onClick={onClose} className="flex-1">
              Cancel
            </Button>
            <Button onClick={handleSave} className="flex-1">
              <Check className="w-4 h-4" />
              Save changes
            </Button>
          </div>
        </Card>
      </motion.div>
    </>
  )
}

// Add Modal Component
function ShiftAddModal({
  onSave,
  onClose,
}: {
  onSave: (shift: Omit<PreviewShift, 'id' | 'isSelected' | 'isEditing' | 'isDuplicate'>) => void
  onClose: () => void
}) {
  const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'))
  const [startTime, setStartTime] = useState('08:00')
  const [endTime, setEndTime] = useState('16:00')
  const [location, setLocation] = useState('')
  const [role, setRole] = useState('')
  const [shiftType, setShiftType] = useState<'früh' | 'spät'>('früh')

  const handleSave = () => {
    if (!location.trim()) return
    
    onSave({
      date: new Date(`${date}T00:00:00`).toISOString(),
      startTime,
      endTime,
      location: location.trim(),
      role: role.trim(),
      shiftType,
      source: 'manual',
    })
  }

  return (
    <>
      <motion.div
        className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
      />
      <motion.div
        className="fixed inset-x-4 top-1/2 z-50 max-w-md mx-auto -translate-y-1/2"
        initial={{ opacity: 0, scale: 0.95, y: '-45%' }}
        animate={{ opacity: 1, scale: 1, y: '-50%' }}
        exit={{ opacity: 0, scale: 0.95, y: '-45%' }}
      >
        <Card className="shadow-2xl">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-gradient-to-br from-peach-100 to-coral-100 rounded-xl">
                <Plus className="w-5 h-5 text-coral-500" />
              </div>
              <h3 className="font-display font-bold text-lg text-sage-800">Add Shift</h3>
            </div>
            <button onClick={onClose} className="p-2 rounded-xl hover:bg-cream-100 transition-colors">
              <X className="w-5 h-5 text-sage-500" />
            </button>
          </div>

          <div className="space-y-4">
            <Input
              label="Date"
              type="date"
              value={date}
              onChange={e => setDate(e.target.value)}
            />

            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Start time"
                type="time"
                value={startTime}
                onChange={e => setStartTime(e.target.value)}
              />
              <Input
                label="End time"
                type="time"
                value={endTime}
                onChange={e => setEndTime(e.target.value)}
              />
            </div>

            <Input
              label="Location"
              value={location}
              onChange={e => setLocation(e.target.value)}
              placeholder="e.g. Kiosk, Store"
            />

            <Input
              label="Role (optional)"
              value={role}
              onChange={e => setRole(e.target.value)}
              placeholder="e.g. Cashier"
            />

            <div>
              <label className="block text-sm font-medium text-sage-600 mb-1.5">Shift Type</label>
              <div className="flex gap-2">
                <button
                  onClick={() => setShiftType('früh')}
                  className={`flex-1 py-2 px-4 rounded-xl font-medium transition-all ${
                    shiftType === 'früh'
                      ? 'bg-lavender-100 text-lavender-700 border-2 border-lavender-300'
                      : 'bg-cream-100 text-sage-600 border-2 border-transparent hover:border-cream-300'
                  }`}
                >
                  Early (Früh)
                </button>
                <button
                  onClick={() => setShiftType('spät')}
                  className={`flex-1 py-2 px-4 rounded-xl font-medium transition-all ${
                    shiftType === 'spät'
                      ? 'bg-peach-100 text-peach-700 border-2 border-peach-300'
                      : 'bg-cream-100 text-sage-600 border-2 border-transparent hover:border-cream-300'
                  }`}
                >
                  Late (Spät)
                </button>
              </div>
            </div>
          </div>

          <div className="flex gap-3 mt-6">
            <Button variant="secondary" onClick={onClose} className="flex-1">
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={!location.trim()} className="flex-1">
              <Plus className="w-4 h-4" />
              Add shift
            </Button>
          </div>
        </Card>
      </motion.div>
    </>
  )
}
