'use client'

import { forwardRef, HTMLAttributes } from 'react'
import { clsx } from 'clsx'
import { motion } from 'framer-motion'

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'elevated' | 'glass'
  hover?: boolean
}

const Card = forwardRef<HTMLDivElement, CardProps>(
  ({ className, variant = 'default', hover = false, children, ...props }, ref) => {
    const baseStyles = `
      rounded-3xl p-6
      transition-all duration-300
    `

    const variants = {
      default: `
        bg-white/70 backdrop-blur-sm
        border border-cream-200/50
        shadow-soft
      `,
      elevated: `
        bg-white
        border border-cream-100
        shadow-soft-lg
      `,
      glass: `
        bg-white/40 backdrop-blur-md
        border border-white/30
        shadow-soft
      `,
    }

    const hoverStyles = hover
      ? 'hover:shadow-soft-lg hover:border-peach-200/50 hover:scale-[1.01] cursor-pointer'
      : ''

    return (
      <motion.div
        ref={ref}
        className={clsx(baseStyles, variants[variant], hoverStyles, className)}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: 'easeOut' }}
        {...(props as any)}
      >
        {children}
      </motion.div>
    )
  }
)

Card.displayName = 'Card'

export { Card }

