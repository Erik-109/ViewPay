import { ValidationError } from '../errors.js';

export const PAYMENT_SOURCES = Object.freeze(['WEBHOOK', 'SIMULATOR']);
export const PAYMENT_STATUSES = Object.freeze(['PENDING', 'ATTENDED']);

/**
 * Converts a decimal currency string (e.g. "1.5", "2.50", "10") to integer cents
 * without floating-point multiplication errors.
 */
export function parseAmountToCents(rawAmount) {
  if (typeof rawAmount !== 'string') {
    throw new ValidationError('El monto debe ser una cadena numérica');
  }
  const normalized = rawAmount.trim().replace(',', '.');
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(normalized);
  if (!match) {
    throw new ValidationError(`Formato de monto inválido: ${rawAmount}`);
  }
  const soles = Number.parseInt(match[1], 10);
  const decimals = (match[2] ?? '').padEnd(2, '0');
  const cents = soles * 100 + Number.parseInt(decimals, 10);
  if (!Number.isSafeInteger(cents) || cents <= 0) {
    throw new ValidationError('El monto en céntimos debe ser un entero positivo');
  }
  return cents;
}

/**
 * Formats integer cents as Peruvian Soles string (e.g. 150 -> "S/ 1.50").
 */
export function formatCents(amountCents) {
  if (!Number.isInteger(amountCents) || amountCents < 0) {
    throw new ValidationError('amountCents debe ser un entero no negativo');
  }
  const soles = Math.floor(amountCents / 100);
  const cents = String(amountCents % 100).padStart(2, '0');
  return `S/ ${soles}.${cents}`;
}

/**
 * Represents a received digital payment with money stored strictly in integer cents.
 */
export class Payment {
  constructor({
    id = null,
    tripId = null,
    payerName,
    amountCents,
    securityCode = null,
    receivedAt,
    source,
    rawText,
    dedupeKey,
    lat = null,
    lng = null,
    stopName = null,
    status = 'PENDING',
    attendedAt = null,
  }) {
    if (tripId !== null && (!Number.isInteger(tripId) || tripId <= 0)) {
      throw new ValidationError('tripId debe ser un entero positivo o null');
    }
    if (typeof payerName !== 'string' || payerName.trim() === '') {
      throw new ValidationError('payerName es obligatorio');
    }
    if (!Number.isInteger(amountCents) || amountCents <= 0) {
      throw new ValidationError('amountCents debe ser un entero positivo en céntimos');
    }
    if (securityCode !== null && typeof securityCode !== 'string') {
      throw new ValidationError('securityCode debe ser texto o null');
    }
    if (typeof receivedAt !== 'string' || receivedAt.trim() === '') {
      throw new ValidationError('receivedAt es obligatorio');
    }
    if (!PAYMENT_SOURCES.includes(source)) {
      throw new ValidationError(`Fuente de pago inválida: ${source}`);
    }
    if (typeof rawText !== 'string' || rawText.trim() === '') {
      throw new ValidationError('rawText es obligatorio');
    }
    if (typeof dedupeKey !== 'string' || dedupeKey.trim() === '') {
      throw new ValidationError('dedupeKey es obligatorio');
    }
    if (lat !== null && (typeof lat !== 'number' || !Number.isFinite(lat))) {
      throw new ValidationError('lat debe ser un número finito o null');
    }
    if (lng !== null && (typeof lng !== 'number' || !Number.isFinite(lng))) {
      throw new ValidationError('lng debe ser un número finito o null');
    }
    if (!PAYMENT_STATUSES.includes(status)) {
      throw new ValidationError(`Estado de pago inválido: ${status}`);
    }

    this.id = id;
    this.tripId = tripId;
    this.payerName = payerName.trim();
    this.amountCents = amountCents;
    this.securityCode = securityCode ? securityCode.trim() : null;
    this.receivedAt = receivedAt;
    this.source = source;
    this.rawText = rawText.trim();
    this.dedupeKey = dedupeKey.trim();
    this.lat = lat;
    this.lng = lng;
    this.stopName = stopName;
    this.status = status;
    this.attendedAt = attendedAt;
  }

  isPending() {
    return this.status === 'PENDING';
  }

  toJSON() {
    return {
      id: this.id,
      tripId: this.tripId,
      payerName: this.payerName,
      amountCents: this.amountCents,
      amountFormatted: formatCents(this.amountCents),
      securityCode: this.securityCode,
      receivedAt: this.receivedAt,
      source: this.source,
      rawText: this.rawText,
      dedupeKey: this.dedupeKey,
      lat: this.lat,
      lng: this.lng,
      stopName: this.stopName,
      status: this.status,
      attendedAt: this.attendedAt,
    };
  }
}
