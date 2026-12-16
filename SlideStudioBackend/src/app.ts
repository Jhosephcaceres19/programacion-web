
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';

import projectRoutes from './routes/projectRoutes.js';
import slideRoutes from './routes/slideRoutes.js';
import authRoutes from './routes/authRoutes.js';
import { requireAuth } from './middlewares/auth.js';

import {
  errorHandler,
  notFoundHandler,
} from './middlewares/errorHandler.js';

const app = express();

const allowedOrigins = [
  process.env.FRONTEND_URL,
  'https://programacion-web-h6d6-iota.vercel.app',
].filter((origin): origin is string => Boolean(origin));

app.use(helmet());

app.use(
  cors({
    origin: allowedOrigins,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  }),
);

app.use(express.json({ limit: '2mb' }));

// Ruta principal
app.get('/', (_req, res) => {
  res.json({
    success: true,
    message: 'SlideStudio API funcionando.',
  });
});

// Verificar estado de la API
app.get('/api/health', (_req, res) => {
  res.json({
    success: true,
    message: 'API disponible.',
  });
});

// Rutas de la aplicación
app.use('/api/auth', authRoutes);
app.use('/api/projects', requireAuth, projectRoutes);
app.use('/api', requireAuth, slideRoutes);

// Rutas inexistentes
app.use(notFoundHandler);

// Manejo centralizado de errores
app.use(errorHandler);

export default app;
