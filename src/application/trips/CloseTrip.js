import { ConflictError, NotFoundError } from '../../domain/errors.js';

/**
 * Closes an ACTIVE or PAUSED trip and returns its collected summary.
 */
export class CloseTrip {
  constructor({
    tripRepository,
    paymentRepository,
    now = () => new Date().toISOString(),
  }) {
    this.tripRepository = tripRepository;
    this.paymentRepository = paymentRepository;
    this.now = now;
  }

  async execute({ tripId }) {
    const trip = await this.tripRepository.findById(tripId);
    if (!trip) {
      throw new NotFoundError(`Viaje ${tripId} no encontrado`);
    }
    if (!trip.canClose()) {
      throw new ConflictError(`El viaje ${tripId} ya está cerrado`);
    }

    const updated = await this.tripRepository.updateStatus(trip.id, 'CLOSED', this.now());
    const stats = await this.paymentRepository.getStatsByTrip(updated.id);

    return {
      trip: updated,
      summary: {
        tripId: updated.id,
        direction: updated.direction,
        startedAt: updated.startedAt,
        endedAt: updated.endedAt,
        totalCents: stats.totalCents,
        count: stats.count,
      },
    };
  }
}
