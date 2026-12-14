import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';

import {
  ConflictError,
  DuplicatePaymentError,
  NotFoundError,
  PaymentParseError,
  ValidationError,
} from './domain/errors.js';
import {
  CloseTrip,
  GetActiveTrip,
  PauseTrip,
  ResumeTrip,
  StartTrip,
} from './application/trips/index.js';
import { RegisterPayment } from './application/payments/RegisterPayment.js';
import { SQLiteConnection } from './infrastructure/db/SQLiteConnection.js';
import { SqliteTripRepository } from './infrastructure/db/SqliteTripRepository.js';
import { SqlitePaymentRepository } from './infrastructure/db/SqlitePaymentRepository.js';
import { WsRealtimeNotifier } from './infrastructure/realtime/WsRealtimeNotifier.js';
import { createTripsRouter } from './infrastructure/http/tripsRoutes.js';
import { createPaymentsRouter } from './infrastructure/http/paymentsRoutes.js';

export function createServerApp({ dbPath } = {}) {
  const connection = new SQLiteConnection(dbPath ? { dbPath } : undefined);
  const db = connection.getDatabase();

  const tripRepository = new SqliteTripRepository(db);
  const paymentRepository = new SqlitePaymentRepository(db);

  const app = express();
  const server = http.createServer(app);
  const realtimeNotifier = new WsRealtimeNotifier({ server, path: '/ws' });

  const startTrip = new StartTrip({ tripRepository });
  const pauseTrip = new PauseTrip({ tripRepository, paymentRepository });
  const resumeTrip = new ResumeTrip({ tripRepository, paymentRepository });
  const closeTrip = new CloseTrip({ tripRepository, paymentRepository });
  const getActiveTrip = new GetActiveTrip({ tripRepository, paymentRepository });
  const registerPayment = new RegisterPayment({
    tripRepository,
    paymentRepository,
    realtimeNotifier,
  });

  app.use(express.json());

  const publicDir = path.resolve(process.cwd(), 'public');
  app.use(express.static(publicDir));

  app.get('/simulador', (_req, res) => {
    res.sendFile(path.join(publicDir, 'simulador.html'));
  });

  app.use(
    '/api/trips',
    createTripsRouter({
      startTrip,
      pauseTrip,
      resumeTrip,
      closeTrip,
      getActiveTrip,
      tripRepository,
    })
  );

  app.use(
    '/',
    createPaymentsRouter({
      registerPayment,
      paymentRepository,
    })
  );

  app.use((err, _req, res, _next) => {
    if (err instanceof ValidationError || err instanceof PaymentParseError) {
      return res.status(400).json({ error: err.message, code: err.code });
    }
    if (err instanceof NotFoundError) {
      return res.status(404).json({ error: err.message, code: err.code });
    }
    if (err instanceof ConflictError || err instanceof DuplicatePaymentError) {
      return res.status(409).json({ error: err.message, code: err.code });
    }

    console.error('Error interno no controlado:', err);
    return res.status(500).json({ error: 'Error interno del servidor' });
  });

  return { app, server, connection, realtimeNotifier };
}

const isMainModule =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMainModule) {
  const port = Number(process.env.PORT) || 3000;
  const host = '0.0.0.0';
  const { server, connection, realtimeNotifier } = createServerApp();

  server.listen(port, host, () => {
    console.log(`ViewPay escuchando en http://${host}:${port}`);
  });

  const shutdown = () => {
    realtimeNotifier.close();
    server.close(() => {
      connection.close();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}
