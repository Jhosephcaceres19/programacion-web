
import { randomUUID } from 'node:crypto';

import { SlideRepository } from '../repositories/SlideRepository.js';
import { ProjectRepository } from '../repositories/ProjectRepository.js';

import type { Slide } from '../models/Slide.js';

import {
  slideCreateSchema,
  slideUpdateSchema,
} from '../models/schema.js';

import {
  NotFoundError,
} from '../middlewares/AppError.js';

const slideRepository = new SlideRepository();
const projectRepository = new ProjectRepository();

export class SlideService {

  async create(
    projectId: string,
    data: unknown,
    userId: string,
  ): Promise<Slide> {
    const input = slideCreateSchema.parse(data);

    const project = await projectRepository.getById(
      projectId,
      userId,
    );

    if (!project) {
      throw new NotFoundError(
        'No se encontró el proyecto.',
      );
    }

    const now = new Date().toISOString();

    const slide: Slide = {
      id: randomUUID(),
      projectId,
      ...input,
      createdAt: now,
      updatedAt: now,
    };

    return slideRepository.create(slide);
  }

  async update(
    id: string,
    data: unknown,
    userId: string,
  ): Promise<Slide> {
    const input = slideUpdateSchema.parse(data);

    const slide = await slideRepository.update(
      id,
      input,
      userId,
    );

    if (!slide) {
      throw new NotFoundError(
        'No se encontró la diapositiva.',
      );
    }

    return slide;
  }

  async delete(id: string, userId: string): Promise<void> {
    const deleted = await slideRepository.delete(id, userId);

    if (!deleted) {
      throw new NotFoundError(
        'No se encontró la diapositiva.',
      );
    }
  }
}
