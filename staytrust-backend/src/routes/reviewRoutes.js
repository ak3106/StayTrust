import { Router } from 'express';
import { submitReview, getStayReviews, reportReview } from '../controllers/reviewController.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { reviewBody, stayIdParam, idParam, reviewReportBody } from '../validators/schemas.js';

const router = Router();
router.use(requireAuth);

router.post('/', validate({ body: reviewBody }), submitReview);
router.get('/stay/:stayId', validate({ params: stayIdParam }), getStayReviews);
router.post('/:id/report', validate({ params: idParam, body: reviewReportBody }), reportReview);

export default router;
