import { ConflictError, NotFoundError } from '../../domain/errors.js';

/**
 * Pauses an ACTIVE trip.
 */
export class PauseTrip {
  constructor({ tripRepository, paymentRepository }) {
    this.tripRepository = tripRepository;
    this.paymentRepository = paymentRepository;
  }

  async execute({ tripId }) {
    const trip = await this.tripRepository.findById(tripId);
    if (!trip) {
      throw new NotFoundError(`Viaje ${tripId} no encontrado`);
    }
    if (!trip.canPause()) {
      throw new ConflictError(`Solo se puede pausar un viaje ACTIVE (actual: ${trip.status})`);
    }

    const updated = await this.tripRepository.updateStatus(trip.id, 'PAUSED', null);
    const stats = await this.paymentRepository.getStatsByTrip(updated.id);
    return { trip: updated, stats };
  }
}
