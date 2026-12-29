import { Router } from 'express';
import * as c from '../controllers/bookingController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { bookingBody, bookingDecisionBody, bookingQuery, idParam } from '../validators/schemas.js';

const router = Router();
router.use(requireAuth);
router.post('/', requireRole('tenant'), validate({ body: bookingBody }), c.createBooking);
router.get('/my', validate({ query: bookingQuery }), c.myBookings);
router.patch('/:id/approve', requireRole('landlord'), validate({ params: idParam }), c.approveBooking);
router.patch('/:id/reject', requireRole('landlord'), validate({ params: idParam, body: bookingDecisionBody }), c.rejectBooking);
router.patch('/:id/confirm', requireRole('tenant'), validate({ params: idParam }), c.confirmBooking);
router.patch('/:id/cancel', validate({ params: idParam }), c.cancelBooking);
router.patch('/:id/complete', validate({ params: idParam }), c.completeBooking);
export default router;
