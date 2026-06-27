import { Router } from 'express';
import { trainController } from '../controllers/train.controller';

const router = Router();

// ── Train Routes ────────────────────────────────

/**
 * GET /api/trains/search
 * Search trains between stations
 * Query params: from, to, date, class?, quota?
 */
router.get('/search', trainController.searchTrains);

/**
 * GET /api/trains/availability
 * Check seat availability for a train
 * Query params: trainId, date, class?
 */
router.get('/availability', trainController.getAvailability);

/**
 * GET /api/trains/:number/live-status
 * Get simulated live status for a train
 */
router.get('/:number/live-status', trainController.getLiveStatus);

/**
 * GET /api/trains/:number/schedule
 * Get full schedule for a train
 */
router.get('/:number/schedule', trainController.getSchedule);

// ── Station Routes (mounted under /api/stations) ──

const stationRouter = Router();

/**
 * GET /api/stations/suggest
 * Suggest stations based on search query
 * Query params: q
 */
stationRouter.get('/suggest', trainController.suggestStations);

export { stationRouter };
export default router;
