/**
 * LACOMIDA data model – shared types for Place, Visit, Category, and ratings.
 * Slider dimensions live here so adding new rating axes later is a single change.
 */

/** Place identifier (e.g. from Nominatim/OSM: osm_123). Used as primary key for places. */
export type PlaceId = string;

/** Rating dimension keys. Add new keys here to support more sliders. */
export type RatingDimension = 'service' | 'flavor' | 'speed' | 'cost';

/** Each dimension is 0–5 (6 positions). */
export type RatingValue = 0 | 1 | 2 | 3 | 4 | 5;

/** All rating dimensions and their values (0–5). */
export type Ratings = Record<RatingDimension, RatingValue>;

/** Slider label for UI; keep in data-layer so webapp stays in sync. */
export const RATING_LABELS: Record<RatingDimension, string> = {
  service: 'Service',
  flavor: 'Flavor',
  speed: 'Speed',
  cost: 'Cost',
};

/** All rating dimensions in display order. */
export const RATING_DIMENSIONS: RatingDimension[] = [
  'service',
  'flavor',
  'speed',
  'cost',
];

/** Default ratings (all 0). */
export const DEFAULT_RATINGS: Ratings = {
  service: 0,
  flavor: 0,
  speed: 0,
  cost: 0,
};

/** Category for a visit (e.g. coffee, lunch, dinner). */
export type Category =
  | 'coffee_shop'
  | 'lunch_spot'
  | 'fancy_dinner'
  | 'quick_bite'
  | 'tbd';

/** Category display labels. */
export const CATEGORY_LABELS: Record<Category, string> = {
  coffee_shop: 'Coffee shop',
  lunch_spot: 'Lunch spot',
  fancy_dinner: 'Fancy dinner',
  quick_bite: 'Quick bite',
  tbd: 'TBD',
};

/** All categories in display order. */
export const CATEGORIES: Category[] = [
  'coffee_shop',
  'lunch_spot',
  'fancy_dinner',
  'quick_bite',
  'tbd',
];

/** Place from map search (e.g. Nominatim/OSM). id is a string (e.g. osm_123); name, address, lat, lng. */
export interface Place {
  id: PlaceId;
  name: string;
  address: string;
  lat: number;
  lng: number;
}

/** Snapshot of place info at time of visit (so list works if place data changes). */
export interface PlaceSnapshot {
  name: string;
  address: string;
  lat: number;
  lng: number;
}

/** One visit: place ref, snapshot, category, date, and 0–5 ratings. */
export interface Visit {
  id: string;
  placeId: PlaceId;
  placeSnapshot: PlaceSnapshot;
  category: Category;
  dateVisited: string; // ISO date YYYY-MM-DD
  ratings: Ratings;
}

/** A place the user wants to visit in the future. */
export interface WantToGo {
  id: string;
  placeId: PlaceId;
  placeSnapshot: PlaceSnapshot;
  category: Category;
  addedAt: string; // ISO date YYYY-MM-DD
  note?: string;
}

/** Build a PlaceSnapshot from a Place. */
export function placeToSnapshot(place: Place): PlaceSnapshot {
  return {
    name: place.name,
    address: place.address,
    lat: place.lat,
    lng: place.lng,
  };
}

/** Create a WantToGo bookmark from a Place. */
export function createWantToGo(place: Place, category: Category, note?: string): WantToGo {
  return {
    id: crypto.randomUUID(),
    placeId: place.id,
    placeSnapshot: placeToSnapshot(place),
    category,
    addedAt: new Date().toISOString().slice(0, 10),
    note,
  };
}

/**
 * Create a Visit from place and form data. Generates id and snapshot.
 * Use this when saving from the rating page so id and placeSnapshot are consistent.
 */
export function createVisit(
  place: Place,
  category: Category,
  dateVisited: string,
  ratings: Ratings
): Visit {
  return {
    id: crypto.randomUUID(),
    placeId: place.id,
    placeSnapshot: placeToSnapshot(place),
    category,
    dateVisited,
    ratings,
  };
}
