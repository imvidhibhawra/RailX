import { Router } from 'express';
import { notificationController } from '../controllers/notification.controller';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();

// All notification routes require authentication
router.use(authenticate);

// ── Notification Routes ─────────────────────────

/**
 * GET /api/notifications/unread-count
 * Get the count of unread notifications
 * Note: Must be defined before /:id routes
 */
router.get('/unread-count', notificationController.getUnreadCount);

/**
 * GET /api/notifications
 * Get all notifications for the authenticated user
 * Query params: unreadOnly?, page?, limit?
 */
router.get('/', notificationController.getNotifications);

/**
 * PUT /api/notifications/read-all
 * Mark all notifications as read
 * Note: Must be defined before /:id routes
 */
router.put('/read-all', notificationController.markAllAsRead);

/**
 * PUT /api/notifications/:id/read
 * Mark a single notification as read
 */
router.put('/:id/read', notificationController.markAsRead);

export default router;
