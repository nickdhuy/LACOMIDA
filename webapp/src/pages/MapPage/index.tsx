import { useRef, useState, useEffect, useMemo } from 'react'
import { useNavigate, Link, useLocation } from 'react-router-dom'
import { getRepository, CATEGORY_LABELS, CATEGORIES, RATING_DIMENSIONS, createWantToGo } from 'data-layer'
import type { Place, Visit, WantToGo, Category, Ratings } from 'data-layer'
import LeafletMap, { type LeafletMapHandle, type LeafletMapMarker } from '@/components/LeafletMap'
import { useNominatimSearch } from '@/hooks/useNominatimSearch'
import type { MapViewport } from '@/components/LeafletMap'
import './MapPage.css'

type LayerKey = 'visited' | 'wantToGo'

function averageRating(ratings: Ratings): number {
  const dims = RATING_DIMENSIONS
  if (dims.length === 0) return 0
  const sum = dims.reduce((acc, k) => acc + ratings[k], 0)
  return Math.round((sum / dims.length) * 10) / 10
}

function visitToSummary(visit: Visit): string {
  const categoryLabel = CATEGORY_LABELS[visit.category]
  const avg = averageRating(visit.ratings)
  return `${categoryLabel} · ${avg}/5`
}

function visitsToMarkers(visits: Visit[]): LeafletMapMarker[] {
  const byPlace = new Map<string, Visit>()
  for (const v of visits) {
    const existing = byPlace.get(v.placeId)
    if (!existing || v.dateVisited >= existing.dateVisited) {
      byPlace.set(v.placeId, v)
    }
  }
  return Array.from(byPlace.values()).map((v) => ({
    lat: v.placeSnapshot.lat,
    lng: v.placeSnapshot.lng,
    name: v.placeSnapshot.name,
    summary: visitToSummary(v),
    color: 'accent' as const,
    category: v.category,
    layer: 'visited' as LayerKey,
  }))
}

function wantToGoToMarkers(items: WantToGo[]): LeafletMapMarker[] {
  return items.map((item) => ({
    lat: item.placeSnapshot.lat,
    lng: item.placeSnapshot.lng,
    name: item.placeSnapshot.name,
    summary: `Want to Go · ${CATEGORY_LABELS[item.category]}`,
    color: 'blue' as const,
    category: item.category,
    layer: 'wantToGo' as LayerKey,
  }))
}

const ALL_VIEW_ITEMS = ['visited', 'wantToGo', ...CATEGORIES] as const
type ViewFilterKey = LayerKey | Category

