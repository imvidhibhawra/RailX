import { PrismaClient, Booking, BookingStatus, CoachType, Quota } from '@prisma/client';

const prisma = new PrismaClient();

// ── Types ───────────────────────────────────────

export interface CreateBookingData {
  pnr: string;
  userId: string;
  trainId: string;
  fromStation: string;
  toStation: string;
  journeyDate: Date;
  status: BookingStatus;
  totalAmount: number;
  class: CoachType;
  quota: Quota;
  travelInsurance: boolean;
  promoCode?: string;
  discountAmount?: number;
  remarks?: string;
  mealPreference?: string;
  tickets: CreateTicketData[];
}

export interface CreateTicketData {
  passengerId: string;
  seatId?: string;
  coachNumber?: string;
  seatNumber?: number;
  fare: number;
}

export interface PaginatedBookings {
  bookings: BookingWithRelations[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface BookingWithRelations {
  id: string;
  pnr: string;
  userId: string;
  trainId: string;
  fromStation: string;
  toStation: string;
  journeyDate: Date;
  status: BookingStatus;
  totalAmount: number;
  class: CoachType;
  quota: Quota;
  travelInsurance: boolean;
  promoCode: string | null;
  discountAmount: number;
  remarks: string | null;
  mealPreference: string | null;
  createdAt: Date;
  updatedAt: Date;
  train: {
    id: string;
    number: string;
    name: string;
    type: string;
  };
  tickets: TicketWithPassenger[];
  payments: PaymentInfo[];
}

export interface TicketWithPassenger {
  id: string;
  bookingId: string;
  passengerId: string;
  seatId: string | null;
  coachNumber: string | null;
  seatNumber: number | null;
  fare: number;
  status: string;
  passenger: {
    id: string;
    name: string;
    age: number;
    gender: string;
  };
  seat: {
    id: string;
    seatNumber: number;
    type: string;
    coach: {
      coachNumber: string;
      type: string;
    };
  } | null;
}

export interface PaymentInfo {
  id: string;
  amount: number;
  method: string | null;
  status: string;
  razorpayOrderId: string | null;
  razorpayPaymentId: string | null;
  refundAmount: number | null;
  createdAt: Date;
}

// ── Shared includes ─────────────────────────────

const bookingIncludes = {
  train: {
    select: {
      id: true,
      number: true,
      name: true,
      type: true,
    },
  },
  tickets: {
    include: {
      passenger: {
        select: {
          id: true,
          name: true,
          age: true,
          gender: true,
        },
      },
      seat: {
        select: {
          id: true,
          seatNumber: true,
          type: true,
          coach: {
            select: {
              coachNumber: true,
              type: true,
            },
          },
        },
      },
    },
  },
  payments: {
    select: {
      id: true,
      amount: true,
      method: true,
      status: true,
      razorpayOrderId: true,
      razorpayPaymentId: true,
      refundAmount: true,
      createdAt: true,
    },
  },
} as const;

// ── Repository ──────────────────────────────────

export class BookingRepository {
  /**
   * Create a new booking with associated tickets
   */
  async create(data: CreateBookingData): Promise<BookingWithRelations> {
    const { tickets, ...bookingData } = data;

    const booking = await prisma.booking.create({
      data: {
        ...bookingData,
        tickets: {
          create: tickets.map((t) => ({
            passengerId: t.passengerId,
            seatId: t.seatId ?? null,
            coachNumber: t.coachNumber ?? null,
            seatNumber: t.seatNumber ?? null,
            fare: t.fare,
            status: bookingData.status === 'CONFIRMED' ? 'CONFIRMED' : 'WAITLISTED',
          })),
        },
      },
      include: bookingIncludes,
    });

    return booking as unknown as BookingWithRelations;
  }

  /**
   * Find booking by ID with all relations
   */
  async findById(id: string): Promise<BookingWithRelations | null> {
    const booking = await prisma.booking.findUnique({
      where: { id },
      include: bookingIncludes,
    });
    return booking as unknown as BookingWithRelations | null;
  }

  /**
   * Find booking by PNR
   */
  async findByPNR(pnr: string): Promise<BookingWithRelations | null> {
    const booking = await prisma.booking.findUnique({
      where: { pnr },
      include: bookingIncludes,
    });
    return booking as unknown as BookingWithRelations | null;
  }

  /**
   * Find all bookings for a user with pagination and optional status filter
   */
  async findByUserId(
    userId: string,
    page: number = 1,
    limit: number = 10,
    status?: BookingStatus
  ): Promise<PaginatedBookings> {
    const where = {
      userId,
      ...(status ? { status } : {}),
    };

    const [bookings, total] = await Promise.all([
      prisma.booking.findMany({
        where,
        include: bookingIncludes,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.booking.count({ where }),
    ]);

    return {
      bookings: bookings as unknown as BookingWithRelations[],
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * Update booking status
   */
  async updateStatus(id: string, status: BookingStatus): Promise<Booking> {
    return prisma.booking.update({
      where: { id },
      data: { status },
    });
  }

  /**
   * Update booking with arbitrary data
   */
  async update(id: string, data: Partial<Pick<Booking, 'status' | 'totalAmount' | 'discountAmount' | 'promoCode' | 'remarks'>>): Promise<Booking> {
    return prisma.booking.update({
      where: { id },
      data,
    });
  }

  /**
   * Count bookings for a user with optional status filter
   */
  async countByUserId(userId: string, status?: BookingStatus): Promise<number> {
    return prisma.booking.count({
      where: {
        userId,
        ...(status ? { status } : {}),
      },
    });
  }

  /**
   * Get total spending by a user across confirmed/completed bookings
   */
  async getTotalSpending(userId: string): Promise<number> {
    const result = await prisma.booking.aggregate({
      where: {
        userId,
        status: { in: ['CONFIRMED', 'COMPLETED'] },
      },
      _sum: { totalAmount: true },
    });
    return result._sum.totalAmount ?? 0;
  }

  /**
   * Get monthly spending for the last N months
   */
  async getMonthlySpending(userId: string, months: number = 6): Promise<{ month: string; amount: number }[]> {
    const startDate = new Date();
    startDate.setMonth(startDate.getMonth() - months);

    const bookings = await prisma.booking.findMany({
      where: {
        userId,
        status: { in: ['CONFIRMED', 'COMPLETED'] },
        createdAt: { gte: startDate },
      },
      select: {
        totalAmount: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'asc' },
    });

    // Group by month
    const monthlyMap = new Map<string, number>();
    for (let i = 0; i < months; i++) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      monthlyMap.set(key, 0);
    }

    for (const b of bookings) {
      const key = `${b.createdAt.getFullYear()}-${String(b.createdAt.getMonth() + 1).padStart(2, '0')}`;
      monthlyMap.set(key, (monthlyMap.get(key) ?? 0) + b.totalAmount);
    }

    const result: { month: string; amount: number }[] = [];
    for (const [month, amount] of monthlyMap) {
      result.push({ month, amount });
    }
    result.sort((a, b) => a.month.localeCompare(b.month));

    return result;
  }

  /**
   * Get upcoming bookings for a user
   */
  async getUpcomingBookings(userId: string): Promise<BookingWithRelations[]> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const bookings = await prisma.booking.findMany({
      where: {
        userId,
        journeyDate: { gte: today },
        status: { in: ['CONFIRMED', 'WAITLISTED', 'RAC'] },
      },
      include: bookingIncludes,
      orderBy: { journeyDate: 'asc' },
      take: 5,
    });

    return bookings as unknown as BookingWithRelations[];
  }
}

export const bookingRepository = new BookingRepository();
