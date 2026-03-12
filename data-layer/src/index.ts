/**
 * Data-layer entry: export getRepository() and types.
 * Only this file chooses the implementation (local vs API adapter later).
 */

import { createLocalRepository } from './local-storage';
import type { VisitRepository } from './repository';

export type { Place, PlaceId, Visit, WantToGo, PlaceSnapshot, Category, Ratings, RatingDimension, RatingValue } from './types';
export {
  RATING_LABELS,
  RATING_DIMENSIONS,
  DEFAULT_RATINGS,
  CATEGORY_LABELS,
  CATEGORIES,
  placeToSnapshot,
  createVisit,
  createWantToGo,
} from './types';
export type { VisitRepository } from './repository';

let repo: VisitRepository | null = null;

/** Returns the active repository (local IndexedDB for MVP). */
export function getRepository(): VisitRepository {
  if (!repo) {
    repo = createLocalRepository();
  }
  return repo;
}
