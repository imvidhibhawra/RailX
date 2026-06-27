import { PrismaClient, CoachType, Quota, Train, TrainSchedule, Station } from '@prisma/client';

const prisma = new PrismaClient();

// ── Result types ────────────────────────────────

export interface TrainSearchResult {
  train: {
    id: string;
    number: string;
    name: string;
    type: string;
    runsOnDays: string;
  };
  fromSchedule: {
    stationId: string;
    stationName: string;
    stationCode: string;
    departureTime: string;
    stopNumber: number;
    distance: number;
    dayOffset: number;
    platformNumber: string | null;
  };
  toSchedule: {
    stationId: string;
    stationName: string;
    stationCode: string;
    arrivalTime: string;
    stopNumber: number;
    distance: number;
    dayOffset: number;
    platformNumber: string | null;
  };
  distanceKm: number;
  durationMinutes: number;
  coaches: CoachAvailabilitySummary[];
}

export interface CoachAvailabilitySummary {
  type: CoachType;
  totalSeats: number;
  availableSeats: number;
}

export interface TrainScheduleWithStation {
  id: string;
  trainId: string;
  stationId: string;
  arrivalTime: string | null;
  departureTime: string | null;
  stopNumber: number;
  distance: number;
  dayOffset: number;
  platformNumber: string | null;
  haltMinutes: number;
  station: {
    id: string;
    name: string;
    code: string;
    city: string;
    state: string;
  };
}

export interface SeatAvailability {
  coachType: CoachType;
  totalSeats: number;
  bookedSeats: number;
  availableSeats: number;
  waitlistCount: number;
}

// ── Repository ──────────────────────────────────

export class TrainRepository {
  /**
   * Search trains between two stations on a given date.
   * Finds all active trains whose schedule includes both from/to stations in order.
   */
  async searchTrains(
    fromStationId: string,
    toStationId: string,
    date: Date,
    classType?: CoachType,
    quota?: Quota
  ): Promise<TrainSearchResult[]> {
    const dayOfWeek = date.getDay(); // 0=Sun, 1=Mon ... 6=Sat
    // Convert JS day (0=Sun) to bitmask index (0=Mon)
    const bitmaskIndex = dayOfWeek === 0 ? 6 : dayOfWeek - 1;

    // Step 1: Find trains that stop at BOTH stations
    const fromSchedules = await prisma.trainSchedule.findMany({
      where: { stationId: fromStationId },
      select: { trainId: true, stopNumber: true },
    });

    const toSchedules = await prisma.trainSchedule.findMany({
      where: { stationId: toStationId },
      select: { trainId: true, stopNumber: true },
    });

    const toScheduleMap = new Map<string, number>();
    for (const ts of toSchedules) {
      toScheduleMap.set(ts.trainId, ts.stopNumber);
    }

    // Filter: from station must come before to station
    const validTrainIds = fromSchedules
      .filter((fs) => {
        const toStop = toScheduleMap.get(fs.trainId);
        return toStop !== undefined && fs.stopNumber < toStop;
      })
      .map((fs) => fs.trainId);

    if (validTrainIds.length === 0) return [];

    // Step 2: Fetch full train data with schedules and coaches
    const trains = await prisma.train.findMany({
      where: {
        id: { in: validTrainIds },
        isActive: true,
      },
      include: {
        schedules: {
          include: {
            station: {
              select: { id: true, name: true, code: true, city: true, state: true },
            },
          },
          orderBy: { stopNumber: 'asc' },
        },
        coaches: {
          where: classType ? { type: classType } : undefined,
          include: {
            seats: {
              select: { id: true, isAvailable: true },
            },
          },
        },
      },
    });

    // Step 3: Build results, filtering by running day
    const results: TrainSearchResult[] = [];

    for (const train of trains) {
      // Check if train runs on the requested day
      if (train.runsOnDays[bitmaskIndex] !== '1') continue;

      const fromSch = train.schedules.find((s) => s.stationId === fromStationId);
      const toSch = train.schedules.find((s) => s.stationId === toStationId);

      if (!fromSch || !toSch || !fromSch.departureTime || !toSch.arrivalTime) continue;

      const distanceKm = toSch.distance - fromSch.distance;

      // Calculate duration in minutes
      const durationMinutes = calculateDuration(
        fromSch.departureTime,
        toSch.arrivalTime,
        fromSch.dayOffset,
        toSch.dayOffset
      );

      // Aggregate coach availability
      const coachMap = new Map<CoachType, { total: number; available: number }>();
      for (const coach of train.coaches) {
        const existing = coachMap.get(coach.type) ?? { total: 0, available: 0 };
        existing.total += coach.totalSeats;
        existing.available += coach.seats.filter((s) => s.isAvailable).length;
        coachMap.set(coach.type, existing);
      }

      const coaches: CoachAvailabilitySummary[] = [];
      for (const [type, data] of coachMap) {
        coaches.push({
          type,
          totalSeats: data.total,
          availableSeats: data.available,
        });
      }

      results.push({
        train: {
          id: train.id,
          number: train.number,
          name: train.name,
          type: train.type,
          runsOnDays: train.runsOnDays,
        },
        fromSchedule: {
          stationId: fromSch.stationId,
          stationName: fromSch.station.name,
          stationCode: fromSch.station.code,
          departureTime: fromSch.departureTime,
          stopNumber: fromSch.stopNumber,
          distance: fromSch.distance,
          dayOffset: fromSch.dayOffset,
          platformNumber: fromSch.platformNumber,
        },
        toSchedule: {
          stationId: toSch.stationId,
          stationName: toSch.station.name,
          stationCode: toSch.station.code,
          arrivalTime: toSch.arrivalTime,
          stopNumber: toSch.stopNumber,
          distance: toSch.distance,
          dayOffset: toSch.dayOffset,
          platformNumber: toSch.platformNumber,
        },
        distanceKm,
        durationMinutes,
        coaches,
      });
    }

    // Sort by departure time
    results.sort((a, b) => a.fromSchedule.departureTime.localeCompare(b.fromSchedule.departureTime));

    return results;
  }

