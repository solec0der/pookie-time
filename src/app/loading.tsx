'use client'

import { motion } from 'framer-motion'
import { Heart } from 'lucide-react'

export default function Loading() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center">
      <motion.div
        animate={{ 
          rotate: 360,
          scale: [1, 1.1, 1],
        }}
        transition={{ 
          rotate: { duration: 2, repeat: Infinity, ease: 'linear' },
          scale: { duration: 1, repeat: Infinity, ease: 'easeInOut' }
        }}
      >
        <Heart className="w-16 h-16 text-peach-400" fill="currentColor" />
      </motion.div>
      <motion.p
        className="mt-4 text-sage-500 font-medium"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5 }}
      >
        Loading with love...
      </motion.p>
    </div>
  )
}

