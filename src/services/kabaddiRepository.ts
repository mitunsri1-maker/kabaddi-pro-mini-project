import { LeagueDataset } from '../types/kabaddi';

/**
 * Persistence Abstraction Layer (IKabaddiRepository)
 *
 * Designed to decouple React UI components from storage implementation.
 * Currently backed by localStorage for the frontend prototype.
 *
 * Future Java + JDBC + MySQL integration:
 * Implement an `HttpJdbcKabaddiRepository` conforming to `IKabaddiRepository`
 * that dispatches REST calls to Java Servlets / Spring Boot endpoints
 * (e.g., GET /api/v1/seasons/:id/snapshot, POST /api/v1/matches/:id/events).
 */
export interface IKabaddiRepository {
  readonly storageKind: 'browser-localstorage' | 'java-jdbc-mysql-rest';
  loadDataset(): Promise<LeagueDataset | null>;
  saveDataset(dataset: LeagueDataset): Promise<void>;
  clearDataset(): Promise<void>;
}

const STORAGE_KEY = 'kabaddi_pro_league_dataset_v1';

export class LocalStorageKabaddiRepository implements IKabaddiRepository {
  readonly storageKind = 'browser-localstorage' as const;

  async loadDataset(): Promise<LeagueDataset | null> {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as LeagueDataset;
      if (!parsed || !Array.isArray(parsed.teams) || !Array.isArray(parsed.players)) {
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  }

  async saveDataset(dataset: LeagueDataset): Promise<void> {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(dataset));
    } catch (error) {
      console.error('Failed to persist league state to browser storage:', error);
    }
  }

  async clearDataset(): Promise<void> {
    window.localStorage.removeItem(STORAGE_KEY);
  }
}

export const kabaddiRepository: IKabaddiRepository = new LocalStorageKabaddiRepository();
