
import type {
  ErrorRequestHandler,
  RequestHandler,
} from 'express';

import { ZodError } from 'zod';

import { AppError } from './AppError.js';

export const notFoundHandler: RequestHandler = (
  req,
  res,
) => {
  res.status(404).json({
    success: false,
    message: `Ruta no encontrada: ${req.method} ${req.originalUrl}`,
  });
};

export const errorHandler: ErrorRequestHandler = (
  error: unknown,
  _req,
  res,
  _next,
) => {
  console.error(error);

  if (error instanceof ZodError) {
    res.status(400).json({
      success: false,
      message: 'Los datos enviados no son válidos.',
      errors: error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      })),
    });

    return;
  }

  if (error instanceof AppError) {
    res.status(error.statusCode).json({
      success: false,
      message: error.message,
    });

    return;
  }

  if (
    typeof error === 'object' &&
    error !== null &&
    'code' in error
  ) {
    const databaseError = error as {
      code: string;
    };

    if (databaseError.code === '23505') {
      res.status(409).json({
        success: false,
        message: 'Ya existe un registro con esos datos.',
      });

      return;
    }

    if (databaseError.code === '23503') {
      res.status(400).json({
        success: false,
        message: 'La relación indicada no existe.',
      });

      return;
    }

    if (databaseError.code === '23514') {
      res.status(400).json({
        success: false,
        message: 'Los datos no cumplen las restricciones.',
      });

      return;
    }
  }

  res.status(500).json({
    success: false,
    message: 'Error interno del servidor.',
  });
};
