/**
 * Port for persisting and querying payments.
 */
export class PaymentRepository {
  async save(_payment) {
    throw new Error('PaymentRepository.save() no implementado');
  }

  async findById(_id) {
    throw new Error('PaymentRepository.findById() no implementado');
  }

  async findAll() {
    throw new Error('PaymentRepository.findAll() no implementado');
  }

  async markAttended(_id, _attendedAt) {
    throw new Error('PaymentRepository.markAttended() no implementado');
  }

  async getStatsByTrip(_tripId) {
    throw new Error('PaymentRepository.getStatsByTrip() no implementado');
  }

  async getDailyTotalCents(_dateIso) {
    throw new Error('PaymentRepository.getDailyTotalCents() no implementado');
  }
}
