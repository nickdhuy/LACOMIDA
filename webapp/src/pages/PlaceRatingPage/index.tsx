import { useState, useCallback } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  getRepository,
  placeToSnapshot,
  createVisit,
  type Place,
  type Visit,
  type Category,
  type Ratings,
  type RatingDimension,
  type RatingValue,
  CATEGORIES,
  CATEGORY_LABELS,
  RATING_DIMENSIONS,
  RATING_LABELS,
  DEFAULT_RATINGS,
} from 'data-layer'

/** Route state from Map page when navigating to rate a place. */
export interface RateLocationState {
  place: Place
  /** Set when the user already has a visit for this place (from Map "already rated" check). */
  existingVisit?: Visit | null
  /** WantToGo item ID; if set, delete from Want to Go after saving */
  fromWantToGo?: string
}

function formatDateLocal(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function PlaceRatingPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const state = location.state as RateLocationState | null
  const place = state?.place ?? null
  const existingVisit = state?.existingVisit ?? null
  const fromWantToGo = state?.fromWantToGo ?? null

  const [category, setCategory] = useState<Category>(existingVisit?.category ?? 'tbd')
  const [dateVisited, setDateVisited] = useState<string>(
    () => existingVisit?.dateVisited ?? formatDateLocal(new Date())
  )
  const [ratings, setRatings] = useState<Ratings>(() =>
    existingVisit ? { ...existingVisit.ratings } : { ...DEFAULT_RATINGS }
  )
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const setRating = useCallback((dim: RatingDimension, value: number) => {
    const v = Math.min(5, Math.max(0, Math.round(value))) as RatingValue
    setRatings((prev) => ({ ...prev, [dim]: v }))
  }, [])

  const saveAndRedirect = async (redirectTo: '/visited' | '/') => {
    if (!place) {
      setError('No place selected. Go to the Map and select a place first.')
      return
    }
    setError(null)
    setSaving(true)
    try {
      const visit: Visit = existingVisit
        ? {
            id: existingVisit.id,
            placeId: place.id,
            placeSnapshot: placeToSnapshot(place),
            category,
            dateVisited,
            ratings: { ...ratings },
          }
        : createVisit(place, category, dateVisited, ratings)
      await getRepository().saveVisit(visit)
      if (fromWantToGo) {
        await getRepository().deleteWantToGo(fromWantToGo)
      }
      navigate(redirectTo, { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save visit')
    } finally {
      setSaving(false)
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    saveAndRedirect('/visited')
  }

  if (!place) {
    return (
      <div className="page place-rating-page">
        <div className="place-rating-placeholder">
          <h1>Rate a visit</h1>
          <p>Select a place on the Map first, then you can rate your visit here.</p>
          <button type="button" className="btn btn-primary" onClick={() => navigate('/')}>
            Go to Map
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="page place-rating-page">
      <header className="place-rating-header">
        <h1>{place.name}</h1>
        <p className="place-rating-address">{place.address}</p>
        {existingVisit && (
          <p className="text-muted" style={{ marginTop: '0.5rem' }}>
            You already rated this place (visited {existingVisit.dateVisited}). You can update your rating below.
          </p>
        )}
        {fromWantToGo && (
          <p className="text-muted" style={{ marginTop: '0.5rem' }}>
            This place will be removed from your Want to Go list when you save.
          </p>
        )}
      </header>

      <form onSubmit={handleSubmit} className="place-rating-form">
        <div className="form-group">
          <label htmlFor="category">Category</label>
          <select
            id="category"
            value={category}
            onChange={(e) => setCategory(e.target.value as Category)}
            required
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {CATEGORY_LABELS[c]}
              </option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label htmlFor="dateVisited">Date visited</label>
          <input
            id="dateVisited"
            type="date"
            value={dateVisited}
            onChange={(e) => setDateVisited(e.target.value)}
            required
          />
        </div>

        <fieldset className="form-group ratings-fieldset">
          <legend>Ratings (0–5)</legend>
          {RATING_DIMENSIONS.map((dim) => (
            <div key={dim} className="slider-row">
              <label htmlFor={`rating-${dim}`}>
                {RATING_LABELS[dim]} <span className="slider-value">{ratings[dim]}</span>
              </label>
              <input
                id={`rating-${dim}`}
                type="range"
                min={0}
                max={5}
                step={1}
                value={ratings[dim]}
                onChange={(e) => setRating(dim, Number(e.target.value))}
              />
            </div>
          ))}
        </fieldset>

        {error && <p className="form-error" role="alert">{error}</p>}

        <div className="form-actions">
          <button type="button" className="btn btn-secondary" onClick={() => navigate(-1)}>
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => saveAndRedirect('/')}
            disabled={saving}
          >
            {saving ? 'Saving…' : 'Save & go to Map'}
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving…' : 'Save & go to Visited'}
          </button>
        </div>
      </form>
    </div>
  )
}

export default PlaceRatingPage
