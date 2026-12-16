
import type { RequestHandler } from 'express';

import { z } from 'zod';

import { ProjectService } from '../services/ProjectService.js';

import { BadRequestError } from '../middlewares/AppError.js';
import { authenticatedUserId } from '../middlewares/auth.js';

const service = new ProjectService();

const uuidSchema = z.string().uuid();

export const getAllProjects: RequestHandler = async (
  req,
  res,
) => {
  const projects = await service.getAll(authenticatedUserId(req));

  res.status(200).json({
    success: true,
    data: projects,
  });
};

export const getProjectById: RequestHandler = async (
  req,
  res,
) => {
  const id = uuidSchema.parse(req.params.id);

  const project = await service.getById(id, authenticatedUserId(req));

  res.status(200).json({
    success: true,
    data: project,
  });
};

export const createProject: RequestHandler = async (
  req,
  res,
) => {
  const project = await service.create(req.body, authenticatedUserId(req));

  res.status(201).json({
    success: true,
    message: 'Proyecto creado correctamente.',
    data: project,
  });
};

export const saveProject: RequestHandler = async (
  req,
  res,
) => {
  const id = uuidSchema.parse(req.params.id);

  if (req.body.id !== id) {
    throw new BadRequestError(
      'El ID de la URL no coincide con el ID del proyecto.',
    );
  }

  const project = await service.save(req.body, authenticatedUserId(req));

  res.status(200).json({
    success: true,
    message: 'Proyecto actualizado correctamente.',
    data: project,
  });
};

export const deleteProject: RequestHandler = async (
  req,
  res,
) => {
  const id = uuidSchema.parse(req.params.id);

  await service.delete(id, authenticatedUserId(req));

  res.status(200).json({
    success: true,
    message: 'Proyecto eliminado correctamente.',
  });
};
