import { Payment } from '../../domain/entities/Payment.js';
import {
  ConflictError,
  DuplicatePaymentError,
  NotFoundError,
  ValidationError,
} from '../../domain/errors.js';
import { PaymentRepository } from '../../domain/ports/PaymentRepository.js';

function mapRowToPayment(row) {
  if (!row) {
    return null;
  }
  return new Payment({
    id: Number(row.id),
    tripId: row.trip_id === null ? null : Number(row.trip_id),
    payerName: row.payer_name,
    amountCents: Number(row.amount_cents),
    securityCode: row.security_code ?? null,
    receivedAt: row.received_at,
    source: row.source,
    rawText: row.raw_text,
    dedupeKey: row.dedupe_key,
    lat: row.lat === null ? null : Number(row.lat),
    lng: row.lng === null ? null : Number(row.lng),
    stopName: row.stop_name ?? null,
    status: row.status,
    attendedAt: row.attended_at ?? null,
  });
}

/**
 * SQLite adapter for PaymentRepository using node:sqlite.
 */
export class SqlitePaymentRepository extends PaymentRepository {
  constructor(db) {
    super();
    this.db = db;
  }

  async save(payment) {
    try {
      const result = this.db
        .prepare(
          `INSERT INTO payments (
             trip_id, payer_name, amount_cents, security_code, received_at,
             source, raw_text, dedupe_key, lat, lng, stop_name, status, attended_at
           ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          payment.tripId,
          payment.payerName,
          payment.amountCents,
          payment.securityCode,
          payment.receivedAt,
          payment.source,
          payment.rawText,
          payment.dedupeKey,
          payment.lat,
          payment.lng,
          payment.stopName,
          payment.status,
          payment.attendedAt
        );

      return new Payment({
        ...payment,
        id: Number(result.lastInsertRowid),
      });
    } catch (err) {
      const msg = String(err?.message ?? '');
      if (msg.includes('UNIQUE constraint failed: payments.dedupe_key')) {
        throw new DuplicatePaymentError(payment.dedupeKey);
      }
      if (msg.includes('FOREIGN KEY constraint failed')) {
        throw new ValidationError(`trip_id inválido o inexistente: ${payment.tripId}`);
      }
      throw err;
    }
  }

  async findById(id) {
    const row = this.db
      .prepare(
        `SELECT id, trip_id, payer_name, amount_cents, security_code, received_at,
                source, raw_text, dedupe_key, lat, lng, stop_name, status, attended_at
         FROM payments
         WHERE id = ?`
      )
      .get(id);
    return mapRowToPayment(row);
  }

  async findAll({ tripId } = {}) {
    if (tripId === null) {
      const rows = this.db
        .prepare(
          `SELECT id, trip_id, payer_name, amount_cents, security_code, received_at,
                  source, raw_text, dedupe_key, lat, lng, stop_name, status, attended_at
           FROM payments
           WHERE trip_id IS NULL
           ORDER BY id DESC`
        )
        .all();
      return rows.map(mapRowToPayment);
    }

    if (Number.isInteger(tripId) && tripId > 0) {
      const rows = this.db
        .prepare(
          `SELECT id, trip_id, payer_name, amount_cents, security_code, received_at,
                  source, raw_text, dedupe_key, lat, lng, stop_name, status, attended_at
           FROM payments
           WHERE trip_id = ?
           ORDER BY id DESC`
        )
        .all(tripId);
      return rows.map(mapRowToPayment);
    }

    const rows = this.db
      .prepare(
        `SELECT id, trip_id, payer_name, amount_cents, security_code, received_at,
                source, raw_text, dedupe_key, lat, lng, stop_name, status, attended_at
         FROM payments
         ORDER BY id DESC`
      )
      .all();
    return rows.map(mapRowToPayment);
  }

  async markAttended(id, attendedAt) {
    const existing = await this.findById(id);
    if (!existing) {
      throw new NotFoundError(`Pago ${id} no encontrado`);
    }
    if (existing.status === 'ATTENDED') {
      throw new ConflictError(`El pago ${id} ya fue marcado como ATTENDED`);
    }

    const result = this.db
      .prepare(
        `UPDATE payments
         SET status = 'ATTENDED', attended_at = ?
         WHERE id = ? AND status = 'PENDING'`
      )
      .run(attendedAt, id);

    if (result.changes === 0) {
      throw new ConflictError(`El pago ${id} ya fue marcado como ATTENDED`);
    }

    return this.findById(id);
  }

  async getStatsByTrip(tripId) {
    const row = this.db
      .prepare(
        `SELECT COALESCE(SUM(amount_cents), 0) AS total_cents, COUNT(*) AS count
         FROM payments
         WHERE trip_id = ?`
      )
      .get(tripId);

    return {
      totalCents: Number(row?.total_cents ?? 0),
      count: Number(row?.count ?? 0),
    };
  }

  async getDailyTotalCents(dateIso) {
    const dayPrefix = String(dateIso).slice(0, 10);
    const row = this.db
      .prepare(
        `SELECT COALESCE(SUM(amount_cents), 0) AS total_cents
         FROM payments
         WHERE substr(received_at, 1, 10) = ?`
      )
      .get(dayPrefix);

    return Number(row?.total_cents ?? 0);
  }
}
