'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { WifiOff, Wifi } from 'lucide-react'

export function OfflineIndicator() {
  const [isOnline, setIsOnline] = useState(true)
  const [showReconnected, setShowReconnected] = useState(false)

  useEffect(() => {
    // Check initial status
    setIsOnline(navigator.onLine)

    const handleOnline = () => {
      setIsOnline(true)
      setShowReconnected(true)
      // Hide reconnected message after 3 seconds
      setTimeout(() => setShowReconnected(false), 3000)
    }

    const handleOffline = () => {
      setIsOnline(false)
      setShowReconnected(false)
    }

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)

    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [])

  return (
    <AnimatePresence>
      {(!isOnline || showReconnected) && (
        <motion.div
          initial={{ y: -100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -100, opacity: 0 }}
          transition={{ type: 'spring', damping: 25, stiffness: 300 }}
          className="fixed top-0 inset-x-0 z-[100] flex justify-center pt-safe"
        >
          <div
            className={`
              mx-4 mt-2 px-4 py-2 rounded-full shadow-lg flex items-center gap-2 text-sm font-medium
              ${isOnline 
                ? 'bg-green-500 text-white' 
                : 'bg-sage-800 text-white'
              }
            `}
          >
            {isOnline ? (
              <>
                <Wifi className="w-4 h-4" />
                <span>Back online!</span>
              </>
            ) : (
              <>
                <WifiOff className="w-4 h-4" />
                <span>You&apos;re offline - some features may be limited</span>
              </>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}





