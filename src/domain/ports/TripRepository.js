/**
 * Port for persisting and querying trips.
 */
export class TripRepository {
  async findOpen() {
    throw new Error('TripRepository.findOpen() no implementado');
  }

  async findLatestClosed() {
    throw new Error('TripRepository.findLatestClosed() no implementado');
  }

  async findById(_id) {
    throw new Error('TripRepository.findById() no implementado');
  }

  async findAll() {
    throw new Error('TripRepository.findAll() no implementado');
  }

  async save(_trip) {
    throw new Error('TripRepository.save() no implementado');
  }

  async updateStatus(_id, _status, _endedAt = null) {
    throw new Error('TripRepository.updateStatus() no implementado');
  }
}
