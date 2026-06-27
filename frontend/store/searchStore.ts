'use client';

import { create } from 'zustand';

interface Station {
  code: string;
  name: string;
  city: string;
}

interface RecentSearch {
  from: string;
  to: string;
  fromName: string;
  toName: string;
  date: string;
}

interface SearchState {
  fromStation: string;
  toStation: string;
  fromStationData: Station | null;
  toStationData: Station | null;
  date: string;
  travelClass: string;
  passengerCount: number;
  quota: string;
  recentSearches: RecentSearch[];

  setFrom: (code: string) => void;
  setTo: (code: string) => void;
  setFromStationData: (station: Station | null) => void;
  setToStationData: (station: Station | null) => void;
  setDate: (date: string) => void;
  setTravelClass: (cls: string) => void;
  setPassengerCount: (count: number) => void;
  setQuota: (quota: string) => void;
  swapStations: () => void;
  addRecentSearch: (search: RecentSearch) => void;
  reset: () => void;
}

const today = new Date().toISOString().split('T')[0];

export const useSearchStore = create<SearchState>((set) => ({
  fromStation: '',
  toStation: '',
  fromStationData: null,
  toStationData: null,
  date: today,
  travelClass: 'THIRD_AC',
  passengerCount: 1,
  quota: 'GENERAL',
  recentSearches: [],

  setFrom: (code) => set({ fromStation: code }),
  setTo: (code) => set({ toStation: code }),
  setFromStationData: (station) => set({ fromStationData: station }),
  setToStationData: (station) => set({ toStationData: station }),
  setDate: (date) => set({ date }),
  setTravelClass: (cls) => set({ travelClass: cls }),
  setPassengerCount: (count) => set({ passengerCount: Math.min(6, Math.max(1, count)) }),
  setQuota: (quota) => set({ quota }),

  swapStations: () =>
    set((state) => ({
      fromStation: state.toStation,
      toStation: state.fromStation,
      fromStationData: state.toStationData,
      toStationData: state.fromStationData,
    })),

  addRecentSearch: (search) =>
    set((state) => {
      const filtered = state.recentSearches.filter(
        (s) => !(s.from === search.from && s.to === search.to)
      );
      return {
        recentSearches: [search, ...filtered].slice(0, 5),
      };
    }),

  reset: () =>
    set({
      fromStation: '',
      toStation: '',
      fromStationData: null,
      toStationData: null,
      date: today,
      travelClass: 'THIRD_AC',
      passengerCount: 1,
      quota: 'GENERAL',
    }),
}));
