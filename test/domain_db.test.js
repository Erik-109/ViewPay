import { after, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { Trip } from '../src/domain/entities/Trip.js';
import { Payment, formatCents, parseAmountToCents } from '../src/domain/entities/Payment.js';
import { parsePaymentNotification } from '../src/domain/services/PaymentParser.js';
import { buildDedupeKey } from '../src/domain/services/DedupeKeyBuilder.js';
import {
  ConflictError,
  DuplicatePaymentError,
  PaymentParseError,
  ValidationError,
} from '../src/domain/errors.js';
import { SQLiteConnection } from '../src/infrastructure/db/SQLiteConnection.js';
import { SqliteTripRepository } from '../src/infrastructure/db/SqliteTripRepository.js';
import { SqlitePaymentRepository } from '../src/infrastructure/db/SqlitePaymentRepository.js';

const TEST_DB_PATH = path.resolve(process.cwd(), 'data', 'test-domain-db.sqlite');

function cleanupTestDb() {
  for (const suffix of ['', '-wal', '-shm', '-journal']) {
    const target = `${TEST_DB_PATH}${suffix}`;
    if (fs.existsSync(target)) {
      fs.unlinkSync(target);
    }
  }
}

describe('Capa Domain (JS puro)', () => {
  it('parsea nombre, monto en céntimos exactos y código de seguridad opcional', () => {
    const withCode = parsePaymentNotification(
      'MARIA LOPEZ te envió un pago por S/ 2.50. El cód. de seguridad es: 419'
    );
    assert.deepEqual(withCode, {
      payerName: 'MARIA LOPEZ',
      amountCents: 250,
      securityCode: '419',
    });

    const withoutCode = parsePaymentNotification('JUAN PEREZ te envió un pago por S/ 1.5');
    assert.deepEqual(withoutCode, {
      payerName: 'JUAN PEREZ',
      amountCents: 150,
      securityCode: null,
    });

    assert.equal(parseAmountToCents('1.15'), 115);
    assert.equal(formatCents(115), 'S/ 1.15');
  });

  it('rechaza textos inválidos o montos en cero', () => {
    assert.throws(
      () => parsePaymentNotification('Texto cualquiera sin formato'),
      PaymentParseError
    );
    assert.throws(
      () => parsePaymentNotification('ANA te envió un pago por S/ 0.00'),
      PaymentParseError
    );
  });

  it('genera dedupe_key determinístico para misma notificación y distinto para pagos diferentes', () => {
    const sameA = buildDedupeKey({
      source: 'WEBHOOK',
      rawText: 'MARIA LOPEZ te envió un pago por S/ 2.50',
      receivedAt: '2026-12-13T10:00:00.000Z',
    });
    const sameB = buildDedupeKey({
      source: 'WEBHOOK',
      rawText: 'MARIA LOPEZ te envió un pago por S/ 2.50',
      receivedAt: '2026-12-13T10:00:00.000Z',
    });
    const distinctTimestamp = buildDedupeKey({
      source: 'WEBHOOK',
      rawText: 'MARIA LOPEZ te envió un pago por S/ 2.50',
      receivedAt: '2026-12-13T10:00:05.000Z',
    });

    assert.equal(sameA, sameB);
    assert.notEqual(sameA, distinctTimestamp);
  });
});

describe('Persistencia SQLite real en disco', () => {
  cleanupTestDb();

  after(() => {
    cleanupTestDb();
  });

  it('aplica PRAGMA foreign_keys = ON, persiste en disco, rechaza duplicados y respeta FK', async () => {
    const conn1 = new SQLiteConnection({ dbPath: TEST_DB_PATH });
    const db1 = conn1.getDatabase();

    const fkRow = db1.prepare('PRAGMA foreign_keys;').get();
    assert.equal(fkRow.foreign_keys, 1);

    const tripRepo1 = new SqliteTripRepository(db1);
    const paymentRepo1 = new SqlitePaymentRepository(db1);

    const savedTrip = await tripRepo1.save(
      new Trip({
        direction: 'IDA',
        status: 'ACTIVE',
        startedAt: '2026-12-13T15:00:00.000Z',
      })
    );
    assert.ok(savedTrip.id > 0);

    const rawText1 = 'CARLOS RUIZ te envió un pago por S/ 1.50. El cód. de seguridad es: 305';
    const parsed1 = parsePaymentNotification(rawText1);
    const dedupe1 = buildDedupeKey({
      source: 'SIMULATOR',
      rawText: rawText1,
      receivedAt: '2026-12-13T15:01:00.000Z',
      securityCode: parsed1.securityCode,
    });

    const p1 = await paymentRepo1.save(
      new Payment({
        tripId: savedTrip.id,
        payerName: parsed1.payerName,
        amountCents: parsed1.amountCents,
        securityCode: parsed1.securityCode,
        receivedAt: '2026-12-13T15:01:00.000Z',
        source: 'SIMULATOR',
        rawText: rawText1,
        dedupeKey: dedupe1,
      })
    );
    assert.equal(p1.amountCents, 150);

    // Rechaza duplicado exacto por UNIQUE(dedupe_key)
    await assert.rejects(
      () =>
        paymentRepo1.save(
          new Payment({
            tripId: savedTrip.id,
            payerName: parsed1.payerName,
            amountCents: parsed1.amountCents,
            securityCode: parsed1.securityCode,
            receivedAt: '2026-12-13T15:01:00.000Z',
            source: 'SIMULATOR',
            rawText: rawText1,
            dedupeKey: dedupe1,
          })
        ),
      DuplicatePaymentError
    );

    // Permite segundo pago distinto con mismo nombre y monto
    const dedupe2 = buildDedupeKey({
      source: 'SIMULATOR',
      rawText: rawText1,
      receivedAt: '2026-12-13T15:02:00.000Z',
      securityCode: '777',
    });
    const p2 = await paymentRepo1.save(
      new Payment({
        tripId: savedTrip.id,
        payerName: parsed1.payerName,
        amountCents: parsed1.amountCents,
        securityCode: '777',
        receivedAt: '2026-12-13T15:02:00.000Z',
        source: 'SIMULATOR',
        rawText: rawText1,
        dedupeKey: dedupe2,
      })
    );
    assert.ok(p2.id > p1.id);

    // Rechaza trip_id inexistente por FOREIGN KEY
    await assert.rejects(
      () =>
        paymentRepo1.save(
          new Payment({
            tripId: 999999,
            payerName: 'LUIS',
            amountCents: 200,
            receivedAt: '2026-12-13T15:03:00.000Z',
            source: 'WEBHOOK',
            rawText: 'LUIS te envió un pago por S/ 2.00',
            dedupeKey: 'fk_test_key',
          })
        ),
      ValidationError
    );

    // Atención de pago y bloqueo de re-atención
    const attended = await paymentRepo1.markAttended(p1.id, '2026-12-13T15:04:00.000Z');
    assert.equal(attended.status, 'ATTENDED');
    await assert.rejects(
      () => paymentRepo1.markAttended(p1.id, '2026-12-13T15:05:00.000Z'),
      ConflictError
    );

    conn1.close();

    // Reabre desde disco y verifica persistencia real
    const conn2 = new SQLiteConnection({ dbPath: TEST_DB_PATH });
    const db2 = conn2.getDatabase();
    const tripRepo2 = new SqliteTripRepository(db2);
    const paymentRepo2 = new SqlitePaymentRepository(db2);

    const openTrip = await tripRepo2.findOpen();
    assert.equal(openTrip?.id, savedTrip.id);

    const stats = await paymentRepo2.getStatsByTrip(savedTrip.id);
    assert.deepEqual(stats, { totalCents: 300, count: 2 });

    const dailyTotal = await paymentRepo2.getDailyTotalCents('2026-12-13');
    assert.equal(dailyTotal, 300);

    conn2.close();
  });
});
