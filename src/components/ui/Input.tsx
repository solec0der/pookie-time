'use client'

import { forwardRef, InputHTMLAttributes } from 'react'
import { clsx } from 'clsx'

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
}

const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, error, id, ...props }, ref) => {
    return (
      <div className="w-full">
        {label && (
          <label htmlFor={id} className="block text-sm font-medium text-sage-600 mb-1.5">
            {label}
          </label>
        )}
        <input
          ref={ref}
          id={id}
          className={clsx(
            `w-full px-4 py-3 
            bg-white/80 backdrop-blur-sm
            border rounded-xl
            text-sage-800 placeholder:text-sage-400
            focus:outline-none focus:ring-2 focus:border-peach-300
            transition-all duration-200`,
            error
              ? 'border-coral-400 focus:ring-coral-200'
              : 'border-cream-300 focus:ring-peach-300',
            className
          )}
          {...props}
        />
        {error && <p className="mt-1.5 text-sm text-coral-500">{error}</p>}
      </div>
    )
  }
)

Input.displayName = 'Input'

export { Input }

