
import { randomUUID } from 'node:crypto';

import { ProjectRepository } from '../repositories/ProjectRepository.js';

import type { Project } from '../models/Project.js';

import {
  projectCreateSchema,
  projectSchema,
} from '../models/schema.js';

import { NotFoundError } from '../middlewares/AppError.js';

const repository = new ProjectRepository();

export class ProjectService {

  async getAll(userId: string): Promise<Project[]> {
    return repository.getAll(userId);
  }

  async getById(id: string, userId: string): Promise<Project> {
    const project = await repository.getById(id, userId);

    if (!project) {
      throw new NotFoundError(
        'No se encontró el proyecto.',
      );
    }

    return project;
  }

  async create(data: unknown, userId: string): Promise<Project> {
    const input = projectCreateSchema.parse(data);

    const now = new Date().toISOString();

    const project: Project = {
      id: randomUUID(),
      name: input.name,
      description: input.description,
      slide: [],
      createdAt: now,
      updatedAt: now,
    };

    await repository.save(project, userId);

    return project;
  }

  async save(data: unknown, userId: string): Promise<Project> {
    const project = projectSchema.parse(data);

    for (const slide of project.slide) {
      if (slide.projectId !== project.id) {
        throw new Error(
          'Una diapositiva pertenece a otro proyecto.',
        );
      }
    }

    const existing = await repository.getById(project.id, userId);

    if (!existing) {
      throw new NotFoundError(
        'No se encontró el proyecto para actualizar.',
      );
    }

    const updatedProject: Project = {
      ...project,
      updatedAt: new Date().toISOString(),
    };

    await repository.save(updatedProject, userId);

    return updatedProject;
  }

  async delete(id: string, userId: string): Promise<void> {
    const deleted = await repository.delete(id, userId);

    if (!deleted) {
      throw new NotFoundError(
        'No se encontró el proyecto para eliminar.',
      );
    }
  }
}
