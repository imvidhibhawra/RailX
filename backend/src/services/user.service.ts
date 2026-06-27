import { PrismaClient, LoyaltyTier, LoyaltyTransactionType } from '@prisma/client';
import { bookingRepository } from '../repositories/booking.repository';
import { passengerRepository, CreatePassengerData, UpdatePassengerData } from '../repositories/passenger.repository';
import { redisGet, redisSet, redisDel } from '../utils/redis';
import { createAuditLog } from '../utils/auditLog';
import { AppError } from '../middleware/errorHandler';

const prisma = new PrismaClient();

// ── Types ───────────────────────────────────────

export interface DashboardData {
  user: {
    id: string;
    name: string;
    email: string;
    tier: LoyaltyTier;
    loyaltyPoints: number;
  };
  stats: {
    totalBookings: number;
    confirmedBookings: number;
    cancelledBookings: number;
    upcomingTrips: number;
    totalSpending: number;
  };
  upcomingBookings: UpcomingBookingSummary[];
  spendingChart: { month: string; amount: number }[];
  recentBookings: RecentBookingSummary[];
}

export interface UpcomingBookingSummary {
  id: string;
  pnr: string;
  trainNumber: string;
  trainName: string;
  fromStation: string;
  toStation: string;
  journeyDate: string;
  class: string;
  status: string;
  totalAmount: number;
}

export interface RecentBookingSummary {
  id: string;
  pnr: string;
  trainNumber: string;
  trainName: string;
  journeyDate: string;
  status: string;
  totalAmount: number;
  createdAt: string;
}

export interface RewardsData {
  loyaltyPoints: number;
  tier: LoyaltyTier;
  nextTier: LoyaltyTier | null;
  pointsToNextTier: number;
  transactions: LoyaltyTransactionSummary[];
  tierBenefits: string[];
}

export interface LoyaltyTransactionSummary {
  id: string;
  points: number;
  type: LoyaltyTransactionType;
  description: string;
  createdAt: string;
}

export interface UpdateProfileData {
  name?: string;
  phone?: string;
  avatarUrl?: string;
}

// ── Service ─────────────────────────────────────

