import { useState, useEffect } from 'react'

const SCRIPT_ID = 'google-maps-script'
const CALLBACK_NAME = '__lacomidaMapsReady'

declare global {
  interface Window {
    [CALLBACK_NAME]?: () => void
    google?: { maps?: { places?: unknown } }
  }
}

/**
 * Loads the Google Maps JavaScript API with Places library.
 * Requires VITE_GOOGLE_MAPS_API_KEY in env.
 */
export function useGoogleMapsScript(): { loaded: boolean; error: string | null } {
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const key = import.meta.env.VITE_GOOGLE_MAPS_API_KEY
    if (!key || typeof key !== 'string') {
      setError('Missing VITE_GOOGLE_MAPS_API_KEY')
      return
    }

    if (document.getElementById(SCRIPT_ID)) {
      if (window.google?.maps?.places) {
        setLoaded(true)
      }
      return
    }

    window[CALLBACK_NAME] = () => {
      setLoaded(true)
      setError(null)
    }

    const script = document.createElement('script')
    script.id = SCRIPT_ID
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(key)}&libraries=places&callback=${CALLBACK_NAME}`
    script.async = true
    script.defer = true
    script.onerror = () => setError('Failed to load Google Maps script')
    document.head.appendChild(script)

    return () => {
      delete window[CALLBACK_NAME]
    }
  }, [])

  return { loaded, error }
}
