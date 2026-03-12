/**
 * IndexedDB implementation of VisitRepository using Dexie.
 * Store keyed by visit id; indexes on placeId and dateVisited for sorting/filtering.
 */

import Dexie, { type Table } from 'dexie';
import type { Place, Visit, WantToGo } from './types';
import type { VisitRepository } from './repository';

const DB_NAME = 'lacomida-mvp';
const VISITS_TABLE = 'visits';
const WANT_TO_GO_TABLE = 'wantToGo';

class LacomidaDb extends Dexie {
  visits!: Table<Visit, string>;
  wantToGo!: Table<WantToGo, string>;

  constructor() {
    super(DB_NAME);
    this.version(1).stores({
      [VISITS_TABLE]: 'id, placeId, dateVisited',
    });
    this.version(2).stores({
      [VISITS_TABLE]: 'id, placeId, dateVisited',
      [WANT_TO_GO_TABLE]: 'id, placeId, addedAt',
    });
  }
}

let db: LacomidaDb | null = null;

function getDb(): LacomidaDb {
  if (!db) {
    db = new LacomidaDb();
  }
  return db;
}

/** Build a Place from the most recent visit for that placeId (derived from visits). */
function visitToPlace(visit: Visit): Place {
  return {
    id: visit.placeId,
    name: visit.placeSnapshot.name,
    address: visit.placeSnapshot.address,
    lat: visit.placeSnapshot.lat,
    lng: visit.placeSnapshot.lng,
  };
}

export function createLocalRepository(): VisitRepository {
  return {
    async saveVisit(visit: Visit): Promise<void> {
      const database = getDb();
      await database.visits.put(visit);
    },

    async getVisits(): Promise<Visit[]> {
      const database = getDb();
      return database.visits.orderBy('dateVisited').reverse().toArray();
    },

    async getVisitByPlaceId(placeId: string): Promise<Visit | null> {
      const database = getDb();
      const visit = await database.visits.where('placeId').equals(placeId).first();
      return visit ?? null;
    },

    async getPlaceById(placeId: string): Promise<Place | null> {
      const visit = await this.getVisitByPlaceId(placeId);
      if (!visit) return null;
      return visitToPlace(visit);
    },

    async deleteVisit(visitId: string): Promise<void> {
      const database = getDb();
      await database.visits.delete(visitId);
    },

    async saveWantToGo(item: WantToGo): Promise<void> {
      const database = getDb();
      await database.wantToGo.put(item);
    },

    async getWantToGoList(): Promise<WantToGo[]> {
      const database = getDb();
      return database.wantToGo.orderBy('addedAt').reverse().toArray();
    },

    async getWantToGoByPlaceId(placeId: string): Promise<WantToGo | null> {
      const database = getDb();
      const item = await database.wantToGo.where('placeId').equals(placeId).first();
      return item ?? null;
    },

    async deleteWantToGo(id: string): Promise<void> {
      const database = getDb();
      await database.wantToGo.delete(id);
    },
  };
}