export class UserService {
  /**
   * Get user dashboard with all stats.
   * Cached in Redis for 30 seconds.
   */
  async getDashboard(userId: string): Promise<DashboardData> {
    const cacheKey = `user:dashboard:${userId}`;
    const cached = await redisGet(cacheKey);
    if (cached) {
      return JSON.parse(cached) as DashboardData;
    }

    // Fetch user
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        tier: true,
        loyaltyPoints: true,
      },
    });

    if (!user) {
      throw new AppError(404, 'User not found');
    }

    // Fetch stats concurrently
    const [
      totalBookings,
      confirmedBookings,
      cancelledBookings,
      upcomingBookingsData,
      totalSpending,
      spendingChart,
      recentBookingsData,
    ] = await Promise.all([
      bookingRepository.countByUserId(userId),
      bookingRepository.countByUserId(userId, 'CONFIRMED'),
      bookingRepository.countByUserId(userId, 'CANCELLED'),
      bookingRepository.getUpcomingBookings(userId),
      bookingRepository.getTotalSpending(userId),
      bookingRepository.getMonthlySpending(userId, 6),
      bookingRepository.findByUserId(userId, 1, 5),
    ]);

    const upcomingBookings: UpcomingBookingSummary[] = upcomingBookingsData.map((b) => ({
      id: b.id,
      pnr: b.pnr,
      trainNumber: b.train.number,
      trainName: b.train.name,
      fromStation: b.fromStation,
      toStation: b.toStation,
      journeyDate: b.journeyDate.toISOString(),
      class: b.class,
      status: b.status,
      totalAmount: b.totalAmount,
    }));

    const recentBookings: RecentBookingSummary[] = recentBookingsData.bookings.map((b) => ({
      id: b.id,
      pnr: b.pnr,
      trainNumber: b.train.number,
      trainName: b.train.name,
      journeyDate: b.journeyDate.toISOString(),
      status: b.status,
      totalAmount: b.totalAmount,
      createdAt: b.createdAt.toISOString(),
    }));

    const dashboard: DashboardData = {
      user,
      stats: {
        totalBookings,
        confirmedBookings,
        cancelledBookings,
        upcomingTrips: upcomingBookings.length,
        totalSpending,
      },
      upcomingBookings,
      spendingChart,
      recentBookings,
    };

    // Cache for 30 seconds
    await redisSet(cacheKey, JSON.stringify(dashboard), 30);

    return dashboard;
  }

  /**
   * Update user profile
   */
  async updateProfile(userId: string, data: UpdateProfileData): Promise<{
    id: string;
    name: string;
    email: string;
    phone: string | null;
    avatarUrl: string | null;
    tier: LoyaltyTier;
    loyaltyPoints: number;
  }> {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new AppError(404, 'User not found');
    }

    // If phone is being updated, check uniqueness
    if (data.phone) {
      const existingPhone = await prisma.user.findUnique({
        where: { phone: data.phone },
      });
      if (existingPhone && existingPhone.id !== userId) {
        throw new AppError(409, 'Phone number is already in use');
      }
    }

    const updated = await prisma.user.update({
      where: { id: userId },
      data: {
        ...(data.name ? { name: data.name } : {}),
        ...(data.phone ? { phone: data.phone } : {}),
        ...(data.avatarUrl !== undefined ? { avatarUrl: data.avatarUrl } : {}),
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        avatarUrl: true,
        tier: true,
        loyaltyPoints: true,
      },
    });

    // Invalidate dashboard cache
    await redisDel(`user:dashboard:${userId}`);

    // Audit log
    await createAuditLog({
      userId,
      action: 'PROFILE_UPDATED',
      metadata: { updatedFields: Object.keys(data) },
    });

    return updated;
  }

  /**
   * Get user rewards and loyalty information
   */
  async getRewards(userId: string): Promise<RewardsData> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { loyaltyPoints: true, tier: true },
    });

    if (!user) {
      throw new AppError(404, 'User not found');
    }

    // Get loyalty transactions (last 50)
    const transactions = await prisma.loyaltyTransaction.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    // Determine next tier
    let nextTier: LoyaltyTier | null = null;
    let pointsToNextTier = 0;

    switch (user.tier) {
      case 'SILVER':
        nextTier = 'GOLD';
        pointsToNextTier = Math.max(0, 2000 - user.loyaltyPoints);
        break;
      case 'GOLD':
        nextTier = 'PLATINUM';
        pointsToNextTier = Math.max(0, 5000 - user.loyaltyPoints);
        break;
      case 'PLATINUM':
        nextTier = null;
        pointsToNextTier = 0;
        break;
    }

    // Tier benefits
    const tierBenefits = getTierBenefits(user.tier);

    return {
      loyaltyPoints: user.loyaltyPoints,
      tier: user.tier,
      nextTier,
      pointsToNextTier,
      transactions: transactions.map((t) => ({
        id: t.id,
        points: t.points,
        type: t.type,
        description: t.description,
        createdAt: t.createdAt.toISOString(),
      })),
      tierBenefits,
    };
  }

  /**
   * Add a new passenger profile
   */
  async addPassenger(userId: string, data: Omit<CreatePassengerData, 'userId'>) {
    // Max 10 passenger profiles per user
    const count = await passengerRepository.countByUserId(userId);
    if (count >= 10) {
      throw new AppError(400, 'Maximum 10 passenger profiles allowed per user');
    }

    const passenger = await passengerRepository.create({ ...data, userId });

    await createAuditLog({
      userId,
      action: 'PASSENGER_ADDED',
      metadata: { passengerId: passenger.id, name: passenger.name },
    });

    return passenger;
  }

  /**
   * Update a passenger profile
   */
  async updatePassenger(userId: string, passengerId: string, data: UpdatePassengerData) {
    const passenger = await passengerRepository.findById(passengerId);
    if (!passenger) {
      throw new AppError(404, 'Passenger profile not found');
    }
    if (passenger.userId !== userId) {
      throw new AppError(403, 'You are not authorized to modify this passenger profile');
    }

    const updated = await passengerRepository.update(passengerId, data);

    await createAuditLog({
      userId,
      action: 'PASSENGER_UPDATED',
      metadata: { passengerId, updatedFields: Object.keys(data) },
    });

    return updated;
  }

  /**
   * Delete a passenger profile
   */
  async deletePassenger(userId: string, passengerId: string) {
    const passenger = await passengerRepository.findById(passengerId);
    if (!passenger) {
      throw new AppError(404, 'Passenger profile not found');
    }
    if (passenger.userId !== userId) {
      throw new AppError(403, 'You are not authorized to delete this passenger profile');
    }

    await passengerRepository.delete(passengerId);

    await createAuditLog({
      userId,
      action: 'PASSENGER_DELETED',
      metadata: { passengerId, name: passenger.name },
    });

    return { message: 'Passenger profile deleted successfully' };
  }

  /**
   * Get all passenger profiles for a user
   */
  async getPassengers(userId: string) {
    return passengerRepository.findByUserId(userId);
  }
}

// ── Helper functions ────────────────────────────

function getTierBenefits(tier: LoyaltyTier): string[] {
  const benefits: Record<LoyaltyTier, string[]> = {
    SILVER: [
      'Earn 1 point per ₹10 spent',
      'Basic customer support',
      'Email notifications for deals',
    ],
    GOLD: [
      'Earn 1.5 points per ₹10 spent',
      'Priority customer support',
      'Exclusive deals and offers',
      'Free travel insurance on selected routes',
      '5% bonus on point redemptions',
    ],
    PLATINUM: [
      'Earn 2 points per ₹10 spent',
      'Dedicated relationship manager',
      'Airport lounge access',
      'Free travel insurance on all routes',
      '10% bonus on point redemptions',
      'Priority waitlist clearance',
      'Complimentary meal upgrades',
    ],
  };

  return benefits[tier];
}

export const userService = new UserService();
