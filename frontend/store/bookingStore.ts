'use client';

import { create } from 'zustand';

interface PassengerData {
  id: string;
  name: string;
  age: number;
  gender: 'MALE' | 'FEMALE' | 'OTHER';
  berthPreference: string;
  profileId?: string;
}

interface SelectedSeat {
  seatId: string;
  coachNumber: string;
  seatNumber: number;
  seatType: string;
  passengerId: string;
}

interface FareBreakdown {
  baseFare: number;
  reservationCharge: number;
  gst: number;
  convenienceFee: number;
  insuranceAmount: number;
  discount: number;
  totalFare: number;
}

interface TrainInfo {
  id: string;
  number: string;
  name: string;
  type: string;
  fromStation: string;
  toStation: string;
  departureTime: string;
  arrivalTime: string;
  duration: string;
  distance: number;
}

interface BookingState {
  currentStep: number;
  selectedTrain: TrainInfo | null;
  passengers: PassengerData[];
  selectedSeats: SelectedSeat[];
  journeyDate: string;
  travelClass: string;
  quota: string;
  fareBreakdown: FareBreakdown | null;
  promoCode: string;
  promoDiscount: number;
  travelInsurance: boolean;
  mealPreference: string;
  bookingId: string | null;
  pnr: string | null;

  setStep: (step: number) => void;
  nextStep: () => void;
  prevStep: () => void;
  setSelectedTrain: (train: TrainInfo) => void;
  addPassenger: (passenger: PassengerData) => void;
  removePassenger: (id: string) => void;
  updatePassenger: (id: string, data: Partial<PassengerData>) => void;
  setPassengers: (passengers: PassengerData[]) => void;
  selectSeat: (seat: SelectedSeat) => void;
  deselectSeat: (seatId: string) => void;
  setSelectedSeats: (seats: SelectedSeat[]) => void;
  setJourneyDate: (date: string) => void;
  setTravelClass: (cls: string) => void;
  setQuota: (quota: string) => void;
  setFareBreakdown: (breakdown: FareBreakdown) => void;
  setPromoCode: (code: string) => void;
  setPromoDiscount: (discount: number) => void;
  setTravelInsurance: (enabled: boolean) => void;
  setMealPreference: (pref: string) => void;
  setBookingId: (id: string) => void;
  setPnr: (pnr: string) => void;
  reset: () => void;
}

const initialState = {
  currentStep: 1,
  selectedTrain: null,
  passengers: [],
  selectedSeats: [],
  journeyDate: '',
  travelClass: 'THIRD_AC',
  quota: 'GENERAL',
  fareBreakdown: null,
  promoCode: '',
  promoDiscount: 0,
  travelInsurance: false,
  mealPreference: '',
  bookingId: null,
  pnr: null,
};

export const useBookingStore = create<BookingState>((set) => ({
  ...initialState,

  setStep: (step) => set({ currentStep: step }),
  nextStep: () => set((s) => ({ currentStep: Math.min(4, s.currentStep + 1) })),
  prevStep: () => set((s) => ({ currentStep: Math.max(1, s.currentStep - 1) })),

  setSelectedTrain: (train) => set({ selectedTrain: train }),

  addPassenger: (passenger) =>
    set((s) => ({
      passengers: s.passengers.length < 6 ? [...s.passengers, passenger] : s.passengers,
    })),

  removePassenger: (id) =>
    set((s) => ({
      passengers: s.passengers.filter((p) => p.id !== id),
      selectedSeats: s.selectedSeats.filter((seat) => seat.passengerId !== id),
    })),

  updatePassenger: (id, data) =>
    set((s) => ({
      passengers: s.passengers.map((p) => (p.id === id ? { ...p, ...data } : p)),
    })),

  setPassengers: (passengers) => set({ passengers }),

  selectSeat: (seat) =>
    set((s) => {
      const existing = s.selectedSeats.find((ss) => ss.seatId === seat.seatId);
      if (existing) return s;
      return { selectedSeats: [...s.selectedSeats, seat] };
    }),

  deselectSeat: (seatId) =>
    set((s) => ({
      selectedSeats: s.selectedSeats.filter((ss) => ss.seatId !== seatId),
    })),

  setSelectedSeats: (seats) => set({ selectedSeats: seats }),
  setJourneyDate: (date) => set({ journeyDate: date }),
  setTravelClass: (cls) => set({ travelClass: cls }),
  setQuota: (quota) => set({ quota }),
  setFareBreakdown: (breakdown) => set({ fareBreakdown: breakdown }),
  setPromoCode: (code) => set({ promoCode: code }),
  setPromoDiscount: (discount) => set({ promoDiscount: discount }),
  setTravelInsurance: (enabled) => set({ travelInsurance: enabled }),
  setMealPreference: (pref) => set({ mealPreference: pref }),
  setBookingId: (id) => set({ bookingId: id }),
  setPnr: (pnr) => set({ pnr }),
  reset: () => set(initialState),
}));
