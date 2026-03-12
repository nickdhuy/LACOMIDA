import type { Place } from 'data-layer'

export interface PlaceSearchDropdownProps {
  results: Place[]
  loading: boolean
  error: string | null
  onSelect: (place: Place) => void
  /** Optional: render custom input; otherwise the parent renders input and only the dropdown is shown below it. */
  children?: React.ReactNode
}

/**
 * Renders a dropdown list of place search results. Parent typically renders
 * the search input above this and passes results/loading/error from useNominatimSearch.
 * On item click, onSelect(place) is called; parent should then clearResults().
 */
export function PlaceSearchDropdown({
  results,
  loading,
  error,
  onSelect,
  children,
}: PlaceSearchDropdownProps) {
  const hasContent = results.length > 0 || loading || error

  return (
    <div className="place-search-dropdown-wrap">
      {children}
      {hasContent && (
        <div className="place-search-dropdown" role="listbox">
          {loading && (
            <div className="place-search-dropdown-item place-search-loading">
              Searching…
            </div>
          )}
          {error && (
            <div className="place-search-dropdown-item place-search-error">
              {error}
            </div>
          )}
          {!loading && !error && results.length === 0 && (
            <div className="place-search-dropdown-item place-search-empty">
              No places found
            </div>
          )}
          {!loading && !error &&
            results.map((place) => (
              <button
                key={place.id}
                type="button"
                className="place-search-dropdown-item place-search-result"
                onClick={() => onSelect(place)}
                role="option"
              >
                <span className="place-search-result-name">{place.name}</span>
                {place.address && place.address !== place.name && (
                  <span className="place-search-result-address">{place.address}</span>
                )}
              </button>
            ))}
        </div>
      )}
    </div>
  )
}
