import { ConflictError, NotFoundError } from '../../domain/errors.js';

/**
 * Resumes a PAUSED trip back to ACTIVE.
 */
export class ResumeTrip {
  constructor({ tripRepository, paymentRepository }) {
    this.tripRepository = tripRepository;
    this.paymentRepository = paymentRepository;
  }

  async execute({ tripId }) {
    const trip = await this.tripRepository.findById(tripId);
    if (!trip) {
      throw new NotFoundError(`Viaje ${tripId} no encontrado`);
    }
    if (!trip.canResume()) {
      throw new ConflictError(`Solo se puede reanudar un viaje PAUSED (actual: ${trip.status})`);
    }

    const updated = await this.tripRepository.updateStatus(trip.id, 'ACTIVE', null);
    const stats = await this.paymentRepository.getStatsByTrip(updated.id);
    return { trip: updated, stats };
  }
}
