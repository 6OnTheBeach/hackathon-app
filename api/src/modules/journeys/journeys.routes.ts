import { Router } from 'express';
import {
  firstError,
  journeyIdSchema,
  messageBodySchema,
} from './journeys.schemas.ts';
import { addMessage, createJourney } from './journeys.service.ts';

// HTTP uniquement : la logique et la base sont dans journeys.service.ts,
// la validation dans journeys.schemas.ts
export const journeysRouter = Router();

// POST /api/journeys (openapi.yaml)
journeysRouter.post('/journeys', async (_req, res) => {
  const journey = await createJourney();
  res.status(201).json(journey);
});

// POST /api/journeys/{id}/messages (openapi.yaml)
journeysRouter.post('/journeys/:id/messages', async (req, res) => {
  const id = journeyIdSchema.safeParse(req.params.id);
  if (!id.success) {
    res.status(400).json({ status: 'error', error: firstError(id.error) });
    return;
  }

  // req.body vaut undefined sans corps JSON : le schéma le refuse aussi
  const body = messageBodySchema.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ status: 'error', error: firstError(body.error) });
    return;
  }

  const result = await addMessage(id.data, body.data.text);
  if (!result.ok) {
    if (result.reason === 'journey_not_found') {
      res.status(404).json({ status: 'error', error: 'Parcours inconnu' });
    } else {
      res.status(502).json({ status: 'error', error: result.error });
    }
    return;
  }
  res.status(201).json(result.message);
});
