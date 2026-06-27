'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { authApi } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';
import { useRouter } from 'next/navigation';
import type { LoginCredentials, RegisterData, OtpRequest, OtpVerification } from '@/types';

// ============================================
// Query Keys
// ============================================

export const authKeys = {
  all: ['auth'] as const,
  user: () => [...authKeys.all, 'user'] as const,
};

// ============================================
// useLogin - Authenticate user with email/password
// ============================================

export function useLogin() {
  const { login } = useAuthStore();
  const router = useRouter();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (credentials: LoginCredentials) => authApi.login(credentials),
    onSuccess: (data) => {
      login({
        id: data.user.id,
        name: data.user.name,
        email: data.user.email,
        phone: data.user.phone || null,
        role: data.user.role,
        avatarUrl: data.user.avatar || null,
        loyaltyPoints: data.user.loyaltyPoints,
        tier: data.user.loyaltyTier,
        twoFactorEnabled: false,
      });
      queryClient.setQueryData(authKeys.user(), data.user);
      router.push('/dashboard');
    },
  });
}

// ============================================
// useRegister - Register a new user account
// ============================================

export function useRegister() {
  const { login } = useAuthStore();
  const router = useRouter();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (userData: RegisterData) => authApi.register(userData),
    onSuccess: (data) => {
      login({
        id: data.user.id,
        name: data.user.name,
        email: data.user.email,
        phone: data.user.phone || null,
        role: data.user.role,
        avatarUrl: data.user.avatar || null,
        loyaltyPoints: data.user.loyaltyPoints,
        tier: data.user.loyaltyTier,
        twoFactorEnabled: false,
      });
      queryClient.setQueryData(authKeys.user(), data.user);
      router.push('/dashboard');
    },
  });
}

// ============================================
// useLogout - Clear auth state and redirect
// ============================================

export function useLogout() {
  const { logout } = useAuthStore();
  const router = useRouter();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => authApi.logout(),
    onSettled: () => {
      logout();
      queryClient.clear();
      router.push('/');
    },
  });
}

// ============================================
// useUser - Fetch and sync current user
// ============================================

export function useUser() {
  const { setUser, isAuthenticated } = useAuthStore();

  return useQuery({
    queryKey: authKeys.user(),
    queryFn: async () => {
      const user = await authApi.getMe();
      setUser({
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone || null,
        role: user.role,
        avatarUrl: user.avatar || null,
        loyaltyPoints: user.loyaltyPoints,
        tier: user.loyaltyTier,
        twoFactorEnabled: false,
      });
      return user;
    },
    enabled: isAuthenticated,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });
}

// ============================================
// useSendOTP - Request OTP to phone
// ============================================

export function useSendOTP() {
  return useMutation({
    mutationFn: (otpData: OtpRequest) => authApi.sendOtp(otpData),
  });
}

// ============================================
// useVerifyOTP - Verify OTP and authenticate
// ============================================

export function useVerifyOTP() {
  const { login } = useAuthStore();
  const router = useRouter();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (otpData: OtpVerification) => authApi.verifyOtp(otpData),
    onSuccess: (data) => {
      login({
        id: data.user.id,
        name: data.user.name,
        email: data.user.email,
        phone: data.user.phone || null,
        role: data.user.role,
        avatarUrl: data.user.avatar || null,
        loyaltyPoints: data.user.loyaltyPoints,
        tier: data.user.loyaltyTier,
        twoFactorEnabled: false,
      });
      queryClient.setQueryData(authKeys.user(), data.user);
      router.push('/dashboard');
    },
  });
}