  /**
   * Find a train by its number (e.g., "12301")
   */
  async findTrainByNumber(number: string): Promise<(Train & { schedules: TrainScheduleWithStation[] }) | null> {
    const train = await prisma.train.findUnique({
      where: { number },
      include: {
        schedules: {
          include: {
            station: {
              select: { id: true, name: true, code: true, city: true, state: true },
            },
          },
          orderBy: { stopNumber: 'asc' },
        },
      },
    });
    return train as (Train & { schedules: TrainScheduleWithStation[] }) | null;
  }

  /**
   * Get the full schedule (route) of a train
   */
  async getTrainSchedule(trainId: string): Promise<TrainScheduleWithStation[]> {
    const schedules = await prisma.trainSchedule.findMany({
      where: { trainId },
      include: {
        station: {
          select: { id: true, name: true, code: true, city: true, state: true },
        },
      },
      orderBy: { stopNumber: 'asc' },
    });
    return schedules as TrainScheduleWithStation[];
  }

  /**
   * Get seat availability for a specific train, date, and class
   */
  async getAvailability(trainId: string, date: Date, classType?: CoachType): Promise<SeatAvailability[]> {
    const coaches = await prisma.coach.findMany({
      where: {
        trainId,
        ...(classType ? { type: classType } : {}),
      },
      include: {
        seats: {
          select: { id: true, isAvailable: true },
        },
      },
    });

    // Count booked tickets for this train+date+class
    const bookedTickets = await prisma.ticket.findMany({
      where: {
        booking: {
          trainId,
          journeyDate: date,
          status: { in: ['CONFIRMED', 'RAC'] },
          ...(classType ? { class: classType } : {}),
        },
        status: { in: ['CONFIRMED', 'RAC'] },
      },
      include: {
        seat: {
          include: {
            coach: { select: { type: true } },
          },
        },
      },
    });

    const waitlistTickets = await prisma.ticket.count({
      where: {
        booking: {
          trainId,
          journeyDate: date,
          status: 'WAITLISTED',
          ...(classType ? { class: classType } : {}),
        },
        status: 'WAITLISTED',
      },
    });

    // Aggregate per coach type
    const availabilityMap = new Map<CoachType, SeatAvailability>();

    for (const coach of coaches) {
      const existing = availabilityMap.get(coach.type) ?? {
        coachType: coach.type,
        totalSeats: 0,
        bookedSeats: 0,
        availableSeats: 0,
        waitlistCount: 0,
      };
      existing.totalSeats += coach.totalSeats;
      existing.availableSeats += coach.seats.filter((s) => s.isAvailable).length;
      availabilityMap.set(coach.type, existing);
    }

    // Deduct booked tickets
    const bookedByType = new Map<CoachType, number>();
    for (const ticket of bookedTickets) {
      if (ticket.seat?.coach) {
        const coachType = ticket.seat.coach.type;
        bookedByType.set(coachType, (bookedByType.get(coachType) ?? 0) + 1);
      }
    }

    const results: SeatAvailability[] = [];
    for (const [type, avail] of availabilityMap) {
      const booked = bookedByType.get(type) ?? 0;
      results.push({
        ...avail,
        bookedSeats: booked,
        availableSeats: Math.max(0, avail.totalSeats - booked),
        waitlistCount: type === classType ? waitlistTickets : 0,
      });
    }

    return results;
  }

  /**
   * Search stations by name or code (fuzzy)
   */
  async searchStations(query: string, limit: number = 10): Promise<Station[]> {
    return prisma.station.findMany({
      where: {
        isActive: true,
        OR: [
          { name: { contains: query, mode: 'insensitive' } },
          { code: { contains: query, mode: 'insensitive' } },
          { city: { contains: query, mode: 'insensitive' } },
        ],
      },
      orderBy: { name: 'asc' },
      take: limit,
    });
  }
}

// ── Helpers ─────────────────────────────────────

function calculateDuration(
  departureTime: string,
  arrivalTime: string,
  departureDayOffset: number,
  arrivalDayOffset: number
): number {
  const [depH, depM] = departureTime.split(':').map(Number);
  const [arrH, arrM] = arrivalTime.split(':').map(Number);

  const depMinutes = departureDayOffset * 24 * 60 + depH * 60 + depM;
  const arrMinutes = arrivalDayOffset * 24 * 60 + arrH * 60 + arrM;

  return arrMinutes - depMinutes;
}

export const trainRepository = new TrainRepository();
