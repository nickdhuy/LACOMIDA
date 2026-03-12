import { useEffect, useMemo, useState, useCallback } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import {
  getRepository,
  type Visit,
  type Place,
  type Category,
  type RatingDimension,
  CATEGORY_LABELS,
  CATEGORIES,
  RATING_LABELS,
  RATING_DIMENSIONS,
} from 'data-layer'
import { useGeolocation } from '@/hooks/useGeolocation'
import { haversineKm } from '@/utils/haversine'
import './VisitedListPage.css'

type SortKey = 'dateVisited' | 'proximity' | RatingDimension
type ViewMode = 'cards' | 'table'

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: 'dateVisited', label: 'Date visited' },
  { value: 'proximity', label: 'Distance (nearest)' },
  ...RATING_DIMENSIONS.map((d: RatingDimension) => ({ value: d as SortKey, label: RATING_LABELS[d] })),
]

export default function VisitedListPage() {
  const [visits, setVisits] = useState<Visit[]>([])
  const [loading, setLoading] = useState(true)
  const [sortBy, setSortBy] = useState<SortKey>('dateVisited')
  const [categoryFilter, setCategoryFilter] = useState<Category | 'all'>('all')
  const [viewMode, setViewMode] = useState<ViewMode>('cards')
  const [menuOpenId, setMenuOpenId] = useState<string | null>(null)
  const location = useLocation()
  const { coords } = useGeolocation()

  const navigate = useNavigate()

  const loadVisits = useCallback(() => {
    setLoading(true)
    getRepository()
      .getVisits()
      .then(setVisits)
      .finally(() => setLoading(false))
  }, [])

  const visitToPlace = useCallback((visit: Visit): Place => ({
    id: visit.placeId,
    name: visit.placeSnapshot.name,
    address: visit.placeSnapshot.address,
    lat: visit.placeSnapshot.lat,
    lng: visit.placeSnapshot.lng,
  }), [])

  const handleEditVisit = useCallback((visit: Visit) => {
    setMenuOpenId(null)
    navigate('/rate', { state: { place: visitToPlace(visit), existingVisit: visit } })
  }, [navigate, visitToPlace])

  const handleDeleteVisit = useCallback(async (visit: Visit) => {
    setMenuOpenId(null)
    if (!window.confirm(`Delete "${visit.placeSnapshot.name}" from your visited list?`)) return
    try {
      await getRepository().deleteVisit(visit.id)
      loadVisits()
    } catch {
      // Could set error state; for now just ignore
    }
  }, [loadVisits])

  useEffect(() => {
    loadVisits()
  }, [loadVisits])

  // Refetch when user returns to this tab so list stays current
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible') loadVisits()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [loadVisits])

  // Reload when navigating back to this page (e.g. after Edit on rating page)
  useEffect(() => {
    if (location.pathname === '/visited') loadVisits()
  }, [location.pathname, loadVisits])

  const sortedAndFiltered = useMemo((): Visit[] => {
    let list: Visit[] = categoryFilter === 'all' ? visits : visits.filter((v) => v.category === categoryFilter)
    if (sortBy === 'dateVisited') {
      list = [...list].sort(
        (a, b) => new Date(b.dateVisited).getTime() - new Date(a.dateVisited).getTime()
      )
    } else if (sortBy === 'proximity') {
      if (!coords) {
        list = [...list]
      } else {
        list = [...list].sort((a, b) => {
          const da = haversineKm(coords.lat, coords.lng, a.placeSnapshot.lat, a.placeSnapshot.lng)
          const db = haversineKm(coords.lat, coords.lng, b.placeSnapshot.lat, b.placeSnapshot.lng)
          return da - db
        })
      }
    } else {
      const dim = sortBy as RatingDimension
      list = [...list].sort((a, b) => (b.ratings[dim] ?? 0) - (a.ratings[dim] ?? 0))
    }
    return list
  }, [visits, sortBy, categoryFilter, coords])

  if (loading) {
    return (
      <div className="visited-list-page">
        <Link to="/" className="visited-list-back">← Back to map</Link>
        <p className="visited-list-loading">Loading visits…</p>
      </div>
    )
  }

  return (
    <div className="visited-list-page">
      <div className="visited-list-nav-row">
        <Link to="/" className="visited-list-back">← Back to map</Link>
        <Link to="/want-to-go" className="visited-list-cross-link">Want to Go →</Link>
      </div>
      <h1 className="visited-list-title">Visited</h1>

      <div className="visited-list-controls">
        <label className="visited-list-control">
          <span>Category</span>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as Category | 'all')}
            aria-label="Filter by category"
          >
            <option value="all">All</option>
            {CATEGORIES.map((c: Category) => (
              <option key={c} value={c}>
                {CATEGORY_LABELS[c]}
              </option>
            ))}
          </select>
        </label>
        <label className="visited-list-control">
          <span>Sort by</span>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortKey)}
            aria-label="Sort by"
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>
        <div className="visited-list-control visited-list-view-toggle">
          <span>View</span>
          <div className="visited-list-view-buttons" role="group" aria-label="View as list or table">
            <button
              type="button"
              className={'visited-list-view-btn' + (viewMode === 'cards' ? ' active' : '')}
              onClick={() => setViewMode('cards')}
            >
              Cards
            </button>
            <button
              type="button"
              className={'visited-list-view-btn' + (viewMode === 'table' ? ' active' : '')}
              onClick={() => setViewMode('table')}
            >
              Table
            </button>
          </div>
        </div>
        <div className="visited-list-control">
          <span aria-hidden="true">&nbsp;</span>
          <button
            type="button"
            className="visited-list-refresh-btn"
            onClick={loadVisits}
            disabled={loading}
            aria-label="Refresh list"
          >
            {loading ? '…' : 'Refresh'}
          </button>
        </div>
      </div>

      {sortBy === 'proximity' && !coords && (
        <p className="visited-list-proximity-hint">
          Allow location access to sort by distance.
        </p>
      )}

      {sortedAndFiltered.length === 0 ? (
        <p className="visited-list-empty">No visits yet. Add some from the Map.</p>
      ) : viewMode === 'table' ? (
        <VisitTable
          visits={sortedAndFiltered}
          coords={coords}
          onEdit={handleEditVisit}
          onDelete={handleDeleteVisit}
        />
      ) : (
        <ul className="visited-list" role="list">
          {sortedAndFiltered.map((visit) => (
            <VisitCard
              key={visit.id}
              visit={visit}
              distanceKm={
                coords
                  ? haversineKm(
                      coords.lat,
                      coords.lng,
                      visit.placeSnapshot.lat,
                      visit.placeSnapshot.lng
                    )
                  : null
              }
              onEdit={handleEditVisit}
              onDelete={handleDeleteVisit}
              menuOpenId={menuOpenId}
              setMenuOpenId={setMenuOpenId}
            />
          ))}
        </ul>
      )}
    </div>
  )
}

