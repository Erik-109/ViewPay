import { ValidationError } from '../errors.js';

export const TRIP_DIRECTIONS = Object.freeze(['IDA', 'VUELTA']);
export const TRIP_STATUSES = Object.freeze(['ACTIVE', 'PAUSED', 'CLOSED']);

/**
 * Represents a transport trip (only one open trip at a time).
 */
export class Trip {
  constructor({
    id = null,
    direction,
    status = 'ACTIVE',
    startedAt,
    endedAt = null,
  }) {
    if (!TRIP_DIRECTIONS.includes(direction)) {
      throw new ValidationError(`Dirección de viaje inválida: ${direction}`);
    }
    if (!TRIP_STATUSES.includes(status)) {
      throw new ValidationError(`Estado de viaje inválido: ${status}`);
    }
    if (typeof startedAt !== 'string' || startedAt.trim() === '') {
      throw new ValidationError('startedAt es obligatorio');
    }
    if (endedAt !== null && (typeof endedAt !== 'string' || endedAt.trim() === '')) {
      throw new ValidationError('endedAt debe ser texto ISO o null');
    }

    this.id = id;
    this.direction = direction;
    this.status = status;
    this.startedAt = startedAt;
    this.endedAt = endedAt;
  }

  isActive() {
    return this.status === 'ACTIVE';
  }

  canPause() {
    return this.status === 'ACTIVE';
  }

  canResume() {
    return this.status === 'PAUSED';
  }

  canClose() {
    return this.status === 'ACTIVE' || this.status === 'PAUSED';
  }

  toJSON() {
    return {
      id: this.id,
      direction: this.direction,
      status: this.status,
      startedAt: this.startedAt,
      endedAt: this.endedAt,
    };
  }
}
