'use client'

import { useState, useCallback, memo } from 'react'
import { cn } from '@/lib/utils'

interface OptimizedImageProps {
  src: string
  alt: string
  className?: string
  containerClassName?: string
  priority?: boolean
  onClick?: () => void
}

// Blur placeholder SVG
const blurPlaceholder = 
  'data:image/svg+xml;base64,' + 
  Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400">
      <rect fill="#fdf2ed" width="400" height="400"/>
      <rect fill="#f4966e" opacity="0.1" width="400" height="400"/>
    </svg>`
  ).toString('base64')

function OptimizedImageComponent({ 
  src, 
  alt, 
  className, 
  containerClassName,
  priority = false,
  onClick,
}: OptimizedImageProps) {
  const [isLoaded, setIsLoaded] = useState(false)
  const [hasError, setHasError] = useState(false)

  const handleLoad = useCallback(() => {
    setIsLoaded(true)
  }, [])

  const handleError = useCallback(() => {
    setHasError(true)
  }, [])

  if (hasError) {
    return (
      <div 
        className={cn(
          'bg-cream-100 flex items-center justify-center text-sage-400',
          containerClassName
        )}
      >
        <span className="text-4xl">📷</span>
      </div>
    )
  }

  return (
    <div 
      className={cn('relative overflow-hidden', containerClassName)}
      onClick={onClick}
    >
      {/* Blur placeholder */}
      {!isLoaded && (
        <div 
          className="absolute inset-0 bg-gradient-to-br from-cream-100 to-peach-50 animate-pulse"
          style={{ 
            backgroundImage: `url(${blurPlaceholder})`,
            backgroundSize: 'cover',
          }}
        />
      )}
      
      {/* Actual image */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={alt}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        onLoad={handleLoad}
        onError={handleError}
        className={cn(
          'transition-opacity duration-300',
          isLoaded ? 'opacity-100' : 'opacity-0',
          className
        )}
      />
    </div>
  )
}

// Memoize to prevent unnecessary re-renders
export const OptimizedImage = memo(OptimizedImageComponent)





