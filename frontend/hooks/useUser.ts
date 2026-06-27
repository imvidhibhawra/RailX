'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { userApi, notificationApi } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';
import type { PassengerProfile, User } from '@/types';

// ============================================
// Query Keys
// ============================================

export const userKeys = {
  all: ['user'] as const,
  dashboard: () => [...userKeys.all, 'dashboard'] as const,
  profile: () => [...userKeys.all, 'profile'] as const,
  rewards: () => [...userKeys.all, 'rewards'] as const,
  passengers: () => [...userKeys.all, 'passengers'] as const,
  notifications: (page?: number) => [...userKeys.all, 'notifications', page] as const,
  unreadCount: () => [...userKeys.all, 'unread-count'] as const,
};

// ============================================
// useDashboard - User dashboard data
// ============================================

export function useDashboard() {
  return useQuery({
    queryKey: userKeys.dashboard(),
    queryFn: () => userApi.getDashboard(),
    staleTime: 2 * 60 * 1000,
  });
}

// ============================================
// useUpdateProfile - Update user profile
// ============================================

export function useUpdateProfile() {
  const queryClient = useQueryClient();
  const { updateUser } = useAuthStore();

  return useMutation({
    mutationFn: (updates: Partial<User>) => userApi.updateProfile(updates),
    onSuccess: (updatedUser) => {
      queryClient.setQueryData(userKeys.profile(), updatedUser);
      updateUser({
        name: updatedUser.name,
        email: updatedUser.email,
        phone: updatedUser.phone || null,
        avatarUrl: updatedUser.avatar || null,
      });
      queryClient.invalidateQueries({ queryKey: userKeys.dashboard() });
    },
  });
}

// ============================================
// useRewards - Loyalty rewards data
// ============================================

export function useRewards() {
  return useQuery({
    queryKey: userKeys.rewards(),
    queryFn: () => userApi.getRewards(),
    staleTime: 5 * 60 * 1000,
  });
}

// ============================================
// usePassengers - Saved passenger profiles
// ============================================

export function usePassengers() {
  return useQuery({
    queryKey: userKeys.passengers(),
    queryFn: () => userApi.getPassengers(),
    staleTime: 5 * 60 * 1000,
  });
}

// ============================================
// useAddPassenger - Add a new saved passenger
// ============================================

export function useAddPassenger() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (passenger: Omit<PassengerProfile, 'id' | 'userId'>) =>
      userApi.addPassenger(passenger),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: userKeys.passengers() });
    },
  });
}

// ============================================
// useUpdatePassenger - Update saved passenger
// ============================================

export function useUpdatePassenger() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<PassengerProfile> }) =>
      userApi.updatePassenger(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: userKeys.passengers() });
    },
  });
}

// ============================================
// useDeletePassenger - Delete saved passenger
// ============================================

export function useDeletePassenger() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => userApi.deletePassenger(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: userKeys.passengers() });
    },
  });
}

// ============================================
// useNotifications - Paginated notifications
// ============================================

export function useNotifications(page: number = 1) {
  return useQuery({
    queryKey: userKeys.notifications(page),
    queryFn: () => notificationApi.getAll(page),
    staleTime: 30_000,
  });
}

// ============================================
// useMarkAsRead - Mark notification as read
// ============================================

export function useMarkAsRead() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (notificationId: string) => notificationApi.markAsRead(notificationId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: userKeys.notifications() });
      queryClient.invalidateQueries({ queryKey: userKeys.unreadCount() });
    },
  });
}

// ============================================
// useMarkAllAsRead - Mark all notifications read
// ============================================

export function useMarkAllAsRead() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => notificationApi.markAllAsRead(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: userKeys.notifications() });
      queryClient.invalidateQueries({ queryKey: userKeys.unreadCount() });
    },
  });
}

// ============================================
// useUnreadCount - Notification badge count
// ============================================

export function useUnreadCount() {
  return useQuery({
    queryKey: userKeys.unreadCount(),
    queryFn: () => notificationApi.getUnreadCount(),
    staleTime: 30_000,
    refetchInterval: 60_000,
  });
}
