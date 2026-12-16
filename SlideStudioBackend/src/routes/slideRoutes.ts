
import { Router } from 'express';

import {
  createSlide,
  updateSlide,
  deleteSlide,
} from '../controllers/SlideController.js';

const router = Router();

router.post(
  '/projects/:projectId/slides',
  createSlide,
);

router.put(
  '/slides/:id',
  updateSlide,
);

router.delete(
  '/slides/:id',
  deleteSlide,
);

export default router;
