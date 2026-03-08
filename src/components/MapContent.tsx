'use client'

import { useEffect, useRef } from 'react'
import L from 'leaflet'
import { Memory } from '@/types'
import { format } from 'date-fns'

interface MapContentProps {
  memories: Memory[]
  center: [number, number]
  zoom: number
  onMemoryClick?: (memory: Memory) => void
}

// Custom heart marker SVG
const createHeartIcon = (isFavorite: boolean) => {
  const color = isFavorite ? '#f4966e' : '#a985cc'
  
  return L.divIcon({
    className: 'custom-heart-marker',
    html: `
      <div style="position: relative; width: 36px; height: 44px;">
        <div style="
          position: absolute;
          bottom: 0;
          left: 50%;
          transform: translateX(-50%);
          width: 10px;
          height: 10px;
          background: ${color};
          border-radius: 50%;
          opacity: 0.3;
          animation: pulse 2s ease-out infinite;
        "></div>
        <div style="
          position: absolute;
          top: 0;
          left: 50%;
          transform: translateX(-50%) rotate(-45deg);
          width: 32px;
          height: 32px;
          background: linear-gradient(135deg, ${color}, ${color}dd);
          border-radius: 50% 50% 50% 0;
          box-shadow: 0 3px 10px rgba(0,0,0,0.2);
          display: flex;
          align-items: center;
          justify-content: center;
        ">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="white" width="14" height="14" style="transform: rotate(45deg);">
            <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
          </svg>
        </div>
      </div>
    `,
    iconSize: [36, 44],
    iconAnchor: [18, 44],
    popupAnchor: [0, -40],
  })
}

export default function MapContent({ memories, center, zoom, onMemoryClick }: MapContentProps) {
  const mapRef = useRef<HTMLDivElement>(null)
  const mapInstanceRef = useRef<L.Map | null>(null)

  useEffect(() => {
    // Add keyframes for pulse animation
    if (typeof document !== 'undefined' && !document.getElementById('map-marker-styles')) {
      const style = document.createElement('style')
      style.id = 'map-marker-styles'
      style.textContent = `
        @keyframes pulse {
          0% { transform: translateX(-50%) scale(1); opacity: 0.4; }
          100% { transform: translateX(-50%) scale(2.5); opacity: 0; }
        }
        .custom-heart-marker { background: none !important; border: none !important; }
        .leaflet-popup-content-wrapper {
          border-radius: 16px !important;
          box-shadow: 0 8px 30px rgba(0,0,0,0.12) !important;
        }
        .leaflet-popup-tip { display: none !important; }
        .leaflet-popup-content { margin: 0 !important; }
      `
      document.head.appendChild(style)
    }

    if (!mapRef.current || mapInstanceRef.current) return

    // Initialize map
    const map = L.map(mapRef.current, {
      center: center,
      zoom: zoom,
      zoomControl: true,
    })

    // Add OpenStreetMap tiles
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap',
      maxZoom: 19,
    }).addTo(map)

    // Add markers for each memory
    memories.forEach((memory) => {
      if (!memory.location) return

      const icon = createHeartIcon(memory.favorite || false)
      const marker = L.marker([memory.location.lat, memory.location.lng], { icon }).addTo(map)

      // Create popup
      const dateStr = memory.date?.toDate ? format(memory.date.toDate(), 'MMM d, yyyy') : ''
      const popupHtml = `
        <div style="min-width: 180px; cursor: pointer;" onclick="window.dispatchEvent(new CustomEvent('memoryClick', { detail: '${memory.id}' }))">
          ${memory.images?.[0] 
            ? `<img src="${memory.images[0].url}" style="width: 100%; height: 80px; object-fit: cover; border-radius: 12px 12px 0 0;" />`
            : memory.emoji 
              ? `<div style="width: 100%; height: 80px; display: flex; align-items: center; justify-content: center; background: linear-gradient(135deg, #fdf2ed, #f3e8ff); border-radius: 12px 12px 0 0; font-size: 36px;">${memory.emoji}</div>`
              : `<div style="width: 100%; height: 60px; display: flex; align-items: center; justify-content: center; background: linear-gradient(135deg, #fdf2ed, #f3e8ff); border-radius: 12px 12px 0 0;">💕</div>`
          }
          <div style="padding: 12px;">
            <div style="font-weight: 600; font-size: 14px; color: #353c30; margin-bottom: 4px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${memory.title}</div>
            <div style="font-size: 11px; color: #6b7c5f; display: flex; align-items: center; gap: 4px;">
              📍 ${memory.location?.name || 'Location'}
            </div>
            <div style="font-size: 10px; color: #a0a89a; margin-top: 4px;">📅 ${dateStr}</div>
          </div>
          <div style="padding: 8px 12px; background: linear-gradient(to right, #fdf8f5, #f9f5ff); border-top: 1px solid #f5ebe6; display: flex; justify-content: space-between; align-items: center; border-radius: 0 0 12px 12px;">
            <span style="font-size: 10px; font-weight: 600; padding: 3px 8px; border-radius: 999px; background: linear-gradient(135deg, #f4966e, #ff9b8a); color: white;">${memory.favorite ? '⭐ Favorite' : '💕 Memory'}</span>
            <span style="font-size: 11px; color: #f4966e; font-weight: 600;">View →</span>
          </div>
        </div>
      `

      marker.bindPopup(popupHtml, { closeButton: false, maxWidth: 250 })
    })

    // Listen for memory click events from popup
    const handleMemoryClick = (e: CustomEvent) => {
      const memoryId = e.detail
      const memory = memories.find(m => m.id === memoryId)
      if (memory && onMemoryClick) {
        onMemoryClick(memory)
      }
    }
    window.addEventListener('memoryClick', handleMemoryClick as EventListener)

    // Fit bounds if multiple markers
    if (memories.length > 1) {
      const validMemories = memories.filter(m => m.location)
      if (validMemories.length > 1) {
        const bounds = L.latLngBounds(
          validMemories.map(m => [m.location!.lat, m.location!.lng] as [number, number])
        )
        map.fitBounds(bounds, { padding: [50, 50] })
      }
    }

    mapInstanceRef.current = map

    return () => {
      window.removeEventListener('memoryClick', handleMemoryClick as EventListener)
      map.remove()
      mapInstanceRef.current = null
    }
  }, [center, zoom, memories, onMemoryClick])

  return (
    <div 
      ref={mapRef} 
      className="w-full h-full rounded-2xl"
      style={{ background: '#f5f5f0', minHeight: '300px' }}
    />
  )
}
