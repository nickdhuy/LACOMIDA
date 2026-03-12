import { useState, useEffect } from 'react'

export interface Coords {
  lat: number
  lng: number
}

/** Returns current position or null while loading / on error. */
export function useGeolocation(): { coords: Coords | null; error: string | null } {
  const [coords, setCoords] = useState<Coords | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported')
      return
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      (err) => setError(err.message || 'Could not get location'),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    )
  }, [])

  return { coords, error }
}
