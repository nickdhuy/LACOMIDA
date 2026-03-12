import { forwardRef, useImperativeHandle, useRef, useEffect } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import './LeafletMap.css'

/** Circle dot marker (50% of original pin size); gradient styled in LeafletMap.css. */
const MARKER_DOT_HTML = '<span class="lacomida-marker-dot" aria-hidden="true"></span>'

const accentMarkerIcon = L.divIcon({
  className: 'leaflet-marker-icon lacomida-marker-accent',
  html: MARKER_DOT_HTML,
  iconSize: [14, 14],
  iconAnchor: [7, 7],
  popupAnchor: [0, -7],
})

const blueMarkerIcon = L.divIcon({
  className: 'leaflet-marker-icon lacomida-marker-blue',
  html: MARKER_DOT_HTML,
  iconSize: [14, 14],
  iconAnchor: [7, 7],
  popupAnchor: [0, -7],
})

const homeIcon = L.divIcon({
  className: 'leaflet-marker-icon lacomida-marker-home',
  html: '<span class="lacomida-home-heart" aria-hidden="true">♥</span>',
  iconSize: [14, 14],
  iconAnchor: [7, 7],
  popupAnchor: [0, -7],
})

const CARTO_DARK_TILE = 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
const TILE_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'

const DEFAULT_CENTER = { lat: 34.0391, lng: -118.4498 }
const DEFAULT_ZOOM = 12

export interface LeafletMapHandle {
  panTo(lat: number, lng: number): void
  setZoom(zoom: number): void
  resetView(): void
}

export interface LeafletMapMarker {
  lat: number
  lng: number
  name: string
  summary: string
  color?: 'accent' | 'blue'
  category?: string
  layer?: string
}

/** Called when the map finishes moving (pan/zoom). Use to bias search to current view. */
export interface MapViewport {
  center: { lat: number; lng: number }
  bounds: { west: number; south: number; east: number; north: number }
}

interface LeafletMapProps {
  center?: { lat: number; lng: number }
  zoom?: number
  markers?: LeafletMapMarker[]
  onMoveEnd?: (viewport: MapViewport) => void
}

function escapeHtml(text: string): string {
  const div = document.createElement('div')
  div.textContent = text
  return div.innerHTML
}

const LeafletMap = forwardRef<LeafletMapHandle, LeafletMapProps>(function LeafletMap(
  { center = DEFAULT_CENTER, zoom = DEFAULT_ZOOM, markers, onMoveEnd },
  ref
) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<L.Map | null>(null)
  const markersLayerRef = useRef<L.LayerGroup | null>(null)
  const onMoveEndRef = useRef(onMoveEnd)
  onMoveEndRef.current = onMoveEnd

  useImperativeHandle(ref, () => ({
    panTo(lat: number, lng: number) {
      const map = mapRef.current
      if (map) {
        map.setView([lat, lng], map.getZoom())
      }
    },
    setZoom(zoomLevel: number) {
      const map = mapRef.current
      if (map) {
        map.setZoom(zoomLevel)
      }
    },
    resetView() {
      const map = mapRef.current
      if (map) {
        map.setView([DEFAULT_CENTER.lat, DEFAULT_CENTER.lng], DEFAULT_ZOOM)
      }
    },
  }))

  useEffect(() => {
    const el = containerRef.current
    if (!el) return

    const map = L.map(el, { attributionControl: false }).setView([center.lat, center.lng], zoom)
    L.tileLayer(CARTO_DARK_TILE, {
      attribution: TILE_ATTRIBUTION,
      subdomains: 'abcd',
    }).addTo(map)
    L.marker([DEFAULT_CENTER.lat, DEFAULT_CENTER.lng], { icon: homeIcon, interactive: false }).addTo(map)
    mapRef.current = map

    const notifyViewport = () => {
      const m = mapRef.current
      const cb = onMoveEndRef.current
      if (!m || !cb) return
      const c = m.getCenter()
      const b = m.getBounds()
      cb({
        center: { lat: c.lat, lng: c.lng },
        bounds: {
          west: b.getWest(),
          south: b.getSouth(),
          east: b.getEast(),
          north: b.getNorth(),
        },
      })
    }

    map.on('moveend', notifyViewport)
    notifyViewport()

    return () => {
      map.off('moveend', notifyViewport)
      if (markersLayerRef.current) {
        map.removeLayer(markersLayerRef.current)
        markersLayerRef.current = null
      }
      map.remove()
      mapRef.current = null
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps -- init once with default center/zoom

  useEffect(() => {
    const map = mapRef.current
    if (!map) return

    if (markersLayerRef.current) {
      map.removeLayer(markersLayerRef.current)
      markersLayerRef.current = null
    }

    if (markers && markers.length > 0) {
      const layer = L.layerGroup()
      for (const m of markers) {
        const nameEscaped = escapeHtml(m.name)
        const summaryEscaped = escapeHtml(m.summary)
        const content = `<div style="min-width: 140px;"><strong>${nameEscaped}</strong><br><span style="color: #555; font-size: 0.9em;">${summaryEscaped}</span></div>`
        const icon = m.color === 'blue' ? blueMarkerIcon : accentMarkerIcon
        L.marker([m.lat, m.lng], { icon })
          .bindPopup(content)
          .addTo(layer)
      }
      layer.addTo(map)
      markersLayerRef.current = layer
    }

    return () => {
      if (markersLayerRef.current && mapRef.current) {
        mapRef.current.removeLayer(markersLayerRef.current)
        markersLayerRef.current = null
      }
    }
  }, [markers])

  return (
    <div
      ref={containerRef}
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        zIndex: 0,
      }}
      aria-label="Map"
    />
  )
})

export default LeafletMap
