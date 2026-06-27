import { Request, Response } from 'express';
import { z } from 'zod';
import { CoachType, Quota } from '@prisma/client';
import { trainService } from '../services/train.service';
import { stationService } from '../services/station.service';
import { catchAsync, AppError } from '../middleware/errorHandler';

// ── Zod Schemas ─────────────────────────────────

const searchTrainsSchema = z.object({
  from: z.string().uuid('Invalid from station ID'),
  to: z.string().uuid('Invalid to station ID'),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format'),
  class: z.nativeEnum(CoachType).optional(),
  quota: z.nativeEnum(Quota).optional(),
});

const stationSuggestSchema = z.object({
  q: z.string().min(1, 'Search query is required').max(50, 'Query too long'),
});

const liveStatusParamsSchema = z.object({
  number: z.string().min(1, 'Train number is required').max(10, 'Invalid train number'),
});

const availabilitySchema = z.object({
  trainId: z.string().uuid('Invalid train ID'),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format'),
  class: z.nativeEnum(CoachType).optional(),
});

// ── Controller ──────────────────────────────────

export class TrainController {
  /**
   * GET /api/trains/search
   * Search trains between two stations
   */
  searchTrains = catchAsync(async (req: Request, res: Response): Promise<void> => {
    const query = searchTrainsSchema.parse(req.query);

    if (query.from === query.to) {
      throw new AppError(400, 'From and To stations cannot be the same');
    }

    const results = await trainService.searchTrains({
      fromStationId: query.from,
      toStationId: query.to,
      date: query.date,
      classType: query.class,
      quota: query.quota,
    });

    res.status(200).json({
      success: true,
      message: results.length > 0
        ? `Found ${results.length} train(s)`
        : 'No trains found for the selected route and date',
      data: {
        trains: results,
        count: results.length,
        searchParams: {
          from: query.from,
          to: query.to,
          date: query.date,
          class: query.class ?? 'ALL',
          quota: query.quota ?? 'GENERAL',
        },
      },
    });
  });

  /**
   * GET /api/stations/suggest
   * Suggest stations based on search query
   */
  suggestStations = catchAsync(async (req: Request, res: Response): Promise<void> => {
    const query = stationSuggestSchema.parse(req.query);

    const suggestions = await stationService.suggestStations(query.q);

    res.status(200).json({
      success: true,
      data: {
        stations: suggestions,
        count: suggestions.length,
      },
    });
  });

  /**
   * GET /api/trains/:number/live-status
   * Get simulated live status for a train
   */
  getLiveStatus = catchAsync(async (req: Request, res: Response): Promise<void> => {
    const params = liveStatusParamsSchema.parse(req.params);

    const liveStatus = await trainService.getLiveStatus(params.number);

    res.status(200).json({
      success: true,
      data: liveStatus,
    });
  });

  /**
   * GET /api/trains/:number/schedule
   * Get full schedule for a train
   */
  getSchedule = catchAsync(async (req: Request, res: Response): Promise<void> => {
    const params = liveStatusParamsSchema.parse(req.params);

    const schedule = await trainService.getTrainSchedule(params.number);

    res.status(200).json({
      success: true,
      data: {
        stops: schedule,
        totalStops: schedule.length,
      },
    });
  });

  /**
   * GET /api/trains/availability
   * Check seat availability
   */
  getAvailability = catchAsync(async (req: Request, res: Response): Promise<void> => {
    const query = availabilitySchema.parse(req.query);

    const availability = await trainService.getAvailability(
      query.trainId,
      query.date,
      query.class
    );

    res.status(200).json({
      success: true,
      data: {
        availability,
        trainId: query.trainId,
        date: query.date,
      },
    });
  });
}

export const trainController = new TrainController();
