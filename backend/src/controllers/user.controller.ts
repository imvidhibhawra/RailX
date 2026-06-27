import { Request, Response } from 'express';
import { z } from 'zod';
import { Gender, BerthPreference } from '@prisma/client';
import { userService } from '../services/user.service';
import { catchAsync, AppError } from '../middleware/errorHandler';

// ── Request type with authenticated user ────────

interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    role: string;
  };
}

// ── Zod Schemas ─────────────────────────────────

const updateProfileSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(100).optional(),
  phone: z.string().regex(/^\+91[6-9]\d{9}$/, 'Invalid Indian phone number (format: +91XXXXXXXXXX)').optional(),
  avatarUrl: z.string().url('Invalid avatar URL').optional().nullable(),
});

const addPassengerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(100),
  age: z.number().int().min(1, 'Age must be at least 1').max(130, 'Invalid age'),
  gender: z.nativeEnum(Gender),
  berthPreference: z.nativeEnum(BerthPreference).default('NO_PREFERENCE'),
  aadhaarNumber: z.string().regex(/^\d{12}$/, 'Aadhaar number must be 12 digits').optional(),
  isDefault: z.boolean().default(false),
});

const updatePassengerSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  age: z.number().int().min(1).max(130).optional(),
  gender: z.nativeEnum(Gender).optional(),
  berthPreference: z.nativeEnum(BerthPreference).optional(),
  aadhaarNumber: z.string().regex(/^\d{12}$/, 'Aadhaar number must be 12 digits').optional(),
  isDefault: z.boolean().optional(),
});

const passengerIdParamSchema = z.object({
  id: z.string().uuid('Invalid passenger ID'),
});

// ── Controller ──────────────────────────────────

export class UserController {
  /**
   * GET /api/users/dashboard
   * Get user dashboard with stats
   */
  getDashboard = catchAsync(async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    if (!req.user) {
      throw new AppError(401, 'Authentication required');
    }

    const dashboard = await userService.getDashboard(req.user.id);

    res.status(200).json({
      success: true,
      data: dashboard,
    });
  });

  /**
   * PUT /api/users/profile
   * Update user profile
   */
  updateProfile = catchAsync(async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    if (!req.user) {
      throw new AppError(401, 'Authentication required');
    }

    const body = updateProfileSchema.parse(req.body);

    if (Object.keys(body).length === 0) {
      throw new AppError(400, 'No fields to update');
    }

    const updated = await userService.updateProfile(req.user.id, body);

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      data: updated,
    });
  });

  /**
   * GET /api/users/rewards
   * Get user loyalty rewards
   */
  getRewards = catchAsync(async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    if (!req.user) {
      throw new AppError(401, 'Authentication required');
    }

    const rewards = await userService.getRewards(req.user.id);

    res.status(200).json({
      success: true,
      data: rewards,
    });
  });

  /**
   * POST /api/users/passengers
   * Add a new passenger profile
   */
  addPassenger = catchAsync(async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    if (!req.user) {
      throw new AppError(401, 'Authentication required');
    }

    const body = addPassengerSchema.parse(req.body);

    const passenger = await userService.addPassenger(req.user.id, body);

    res.status(201).json({
      success: true,
      message: 'Passenger profile added successfully',
      data: passenger,
    });
  });

  /**
   * PUT /api/users/passengers/:id
   * Update a passenger profile
   */
  updatePassenger = catchAsync(async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    if (!req.user) {
      throw new AppError(401, 'Authentication required');
    }

    const params = passengerIdParamSchema.parse(req.params);
    const body = updatePassengerSchema.parse(req.body);

    if (Object.keys(body).length === 0) {
      throw new AppError(400, 'No fields to update');
    }

    const updated = await userService.updatePassenger(req.user.id, params.id, body);

    res.status(200).json({
      success: true,
      message: 'Passenger profile updated successfully',
      data: updated,
    });
  });

  /**
   * DELETE /api/users/passengers/:id
   * Delete a passenger profile
   */
  deletePassenger = catchAsync(async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    if (!req.user) {
      throw new AppError(401, 'Authentication required');
    }

    const params = passengerIdParamSchema.parse(req.params);

    const result = await userService.deletePassenger(req.user.id, params.id);

    res.status(200).json({
      success: true,
      message: result.message,
    });
  });

  /**
   * GET /api/users/passengers
   * Get all passenger profiles
   */
  getPassengers = catchAsync(async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    if (!req.user) {
      throw new AppError(401, 'Authentication required');
    }

    const passengers = await userService.getPassengers(req.user.id);

    res.status(200).json({
      success: true,
      data: {
        passengers,
        count: passengers.length,
      },
    });
  });
}

export const userController = new UserController();
