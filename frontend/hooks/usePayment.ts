'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { paymentApi } from '@/lib/api';
import { bookingKeys } from '@/hooks/useBooking';

// ============================================
// Query Keys
// ============================================

export const paymentKeys = {
  all: ['payments'] as const,
  status: (paymentId: string) => [...paymentKeys.all, 'status', paymentId] as const,
};

// ============================================
// useCreateOrder - Create payment order
// ============================================

export function useCreateOrder() {
  return useMutation({
    mutationFn: ({ bookingId, method }: { bookingId: string; method: string }) =>
      paymentApi.createOrder(bookingId, method),
  });
}

// ============================================
// useVerifyPayment - Verify payment signature
// ============================================

export function useVerifyPayment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ paymentId, signature }: { paymentId: string; signature: string }) =>
      paymentApi.verify(paymentId, signature),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: bookingKeys.all });
      queryClient.invalidateQueries({ queryKey: paymentKeys.all });
    },
  });
}
