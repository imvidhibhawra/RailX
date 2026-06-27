'use client';

import { useQuery } from '@tanstack/react-query';
import { trainApi } from '@/lib/api';
import { mockSearchResults, mockStations } from '@/lib/mockData';
import type { SearchParams, Station } from '@/types';

// ============================================
// Query Keys
// ============================================

export const trainKeys = {
  all: ['trains'] as const,
  search: (params: SearchParams) => [...trainKeys.all, 'search', params] as const,
  stations: (query: string) => [...trainKeys.all, 'stations', query] as const,
  liveStatus: (trainNumber: string) => [...trainKeys.all, 'live', trainNumber] as const,
  details: (trainId: string) => [...trainKeys.all, 'details', trainId] as const,
  schedule: (trainNumber: string) => [...trainKeys.all, 'schedule', trainNumber] as const,
};

// ============================================
// useSearchTrains - Search trains by route & date
// Falls back to mock data when API is unavailable
// ============================================

export function useSearchTrains(params: SearchParams | null) {
  return useQuery({
    queryKey: params ? trainKeys.search(params) : ['trains', 'search', 'disabled'],
    queryFn: async () => {
      if (!params) throw new Error('Search params required');
      try {
        return await trainApi.search(params);
      } catch {
        // Fallback to mock data when backend is unavailable
        return mockSearchResults(params.fromStation, params.toStation, params.date);
      }
    },
    enabled: !!params && !!params.fromStation && !!params.toStation && !!params.date,
    staleTime: 2 * 60 * 1000,
  });
}

// ============================================
// useStationSuggest - Autocomplete station names
// Falls back to filtering mockStations when API fails
// ============================================

export function useStationSuggest(query: string) {
  const trimmed = query.trim();

  return useQuery({
    queryKey: trainKeys.stations(trimmed),
    queryFn: async (): Promise<Station[]> => {
      try {
        return await trainApi.getStations(trimmed);
      } catch {
        // Fallback to filtering mock stations
        const q = trimmed.toLowerCase();
        return mockStations.filter(
          (s) =>
            s.name.toLowerCase().includes(q) ||
            s.code.toLowerCase().includes(q) ||
            s.city.toLowerCase().includes(q)
        );
      }
    },
    enabled: trimmed.length >= 2,
    staleTime: 10 * 60 * 1000,
    placeholderData: (previousData) => previousData,
  });
}

// ============================================
// useLiveStatus - Real-time train tracking
// ============================================

export function useLiveStatus(trainNumber: string) {
  return useQuery({
    queryKey: trainKeys.liveStatus(trainNumber),
    queryFn: () => trainApi.getLiveStatus(trainNumber),
    enabled: !!trainNumber,
    refetchInterval: 30_000,
    staleTime: 15_000,
  });
}

// ============================================
// useTrainDetails - Single train details
// ============================================

export function useTrainDetails(trainId: string) {
  return useQuery({
    queryKey: trainKeys.details(trainId),
    queryFn: () => trainApi.getTrainDetails(trainId),
    enabled: !!trainId,
    staleTime: 5 * 60 * 1000,
  });
}

// ============================================
// useTrainSchedule - Train route schedule
// ============================================

export function useTrainSchedule(trainNumber: string) {
  return useQuery({
    queryKey: trainKeys.schedule(trainNumber),
    queryFn: () => trainApi.getSchedule(trainNumber),
    enabled: !!trainNumber,
    staleTime: 10 * 60 * 1000,
  });
}
