import { Station } from '@prisma/client';
import { trainRepository } from '../repositories/train.repository';
import { redisGet, redisSet } from '../utils/redis';

// ── Types ───────────────────────────────────────

export interface StationSuggestion {
  id: string;
  name: string;
  code: string;
  city: string;
  state: string;
}

// ── Service ─────────────────────────────────────

export class StationService {
  /**
   * Suggest stations based on a search query.
   * Searches by name, code, and city (fuzzy, case-insensitive).
   * Results are cached in Redis for 1 hour.
   */
  async suggestStations(query: string): Promise<StationSuggestion[]> {
    const trimmed = query.trim();
    if (trimmed.length < 1) {
      return [];
    }

    const cacheKey = `stations:suggest:${trimmed.toLowerCase()}`;

    // Check Redis cache (1 hour TTL)
    const cached = await redisGet(cacheKey);
    if (cached) {
      return JSON.parse(cached) as StationSuggestion[];
    }

    const stations = await trainRepository.searchStations(trimmed, 10);

    const suggestions: StationSuggestion[] = stations.map((s: Station) => ({
      id: s.id,
      name: s.name,
      code: s.code,
      city: s.city,
      state: s.state,
    }));

    // Cache for 1 hour (3600 seconds)
    await redisSet(cacheKey, JSON.stringify(suggestions), 3600);

    return suggestions;
  }

  /**
   * Get station by code
   */
  async getStationByCode(code: string): Promise<StationSuggestion | null> {
    const stations = await trainRepository.searchStations(code, 1);
    if (stations.length === 0) return null;
    const s = stations[0];
    return {
      id: s.id,
      name: s.name,
      code: s.code,
      city: s.city,
      state: s.state,
    };
  }
}

export const stationService = new StationService();
