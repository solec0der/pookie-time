'use client'

import { useEffect, useState, useRef, useCallback } from 'react'
import { AnimatePresence } from 'framer-motion'
import {
  X,
  Heart,
  Star,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Send,
  MessageCircle,
  Quote,
  User,
  Sparkles,
  ImageIcon,
  MapPin,
  Edit3,
} from 'lucide-react'
import { format } from 'date-fns'
import {
  collection,
  addDoc,
  onSnapshot,
  query,
  orderBy,
  Timestamp,
  doc,
  updateDoc,
} from 'firebase/firestore'
import { db } from '@/lib/firebase'
import { Memory, MemoryMessage } from '@/types'
import { Button } from '@/components/ui'
import { MiniMap } from '@/components/MemoryMap'
import { EditMemoryModal } from '@/components/EditMemoryModal'

interface MemoryDetailProps {
  memory: Memory
  isOpen: boolean
  onClose: () => void
  currentUserId: string
  currentUserName: string
  partnerId?: string
  partnerName?: string
  onToggleFavorite: (memory: Memory) => void
  onUpdate?: (updatedMemory: Memory) => void
}

export function MemoryDetail({
  memory,
  isOpen,
  onClose,
  currentUserId,
  currentUserName,
  partnerId,
  partnerName,
  onToggleFavorite,
  onUpdate,
}: MemoryDetailProps) {
  const [messages, setMessages] = useState<MemoryMessage[]>([])
  const [newMessage, setNewMessage] = useState('')
  const [sending, setSending] = useState(false)
  const [currentImageIndex, setCurrentImageIndex] = useState(0)
  const [showEditModal, setShowEditModal] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const desktopInputRef = useRef<HTMLInputElement>(null)

  // Subscribe to messages for this memory
  useEffect(() => {
    if (!isOpen || !memory.id) return

    const messagesRef = collection(db, 'memories', memory.id, 'messages')
    const q = query(messagesRef, orderBy('createdAt', 'asc'))

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const msgs = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
      })) as MemoryMessage[]
      setMessages(msgs)
    })

    return () => unsubscribe()
  }, [isOpen, memory.id])

  // Scroll to bottom when messages change
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' })
    }
  }, [messages])

  // Reset image index when memory changes
  useEffect(() => {
    setCurrentImageIndex(0)
  }, [memory.id])

  const sendMessage = useCallback(async () => {
    if (!newMessage.trim() || sending) return

    setSending(true)
    try {
      const messagesRef = collection(db, 'memories', memory.id, 'messages')
      await addDoc(messagesRef, {
        memoryId: memory.id,
        text: newMessage.trim(),
        senderId: currentUserId,
        senderName: currentUserName,
        createdAt: Timestamp.now(),
      })
      setNewMessage('')
    } catch (error) {
      console.error('Error sending message:', error)
    } finally {
      setSending(false)
    }
  }, [newMessage, sending, memory.id, currentUserId, currentUserName])

  const handleKeyPress = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }, [sendMessage])

  const addReaction = useCallback(async (messageId: string, emoji: string) => {
    try {
      const messageRef = doc(db, 'memories', memory.id, 'messages', messageId)
      await updateDoc(messageRef, { reaction: emoji })
    } catch (error) {
      console.error('Error adding reaction:', error)
    }
  }, [memory.id])

  const isOwnMessage = useCallback((msg: MemoryMessage) => msg.senderId === currentUserId, [currentUserId])
  const isOwnMemory = memory.createdBy === currentUserId

  const nextImage = useCallback(() => {
    if (!memory.images) return
    setCurrentImageIndex((prev) => (prev + 1) % memory.images!.length)
  }, [memory.images])

  const prevImage = useCallback(() => {
    if (!memory.images) return
    setCurrentImageIndex((prev) => (prev - 1 + memory.images!.length) % memory.images!.length)
  }, [memory.images])

  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setNewMessage(e.target.value)
  }, [])

  if (!isOpen) return null

  // Render image gallery content
  const renderImageContent = (showThumbnails: boolean, aspectClass: string) => {
    if (memory.images && memory.images.length > 0) {
      return (
        <div className={`relative bg-sage-900 overflow-hidden ${aspectClass}`}>
          <img
            key={`img-${currentImageIndex}`}
            src={memory.images[currentImageIndex].url}
            alt={memory.title}
            className="w-full h-full object-contain"
          />
          
          {memory.images.length > 1 && (
            <>
              <button
                onClick={prevImage}
                className="absolute left-3 top-1/2 -translate-y-1/2 p-2.5 bg-black/40 hover:bg-black/60 backdrop-blur-sm rounded-full text-white transition-all hover:scale-110"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                onClick={nextImage}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-2.5 bg-black/40 hover:bg-black/60 backdrop-blur-sm rounded-full text-white transition-all hover:scale-110"
              >
                <ChevronRight className="w-5 h-5" />
              </button>

              {!showThumbnails && (
                <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5">
                  {memory.images.map((_, idx) => (
                    <button
                      key={idx}
                      onClick={() => setCurrentImageIndex(idx)}
                      className={`h-2 rounded-full transition-all ${
                        idx === currentImageIndex ? 'bg-white w-6' : 'bg-white/50 w-2 hover:bg-white/70'
                      }`}
                    />
                  ))}
                </div>
              )}

              {showThumbnails && (
                <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2 p-2 bg-black/50 backdrop-blur-sm rounded-xl">
                  {memory.images.map((img, idx) => (
                    <button
                      key={idx}
                      onClick={() => setCurrentImageIndex(idx)}
                      className={`w-12 h-12 rounded-lg overflow-hidden transition-all ${
                        idx === currentImageIndex 
                          ? 'ring-2 ring-white scale-105' 
                          : 'opacity-50 hover:opacity-100'
                      }`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={img.url} alt="" className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </>
          )}

          <div className="absolute top-3 right-3 px-2.5 py-1 bg-black/50 backdrop-blur-sm rounded-full text-white text-xs font-medium flex items-center gap-1.5">
            <ImageIcon className="w-3.5 h-3.5" />
            {currentImageIndex + 1} / {memory.images.length}
          </div>
        </div>
      )
    }
    
    if (memory.emoji) {
      return (
        <div className={`bg-gradient-to-br from-cream-50 via-peach-50 to-lavender-50 flex items-center justify-center relative overflow-hidden ${aspectClass}`}>
          <div className="absolute inset-0">
            <div className="absolute top-10 left-10 w-32 h-32 bg-peach-200/50 rounded-full blur-3xl" />
            <div className="absolute bottom-10 right-10 w-40 h-40 bg-lavender-200/50 rounded-full blur-3xl" />
          </div>
          <span className="text-8xl lg:text-9xl relative z-10 drop-shadow-lg">{memory.emoji}</span>
        </div>
      )
    }

    return (
      <div className={`bg-gradient-to-br from-cream-100 via-peach-50 to-lavender-50 flex items-center justify-center ${aspectClass}`}>
        <Heart className="w-20 h-20 text-peach-300" fill="currentColor" />
      </div>
    )
  }

  // Render messages
  const renderMessages = () => {
    if (messages.length === 0) {
      return (
        <div className="h-full flex flex-col items-center justify-center text-center py-8">
          <div className="text-5xl mb-3">💌</div>
          <p className="text-sage-500 text-sm">Write something sweet!</p>
        </div>
      )
    }

    return messages.map((msg, idx) => {
      const isOwn = isOwnMessage(msg)
      const showAvatar = idx === 0 || messages[idx - 1].senderId !== msg.senderId
      
      return (
        <div
          key={msg.id}
          className={`flex gap-2 ${isOwn ? 'flex-row-reverse' : 'flex-row'}`}
        >
          <div className={`flex-shrink-0 ${showAvatar ? 'visible' : 'invisible'}`}>
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm shadow-soft ${
              isOwn ? 'bg-lavender-100 text-lavender-600' : 'bg-peach-100 text-coral-500'
            }`}>
              {isOwn ? '💜' : '💕'}
            </div>
          </div>

          <div className="max-w-[75%]">
            {showAvatar && (
              <p className={`text-xs text-sage-400 mb-1 ${isOwn ? 'text-right' : 'text-left'}`}>
                {isOwn ? 'You' : msg.senderName}
              </p>
            )}
            <div className={`relative px-3.5 py-2.5 rounded-2xl shadow-soft ${
              isOwn 
                ? 'bg-gradient-to-br from-lavender-500 to-lavender-600 text-white rounded-tr-sm' 
                : 'bg-white border border-cream-200 text-sage-700 rounded-tl-sm'
            }`}>
              <p className="text-sm leading-relaxed">{msg.text}</p>
              {msg.reaction && (
                <span className="absolute -bottom-2 -right-1 text-base">{msg.reaction}</span>
              )}
            </div>
            
            {!isOwn && !msg.reaction && (
              <div className="flex gap-1 mt-1 opacity-0 hover:opacity-100 transition-opacity">
                {['❤️', '😂', '🥺', '💕'].map(emoji => (
                  <button
                    key={emoji}
                    onClick={() => addReaction(msg.id, emoji)}
                    className="text-sm hover:scale-125 transition-transform"
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            )}

            <p className={`text-[10px] text-sage-400 mt-1 ${isOwn ? 'text-right' : 'text-left'}`}>
              {format(msg.createdAt.toDate(), 'h:mm a')}
            </p>
          </div>
        </div>
      )
    })
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop - CSS transition for better perf */}
          <div
            className="fixed inset-0 z-[70] bg-black/60 backdrop-blur-sm animate-fade-in"
            onClick={onClose}
          />

          {/* Mobile: Bottom Sheet - CSS animation for better perf */}
          <div className="fixed inset-x-0 bottom-0 z-[70] max-h-[95vh] flex flex-col lg:hidden animate-slide-up">
            <div className="flex justify-center py-2">
              <div className="w-12 h-1.5 bg-white/40 rounded-full" />
            </div>

            <div className="bg-white rounded-t-3xl shadow-2xl flex flex-col overflow-hidden max-h-[92vh]">
              {/* Mobile Header */}
              <div className="flex items-center justify-between p-4 border-b border-cream-100">
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div className="p-2 bg-gradient-to-br from-coral-100 to-peach-100 rounded-xl flex-shrink-0">
                    <Sparkles className="w-5 h-5 text-coral-500" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="font-display font-bold text-sage-800 truncate">{memory.title}</h2>
                    <p className="text-xs text-sage-500">{format(memory.date.toDate(), 'MMM d, yyyy')}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1 flex-shrink-0">
                  <button onClick={() => setShowEditModal(true)} className="p-2 rounded-xl hover:bg-lavender-100 text-lavender-600">
                    <Edit3 className="w-5 h-5" />
                  </button>
                  <button onClick={() => onToggleFavorite(memory)} className="p-2 rounded-xl hover:bg-cream-100">
                    <Star className={`w-5 h-5 ${memory.favorite ? 'text-coral-400' : 'text-sage-300'}`} fill={memory.favorite ? 'currentColor' : 'none'} />
                  </button>
                  <button onClick={onClose} className="p-2 rounded-xl hover:bg-cream-100">
                    <X className="w-5 h-5 text-sage-500" />
                  </button>
                </div>
              </div>

              {/* Mobile Content */}
              <div className="flex-1 overflow-y-auto">
                {renderImageContent(false, 'aspect-square')}
                
                {/* Details */}
                <div className="p-4 border-b border-cream-100">
                  <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium mb-3 ${
                    isOwnMemory ? 'bg-lavender-100 text-lavender-700' : 'bg-peach-100 text-coral-600'
                  }`}>
                    <User className="w-3 h-3" />
                    {isOwnMemory ? 'You' : memory.createdByName || partnerName} {!isOwnMemory && '💕'}
                  </div>

                  {memory.note && (
                    <div className="relative p-3 bg-cream-50 rounded-xl mb-3">
                      <Quote className="w-4 h-4 text-peach-300 absolute top-2 left-2" />
                      <p className="text-sm text-sage-600 italic pl-5">{memory.note}</p>
                    </div>
                  )}

                  {(memory.tags?.length ?? 0) > 0 && (
                    <div className="flex flex-wrap gap-1.5 mb-3">
                      {memory.tags?.map(tag => (
                        <span key={tag} className="px-2 py-1 bg-white text-sage-600 text-xs rounded-full border border-cream-200">
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Location */}
                  {memory.location && (
                    <div className="flex items-center gap-2 p-2.5 bg-emerald-50 rounded-xl">
                      <MapPin className="w-4 h-4 text-emerald-500" />
                      <span className="text-sm text-emerald-700 truncate flex-1">{memory.location.name}</span>
                      <a
                        href={`https://www.google.com/maps/search/?api=1&query=${memory.location.lat},${memory.location.lng}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-emerald-600 font-medium hover:underline"
                      >
                        Open ↗
                      </a>
                    </div>
                  )}
                </div>

                {/* Mobile Chat */}
                <div className="flex flex-col">
                  <div className="flex items-center gap-3 p-4 border-b border-cream-100 bg-gradient-to-r from-lavender-50/80 to-pink-50/80">
                    <div className="p-2 bg-gradient-to-br from-lavender-400 to-pink-400 rounded-xl shadow-soft">
                      <MessageCircle className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <h3 className="font-display font-semibold text-sage-800">Love Notes</h3>
                      <p className="text-xs text-sage-500">
                        {messages.length === 0 ? 'Start the conversation 💌' : `${messages.length} notes`}
                      </p>
                    </div>
                  </div>

                  <div className="p-4 space-y-3 bg-gradient-to-b from-white to-cream-50/50 min-h-[180px]">
                    {renderMessages()}
                    <div ref={messagesEndRef} />
                  </div>

                  <div className="p-4 bg-white border-t border-cream-100">
                    <div className="flex items-center gap-3">
                      <div className="flex-1 relative">
                        <input
                          ref={inputRef}
                          type="text"
                          value={newMessage}
                          onChange={handleInputChange}
                          onKeyPress={handleKeyPress}
                          placeholder="Write a love note..."
                          className="w-full px-4 py-3 pr-10 bg-cream-50 border border-cream-200 rounded-2xl text-sage-800 placeholder:text-sage-400 focus:outline-none focus:ring-2 focus:ring-lavender-300 focus:border-lavender-300 transition-all text-sm"
                        />
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sage-300">💌</span>
                      </div>
                      <Button
                        onClick={sendMessage}
                        disabled={!newMessage.trim() || sending}
                        className="!p-3 !rounded-xl"
                      >
                        <Send className="w-5 h-5" />
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Desktop: Centered Modal - CSS animation for better perf */}
          <div className="fixed inset-0 z-[70] hidden lg:flex items-center justify-center p-8 animate-fade-in">
            <div
              className="bg-white rounded-3xl shadow-2xl overflow-hidden w-full max-w-5xl max-h-[85vh] flex animate-scale-in"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Left: Image & Details */}
              <div className="w-[55%] flex flex-col border-r border-cream-100">
                {/* Desktop Header */}
                <div className="flex items-center justify-between p-5 border-b border-cream-100">
                  <div className="flex items-center gap-4 min-w-0 flex-1">
                    <div className="p-2.5 bg-gradient-to-br from-coral-100 to-peach-100 rounded-xl flex-shrink-0">
                      <Sparkles className="w-6 h-6 text-coral-500" />
                    </div>
                    <div className="min-w-0">
                      <h2 className="font-display font-bold text-xl text-sage-800 truncate">{memory.title}</h2>
                      <p className="text-sm text-sage-500 flex items-center gap-1.5 mt-0.5">
                        <Calendar className="w-4 h-4" />
                        {format(memory.date.toDate(), 'EEEE, MMMM d, yyyy')}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <button 
                      onClick={() => setShowEditModal(true)} 
                      className="p-2.5 rounded-xl hover:bg-lavender-100 text-lavender-600 transition-colors"
                      title="Edit memory"
                    >
                      <Edit3 className="w-6 h-6" />
                    </button>
                    <button onClick={() => onToggleFavorite(memory)} className="p-2.5 rounded-xl hover:bg-cream-100 transition-colors">
                      <Star className={`w-6 h-6 ${memory.favorite ? 'text-coral-400' : 'text-sage-300'}`} fill={memory.favorite ? 'currentColor' : 'none'} />
                    </button>
                    <button onClick={onClose} className="p-2.5 rounded-xl hover:bg-cream-100 transition-colors">
                      <X className="w-6 h-6 text-sage-500" />
                    </button>
                  </div>
                </div>

                {/* Image Gallery */}
                {renderImageContent(true, 'flex-1 min-h-[300px]')}

                {/* Details */}
                <div className="p-5 border-t border-cream-100 bg-gradient-to-b from-white to-cream-50/30">
                  <div className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium mb-4 ${
                    isOwnMemory ? 'bg-lavender-100 text-lavender-700' : 'bg-peach-100 text-coral-600'
                  }`}>
                    <User className="w-4 h-4" />
                    Added by {isOwnMemory ? 'you' : memory.createdByName || partnerName || 'your pookie'} {!isOwnMemory && '💕'}
                  </div>

                  {memory.note && (
                    <div className="relative p-4 bg-cream-50 rounded-2xl mb-4">
                      <Quote className="w-5 h-5 text-peach-300 absolute top-3 left-3" />
                      <p className="text-sage-700 italic pl-6 leading-relaxed">{memory.note}</p>
                    </div>
                  )}

                  {(memory.tags?.length ?? 0) > 0 && (
                    <div className="flex flex-wrap gap-2 mb-4">
                      {memory.tags?.map(tag => (
                        <span key={tag} className="px-3 py-1.5 bg-white text-sage-600 text-sm rounded-full border border-cream-200 shadow-soft">
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Location with Mini Map */}
                  {memory.location && (
                    <div className="mt-4">
                      <div className="flex items-center gap-2 mb-2">
                        <MapPin className="w-4 h-4 text-emerald-500" />
                        <span className="text-sm font-medium text-sage-700">{memory.location.name}</span>
                      </div>
                      <MiniMap
                        lat={memory.location.lat}
                        lng={memory.location.lng}
                        name={memory.location.name}
                        className="h-32 rounded-xl"
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* Right: Chat */}
              <div className="w-[45%] flex flex-col max-h-[85vh]">
                {/* Chat Header */}
                <div className="flex items-center gap-3 p-4 border-b border-cream-100 bg-gradient-to-r from-lavender-50/80 to-pink-50/80">
                  <div className="p-2 bg-gradient-to-br from-lavender-400 to-pink-400 rounded-xl shadow-soft">
                    <MessageCircle className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h3 className="font-display font-semibold text-sage-800">Love Notes</h3>
                    <p className="text-xs text-sage-500">
                      {messages.length === 0 ? 'Start the conversation 💌' : `${messages.length} notes`}
                    </p>
                  </div>
                </div>

                {/* Messages */}
                <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-gradient-to-b from-white to-cream-50/50">
                  {renderMessages()}
                  <div ref={messagesEndRef} />
                </div>

                {/* Input */}
                <div className="p-4 bg-white border-t border-cream-100">
                  <div className="flex items-center gap-3">
                    <div className="flex-1 relative">
                      <input
                        ref={desktopInputRef}
                        type="text"
                        value={newMessage}
                        onChange={handleInputChange}
                        onKeyPress={handleKeyPress}
                        placeholder="Write a love note..."
                        className="w-full px-4 py-3 pr-10 bg-cream-50 border border-cream-200 rounded-2xl text-sage-800 placeholder:text-sage-400 focus:outline-none focus:ring-2 focus:ring-lavender-300 focus:border-lavender-300 transition-all text-sm"
                      />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sage-300">💌</span>
                    </div>
                    <Button
                      onClick={sendMessage}
                      disabled={!newMessage.trim() || sending}
                      className="!p-3 !rounded-xl"
                    >
                      <Send className="w-5 h-5" />
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Edit Modal */}
      <EditMemoryModal
        memory={memory}
        isOpen={showEditModal}
        onClose={() => setShowEditModal(false)}
        onSave={(updatedMemory) => {
          onUpdate?.(updatedMemory)
        }}
        currentUserId={currentUserId}
        currentUserName={currentUserName}
        partnerId={partnerId}
        partnerName={partnerName}
      />
    </AnimatePresence>
  )
}
