import { Router } from 'express';
import { getProfile } from '../controllers/userController.js';
import { validate } from '../middleware/validate.js';
import { idParam } from '../validators/schemas.js';

const router = Router();
router.get('/:id/profile', validate({ params: idParam }), getProfile);

export default router;
