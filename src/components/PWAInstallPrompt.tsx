'use client'

import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Download, X, Smartphone, Share, Plus, Heart } from 'lucide-react'
import { Button } from '@/components/ui'

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[]
  readonly userChoice: Promise<{
    outcome: 'accepted' | 'dismissed'
    platform: string
  }>
  prompt(): Promise<void>
}

export function PWAInstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [showPrompt, setShowPrompt] = useState(false)
  const [isIOS, setIsIOS] = useState(false)
  const [isStandalone, setIsStandalone] = useState(false)
  const [dismissed, setDismissed] = useState(false)

  useEffect(() => {
    // Check if already installed or dismissed
    const isStandaloneMode = window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true
    setIsStandalone(isStandaloneMode)

    // Check if dismissed before
    const wasDismissed = localStorage.getItem('pwa-prompt-dismissed')
    if (wasDismissed) {
      const dismissedAt = new Date(wasDismissed)
      const daysSinceDismissed = (Date.now() - dismissedAt.getTime()) / (1000 * 60 * 60 * 24)
      // Show again after 7 days
      if (daysSinceDismissed < 7) {
        setDismissed(true)
      }
    }

    // Detect iOS
    const userAgent = window.navigator.userAgent.toLowerCase()
    const isIOSDevice = /iphone|ipad|ipod/.test(userAgent)
    setIsIOS(isIOSDevice)

    // Listen for the install prompt event (Android/Chrome)
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault()
      setDeferredPrompt(e as BeforeInstallPromptEvent)
      // Show prompt after a short delay
      setTimeout(() => setShowPrompt(true), 3000)
    }

    window.addEventListener('beforeinstallprompt', handleBeforeInstall)

    // For iOS, show custom prompt after delay
    if (isIOSDevice && !isStandaloneMode && !wasDismissed) {
      setTimeout(() => setShowPrompt(true), 5000)
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall)
    }
  }, [])

  const handleInstall = useCallback(async () => {
    if (!deferredPrompt) return

    try {
      await deferredPrompt.prompt()
      const { outcome } = await deferredPrompt.userChoice
      
      if (outcome === 'accepted') {
        setShowPrompt(false)
      }
    } catch (error) {
      console.error('Install prompt error:', error)
    }
    
    setDeferredPrompt(null)
  }, [deferredPrompt])

  const handleDismiss = useCallback(() => {
    setShowPrompt(false)
    setDismissed(true)
    localStorage.setItem('pwa-prompt-dismissed', new Date().toISOString())
  }, [])

  // Don't show if already installed or dismissed
  if (isStandalone || dismissed || !showPrompt) {
    return null
  }

  return (
    <AnimatePresence>
      {showPrompt && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/30 backdrop-blur-sm z-50"
            onClick={handleDismiss}
          />

          {/* Prompt */}
          <motion.div
            initial={{ opacity: 0, y: 100 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 100 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="fixed bottom-0 inset-x-0 z-50 p-4 pb-safe"
          >
            <div className="max-w-md mx-auto bg-white rounded-3xl shadow-2xl overflow-hidden">
              {/* Header */}
              <div className="relative bg-gradient-to-r from-coral-400 via-peach-400 to-lavender-400 p-6 text-white">
                <button
                  onClick={handleDismiss}
                  className="absolute top-4 right-4 p-1.5 rounded-full bg-white/20 hover:bg-white/30 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
                
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-white/20 rounded-2xl">
                    <Smartphone className="w-8 h-8" />
                  </div>
                  <div>
                    <h3 className="font-display font-bold text-xl">Add to Home Screen</h3>
                    <p className="text-white/80 text-sm">Get the full pookie experience! 💕</p>
                  </div>
                </div>
              </div>

              {/* Content */}
              <div className="p-6">
                {isIOS ? (
                  // iOS Instructions
                  <div className="space-y-4">
                    <p className="text-sage-600 text-sm">
                      Install Pookie Time on your iPhone for quick access and offline use:
                    </p>
                    
                    <div className="space-y-3">
                      <div className="flex items-center gap-3 p-3 bg-cream-50 rounded-xl">
                        <div className="p-2 bg-blue-100 rounded-lg">
                          <Share className="w-5 h-5 text-blue-600" />
                        </div>
                        <div>
                          <p className="font-medium text-sage-800">1. Tap the Share button</p>
                          <p className="text-xs text-sage-500">At the bottom of Safari</p>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-3 p-3 bg-cream-50 rounded-xl">
                        <div className="p-2 bg-green-100 rounded-lg">
                          <Plus className="w-5 h-5 text-green-600" />
                        </div>
                        <div>
                          <p className="font-medium text-sage-800">2. Add to Home Screen</p>
                          <p className="text-xs text-sage-500">Scroll down and tap</p>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-3 p-3 bg-cream-50 rounded-xl">
                        <div className="p-2 bg-coral-100 rounded-lg">
                          <Heart className="w-5 h-5 text-coral-600" />
                        </div>
                        <div>
                          <p className="font-medium text-sage-800">3. Enjoy!</p>
                          <p className="text-xs text-sage-500">Access anytime from your home screen</p>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  // Android/Chrome Install
                  <div className="space-y-4">
                    <div className="flex items-center gap-3 text-sage-600">
                      <div className="p-2 bg-green-100 rounded-lg">
                        <Download className="w-5 h-5 text-green-600" />
                      </div>
                      <div>
                        <p className="font-medium text-sage-800">Works offline</p>
                        <p className="text-xs text-sage-500">Access your memories anywhere</p>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-3 text-sage-600">
                      <div className="p-2 bg-purple-100 rounded-lg">
                        <Smartphone className="w-5 h-5 text-purple-600" />
                      </div>
                      <div>
                        <p className="font-medium text-sage-800">Native app feel</p>
                        <p className="text-xs text-sage-500">Full screen, no browser UI</p>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-3 text-sage-600">
                      <div className="p-2 bg-coral-100 rounded-lg">
                        <Heart className="w-5 h-5 text-coral-600" />
                      </div>
                      <div>
                        <p className="font-medium text-sage-800">Quick access</p>
                        <p className="text-xs text-sage-500">One tap from your home screen</p>
                      </div>
                    </div>

                    <Button 
                      onClick={handleInstall} 
                      className="w-full mt-4"
                      disabled={!deferredPrompt}
                    >
                      <Download className="w-4 h-4" />
                      Install Pookie Time
                    </Button>
                  </div>
                )}

                {/* Dismiss link */}
                <button
                  onClick={handleDismiss}
                  className="w-full mt-4 text-center text-sm text-sage-400 hover:text-sage-600 transition-colors"
                >
                  Maybe later
                </button>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}





