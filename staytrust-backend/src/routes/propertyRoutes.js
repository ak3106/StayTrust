import { Router } from 'express';
import * as c from '../controllers/propertyController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { idParam, propertyQuery, createPropertyBody, updatePropertyBody } from '../validators/schemas.js';

const router = Router();
const landlordOnly = [requireAuth, requireRole('landlord')];

router.get('/', validate({ query: propertyQuery }), c.listProperties);
router.get('/:id', validate({ params: idParam }), c.getProperty);
router.post('/', landlordOnly, validate({ body: createPropertyBody }), c.createProperty);
router.patch('/:id', landlordOnly, validate({ params: idParam, body: updatePropertyBody }), c.updateProperty);

export default router;
