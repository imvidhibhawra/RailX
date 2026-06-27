'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { bookingApi } from '@/lib/api';
import type { BookingFormData, BookingStatus } from '@/types';

// ============================================
// Query Keys
// ============================================

export const bookingKeys = {
  all: ['bookings'] as const,
  single: (id: string) => [...bookingKeys.all, id] as const,
  list: (status?: string, page?: number) => [...bookingKeys.all, 'list', status, page] as const,
  ticket: (bookingId: string) => [...bookingKeys.all, 'ticket', bookingId] as const,
};

// ============================================
// useInitiateBooking - Start a new booking
// ============================================

export function useInitiateBooking() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: BookingFormData) => bookingApi.initiate(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: bookingKeys.all });
    },
  });
}

// ============================================
// useConfirmBooking - Confirm after payment
// ============================================

export function useConfirmBooking() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ bookingId, paymentId }: { bookingId: string; paymentId: string }) =>
      bookingApi.confirm(bookingId, paymentId),
    onSuccess: (data) => {
      queryClient.setQueryData(bookingKeys.single(data.id), data);
      queryClient.invalidateQueries({ queryKey: bookingKeys.all });
    },
  });
}

// ============================================
// useCancelBooking - Cancel an existing booking
// ============================================

export function useCancelBooking() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ bookingId, reason }: { bookingId: string; reason?: string }) =>
      bookingApi.cancel(bookingId, reason),
    onSuccess: (data) => {
      queryClient.setQueryData(bookingKeys.single(data.id), data);
      queryClient.invalidateQueries({ queryKey: bookingKeys.all });
    },
  });
}

// ============================================
// useBooking - Fetch single booking by ID
// ============================================

export function useBooking(id: string) {
  return useQuery({
    queryKey: bookingKeys.single(id),
    queryFn: () => bookingApi.getById(id),
    enabled: !!id,
    staleTime: 30_000,
  });
}

// ============================================
// useUserBookings - Paginated booking list
// ============================================

export function useUserBookings(status?: BookingStatus | string, page: number = 1) {
  return useQuery({
    queryKey: bookingKeys.list(status, page),
    queryFn: () => bookingApi.getUserBookings(status, page),
    placeholderData: (previousData) => previousData,
    staleTime: 60_000,
  });
}

// ============================================
// useBookingTicket - Fetch ticket for a booking
// ============================================

export function useBookingTicket(bookingId: string) {
  return useQuery({
    queryKey: bookingKeys.ticket(bookingId),
    queryFn: () => bookingApi.getTicket(bookingId),
    enabled: !!bookingId,
    staleTime: 5 * 60 * 1000,
  });
}

// ============================================
// useApplyPromo - Apply promo code to booking
// ============================================

export function useApplyPromo() {
  return useMutation({
    mutationFn: ({ bookingId, promoCode }: { bookingId: string; promoCode: string }) =>
      bookingApi.applyPromo(bookingId, promoCode),
  });
}
