import axios, { AxiosError, InternalAxiosRequestConfig } from "axios";
import type {
  ApiResponse,
  AuthResponse,
  Booking,
  BookingFormData,
  DashboardData,
  LiveTrainStatus,
  LoginCredentials,
  Notification,
  OtpRequest,
  OtpVerification,
  PaginatedResponse,
  PassengerProfile,
  Payment,
  PromoCode,
  RegisterData,
  SearchParams,
  SearchResult,
  Station,
  Ticket,
  User,
  LoyaltyTransaction,
} from "@/types";

// ============================================
// Axios Instance
// ============================================

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api",
  timeout: 15000,
  headers: {
    "Content-Type": "application/json",
  },
});

// ============================================
// Request Interceptor - Attach Auth Token
// ============================================

api.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    if (typeof window !== "undefined") {
      const token = localStorage.getItem("railx_access_token");
      if (token && config.headers) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    return config;
  },
  (error: AxiosError) => Promise.reject(error)
);

// ============================================
// Response Interceptor - Handle Token Refresh
// ============================================

let isRefreshing = false;
let failedQueue: Array<{
  resolve: (token: string) => void;
  reject: (error: AxiosError) => void;
}> = [];

const processQueue = (error: AxiosError | null, token: string | null = null) => {
  failedQueue.forEach((promise) => {
    if (error) {
      promise.reject(error);
    } else if (token) {
      promise.resolve(token);
    }
  });
  failedQueue = [];
};

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };

    if (error.response?.status === 401 && !originalRequest._retry) {
      if (isRefreshing) {
        return new Promise<string>((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            if (originalRequest.headers) {
              originalRequest.headers.Authorization = `Bearer ${token}`;
            }
            return api(originalRequest);
          })
          .catch((err) => Promise.reject(err));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const refreshToken = localStorage.getItem("railx_refresh_token");
        if (!refreshToken) {
          throw new Error("No refresh token available");
        }

        const { data } = await axios.post<ApiResponse<AuthResponse>>(
          `${api.defaults.baseURL}/auth/refresh`,
          { refreshToken }
        );

        const newToken = data.data.accessToken;
        localStorage.setItem("railx_access_token", newToken);
        localStorage.setItem("railx_refresh_token", data.data.refreshToken);

        processQueue(null, newToken);

        if (originalRequest.headers) {
          originalRequest.headers.Authorization = `Bearer ${newToken}`;
        }
        return api(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError as AxiosError, null);
        localStorage.removeItem("railx_access_token");
        localStorage.removeItem("railx_refresh_token");
        if (typeof window !== "undefined") {
          window.location.href = "/login";
        }
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

// ============================================
// Auth API
// ============================================

export const authApi = {
  login: async (credentials: LoginCredentials): Promise<AuthResponse> => {
    const { data } = await api.post<ApiResponse<AuthResponse>>("/auth/login", credentials);
    localStorage.setItem("railx_access_token", data.data.accessToken);
    localStorage.setItem("railx_refresh_token", data.data.refreshToken);
    return data.data;
  },

  register: async (userData: RegisterData): Promise<AuthResponse> => {
    const { data } = await api.post<ApiResponse<AuthResponse>>("/auth/register", userData);
    localStorage.setItem("railx_access_token", data.data.accessToken);
    localStorage.setItem("railx_refresh_token", data.data.refreshToken);
    return data.data;
  },

  logout: async (): Promise<void> => {
    try {
      await api.post("/auth/logout");
    } finally {
      localStorage.removeItem("railx_access_token");
      localStorage.removeItem("railx_refresh_token");
    }
  },

  getMe: async (): Promise<User> => {
    const { data } = await api.get<ApiResponse<User>>("/auth/me");
    return data.data;
  },

  sendOtp: async (otpData: OtpRequest): Promise<{ message: string }> => {
    const { data } = await api.post<ApiResponse<{ message: string }>>("/auth/send-otp", otpData);
    return data.data;
  },

  verifyOtp: async (otpData: OtpVerification): Promise<AuthResponse> => {
    const { data } = await api.post<ApiResponse<AuthResponse>>("/auth/verify-otp", otpData);
    localStorage.setItem("railx_access_token", data.data.accessToken);
    localStorage.setItem("railx_refresh_token", data.data.refreshToken);
    return data.data;
  },

  refreshToken: async (refreshToken: string): Promise<AuthResponse> => {
    const { data } = await api.post<ApiResponse<AuthResponse>>("/auth/refresh", { refreshToken });
    return data.data;
  },
};

// ============================================
// User API
// ============================================

export const userApi = {
  getProfile: async (): Promise<User> => {
    const { data } = await api.get<ApiResponse<User>>("/users/profile");
    return data.data;
  },

  updateProfile: async (updates: Partial<User>): Promise<User> => {
    const { data } = await api.put<ApiResponse<User>>("/users/profile", updates);
    return data.data;
  },

  getDashboard: async (): Promise<DashboardData> => {
    const { data } = await api.get<ApiResponse<DashboardData>>("/users/dashboard");
    return data.data;
  },

  getRewards: async (): Promise<{ tier: string; points: number; transactions: LoyaltyTransaction[] }> => {
    const { data } = await api.get<ApiResponse<{ tier: string; points: number; transactions: LoyaltyTransaction[] }>>("/users/rewards");
    return data.data;
  },

  getPassengers: async (): Promise<PassengerProfile[]> => {
    const { data } = await api.get<ApiResponse<PassengerProfile[]>>("/users/passengers");
    return data.data;
  },

  addPassenger: async (passenger: Omit<PassengerProfile, "id" | "userId">): Promise<PassengerProfile> => {
    const { data } = await api.post<ApiResponse<PassengerProfile>>("/users/passengers", passenger);
    return data.data;
  },

  updatePassenger: async (id: string, passenger: Partial<PassengerProfile>): Promise<PassengerProfile> => {
    const { data } = await api.put<ApiResponse<PassengerProfile>>(`/users/passengers/${id}`, passenger);
    return data.data;
  },

  deletePassenger: async (id: string): Promise<void> => {
    await api.delete(`/users/passengers/${id}`);
  },
};

// ============================================
// Train API
// ============================================

export const trainApi = {
  search: async (params: SearchParams): Promise<SearchResult> => {
    const { data } = await api.get<ApiResponse<SearchResult>>("/trains/search", { params });
    return data.data;
  },

  getStations: async (query: string): Promise<Station[]> => {
    const { data } = await api.get<ApiResponse<Station[]>>("/stations/search", {
      params: { q: query },
    });
    return data.data;
  },

  getTrainDetails: async (trainId: string): Promise<import("@/types").Train> => {
    const { data } = await api.get<ApiResponse<import("@/types").Train>>(`/trains/${trainId}`);
    return data.data;
  },

  getLiveStatus: async (trainNumber: string): Promise<LiveTrainStatus> => {
    const { data } = await api.get<ApiResponse<LiveTrainStatus>>(`/trains/${trainNumber}/live-status`);
    return data.data;
  },

  getSchedule: async (trainNumber: string): Promise<import("@/types").TrainSchedule[]> => {
    const { data } = await api.get<ApiResponse<import("@/types").TrainSchedule[]>>(`/trains/${trainNumber}/schedule`);
    return data.data;
  },

  getAvailability: async (
    trainId: string,
    date: string,
    coachType: string
  ): Promise<import("@/types").ClassAvailability> => {
    const { data } = await api.get<ApiResponse<import("@/types").ClassAvailability>>(
      `/trains/${trainId}/availability`,
      { params: { date, coachType } }
    );
    return data.data;
  },
};

// ============================================
// Booking API
// ============================================

export const bookingApi = {
  initiate: async (bookingData: BookingFormData): Promise<Booking> => {
    const { data } = await api.post<ApiResponse<Booking>>("/bookings/initiate", bookingData);
    return data.data;
  },

  confirm: async (bookingId: string, paymentId: string): Promise<Booking> => {
    const { data } = await api.post<ApiResponse<Booking>>(`/bookings/${bookingId}/confirm`, {
      paymentId,
    });
    return data.data;
  },

  cancel: async (bookingId: string, reason?: string): Promise<Booking> => {
    const { data } = await api.post<ApiResponse<Booking>>(`/bookings/${bookingId}/cancel`, {
      reason,
    });
    return data.data;
  },

  getById: async (bookingId: string): Promise<Booking> => {
    const { data } = await api.get<ApiResponse<Booking>>(`/bookings/${bookingId}`);
    return data.data;
  },

  getUserBookings: async (
    status?: string,
    page: number = 1,
    limit: number = 10
  ): Promise<PaginatedResponse<Booking>> => {
    const { data } = await api.get<PaginatedResponse<Booking>>("/bookings", {
      params: { status, page, limit },
    });
    return data;
  },

  getTicket: async (bookingId: string): Promise<Ticket> => {
    const { data } = await api.get<ApiResponse<Ticket>>(`/bookings/${bookingId}/ticket`);
    return data.data;
  },

  applyPromo: async (bookingId: string, promoCode: string): Promise<PromoCode> => {
    const { data } = await api.post<ApiResponse<PromoCode>>(`/bookings/${bookingId}/apply-promo`, {
      code: promoCode,
    });
    return data.data;
  },
};

// ============================================
// Payment API
// ============================================

export const paymentApi = {
  createOrder: async (bookingId: string, method: string): Promise<Payment> => {
    const { data } = await api.post<ApiResponse<Payment>>("/payments/create-order", {
      bookingId,
      method,
    });
    return data.data;
  },

  verify: async (paymentId: string, signature: string): Promise<Payment> => {
    const { data } = await api.post<ApiResponse<Payment>>("/payments/verify", {
      paymentId,
      signature,
    });
    return data.data;
  },

  getStatus: async (paymentId: string): Promise<Payment> => {
    const { data } = await api.get<ApiResponse<Payment>>(`/payments/${paymentId}/status`);
    return data.data;
  },
};

// ============================================
// Notification API
// ============================================

export const notificationApi = {
  getAll: async (page: number = 1): Promise<PaginatedResponse<Notification>> => {
    const { data } = await api.get<PaginatedResponse<Notification>>("/notifications", {
      params: { page },
    });
    return data;
  },

  markAsRead: async (notificationId: string): Promise<void> => {
    await api.put(`/notifications/${notificationId}/read`);
  },

  markAllAsRead: async (): Promise<void> => {
    await api.put("/notifications/read-all");
  },

  getUnreadCount: async (): Promise<number> => {
    const { data } = await api.get<ApiResponse<{ count: number }>>("/notifications/unread-count");
    return data.data.count;
  },
};

export default api;
