
import type { RequestHandler } from 'express';

import { z } from 'zod';

import { SlideService } from '../services/SlideService';

const service = new SlideService();

const uuidSchema = z.string().uuid();

export const createSlide: RequestHandler = async (
  req,
  res,
) => {
  const projectId = uuidSchema.parse(
    req.params.projectId,
  );

  const slide = await service.create(
    projectId,
    req.body,
    req.userId,
  );

  res.status(201).json({
    success: true,
    message: 'Diapositiva creada correctamente.',
    data: slide,
  });
};

export const updateSlide: RequestHandler = async (
  req,
  res,
) => {
  const id = uuidSchema.parse(req.params.id);

  const slide = await service.update(
    id,
    req.body,
    req.userId,
  );

  res.status(200).json({
    success: true,
    message: 'Diapositiva actualizada correctamente.',
    data: slide,
  });
};

export const deleteSlide: RequestHandler = async (
  req,
  res,
) => {
  const id = uuidSchema.parse(req.params.id);

  await service.delete(id, req.userId);

  res.status(200).json({
    success: true,
    message: 'Diapositiva eliminada correctamente.',
  });
};
