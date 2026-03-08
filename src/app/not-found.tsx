'use client'

import { motion } from 'framer-motion'
import { Heart, Home } from 'lucide-react'
import { Button } from '@/components/ui'
import Link from 'next/link'

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center"
      >
        <motion.div
          animate={{ y: [0, -10, 0] }}
          transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
          className="inline-flex items-center justify-center w-24 h-24 bg-gradient-to-br from-peach-100 to-coral-100 rounded-full mb-6"
        >
          <Heart className="w-12 h-12 text-coral-500" fill="currentColor" />
        </motion.div>
        <h1 className="heading-1 mb-2">404</h1>
        <h2 className="heading-3 mb-2">Page Not Found</h2>
        <p className="text-sage-600 mb-8 max-w-md">
          Looks like this page got lost looking for love. Let&apos;s get you back home!
        </p>
        <Link href="/">
          <Button>
            <Home className="w-4 h-4" />
            Go Home
          </Button>
        </Link>
      </motion.div>
    </div>
  )
}

