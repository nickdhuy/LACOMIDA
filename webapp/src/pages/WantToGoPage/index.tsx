import { useEffect, useMemo, useState, useCallback } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { getRepository, CATEGORY_LABELS, type WantToGo, type Place } from 'data-layer'
import { useGeolocation } from '@/hooks/useGeolocation'
import { haversineKm } from '@/utils/haversine'
import './WantToGoPage.css'

type SortKey = 'dateAdded' | 'proximity'

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: 'dateAdded', label: 'Date added' },
  { value: 'proximity', label: 'Distance (nearest)' },
]

export default function WantToGoPage() {
  const [items, setItems] = useState<WantToGo[]>([])
  const [loading, setLoading] = useState(true)
  const [sortBy, setSortBy] = useState<SortKey>('dateAdded')
  const [menuOpenId, setMenuOpenId] = useState<string | null>(null)
  const location = useLocation()
  const { coords } = useGeolocation()
  const navigate = useNavigate()

  const loadItems = useCallback(() => {
    setLoading(true)
    getRepository()
      .getWantToGoList()
      .then(setItems)
      .finally(() => setLoading(false))
  }, [])

  const wantToGoToPlace = useCallback((item: WantToGo): Place => ({
    id: item.placeId,
    name: item.placeSnapshot.name,
    address: item.placeSnapshot.address,
    lat: item.placeSnapshot.lat,
    lng: item.placeSnapshot.lng,
  }), [])

  const handleRate = useCallback((item: WantToGo) => {
    setMenuOpenId(null)
    const place = wantToGoToPlace(item)
    navigate('/rate', { state: { place, fromWantToGo: item.id } })
  }, [navigate, wantToGoToPlace])

  const handleDelete = useCallback(async (item: WantToGo) => {
    setMenuOpenId(null)
    if (!window.confirm(`Delete "${item.placeSnapshot.name}" from your want to go list?`)) return
    try {
      await getRepository().deleteWantToGo(item.id)
      loadItems()
    } catch {
      // Could set error state; for now just ignore
    }
  }, [loadItems])

  useEffect(() => {
    loadItems()
  }, [loadItems])

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible') loadItems()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [loadItems])

  useEffect(() => {
    if (location.pathname === '/want-to-go') loadItems()
  }, [location.pathname, loadItems])

  const sorted = useMemo((): WantToGo[] => {
    if (sortBy === 'dateAdded') {
      return [...items].sort(
        (a, b) => new Date(b.addedAt).getTime() - new Date(a.addedAt).getTime()
      )
    }
    if (!coords) return [...items]
    return [...items].sort((a, b) => {
      const da = haversineKm(coords.lat, coords.lng, a.placeSnapshot.lat, a.placeSnapshot.lng)
      const db = haversineKm(coords.lat, coords.lng, b.placeSnapshot.lat, b.placeSnapshot.lng)
      return da - db
    })
  }, [items, sortBy, coords])

  if (loading) {
    return (
      <div className="wtg-page">
        <Link to="/" className="wtg-back">← Back to map</Link>
        <p className="wtg-loading">Loading…</p>
      </div>
    )
  }

  return (
    <div className="wtg-page">
      <div className="wtg-nav-row">
        <Link to="/" className="wtg-back">← Back to map</Link>
        <Link to="/visited" className="wtg-cross-link">Visited →</Link>
      </div>
      <h1 className="wtg-title">Want to Go</h1>

      <div className="wtg-controls">
        <label className="wtg-control">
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
      </div>

      {sortBy === 'proximity' && !coords && (
        <p className="wtg-proximity-hint">
          Allow location access to sort by distance.
        </p>
      )}

      {sorted.length === 0 ? (
        <p className="wtg-empty">No places on your list yet. Search on the Map to add some.</p>
      ) : (
        <ul className="wtg-list" role="list">
          {sorted.map((item) => (
            <WantToGoCard
              key={item.id}
              item={item}
              onRate={handleRate}
              onDelete={handleDelete}
              menuOpenId={menuOpenId}
              setMenuOpenId={setMenuOpenId}
            />
          ))}
        </ul>
      )}
    </div>
  )
}

function WantToGoCard({
  item,
  onRate,
  onDelete,
  menuOpenId,
  setMenuOpenId,
}: {
  item: WantToGo
  onRate: (item: WantToGo) => void
  onDelete: (item: WantToGo) => void
  menuOpenId: string | null
  setMenuOpenId: (id: string | null) => void
}) {
  const street = getStreetFromAddress(item.placeSnapshot.address)
  const isOpen = menuOpenId === item.id

  return (
    <li className="wtg-card">
      <div className="wtg-card-main">
        <div className="wtg-card-left">
          <h2 className="wtg-card-name">{item.placeSnapshot.name}</h2>
          <p className="wtg-card-street">{street}</p>
          <p className="wtg-card-date">
            {CATEGORY_LABELS[item.category]} · {formatDate(item.addedAt)}
          </p>
        </div>
      </div>
      <div className="wtg-card-menu-wrap">
        <button
          type="button"
          className="wtg-card-menu-btn"
          onClick={() => setMenuOpenId(isOpen ? null : item.id)}
          aria-expanded={isOpen}
          aria-haspopup="true"
          aria-label="Open menu"
        >
          ⋮
        </button>
        {isOpen && (
          <>
            <div className="wtg-card-menu-backdrop" onClick={() => setMenuOpenId(null)} aria-hidden />
            <div className="wtg-card-menu" role="menu">
              <button type="button" className="wtg-card-menu-item" role="menuitem" onClick={() => onRate(item)}>
                Rate it
              </button>
              <button type="button" className="wtg-card-menu-item wtg-card-menu-item-delete" role="menuitem" onClick={() => onDelete(item)}>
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
