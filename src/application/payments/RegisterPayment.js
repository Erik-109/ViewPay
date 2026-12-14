import { Payment } from '../../domain/entities/Payment.js';
import { DuplicatePaymentError } from '../../domain/errors.js';
import { parsePaymentNotification } from '../../domain/services/PaymentParser.js';
import { buildDedupeKey } from '../../domain/services/DedupeKeyBuilder.js';

/**
 * Registers an incoming payment notification, deduplicates it, associates it
 * with an ACTIVE trip (or null if none/PAUSED), persists in SQLite, and
 * broadcasts PaymentRegistered over RealtimeNotifier.
 */
export class RegisterPayment {
  constructor({
    tripRepository,
    paymentRepository,
    realtimeNotifier,
    now = () => new Date().toISOString(),
  }) {
    this.tripRepository = tripRepository;
    this.paymentRepository = paymentRepository;
    this.realtimeNotifier = realtimeNotifier;
    this.now = now;
  }

  async execute({
    rawText,
    source = 'WEBHOOK',
    receivedAt = null,
    eventId = null,
  }) {
    const parsed = parsePaymentNotification(rawText);
    const effectiveReceivedAt =
      typeof receivedAt === 'string' && receivedAt.trim() !== ''
        ? receivedAt.trim()
        : this.now();

    const dedupeKey = buildDedupeKey({
      eventId,
      source,
      rawText,
      receivedAt: effectiveReceivedAt,
      securityCode: parsed.securityCode,
    });

    const openTrip = await this.tripRepository.findOpen();
    const tripId = openTrip && openTrip.isActive() ? openTrip.id : null;

    const payment = new Payment({
      tripId,
      payerName: parsed.payerName,
      amountCents: parsed.amountCents,
      securityCode: parsed.securityCode,
      receivedAt: effectiveReceivedAt,
      source,
      rawText,
      dedupeKey,
      lat: null,
      lng: null,
      stopName: null,
      status: 'PENDING',
      attendedAt: null,
    });

    try {
      const saved = await this.paymentRepository.save(payment);
      const tripStats = tripId
        ? await this.paymentRepository.getStatsByTrip(tripId)
        : null;

      this.realtimeNotifier.broadcast('PaymentRegistered', {
        payment: saved.toJSON(),
        tripStats,
      });

      return {
        status: 'REGISTERED',
        duplicate: false,
        payment: saved,
        tripStats,
      };
    } catch (err) {
      if (err instanceof DuplicatePaymentError) {
        return {
          status: 'DUPLICATE',
          duplicate: true,
          dedupeKey,
          payment: null,
          tripStats: null,
        };
      }
      throw err;
    }
  }
}
