import express from 'express';
import { ValidationError } from '../../domain/errors.js';

function parseTripId(rawId) {
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) {
    throw new ValidationError(`ID de viaje inválido: ${rawId}`);
  }
  return id;
}

/**
 * REST routes for /api/trips.
 */
export function createTripsRouter({
  startTrip,
  pauseTrip,
  resumeTrip,
  closeTrip,
  getActiveTrip,
  tripRepository,
}) {
  const router = express.Router();

  router.get('/active', async (_req, res) => {
    const result = await getActiveTrip.execute();
    res.json(result);
  });

  router.get('/', async (_req, res) => {
    const trips = await tripRepository.findAll();
    res.json({ trips });
  });

  router.post('/', async (req, res) => {
    const direction = req.body?.direction;
    const result = await startTrip.execute({ direction });
    res.status(201).json(result);
  });

  router.patch('/:id/pause', async (req, res) => {
    const tripId = parseTripId(req.params.id);
    const result = await pauseTrip.execute({ tripId });
    res.json(result);
  });

  router.patch('/:id/resume', async (req, res) => {
    const tripId = parseTripId(req.params.id);
    const result = await resumeTrip.execute({ tripId });
    res.json(result);
  });

  router.patch('/:id/close', async (req, res) => {
    const tripId = parseTripId(req.params.id);
    const result = await closeTrip.execute({ tripId });
    res.json(result);
  });

  return router;
}
