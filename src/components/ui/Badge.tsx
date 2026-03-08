'use client'

import { HTMLAttributes } from 'react'
import { clsx } from 'clsx'

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: 'früh' | 'spät' | 'default' | 'success' | 'warning'
}

export function Badge({ className, variant = 'default', children, ...props }: BadgeProps) {
  const baseStyles = 'inline-flex items-center px-3 py-1 rounded-full text-xs font-medium'

  const variants = {
    früh: 'bg-lavender-100 text-lavender-700 border border-lavender-200',
    spät: 'bg-peach-100 text-peach-700 border border-peach-200',
    default: 'bg-cream-100 text-sage-700 border border-cream-200',
    success: 'bg-sage-100 text-sage-700 border border-sage-200',
    warning: 'bg-coral-100 text-coral-700 border border-coral-200',
  }

  return (
    <span className={clsx(baseStyles, variants[variant], className)} {...props}>
      {children}
    </span>
  )
}

