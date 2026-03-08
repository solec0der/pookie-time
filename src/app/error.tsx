'use client'

import { useEffect } from 'react'
import { motion } from 'framer-motion'
import { Heart, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui'

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        className="text-center"
      >
        <div className="inline-flex items-center justify-center w-20 h-20 bg-coral-100 rounded-full mb-6">
          <Heart className="w-10 h-10 text-coral-500" />
        </div>
        <h1 className="heading-2 mb-2">Oopsie! 💔</h1>
        <p className="text-sage-600 mb-6 max-w-md">
          Something went wrong, but don&apos;t worry - every love story has its bumps!
        </p>
        <Button onClick={reset}>
          <RefreshCw className="w-4 h-4" />
          Try Again
        </Button>
      </motion.div>
    </div>
  )
}

