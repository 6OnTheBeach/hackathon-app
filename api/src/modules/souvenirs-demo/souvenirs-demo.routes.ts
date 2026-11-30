import { Router } from 'express';
import { listerSouvenirsDemo } from './souvenirs-demo.service.ts';

// HTTP uniquement : la logique est dans souvenirs-demo.service.ts
export const souvenirsDemoRouter = Router();

// GET /api/souvenirs-demo (openapi.yaml)
souvenirsDemoRouter.get('/souvenirs-demo', (_req, res) => {
  res.json(listerSouvenirsDemo());
});
