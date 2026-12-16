import { Router } from 'express';
import { authStatus, currentUser, login, registerUser } from '../controllers/AuthController.js';

const router = Router();

router.get('/status', authStatus);
router.post('/register', registerUser);
router.post('/login', login);
router.get('/me', ...currentUser);

export default router;
