import { Router } from 'express';
import {
  register,
  login,
  me,
  demoSwitch,
  updateProfile,
  changePassword,
  forgotPassword,
  resetPassword,
} from '../controllers/authController.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  registerBody,
  loginBody,
  demoSwitchBody,
  profileUpdateBody,
  changePasswordBody,
  forgotPasswordBody,
  resetPasswordBody,
} from '../validators/schemas.js';

const router = Router();

router.post('/register', validate({ body: registerBody }), register);
router.post('/login', validate({ body: loginBody }), login);
router.get('/me', requireAuth, me);
router.patch('/me/profile', requireAuth, validate({ body: profileUpdateBody }), updateProfile);
router.patch('/me/password', requireAuth, validate({ body: changePasswordBody }), changePassword);
router.post('/forgot-password', validate({ body: forgotPasswordBody }), forgotPassword);
router.post('/reset-password', validate({ body: resetPasswordBody }), resetPassword);

// Not even mounted in production.
if (process.env.NODE_ENV !== 'production') {
  router.post('/demo-switch', validate({ body: demoSwitchBody }), demoSwitch);
}

export default router;
