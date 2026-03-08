'use client'

import { useState, useCallback, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { MapPin, Navigation, Search, X, Loader2, Check } from 'lucide-react'
import { MemoryLocation } from '@/types'

interface LocationPickerProps {
  value: MemoryLocation | null
  onChange: (location: MemoryLocation | null) => void
}

interface SearchResult {
  lat: number
  lng: number
  name: string
  address: string
}

export function LocationPicker({ value, onChange }: LocationPickerProps) {
  const [isExpanded, setIsExpanded] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState<SearchResult[]>([])
  const [isSearching, setIsSearching] = useState(false)
  const [isLocating, setIsLocating] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  // Debounced search using Nominatim (OpenStreetMap's free geocoding)
  const searchLocations = useCallback(async (query: string) => {
    if (!query.trim() || query.length < 3) {
      setSearchResults([])
      return
    }

    setIsSearching(true)
    setError(null)

    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=5&addressdetails=1`,
        {
          headers: {
            'User-Agent': 'PookieTime/1.0',
          },
        }
      )
      
      if (!response.ok) throw new Error('Search failed')
      
      const data = await response.json()
      
      const results: SearchResult[] = data.map((item: {
        lat: string
        lon: string
        display_name: string
        name?: string
        address?: {
          city?: string
          town?: string
          village?: string
          state?: string
          country?: string
        }
      }) => {
        // Create a nice short name
        const parts = []
        if (item.name) parts.push(item.name)
        if (item.address?.city || item.address?.town || item.address?.village) {
          parts.push(item.address?.city || item.address?.town || item.address?.village)
        }
        if (item.address?.country) parts.push(item.address.country)
        
        return {
          lat: parseFloat(item.lat),
          lng: parseFloat(item.lon),
          name: parts.slice(0, 2).join(', ') || item.display_name.split(',')[0],
          address: item.display_name,
        }
      })
      
      setSearchResults(results)
    } catch (err) {
      console.error('Search error:', err)
      setError('Search failed. Try again.')
      setSearchResults([])
    } finally {
      setIsSearching(false)
    }
  }, [])

  // Debounce search input
  useEffect(() => {
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current)
    }

    if (searchQuery.trim().length >= 3) {
      searchTimeoutRef.current = setTimeout(() => {
        searchLocations(searchQuery)
      }, 400)
    } else {
      setSearchResults([])
    }

    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current)
      }
    }
  }, [searchQuery, searchLocations])

  // Get current location
  const getCurrentLocation = useCallback(async () => {
    if (!navigator.geolocation) {
      setError('Location not supported')
      return
    }

    setIsLocating(true)
    setError(null)

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords

        try {
          // Reverse geocode to get place name
          const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=18&addressdetails=1`,
            {
              headers: {
                'User-Agent': 'PookieTime/1.0',
              },
            }
          )
          
          if (!response.ok) throw new Error('Geocoding failed')
          
          const data = await response.json()
          
          // Build a nice name from the response
          const parts = []
          if (data.address?.amenity || data.address?.building || data.address?.shop) {
            parts.push(data.address?.amenity || data.address?.building || data.address?.shop)
          }
          if (data.address?.road) parts.push(data.address.road)
          if (data.address?.city || data.address?.town || data.address?.village) {
            parts.push(data.address?.city || data.address?.town || data.address?.village)
          }
          
          onChange({
            lat: latitude,
            lng: longitude,
            name: parts.slice(0, 2).join(', ') || data.display_name.split(',')[0],
            address: data.display_name,
          })
          
          setIsExpanded(false)
          setSearchQuery('')
          setSearchResults([])
        } catch (err) {
          console.error('Reverse geocoding error:', err)
          // Fall back to just coordinates
          onChange({
            lat: latitude,
            lng: longitude,
            name: 'Current Location',
          })
          setIsExpanded(false)
        } finally {
          setIsLocating(false)
        }
      },
      (err) => {
        console.error('Geolocation error:', err)
        setError('Could not get location. Check permissions.')
        setIsLocating(false)
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 60000,
      }
    )
  }, [onChange])

  // Select a search result
  const selectLocation = useCallback((result: SearchResult) => {
    onChange({
      lat: result.lat,
      lng: result.lng,
      name: result.name,
      address: result.address,
    })
    setIsExpanded(false)
    setSearchQuery('')
    setSearchResults([])
  }, [onChange])

  // Clear location
  const clearLocation = useCallback(() => {
    onChange(null)
  }, [onChange])

  // Focus input when expanded
  useEffect(() => {
    if (isExpanded && inputRef.current) {
      setTimeout(() => inputRef.current?.focus(), 100)
    }
  }, [isExpanded])

  return (
    <div className="relative">
      {/* Selected Location Display / Trigger */}
      {value ? (
        <div className="flex items-center gap-3 p-3 bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-200/50 rounded-2xl">
          <div className="p-2 bg-gradient-to-br from-emerald-400 to-teal-400 rounded-xl shadow-soft">
            <MapPin className="w-4 h-4 text-white" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-medium text-sage-800 truncate">{value.name}</p>
            {value.address && value.address !== value.name && (
              <p className="text-xs text-sage-500 truncate">{value.address}</p>
            )}
          </div>
          <button
            onClick={clearLocation}
            className="p-1.5 rounded-lg hover:bg-emerald-100 text-sage-400 hover:text-sage-600 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <button
          onClick={() => setIsExpanded(true)}
          className="w-full flex items-center gap-3 p-3 bg-cream-50 hover:bg-cream-100 border border-cream-200 hover:border-peach-300 rounded-2xl transition-all text-left"
        >
          <div className="p-2 bg-cream-100 rounded-xl">
            <MapPin className="w-4 h-4 text-sage-400" />
          </div>
          <span className="text-sage-500 text-sm">Add location (optional)</span>
        </button>
      )}

      {/* Expanded Location Picker */}
      <AnimatePresence>
        {isExpanded && (
          <>
            {/* Backdrop */}
            <motion.div
              className="fixed inset-0 bg-black/20 backdrop-blur-sm z-[90]"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsExpanded(false)}
            />

            {/* Picker Panel */}
            <motion.div
              className="fixed inset-x-4 top-1/2 -translate-y-1/2 z-[90] max-w-md mx-auto"
              initial={{ opacity: 0, scale: 0.95, y: '-45%' }}
              animate={{ opacity: 1, scale: 1, y: '-50%' }}
              exit={{ opacity: 0, scale: 0.95, y: '-45%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            >
              <div className="bg-white rounded-3xl shadow-2xl overflow-hidden">
                {/* Header */}
                <div className="flex items-center justify-between p-4 border-b border-cream-100 bg-gradient-to-r from-emerald-50 to-teal-50">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-gradient-to-br from-emerald-400 to-teal-400 rounded-xl">
                      <MapPin className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <h3 className="font-display font-semibold text-sage-800">Add Location</h3>
                      <p className="text-xs text-sage-500">Where did this memory happen?</p>
                    </div>
                  </div>
                  <button
                    onClick={() => setIsExpanded(false)}
                    className="p-2 rounded-xl hover:bg-white/50 transition-colors"
                  >
                    <X className="w-5 h-5 text-sage-500" />
                  </button>
                </div>

                {/* Content */}
                <div className="p-4 space-y-4">
                  {/* Current Location Button */}
                  <button
                    onClick={getCurrentLocation}
                    disabled={isLocating}
                    className="w-full flex items-center gap-3 p-4 bg-gradient-to-r from-blue-50 to-indigo-50 hover:from-blue-100 hover:to-indigo-100 border border-blue-200/50 rounded-2xl transition-all disabled:opacity-60"
                  >
                    {isLocating ? (
                      <Loader2 className="w-5 h-5 text-blue-500 animate-spin" />
                    ) : (
                      <Navigation className="w-5 h-5 text-blue-500" />
                    )}
                    <span className="font-medium text-sage-700">
                      {isLocating ? 'Getting location...' : 'Use current location'}
                    </span>
                  </button>

                  {/* Divider */}
                  <div className="flex items-center gap-3">
                    <div className="flex-1 h-px bg-cream-200" />
                    <span className="text-xs text-sage-400">or search</span>
                    <div className="flex-1 h-px bg-cream-200" />
                  </div>

                  {/* Search Input */}
                  <div className="relative">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-sage-400" />
                    <input
                      ref={inputRef}
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search for a place..."
                      className="w-full pl-12 pr-4 py-3 bg-cream-50 border border-cream-200 rounded-2xl text-sage-800 placeholder:text-sage-400 focus:outline-none focus:ring-2 focus:ring-emerald-300 focus:border-emerald-300 transition-all"
                    />
                    {isSearching && (
                      <Loader2 className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-sage-400 animate-spin" />
                    )}
                  </div>

                  {/* Error */}
                  {error && (
                    <p className="text-sm text-coral-500 text-center">{error}</p>
                  )}

                  {/* Search Results */}
                  {searchResults.length > 0 && (
                    <div className="space-y-2 max-h-[200px] overflow-y-auto">
                      {searchResults.map((result, idx) => (
                        <motion.button
                          key={`${result.lat}-${result.lng}-${idx}`}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: idx * 0.05 }}
                          onClick={() => selectLocation(result)}
                          className="w-full flex items-start gap-3 p-3 bg-cream-50 hover:bg-emerald-50 rounded-xl transition-colors text-left group"
                        >
                          <MapPin className="w-5 h-5 text-sage-400 group-hover:text-emerald-500 mt-0.5 flex-shrink-0" />
                          <div className="min-w-0 flex-1">
                            <p className="font-medium text-sage-800 group-hover:text-emerald-700">{result.name}</p>
                            <p className="text-xs text-sage-500 truncate">{result.address}</p>
                          </div>
                          <Check className="w-5 h-5 text-emerald-500 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0" />
                        </motion.button>
                      ))}
                    </div>
                  )}

                  {/* Empty State */}
                  {searchQuery.length >= 3 && !isSearching && searchResults.length === 0 && !error && (
                    <p className="text-sm text-sage-500 text-center py-4">
                      No places found. Try a different search.
                    </p>
                  )}

                  {/* Hint */}
                  {searchQuery.length < 3 && searchResults.length === 0 && (
                    <p className="text-xs text-sage-400 text-center">
                      Type at least 3 characters to search
                    </p>
                  )}
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  )
}

