import express from 'express';
import { ValidationError } from '../../domain/errors.js';

/**
 * HTTP routes for payment webhook ingestion and querying payments.
 */
export function createPaymentsRouter({ registerPayment, paymentRepository }) {
  const router = express.Router();

  router.post('/webhook/yape', async (req, res) => {
    const { rawText, source = 'WEBHOOK', receivedAt = null, eventId = null } = req.body ?? {};
    const result = await registerPayment.execute({
      rawText,
      source,
      receivedAt,
      eventId,
    });

    if (result.duplicate) {
      return res.status(200).json({
        status: 'DUPLICATE',
        duplicate: true,
        dedupeKey: result.dedupeKey,
        message: 'Notificación duplicada ignorada',
      });
    }

    return res.status(201).json({
      status: 'REGISTERED',
      duplicate: false,
      payment: result.payment.toJSON(),
      tripStats: result.tripStats,
    });
  });

  router.get('/api/payments', async (req, res) => {
    const rawTripId = req.query.tripId;
    let filter = {};

    if (rawTripId !== undefined) {
      if (rawTripId === 'null') {
        filter = { tripId: null };
      } else {
        const parsedId = Number(rawTripId);
        if (!Number.isInteger(parsedId) || parsedId <= 0) {
          throw new ValidationError(`tripId inválido: ${rawTripId}`);
        }
        filter = { tripId: parsedId };
      }
    }

    const payments = await paymentRepository.findAll(filter);
    res.json({ payments: payments.map((p) => p.toJSON()) });
  });

  return router;
}
