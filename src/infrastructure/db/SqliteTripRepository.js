import { Trip } from '../../domain/entities/Trip.js';
import { NotFoundError } from '../../domain/errors.js';
import { TripRepository } from '../../domain/ports/TripRepository.js';

function mapRowToTrip(row) {
  if (!row) {
    return null;
  }
  return new Trip({
    id: Number(row.id),
    direction: row.direction,
    status: row.status,
    startedAt: row.started_at,
    endedAt: row.ended_at ?? null,
  });
}

/**
 * SQLite adapter for TripRepository using node:sqlite.
 */
export class SqliteTripRepository extends TripRepository {
  constructor(db) {
    super();
    this.db = db;
  }

  async findOpen() {
    const row = this.db
      .prepare(
        `SELECT id, direction, status, started_at, ended_at
         FROM trips
         WHERE status IN ('ACTIVE', 'PAUSED')
         ORDER BY id DESC
         LIMIT 1`
      )
      .get();
    return mapRowToTrip(row);
  }

  async findLatestClosed() {
    const row = this.db
      .prepare(
        `SELECT id, direction, status, started_at, ended_at
         FROM trips
         WHERE status = 'CLOSED'
         ORDER BY id DESC
         LIMIT 1`
      )
      .get();
    return mapRowToTrip(row);
  }

  async findById(id) {
    const row = this.db
      .prepare(
        `SELECT id, direction, status, started_at, ended_at
         FROM trips
         WHERE id = ?`
      )
      .get(id);
    return mapRowToTrip(row);
  }

  async findAll() {
    const rows = this.db
      .prepare(
        `SELECT id, direction, status, started_at, ended_at
         FROM trips
         ORDER BY id DESC`
      )
      .all();
    return rows.map(mapRowToTrip);
  }

  async save(trip) {
    const result = this.db
      .prepare(
        `INSERT INTO trips (direction, status, started_at, ended_at)
         VALUES (?, ?, ?, ?)`
      )
      .run(trip.direction, trip.status, trip.startedAt, trip.endedAt);

    return new Trip({
      id: Number(result.lastInsertRowid),
      direction: trip.direction,
      status: trip.status,
      startedAt: trip.startedAt,
      endedAt: trip.endedAt,
    });
  }

  async updateStatus(id, status, endedAt = null) {
    const result = this.db
      .prepare(
        `UPDATE trips
         SET status = ?, ended_at = ?
         WHERE id = ?`
      )
      .run(status, endedAt, id);

    if (result.changes === 0) {
      throw new NotFoundError(`Viaje ${id} no encontrado`);
    }

    return this.findById(id);
  }
}
