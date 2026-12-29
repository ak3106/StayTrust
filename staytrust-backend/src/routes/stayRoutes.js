import { Router } from 'express';
import * as c from '../controllers/stayController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { idParam, createStayBody, stayQuery } from '../validators/schemas.js';

const router = Router();
router.use(requireAuth);

router.post('/', requireRole('tenant'), validate({ body: createStayBody }), c.createStay);
router.get('/my', validate({ query: stayQuery }), c.myStays);
router.patch('/:id/accept', requireRole('landlord'), validate({ params: idParam }), c.accept);
router.patch('/:id/cancel', validate({ params: idParam }), c.cancel);
router.patch('/:id/move-out', validate({ params: idParam }), c.moveOutStay);

export default router;