export default function MapPage() {
  const mapRef = useRef<LeafletMapHandle | null>(null)
  const navigate = useNavigate()
  const location = useLocation()
  const [viewport, setViewport] = useState<MapViewport | null>(null)
  const { query, setQuery, results, loading, error, clearResults } = useNominatimSearch({
    viewbox: viewport?.bounds ?? null,
  })
  const [visits, setVisits] = useState<Visit[]>([])
  const [wantToGoList, setWantToGoList] = useState<WantToGo[]>([])
  const [selectedPlace, setSelectedPlace] = useState<{ place: Place; existingVisit: Visit | null } | null>(null)
  const [popoverConfirm, setPopoverConfirm] = useState<string | null>(null)
  const [wtgCategory, setWtgCategory] = useState<Category | null>(null)
  const [selectedFilters, setSelectedFilters] = useState<Set<ViewFilterKey>>(new Set())
  const [viewMenuOpen, setViewMenuOpen] = useState(false)

  const hasAnyFilter = selectedFilters.size > 0
  const hasLayerFilter = selectedFilters.has('visited') || selectedFilters.has('wantToGo')
  const hasTagFilter = CATEGORIES.some((c) => selectedFilters.has(c))

  useEffect(() => {
    if (!selectedPlace) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closePopover()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [selectedPlace])

  useEffect(() => {
    if (location.pathname !== '/') return
    const loadVisits = () =>
      getRepository()
        .getVisits()
        .then(setVisits)
        .catch(() => setVisits([]))
    const loadWantToGo = () =>
      getRepository()
        .getWantToGoList()
        .then(setWantToGoList)
        .catch(() => setWantToGoList([]))
    loadVisits()
    loadWantToGo()
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        loadVisits()
        loadWantToGo()
      }
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [location.pathname])

  const visitedMarkers = useMemo(() => visitsToMarkers(visits), [visits])
  const wantToGoMarkers = useMemo(() => wantToGoToMarkers(wantToGoList), [wantToGoList])

  const markers = useMemo(() => {
    const showVisited = !hasLayerFilter || selectedFilters.has('visited')
    const showWtg = !hasLayerFilter || selectedFilters.has('wantToGo')
    const merged: LeafletMapMarker[] = []
    if (showVisited) {
      for (const m of visitedMarkers) {
        if (!hasTagFilter || selectedFilters.has(m.category as Category)) {
          merged.push(m)
        }
      }
    }
    if (showWtg) {
      for (const m of wantToGoMarkers) {
        if (!hasTagFilter || selectedFilters.has(m.category as Category)) {
          merged.push(m)
        }
      }
    }
    return merged
  }, [visitedMarkers, wantToGoMarkers, hasLayerFilter, hasTagFilter, selectedFilters])

  function toggleFilter(key: ViewFilterKey) {
    setSelectedFilters((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  function selectAll() {
    setSelectedFilters(new Set(ALL_VIEW_ITEMS as unknown as ViewFilterKey[]))
  }

  function clearAll() {
    setSelectedFilters(new Set())
  }

  function resetView() {
    mapRef.current?.resetView()
  }

  async function onSelectPlace(place: Place) {
    clearResults()
    const existingVisit = await getRepository().getVisitByPlaceId(place.id)
    setSelectedPlace({ place, existingVisit })
    setWtgCategory(null)
    const handle = mapRef.current
    if (handle) {
      handle.panTo(place.lat, place.lng)
      handle.setZoom(16)
    }
  }

  function closePopover() {
    setSelectedPlace(null)
    setPopoverConfirm(null)
    setWtgCategory(null)
  }

  async function handleWantToGo(place: Place, category: Category) {
    const item = createWantToGo(place, category)
    await getRepository().saveWantToGo(item)
    setWantToGoList((prev) => [...prev, item])
    setPopoverConfirm('Added to Want to Go!')
    setTimeout(() => {
      setPopoverConfirm(null)
      closePopover()
    }, 2000)
  }

  function handleRateVisit(place: Place, existingVisit: Visit | null) {
    navigate('/rate', { state: { place, existingVisit: existingVisit ?? undefined } })
    closePopover()
  }

  return (
    <div className="map-page-container">
      {viewMenuOpen && (
        <div className="map-page-view-backdrop" onClick={() => setViewMenuOpen(false)} aria-hidden />
      )}
      <div className="map-page-filter-area">
        <div className="map-page-view-wrap">
          <button
            type="button"
            className={`map-page-view-btn${hasAnyFilter ? ' map-page-view-btn--active' : ''}`}
            onClick={() => setViewMenuOpen((v) => !v)}
            aria-expanded={viewMenuOpen}
            aria-haspopup="true"
          >
            Filter
          </button>
          {viewMenuOpen && (
            <>
              <div className="map-page-view-menu" role="menu">
                <div className="map-page-view-section-label">Layers</div>
                <button
                  type="button"
                  role="menuitemcheckbox"
                  aria-checked={selectedFilters.has('visited')}
                  className={`map-page-view-item${selectedFilters.has('visited') ? ' active' : ''}`}
                  onClick={() => toggleFilter('visited')}
                >
                  <span className="map-page-view-dot map-page-view-dot--accent" aria-hidden />
                  Visited
                </button>
                <button
                  type="button"
                  role="menuitemcheckbox"
                  aria-checked={selectedFilters.has('wantToGo')}
                  className={`map-page-view-item${selectedFilters.has('wantToGo') ? ' active' : ''}`}
                  onClick={() => toggleFilter('wantToGo')}
                >
                  <span className="map-page-view-dot map-page-view-dot--blue" aria-hidden />
                  Want to Go
                </button>

                <div className="map-page-view-divider" />
                <div className="map-page-view-section-label">Tags</div>
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    role="menuitemcheckbox"
                    aria-checked={selectedFilters.has(cat)}
                    className={`map-page-view-item map-page-view-item--tag${selectedFilters.has(cat) ? ' active' : ''}`}
                    onClick={() => toggleFilter(cat)}
                  >
                    {CATEGORY_LABELS[cat]}
                  </button>
                ))}
                <button
                  type="button"
                  className="map-page-view-action"
                  onClick={hasAnyFilter ? clearAll : selectAll}
                >
                  {hasAnyFilter ? 'Clear all' : 'Select all'}
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      <div className="map-page-bottom-controls">
        <div className="map-page-search-area">
          <div className="map-page-search-bar">
            <label htmlFor="map-place-search" className="map-page-search-label">
              Search for a place
            </label>
            <input
              id="map-place-search"
              type="text"
              placeholder="e.g. restaurant, café, address"
              aria-label="Search for a place"
              className="map-page-search-input"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            {loading && (
              <p className="map-page-search-loading">
                Searching…
              </p>
            )}
            {error && (
              <p className="map-page-search-error" role="alert">
                {error}
              </p>
            )}
            {results.length > 0 && (
              <div className="map-page-dropdown" role="listbox">
                {results.map((place) => (
                  <button
                    key={place.id}
                    type="button"
                    role="option"
                    aria-selected={false}
                    className="map-page-result-item"
                    onMouseDown={(e) => {
                      e.preventDefault()
                      onSelectPlace(place)
                    }}
                  >
                    <div className="map-page-result-name">{place.name}</div>
                    {place.address && <div className="map-page-result-address">{place.address}</div>}
                  </button>
                ))}
              </div>
            )}
          </div>
          <Link to="/visited" className="map-page-nav-btn">
            Visited
          </Link>
          <Link to="/want-to-go" className="map-page-nav-btn map-page-nav-btn--wtg">
            Want to Go
          </Link>
        </div>
      </div>

      <button
        type="button"
        className="map-page-reset-btn"
        onClick={resetView}
        aria-label="Reset map view"
        title="Reset view"
      >
        ⌂
      </button>

      {selectedPlace && (
        <>
          <div
            className="map-page-popover-backdrop"
            onClick={closePopover}
            aria-hidden
          />
          <div className="map-page-popover" role="dialog" aria-labelledby="map-popover-title">
            <button
              type="button"
              className="map-page-popover-close"
              onClick={closePopover}
              aria-label="Cancel"
            >
              ×
            </button>
            <h2 id="map-popover-title" className="map-page-popover-title">
              {selectedPlace.place.name}
            </h2>
            {selectedPlace.place.address && (
              <p className="map-page-popover-address">{selectedPlace.place.address}</p>
            )}
            {popoverConfirm ? (
              <p className="map-page-popover-confirm">{popoverConfirm}</p>
            ) : wtgCategory !== null ? (
              <div className="map-page-popover-cat-pick">
                <p className="map-page-popover-cat-label">What type of place?</p>
                <div className="map-page-popover-cat-grid">
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      className={`map-page-popover-cat-btn${wtgCategory === cat ? ' active' : ''}`}
                      onClick={() => setWtgCategory(cat)}
                    >
                      {CATEGORY_LABELS[cat]}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  className="map-page-popover-btn map-page-popover-btn--wtg"
                  onClick={() => handleWantToGo(selectedPlace.place, wtgCategory)}
                >
                  Save
                </button>
              </div>
            ) : (
              <div className="map-page-popover-actions">
                <button
                  type="button"
                  className="map-page-popover-btn map-page-popover-btn--wtg"
                  onClick={() => setWtgCategory('tbd')}
                >
                  Want to Go
                </button>
                <button
                  type="button"
                  className="map-page-popover-btn map-page-popover-btn--rate"
                  onClick={() => handleRateVisit(selectedPlace.place, selectedPlace.existingVisit)}
                >
                  Rate Visit
                </button>
              </div>
            )}
          </div>
        </>
      )}

      <LeafletMap
        ref={mapRef}
        markers={markers}
        onMoveEnd={setViewport}
      />
    </div>
  )
}
