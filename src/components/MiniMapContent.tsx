'use client'

import { useEffect, useRef } from 'react'
import L from 'leaflet'

interface MiniMapContentProps {
  lat: number
  lng: number
  name: string
}

export default function MiniMapContent({ lat, lng, name }: MiniMapContentProps) {
  const mapRef = useRef<HTMLDivElement>(null)
  const mapInstanceRef = useRef<L.Map | null>(null)

  useEffect(() => {
    // Add styles for mini map marker
    if (typeof document !== 'undefined' && !document.getElementById('mini-map-styles')) {
      const style = document.createElement('style')
      style.id = 'mini-map-styles'
      style.textContent = `
        .mini-heart-marker { background: none !important; border: none !important; }
        @keyframes mini-pulse {
          0% { transform: scale(1); opacity: 0.6; }
          50% { transform: scale(1.3); opacity: 0.3; }
          100% { transform: scale(1); opacity: 0.6; }
        }
      `
      document.head.appendChild(style)
    }

    if (!mapRef.current || mapInstanceRef.current) return

    // Initialize map with interactions disabled
    const map = L.map(mapRef.current, {
      center: [lat, lng],
      zoom: 15,
      zoomControl: false,
      dragging: false,
      scrollWheelZoom: false,
      doubleClickZoom: false,
      touchZoom: false,
      boxZoom: false,
      keyboard: false,
      attributionControl: false,
    })

    // Add OpenStreetMap tiles
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
    }).addTo(map)

    // Custom marker
    const icon = L.divIcon({
      className: 'mini-heart-marker',
      html: `
        <div style="position: relative; width: 28px; height: 28px; display: flex; align-items: center; justify-content: center;">
          <div style="
            position: absolute;
            width: 28px;
            height: 28px;
            border-radius: 50%;
            border: 2px solid #f4966e;
            animation: mini-pulse 2s ease-in-out infinite;
          "></div>
          <div style="
            width: 20px;
            height: 20px;
            border-radius: 50%;
            background: linear-gradient(135deg, #f4966e, #ff9b8a);
            box-shadow: 0 2px 6px rgba(244, 150, 110, 0.4);
            display: flex;
            align-items: center;
            justify-content: center;
          ">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="white" width="10" height="10">
              <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
            </svg>
          </div>
        </div>
      `,
      iconSize: [28, 28],
      iconAnchor: [14, 14],
    })

    L.marker([lat, lng], { icon }).addTo(map)

    mapInstanceRef.current = map

    return () => {
      map.remove()
      mapInstanceRef.current = null
    }
  }, [lat, lng, name])

  return (
    <div 
      ref={mapRef} 
      className="w-full h-full rounded-xl"
      style={{ background: '#f5f5f0', minHeight: '100px' }}
    />
  )
}
