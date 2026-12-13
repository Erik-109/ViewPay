/**
 * Retrieves the currently open trip (ACTIVE or PAUSED) and its payment totals.
 */
export class GetActiveTrip {
  constructor({ tripRepository, paymentRepository }) {
    this.tripRepository = tripRepository;
    this.paymentRepository = paymentRepository;
  }

  async execute() {
    const trip = await this.tripRepository.findOpen();
    if (!trip) {
      return {
        trip: null,
        stats: { totalCents: 0, count: 0 },
      };
    }

    const stats = await this.paymentRepository.getStatsByTrip(trip.id);
    return { trip, stats };
  }
}
