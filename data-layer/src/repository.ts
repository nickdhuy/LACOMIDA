/**
 * Repository contract for visit/place storage.
 * Implementations: local (IndexedDB) now; API adapter later.
 * The webapp only depends on this interface.
 */

import type { Place, Visit, WantToGo } from './types';

export interface VisitRepository {
  saveVisit(visit: Visit): Promise<void>;
  getVisits(): Promise<Visit[]>;
  getVisitByPlaceId(placeId: string): Promise<Visit | null>;
  getPlaceById(placeId: string): Promise<Place | null>;
  deleteVisit(visitId: string): Promise<void>;
  saveWantToGo(item: WantToGo): Promise<void>;
  getWantToGoList(): Promise<WantToGo[]>;
  getWantToGoByPlaceId(placeId: string): Promise<WantToGo | null>;
  deleteWantToGo(id: string): Promise<void>;
}
