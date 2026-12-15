
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';

import projectRoutes from './routes/projectRoutes';
import slideRoutes from './routes/slideRoutes';

import {
  errorHandler,
  notFoundHandler,
} from './middlewares/errorHandler';

const app = express();

app.use(helmet());

app.use(
  cors({
    origin: process.env.FRONTEND_URL,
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
app.use('/api/projects', projectRoutes);

app.use('/api', slideRoutes);

// Rutas inexistentes
app.use(notFoundHandler);

// Manejo centralizado de errores
app.use(errorHandler);

export default app;
