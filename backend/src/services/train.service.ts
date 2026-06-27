import { CoachType, Quota } from '@prisma/client';
import { trainRepository, TrainSearchResult, SeatAvailability, TrainScheduleWithStation } from '../repositories/train.repository';
import { redisGet, redisSet, redisDel } from '../utils/redis';
import { AppError } from '../middleware/errorHandler';

// ── Types ───────────────────────────────────────

export interface TrainSearchParams {
  fromStationId: string;
  toStationId: string;
  date: string; // ISO date string YYYY-MM-DD
  classType?: CoachType;
  quota?: Quota;
}

export interface TrainSearchResultWithFare extends TrainSearchResult {
  fares: FareBreakdown[];
}

export interface FareBreakdown {
  classType: CoachType;
  baseFare: number;
  reservationCharge: number;
  superFastCharge: number;
  gst: number;
  totalFare: number;
  availabilityStatus: 'AVAILABLE' | 'WAITLIST' | 'RAC' | 'NOT_AVAILABLE';
  availableSeats: number;
}

interface LiveStatusStop {
  stationName: string;
  stationCode: string;
  scheduledArrival: string | null;
  scheduledDeparture: string | null;
  expectedArrival: string | null;
  expectedDeparture: string | null;
  status: 'ARRIVED' | 'DEPARTED' | 'UPCOMING' | 'CURRENT';
  delay: number; // minutes
  platformNumber: string | null;
  distance: number;
  dayOffset: number;
}

export interface LiveStatusResponse {
  trainNumber: string;
  trainName: string;
  currentStation: string;
  lastUpdated: string;
  delay: number;
  stops: LiveStatusStop[];
}

// ── Fare calculation constants (₹) ─────────────

const BASE_FARE_PER_KM: Record<CoachType, number> = {
  SL: 0.60,
  THIRD_AC: 1.40,
  SECOND_AC: 2.10,
  FIRST_AC: 3.50,
  CC: 1.60,
  EC: 3.20,
  SECOND_SITTING: 0.30,
};

const RESERVATION_CHARGE: Record<CoachType, number> = {
  SL: 40,
  THIRD_AC: 50,
  SECOND_AC: 50,
  FIRST_AC: 60,
  CC: 50,
  EC: 60,
  SECOND_SITTING: 15,
};

const SUPERFAST_CHARGE: Record<CoachType, number> = {
  SL: 30,
  THIRD_AC: 45,
  SECOND_AC: 45,
  FIRST_AC: 75,
  CC: 45,
  EC: 75,
  SECOND_SITTING: 15,
};

const GST_RATE = 0.05; // 5%

// ── Service ─────────────────────────────────────

export class TrainService {
  /**
   * Search trains between two stations on a given date
   * Results cached in Redis for 5 minutes
   */
  async searchTrains(params: TrainSearchParams): Promise<TrainSearchResultWithFare[]> {
    const { fromStationId, toStationId, date, classType, quota } = params;

    // Build cache key
    const cacheKey = `trains:search:${fromStationId}:${toStationId}:${date}:${classType ?? 'all'}:${quota ?? 'GENERAL'}`;

    // Check Redis cache
    const cached = await redisGet(cacheKey);
    if (cached) {
      return JSON.parse(cached) as TrainSearchResultWithFare[];
    }

    const journeyDate = new Date(date);

    if (isNaN(journeyDate.getTime())) {
      throw new AppError(400, 'Invalid date format. Use YYYY-MM-DD');
    }

    // Search trains in repository
    const results = await trainRepository.searchTrains(
      fromStationId,
      toStationId,
      journeyDate,
      classType,
      quota
    );

    if (results.length === 0) {
      // Cache empty results for shorter duration (1 min)
      await redisSet(cacheKey, JSON.stringify([]), 60);
      return [];
    }

    // Calculate fares for each train
    const resultsWithFares: TrainSearchResultWithFare[] = results.map((result) => {
      const fares = this.calculateFaresForTrain(result);
      return { ...result, fares };
    });

    // Cache for 5 minutes
    await redisSet(cacheKey, JSON.stringify(resultsWithFares), 300);

    return resultsWithFares;
  }

