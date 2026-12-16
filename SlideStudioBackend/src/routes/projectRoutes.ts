
import { Router } from 'express';

import {
  getAllProjects,
  getProjectById,
  createProject,
  saveProject,
  deleteProject,
} from '../controllers/ProjectController.js';

const router = Router();

router.get('/', getAllProjects);

router.get('/:id', getProjectById);

router.post('/', createProject);

router.put('/:id', saveProject);

router.delete('/:id', deleteProject);

export default router;