function VisitTable({
  visits,
  coords,
  onEdit,
  onDelete,
}: {
  visits: Visit[]
  coords: { lat: number; lng: number } | null
  onEdit: (visit: Visit) => void
  onDelete: (visit: Visit) => void
}) {
  return (
    <div className="visited-table-wrap">
      <table className="visited-table" role="table">
        <thead>
          <tr>
            <th scope="col">Name</th>
            <th scope="col">Category</th>
            <th scope="col">Date</th>
            {RATING_DIMENSIONS.map((dim: RatingDimension) => (
              <th key={dim} scope="col">{RATING_LABELS[dim]}</th>
            ))}
            {coords && <th scope="col">Distance</th>}
            <th scope="col">Actions</th>
          </tr>
        </thead>
        <tbody>
          {visits.map((visit) => (
            <tr key={visit.id}>
              <td className="visited-table-name">{visit.placeSnapshot.name}</td>
              <td>{CATEGORY_LABELS[visit.category]}</td>
              <td>{formatDate(visit.dateVisited)}</td>
              {RATING_DIMENSIONS.map((dim: RatingDimension) => (
                <td key={dim}>{visit.ratings[dim]}</td>
              ))}
              {coords && (
                <td>
                  {haversineKm(
                    coords.lat,
                    coords.lng,
                    visit.placeSnapshot.lat,
                    visit.placeSnapshot.lng
                  ).toFixed(1)}{' '}
                  km
                </td>
              )}
              <td className="visited-table-actions">
                <button type="button" className="visited-table-action-btn" onClick={() => onEdit(visit)}>Edit</button>
                <button type="button" className="visited-table-action-btn visited-table-action-delete" onClick={() => onDelete(visit)}>Delete</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function VisitCard({
  visit,
  distanceKm: _distanceKm,
  onEdit,
  onDelete,
  menuOpenId,
  setMenuOpenId,
}: {
  visit: Visit
  distanceKm: number | null
  onEdit: (visit: Visit) => void
  onDelete: (visit: Visit) => void
  menuOpenId: string | null
  setMenuOpenId: (id: string | null) => void
}) {
  const street = getStreetFromAddress(visit.placeSnapshot.address)
  const isOpen = menuOpenId === visit.id

  return (
    <li className="visit-card">
      <div className="visit-card-main">
        <div className="visit-card-left">
          <h2 className="visit-card-name">{visit.placeSnapshot.name}</h2>
          <p className="visit-card-street">{street}</p>
        </div>
        <div className="visit-card-rating-bars" role="group" aria-label="Ratings">
          {RATING_DIMENSIONS.map((dim: RatingDimension) => {
            const value = visit.ratings[dim] ?? 0
            const pct = (value / 5) * 100
            return (
              <div key={dim} className="visit-card-rating-bar" title={`${RATING_LABELS[dim]}: ${value}/5`}>
                <span className="visit-card-rating-label">{RATING_LABELS[dim]}</span>
                <div className="visit-card-rating-track" role="presentation">
                  <div
                    className="visit-card-rating-fill"
                    style={{ width: `${pct}%` }}
                    aria-hidden
                  />
                </div>
              </div>
            )
          })}
        </div>
      </div>
      <div className="visit-card-menu-wrap">
        <button
          type="button"
          className="visit-card-menu-btn"
          onClick={() => setMenuOpenId(isOpen ? null : visit.id)}
          aria-expanded={isOpen}
          aria-haspopup="true"
          aria-label="Open menu"
        >
          ⋮
        </button>
        {isOpen && (
          <>
            <div className="visit-card-menu-backdrop" onClick={() => setMenuOpenId(null)} aria-hidden />
            <div className="visit-card-menu" role="menu">
              <button type="button" className="visit-card-menu-item" role="menuitem" onClick={() => onEdit(visit)}>
                Edit
              </button>
              <button type="button" className="visit-card-menu-item visit-card-menu-item-delete" role="menuitem" onClick={() => onDelete(visit)}>
                Delete
              </button>
            </div>
          </>
        )}
      </div>
    </li>
  )
}

/** First part of address before the first comma, or full address if no comma. */
function getStreetFromAddress(address: string): string {
  const trimmed = address.trim()
  const commaIndex = trimmed.indexOf(',')
  if (commaIndex === -1) return trimmed
  return trimmed.slice(0, commaIndex).trim()
}

function formatDate(iso: string): string {
  try {
    return new Date(iso + 'T00:00:00').toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    })
  } catch {
    return iso
  }
}