  /**
   * Get live status for a train (simulated from schedule data)
   */
  async getLiveStatus(trainNumber: string): Promise<LiveStatusResponse> {
    const cacheKey = `trains:live:${trainNumber}`;

    const cached = await redisGet(cacheKey);
    if (cached) {
      return JSON.parse(cached) as LiveStatusResponse;
    }

    const train = await trainRepository.findTrainByNumber(trainNumber);
    if (!train) {
      throw new AppError(404, `Train ${trainNumber} not found`);
    }

    const now = new Date();
    const currentHour = now.getHours();
    const currentMinute = now.getMinutes();
    const currentTimeMinutes = currentHour * 60 + currentMinute;

    // Simulate delay (0-30 min random based on train number for consistency)
    const delayMinutes = hashStringToRange(trainNumber, 0, 30);

    const stops: LiveStatusStop[] = train.schedules.map((schedule) => {
      const arrTime = schedule.arrivalTime ? parseTimeToMinutes(schedule.arrivalTime) : null;
      const depTime = schedule.departureTime ? parseTimeToMinutes(schedule.departureTime) : null;
      const adjustedTime = (schedule.dayOffset ?? 0) * 24 * 60;

      let status: LiveStatusStop['status'] = 'UPCOMING';

      if (arrTime !== null) {
        const absoluteArrival = arrTime + adjustedTime;
        if (currentTimeMinutes > absoluteArrival + (schedule.haltMinutes ?? 2)) {
          status = 'DEPARTED';
        } else if (currentTimeMinutes >= absoluteArrival) {
          status = 'CURRENT';
        }
      }
      if (depTime !== null && arrTime === null) {
        // Origin station
        const absoluteDeparture = depTime + adjustedTime;
        if (currentTimeMinutes >= absoluteDeparture) {
          status = 'DEPARTED';
        } else {
          status = 'UPCOMING';
        }
      }

      const addDelay = (time: string | null): string | null => {
        if (!time) return null;
        const mins = parseTimeToMinutes(time) + delayMinutes;
        const h = Math.floor(mins / 60) % 24;
        const m = mins % 60;
        return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
      };

      return {
        stationName: schedule.station.name,
        stationCode: schedule.station.code,
        scheduledArrival: schedule.arrivalTime,
        scheduledDeparture: schedule.departureTime,
        expectedArrival: addDelay(schedule.arrivalTime),
        expectedDeparture: addDelay(schedule.departureTime),
        status,
        delay: delayMinutes,
        platformNumber: schedule.platformNumber,
        distance: schedule.distance,
        dayOffset: schedule.dayOffset,
      };
    });

    // Determine current station
    const currentStop = stops.find((s) => s.status === 'CURRENT');
    const lastDeparted = [...stops].reverse().find((s) => s.status === 'DEPARTED');

    const response: LiveStatusResponse = {
      trainNumber: train.number,
      trainName: train.name,
      currentStation: currentStop?.stationName ?? lastDeparted?.stationName ?? stops[0]?.stationName ?? 'Unknown',
      lastUpdated: now.toISOString(),
      delay: delayMinutes,
      stops,
    };

    // Cache live status for 2 minutes
    await redisSet(cacheKey, JSON.stringify(response), 120);

    return response;
  }

  /**
   * Get train schedule
   */
  async getTrainSchedule(trainNumber: string): Promise<TrainScheduleWithStation[]> {
    const train = await trainRepository.findTrainByNumber(trainNumber);
    if (!train) {
      throw new AppError(404, `Train ${trainNumber} not found`);
    }
    return train.schedules;
  }

  /**
   * Get availability for a specific train
   */
  async getAvailability(trainId: string, date: string, classType?: CoachType): Promise<SeatAvailability[]> {
    const journeyDate = new Date(date);
    if (isNaN(journeyDate.getTime())) {
      throw new AppError(400, 'Invalid date format');
    }

    const cacheKey = `trains:avail:${trainId}:${date}:${classType ?? 'all'}`;
    const cached = await redisGet(cacheKey);
    if (cached) {
      return JSON.parse(cached) as SeatAvailability[];
    }

    const availability = await trainRepository.getAvailability(trainId, journeyDate, classType);

    // Cache for 2 minutes (availability changes frequently)
    await redisSet(cacheKey, JSON.stringify(availability), 120);

    return availability;
  }

  /**
   * Calculate fare for a given distance and class
   */
  calculateFare(distanceKm: number, classType: CoachType, isSuperfast: boolean = false): FareBreakdown {
    const baseFare = Math.round(distanceKm * BASE_FARE_PER_KM[classType]);
    const reservationCharge = RESERVATION_CHARGE[classType];
    const superFastCharge = isSuperfast ? SUPERFAST_CHARGE[classType] : 0;
    const subtotal = baseFare + reservationCharge + superFastCharge;
    const gst = Math.round(subtotal * GST_RATE);
    const totalFare = subtotal + gst;

    return {
      classType,
      baseFare,
      reservationCharge,
      superFastCharge,
      gst,
      totalFare,
      availabilityStatus: 'AVAILABLE',
      availableSeats: 0,
    };
  }

  // ── Private helpers ─────────────────────────────

  private calculateFaresForTrain(result: TrainSearchResult): FareBreakdown[] {
    const isSuperfast = ['SUPERFAST', 'SHATABDI', 'RAJDHANI', 'VANDE_BHARAT', 'TEJAS'].includes(result.train.type);

    return result.coaches.map((coach) => {
      const fare = this.calculateFare(result.distanceKm, coach.type, isSuperfast);

      let availabilityStatus: FareBreakdown['availabilityStatus'];
      if (coach.availableSeats > 0) {
        availabilityStatus = 'AVAILABLE';
      } else if (coach.availableSeats === 0 && coach.totalSeats > 0) {
        availabilityStatus = 'WAITLIST';
      } else {
        availabilityStatus = 'NOT_AVAILABLE';
      }

      return {
        ...fare,
        availabilityStatus,
        availableSeats: coach.availableSeats,
      };
    });
  }
}

// ── Utility functions ───────────────────────────

function parseTimeToMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
}

function hashStringToRange(str: string, min: number, max: number): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 31 + str.charCodeAt(i)) | 0;
  }
  return min + Math.abs(hash) % (max - min + 1);
}

export const trainService = new TrainService();
