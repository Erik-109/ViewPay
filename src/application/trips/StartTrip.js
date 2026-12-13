import { Trip } from '../../domain/entities/Trip.js';
import { ConflictError } from '../../domain/errors.js';

/**
 * Starts a new trip (IDA or VUELTA) if no open trip exists.
 */
export class StartTrip {
  constructor({ tripRepository, now = () => new Date().toISOString() }) {
    this.tripRepository = tripRepository;
    this.now = now;
  }

  async execute({ direction }) {
    const openTrip = await this.tripRepository.findOpen();
    if (openTrip) {
      throw new ConflictError(
        `Ya existe un viaje ${openTrip.status} (${openTrip.direction}). Ciérralo antes de iniciar otro.`
      );
    }

    const trip = new Trip({
      direction,
      status: 'ACTIVE',
      startedAt: this.now(),
    });

    const saved = await this.tripRepository.save(trip);
    return {
      trip: saved,
      stats: { totalCents: 0, count: 0 },
    };
  }
}
