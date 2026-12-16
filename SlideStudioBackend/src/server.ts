
import 'dotenv/config';

import app from './app.js';
import { pool } from './config/database.js';

const PORT = Number(process.env.PORT) || 3000;

async function startServer(): Promise<void> {
  try {
    // Comprobar conexión con Neon
    await pool.query('SELECT 1');

    console.log('Neon PostgreSQL conectado.');

    app.listen(PORT, () => {
      console.log(
        `SlideStudio API: http://localhost:${PORT}`,
      );

      console.log(
        `Health: http://localhost:${PORT}/api/health`,
      );
    });
  } catch (error) {
    console.error(
      'No se pudo iniciar el servidor:',
      error,
    );

    await pool.end();

    process.exitCode = 1;
  }
}

void startServer();
