import { Router } from 'express';
import * as c from '../controllers/inventoryController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { propertyIdParam, floorIdParam, roomIdParam, bedIdParam, idParam, floorBody, roomBody, bedBody, bedUpdateBody } from '../validators/schemas.js';

const router = Router();
router.use(requireAuth, requireRole('landlord'));
router.get('/properties/:propertyId/structure', validate({ params: propertyIdParam }), c.structure);
router.post('/properties/:propertyId/floors', validate({ params: propertyIdParam, body: floorBody }), c.createFloor);
router.post('/properties/:propertyId/rooms', validate({ params: propertyIdParam, body: roomBody }), c.createRoom);
router.post('/properties/:propertyId/beds', validate({ params: propertyIdParam, body: bedBody }), c.createBed);
router.patch('/beds/:bedId', validate({ params: bedIdParam, body: bedUpdateBody }), c.updateBed);
router.delete('/floors/:floorId', validate({ params: floorIdParam }), c.deactivateFloor);
router.delete('/rooms/:roomId', validate({ params: roomIdParam }), c.deactivateRoom);
router.delete('/beds/:bedId', validate({ params: bedIdParam }), c.deactivateBed);
export default router;
