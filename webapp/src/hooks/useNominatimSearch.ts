import { useState, useEffect, useRef, useCallback } from 'react'
import type { Place } from 'data-layer'

const NOMINATIM_URL = 'https://nominatim.openstreetmap.org/search'
const USER_AGENT = 'LACOMIDA/1.0 (https://github.com/lacomida; food tracker)'
const MIN_QUERY_LENGTH = 2
const DEBOUNCE_MS = 500
const RATE_LIMIT_MS = 1000

/** Bounding box to bias search toward the visible map area (Nominatim: min_lon, min_lat, max_lon, max_lat). */
export interface SearchViewbox {
  west: number
  south: number
  east: number
  north: number
}

export interface UseNominatimSearchOptions {
  /** When set, Nominatim prioritizes results inside this box (current map view). */
  viewbox?: SearchViewbox | null
}

interface NominatimResult {
  place_id: number | string
  lat: string
  lon: string
  display_name: string
  name?: string
  address?: Record<string, string>
}

function nominatimToPlace(item: NominatimResult): Place {
  const name =
    (item.name || (item.display_name && item.display_name.split(',')[0]) || item.display_name || '').trim() ||
    item.display_name
  return {
    id: `osm_${String(item.place_id)}`,
    name: name || 'Unknown',
    address: item.display_name || '',
    lat: parseFloat(item.lat),
    lng: parseFloat(item.lon),
  }
}

let lastRequestTime = 0

function waitForRateLimit(): Promise<void> {
  const now = Date.now()
  const elapsed = now - lastRequestTime
  if (elapsed >= RATE_LIMIT_MS) {
    return Promise.resolve()
  }
  return new Promise((resolve) => setTimeout(resolve, RATE_LIMIT_MS - elapsed))
}

export function useNominatimSearch(options: UseNominatimSearchOptions = {}) {
  const viewboxRef = useRef<SearchViewbox | null | undefined>(options.viewbox)
  viewboxRef.current = options.viewbox
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<Place[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const cancelledRef = useRef(false)

  const clearResults = useCallback(() => {
    setResults([])
    setQuery('')
    setError(null)
  }, [])

  useEffect(() => {
    const trimmed = query.trim()
    if (trimmed.length < MIN_QUERY_LENGTH) {
      setResults([])
      setLoading(false)
      setError(null)
      return
    }

    if (debounceRef.current) {
      clearTimeout(debounceRef.current)
      debounceRef.current = null
    }

    cancelledRef.current = false
    debounceRef.current = setTimeout(async () => {
      debounceRef.current = null
      setLoading(true)
      setError(null)
      try {
        await waitForRateLimit()
        if (cancelledRef.current) return
        lastRequestTime = Date.now()

        const params = new URLSearchParams({
          q: trimmed,
          format: 'json',
          addressdetails: '1',
          limit: '5',
        })
        // Bias results toward the current map view (e.g. LA when map is on LA, not Tokyo)
        const vb = viewboxRef.current
        if (vb) {
          // Nominatim viewbox: min_lon, min_lat, max_lon, max_lat
          params.set('viewbox', `${vb.west},${vb.south},${vb.east},${vb.north}`)
        }
        const res = await fetch(`${NOMINATIM_URL}?${params.toString()}`, {
          method: 'GET',
          headers: {
            'User-Agent': USER_AGENT,
          },
        })

        if (cancelledRef.current) return
        if (!res.ok) {
          throw new Error(`Search failed: ${res.status}`)
        }

        const data = (await res.json()) as NominatimResult[]
        if (cancelledRef.current) return
        const places = (Array.isArray(data) ? data : []).map(nominatimToPlace)
        setResults(places)
      } catch (err) {
        if (!cancelledRef.current) {
          setError(err instanceof Error ? err.message : 'Search failed')
          setResults([])
        }
      } finally {
        if (!cancelledRef.current) setLoading(false)
      }
    }, DEBOUNCE_MS)

    return () => {
      cancelledRef.current = true
      if (debounceRef.current) {
        clearTimeout(debounceRef.current)
        debounceRef.current = null
      }
    }
  }, [query])

  return { query, setQuery, results, loading, error, clearResults }
}
