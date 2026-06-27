import { PrismaClient, NotificationType } from '@prisma/client';
import { redisGet, redisSet, redisDel } from '../utils/redis';
import { AppError } from '../middleware/errorHandler';

const prisma = new PrismaClient();

// ── Types ───────────────────────────────────────

export interface NotificationData {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  isRead: boolean;
  metadata: Record<string, unknown> | null;
  createdAt: string;
}

export interface NotificationListResult {
  notifications: NotificationData[];
  total: number;
  unreadCount: number;
}

// ── Service ─────────────────────────────────────

export class NotificationService {
  /**
   * Create a new notification for a user
   */
  async createNotification(
    userId: string,
    type: NotificationType,
    title: string,
    message: string,
    metadata?: Record<string, unknown>
  ): Promise<NotificationData> {
    const notification = await prisma.notification.create({
      data: {
        userId,
        type,
        title,
        message,
        metadata: metadata ?? null,
      },
    });

    // Invalidate unread count cache
    await redisDel(`notifications:unread:${userId}`);

    return {
      id: notification.id,
      type: notification.type,
      title: notification.title,
      message: notification.message,
      isRead: notification.isRead,
      metadata: notification.metadata as Record<string, unknown> | null,
      createdAt: notification.createdAt.toISOString(),
    };
  }

  /**
   * Get notifications for a user, optionally filtering to unread only
   */
  async getNotifications(
    userId: string,
    unreadOnly: boolean = false,
    page: number = 1,
    limit: number = 20
  ): Promise<NotificationListResult> {
    const where = {
      userId,
      ...(unreadOnly ? { isRead: false } : {}),
    };

    const [notifications, total, unreadCount] = await Promise.all([
      prisma.notification.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.notification.count({ where }),
      prisma.notification.count({
        where: { userId, isRead: false },
      }),
    ]);

    return {
      notifications: notifications.map((n) => ({
        id: n.id,
        type: n.type,
        title: n.title,
        message: n.message,
        isRead: n.isRead,
        metadata: n.metadata as Record<string, unknown> | null,
        createdAt: n.createdAt.toISOString(),
      })),
      total,
      unreadCount,
    };
  }

  /**
   * Mark a single notification as read
   */
  async markAsRead(notificationId: string, userId: string): Promise<NotificationData> {
    const notification = await prisma.notification.findUnique({
      where: { id: notificationId },
    });

    if (!notification) {
      throw new AppError(404, 'Notification not found');
    }

    if (notification.userId !== userId) {
      throw new AppError(403, 'You are not authorized to access this notification');
    }

    const updated = await prisma.notification.update({
      where: { id: notificationId },
      data: { isRead: true },
    });

    // Invalidate unread count cache
    await redisDel(`notifications:unread:${userId}`);

    return {
      id: updated.id,
      type: updated.type,
      title: updated.title,
      message: updated.message,
      isRead: updated.isRead,
      metadata: updated.metadata as Record<string, unknown> | null,
      createdAt: updated.createdAt.toISOString(),
    };
  }

  /**
   * Mark all notifications as read for a user
   */
  async markAllAsRead(userId: string): Promise<{ count: number }> {
    const result = await prisma.notification.updateMany({
      where: { userId, isRead: false },
      data: { isRead: true },
    });

    // Invalidate unread count cache
    await redisDel(`notifications:unread:${userId}`);

    return { count: result.count };
  }

  /**
   * Get unread notification count for a user.
   * Cached in Redis for 30 seconds.
   */
  async getUnreadCount(userId: string): Promise<number> {
    const cacheKey = `notifications:unread:${userId}`;
    const cached = await redisGet(cacheKey);
    if (cached) {
      return parseInt(cached, 10);
    }

    const count = await prisma.notification.count({
      where: { userId, isRead: false },
    });

    // Cache for 30 seconds
    await redisSet(cacheKey, String(count), 30);

    return count;
  }
}

export const notificationService = new NotificationService();
