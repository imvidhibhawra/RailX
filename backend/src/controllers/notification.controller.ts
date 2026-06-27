import { Request, Response } from 'express';
import { z } from 'zod';
import { notificationService } from '../services/notification.service';
import { catchAsync, AppError } from '../middleware/errorHandler';

// ── Request type with authenticated user ────────

interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    role: string;
  };
}

// ── Zod Schemas ─────────────────────────────────

const getNotificationsQuerySchema = z.object({
  unreadOnly: z.coerce.boolean().default(false),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(50).default(20),
});

const notificationIdParamSchema = z.object({
  id: z.string().uuid('Invalid notification ID'),
});

// ── Controller ──────────────────────────────────

export class NotificationController {
  /**
   * GET /api/notifications
   * Get notifications for the authenticated user
   */
  getNotifications = catchAsync(async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    if (!req.user) {
      throw new AppError(401, 'Authentication required');
    }

    const query = getNotificationsQuerySchema.parse(req.query);

    const result = await notificationService.getNotifications(
      req.user.id,
      query.unreadOnly,
      query.page,
      query.limit
    );

    res.status(200).json({
      success: true,
      data: {
        notifications: result.notifications,
        total: result.total,
        unreadCount: result.unreadCount,
        pagination: {
          page: query.page,
          limit: query.limit,
          totalPages: Math.ceil(result.total / query.limit),
        },
      },
    });
  });

  /**
   * PUT /api/notifications/:id/read
   * Mark a single notification as read
   */
  markAsRead = catchAsync(async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    if (!req.user) {
      throw new AppError(401, 'Authentication required');
    }

    const params = notificationIdParamSchema.parse(req.params);

    const notification = await notificationService.markAsRead(params.id, req.user.id);

    res.status(200).json({
      success: true,
      message: 'Notification marked as read',
      data: notification,
    });
  });

  /**
   * PUT /api/notifications/read-all
   * Mark all notifications as read
   */
  markAllAsRead = catchAsync(async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    if (!req.user) {
      throw new AppError(401, 'Authentication required');
    }

    const result = await notificationService.markAllAsRead(req.user.id);

    res.status(200).json({
      success: true,
      message: `${result.count} notification(s) marked as read`,
      data: result,
    });
  });

  /**
   * GET /api/notifications/unread-count
   * Get unread notification count
   */
  getUnreadCount = catchAsync(async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    if (!req.user) {
      throw new AppError(401, 'Authentication required');
    }

    const count = await notificationService.getUnreadCount(req.user.id);

    res.status(200).json({
      success: true,
      data: {
        unreadCount: count,
      },
    });
  });
}

export const notificationController = new NotificationController();
