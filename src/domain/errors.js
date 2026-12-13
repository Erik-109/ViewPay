/**
 * Base error for domain rule violations.
 */
export class DomainError extends Error {
  constructor(message, code = 'DOMAIN_ERROR') {
    super(message);
    this.name = this.constructor.name;
    this.code = code;
  }
}

/**
 * Raised when entity or value-object invariants fail.
 */
export class ValidationError extends DomainError {
  constructor(message) {
    super(message, 'VALIDATION_ERROR');
  }
}

/**
 * Raised when raw payment notification text cannot be parsed.
 */
export class PaymentParseError extends DomainError {
  constructor(message) {
    super(message, 'PAYMENT_PARSE_ERROR');
  }
}

/**
 * Raised when a payment with an existing dedupe_key is persisted again.
 */
export class DuplicatePaymentError extends DomainError {
  constructor(dedupeKey) {
    super(`Pago duplicado detectado para dedupe_key: ${dedupeKey}`, 'DUPLICATE_PAYMENT');
    this.dedupeKey = dedupeKey;
  }
}

/**
 * Raised on invalid state transitions or concurrency conflicts.
 */
export class ConflictError extends DomainError {
  constructor(message) {
    super(message, 'CONFLICT_ERROR');
  }
}

/**
 * Raised when a requested entity does not exist.
 */
export class NotFoundError extends DomainError {
  constructor(message) {
    super(message, 'NOT_FOUND');
  }
}
