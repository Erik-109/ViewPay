import { PaymentParseError } from '../errors.js';
import { parseAmountToCents } from '../entities/Payment.js';

const PAYMENT_PATTERN =
  /^(.+?)\s+te\s+envi[oó]\s+un\s+pago\s+por\s+S\/\.?\s*(\d+(?:[.,]\d{1,2})?)\b/i;

const SECURITY_CODE_PATTERN =
  /(?:el\s+)?c[oó]d\.?\s+de\s+seguridad\s+es\s*:\s*([A-Za-z0-9]+)/i;

/**
 * Extracts payer name, integer amount in cents, and optional security code
 * from a Yape-style notification text.
 */
export function parsePaymentNotification(rawText) {
  if (typeof rawText !== 'string' || rawText.trim() === '') {
    throw new PaymentParseError('El texto de notificación está vacío');
  }

  const normalized = rawText.replace(/\s+/g, ' ').trim();
  const mainMatch = PAYMENT_PATTERN.exec(normalized);
  if (!mainMatch) {
    throw new PaymentParseError(
      'Formato de notificación no reconocido. Esperado: "<NOMBRE> te envió un pago por S/ <MONTO>"'
    );
  }

  const payerName = mainMatch[1].trim();
  if (!payerName) {
    throw new PaymentParseError('No se pudo extraer el nombre del pagador');
  }

  let amountCents;
  try {
    amountCents = parseAmountToCents(mainMatch[2]);
  } catch (err) {
    throw new PaymentParseError(err.message);
  }

  const codeMatch = SECURITY_CODE_PATTERN.exec(normalized);
  const securityCode = codeMatch ? codeMatch[1].trim() : null;

  return {
    payerName,
    amountCents,
    securityCode,
  };
}
