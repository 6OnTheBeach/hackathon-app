import { existsSync } from 'node:fs';
import { join } from 'node:path';
import express from 'express';
import { errorHandler } from './middlewares/error-handler.ts';
import { healthRouter } from './modules/health/health.routes.ts';
import { journeysRouter } from './modules/journeys/journeys.routes.ts';
import { souvenirsDemoRouter } from './modules/souvenirs-demo/souvenirs-demo.routes.ts';

// Le front construit (npm run build -w web) : ../../web/dist depuis api/src
// en dev comme depuis api/dist dans l'image
const webDist = join(import.meta.dirname, '../../web/dist');

// Crée l'application sans la démarrer (voir server.ts)
export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json());

  // Un routeur par module, tous sous /api (servers.url d'openapi.yaml)
  app.use('/api', healthRouter);
  app.use('/api', journeysRouter);
  app.use('/api', souvenirsDemoRouter);

  // Le front à la racine, s'il a été construit (image Docker) ; pas une route
  // d'API, donc absent d'openapi.yaml. Il contient les photos du cache
  // (web/public/photos-cache/, copié par vite dans web/dist/photos-cache/).
  if (existsSync(join(webDist, 'index.html'))) {
    app.use(express.static(webDist));
  }

  app.use(errorHandler);
  return app;
}
