import { Router } from 'express';
import { userController } from '../controllers/user.controller';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();

// All user routes require authentication
router.use(authenticate);

// ── User Profile Routes ─────────────────────────

/**
 * GET /api/users/dashboard
 * Get user dashboard with stats, upcoming trips, and spending chart
 */
router.get('/dashboard', userController.getDashboard);

/**
 * PUT /api/users/profile
 * Update user profile (name, phone, avatarUrl)
 */
router.put('/profile', userController.updateProfile);

/**
 * GET /api/users/rewards
 * Get loyalty rewards info (tier, points, transaction history)
 */
router.get('/rewards', userController.getRewards);

// ── Passenger Profile Routes ────────────────────

/**
 * GET /api/users/passengers
 * Get all saved passenger profiles
 */
router.get('/passengers', userController.getPassengers);

/**
 * POST /api/users/passengers
 * Add a new passenger profile
 */
router.post('/passengers', userController.addPassenger);

/**
 * PUT /api/users/passengers/:id
 * Update a passenger profile
 */
router.put('/passengers/:id', userController.updatePassenger);

/**
 * DELETE /api/users/passengers/:id
 * Delete a passenger profile
 */
router.delete('/passengers/:id', userController.deletePassenger);

export default router;
