'use client'

import { useMemo } from 'react'
import { Memory } from '@/types'
import dynamic from 'next/dynamic'
import { MapPin, Navigation, Heart, Compass } from 'lucide-react'

// Dynamically import the actual map components with SSR disabled
const MapContent = dynamic(() => import('./MapContent'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full bg-gradient-to-br from-cream-50 via-white to-lavender-50/30 flex flex-col items-center justify-center rounded-2xl">
      <div className="relative">
        <div className="p-4 bg-white/80 backdrop-blur-sm rounded-full shadow-soft">
          <Compass className="w-8 h-8 text-peach-500 animate-spin" style={{ animationDuration: '3s' }} />
        </div>
      </div>
      <p className="mt-4 text-sage-500 text-sm font-medium">Loading map...</p>
    </div>
  ),
})

const MiniMapContent = dynamic(() => import('./MiniMapContent'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full bg-cream-100 animate-pulse rounded-xl flex items-center justify-center">
      <MapPin className="w-5 h-5 text-sage-300" />
    </div>
  ),
})

interface MemoryMapProps {
  memories: Memory[]
  onMemoryClick?: (memory: Memory) => void
  className?: string
  center?: [number, number]
  zoom?: number
  singleMemory?: boolean
}

export function MemoryMap({ 
  memories, 
  onMemoryClick, 
  className = '',
  center,
  zoom = 12,
  singleMemory = false,
}: MemoryMapProps) {
  // Filter memories with locations
  const memoriesWithLocation = useMemo(() => 
    memories.filter(m => m.location?.lat && m.location?.lng),
    [memories]
  )

  // Calculate center if not provided
  const mapCenter = useMemo(() => {
    if (center) return center
    if (memoriesWithLocation.length === 0) return [47.3769, 8.5417] as [number, number] // Default to Zurich
    
    const lats = memoriesWithLocation.map(m => m.location!.lat)
    const lngs = memoriesWithLocation.map(m => m.location!.lng)
    return [
      (Math.min(...lats) + Math.max(...lats)) / 2,
      (Math.min(...lngs) + Math.max(...lngs)) / 2,
    ] as [number, number]
  }, [center, memoriesWithLocation])

  if (memoriesWithLocation.length === 0 && !singleMemory) {
    return (
      <div className={`bg-gradient-to-br from-cream-50 via-white to-lavender-50/50 flex flex-col items-center justify-center rounded-2xl relative overflow-hidden ${className}`}>
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute top-10 left-10 w-32 h-32 bg-peach-100/50 rounded-full blur-2xl" />
          <div className="absolute bottom-10 right-10 w-40 h-40 bg-lavender-100/50 rounded-full blur-2xl" />
        </div>
        
        <div className="relative z-10 flex flex-col items-center px-6 text-center">
          <div className="relative mb-6">
            <div className="relative p-6 bg-white/80 backdrop-blur-sm rounded-full shadow-soft border border-cream-200/50">
              <Navigation className="w-12 h-12 text-sage-400" />
            </div>
          </div>
          <h3 className="text-lg font-display font-semibold text-sage-700 mb-2">No Locations Yet</h3>
          <p className="text-sage-500 text-sm max-w-xs">
            Add locations to your memories to see them on the map! 📍✨
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className={`relative ${className}`} style={{ minHeight: '300px' }}>
      <MapContent
        memories={memoriesWithLocation}
        center={mapCenter}
        zoom={zoom}
        onMemoryClick={onMemoryClick}
      />
      
      {/* Stats badge */}
      <div className="absolute top-4 left-4 flex items-center gap-2 px-3 py-1.5 bg-white/95 backdrop-blur-sm rounded-full shadow-soft text-sm z-[500]">
        <Heart className="w-4 h-4 text-coral-400" fill="currentColor" />
        <span className="font-medium text-sage-700">{memoriesWithLocation.length}</span>
        <span className="text-sage-500">memories</span>
      </div>
    </div>
  )
}

// Mini map for showing a single location (in memory detail)
export function MiniMap({ 
  lat, 
  lng, 
  name,
  className = '' 
}: { 
  lat: number
  lng: number
  name: string
  className?: string 
}) {
  return (
    <div className={`relative ${className}`} style={{ minHeight: '100px' }}>
      <MiniMapContent lat={lat} lng={lng} name={name} />
      
      {/* Open in Maps button */}
      <a
        href={`https://www.google.com/maps/search/?api=1&query=${lat},${lng}`}
        target="_blank"
        rel="noopener noreferrer"
        className="absolute bottom-3 right-3 flex items-center gap-1.5 px-3 py-1.5 bg-white/95 backdrop-blur-sm rounded-full text-xs font-semibold text-sage-700 hover:text-coral-600 shadow-soft hover:shadow-soft-lg transition-all duration-200 z-[1000]"
      >
        <Navigation className="w-3.5 h-3.5" />
        <span>Directions</span>
      </a>
      
      {/* Location label */}
      <div className="absolute top-3 left-3 max-w-[calc(100%-80px)] px-2.5 py-1 bg-white/95 backdrop-blur-sm rounded-lg text-xs font-medium text-sage-700 shadow-soft truncate z-[1000]">
        📍 {name}
      </div>
    </div>
  )
}
