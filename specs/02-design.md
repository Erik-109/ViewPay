# 02 - Diseño Técnico (ViewPay MVP)

## 1. Arquitectura en Capas + Puertos y Adaptadores

```text
src/
  domain/                  # JS puro (sin Express, ws ni SQLite)
    entities/              # Trip, Payment
    services/              # PaymentParser, DedupeKeyBuilder, Haversine
    ports/                 # TripRepository, PaymentRepository, LocationProvider, RealtimeNotifier
  application/             # Casos de uso (orquestan dominio y puertos)
    trips/                 # StartTrip, PauseTrip, ResumeTrip, CloseTrip, GetTripsSummary
    payments/              # RegisterIncomingPayment, AttendPayment, QueryCashierAssistant
    db/                    # GetDatabaseSnapshot
  infrastructure/          # Adaptadores concretos
    db/                    # SQLiteConnection (node:sqlite), SqliteTripRepository, SqlitePaymentRepository
    http/                  # Express app, rutas REST y Webhook
    realtime/              # WebSocketServer (ws) -> implementa RealtimeNotifier
    location/              # ParaderosJsonProvider (assets/paraderos.json)
    server.js              # Composition root
src/presentation/          # Web App responsiva (vista móvil 9:16, HTML/CSS/JS limpio)
db/schema.sql              # DDL SQLite oficial
assets/paraderos.json      # Catálogo de paraderos de Ayacucho (a validar con el usuario)
tests/
  unit/                    # Pruebas unitarias con node:test
  load/                    # Prueba de carga local contra Webhook + WS + SQLite
```

### Puertos principales (`domain/ports`)
- `TripRepository`: `findOpen()`, `findLatestClosed()`, `findById(id)`, `findAll()`, `save(trip)`, `updateStatus(id, status, endedAt)`.
- `PaymentRepository`: `save(payment)`, `findById(id)`, `findAll()`, `markAttended(id, attendedAt)`, `getStatsByTrip(tripId)`, `getDailyTotalCents(dateIso)`.
- `LocationProvider`: `resolveStop(lat, lng)` → `{ lat, lng, stopName }`.
- `RealtimeNotifier`: `broadcast(eventName, payload)`.

## 2. Flujo en Tiempo Real (Webhook → UI)

```text
Webhook POST /api/webhooks/payment (o Simulador UI)
  -> PaymentParser (extrae nombre, monto en céntimos, código)
  -> DedupeKeyBuilder (genera dedupe_key determinístico del evento)
  -> TripRepository.findOpen() (asocia si status === 'ACTIVE'; si PAUSED/null -> trip_id = NULL)
  -> LocationProvider.resolveStop(lat, lng) (Haversine vs paraderos.json o "Ubicación no disponible")
  -> PaymentRepository.save() en SQLite (UNIQUE dedupe_key previene duplicados)
  -> RealtimeNotifier.broadcast('payment:registered', { payment, tripSummary }) vía ws
  -> UI 9:16 actualiza lista de pagos, total del viaje y vista "Base de datos"
```

## 3. Contratos HTTP y WebSocket

| Canal / Ruta | Propósito |
|---|---|
| `GET /api/trips` | Lista viajes, viaje activo/pausado y total del día |
| `POST /api/trips` | Inicia viaje `{ direction: "IDA" \| "VUELTA" }` |
| `PATCH /api/trips/:id/pause` | Pausa viaje `ACTIVE` |
| `PATCH /api/trips/:id/resume` | Reanuda viaje `PAUSED` |
| `PATCH /api/trips/:id/close` | Cierra viaje (`CLOSED`) y devuelve resumen |
| `POST /api/webhooks/payment` | Ingesta real de pago `{ rawText, eventId?, source?, lat?, lng?, receivedAt? }` |
| `PATCH /api/payments/:id/attend` | Marca `PENDING` → `ATTENDED` |
| `POST /api/assistant/query` | Asistente de caja `{ message }` → consulta SQLite |
| `GET /api/db/snapshot` | Tablas `trips` y `payments` + conteos (solo lectura) |
| `WS /ws` | Eventos `payment:registered`, `payment:attended`, `trip:updated` |

## 4. Modelo de Datos y Diagrama ER

```mermaid
erDiagram
    TRIPS ||--o{ PAYMENTS : "asocia (0..N)"
    TRIPS {
        INTEGER id PK
        TEXT direction "IDA | VUELTA"
        TEXT status "ACTIVE | PAUSED | CLOSED"
        TEXT started_at
        TEXT ended_at "NULL"
    }
    PAYMENTS {
        INTEGER id PK
        INTEGER trip_id FK "NULL"
        TEXT payer_name
        INTEGER amount_cents "céntimos > 0"
        TEXT security_code "NULL"
        TEXT received_at
        TEXT source "WEBHOOK | SIMULATOR"
        TEXT raw_text
        TEXT dedupe_key UK "UNIQUE"
        REAL lat "NULL"
        REAL lng "NULL"
        TEXT stop_name "NULL"
        TEXT status "PENDING | ATTENDED"
        TEXT attended_at "NULL"
    }
```

### Esquema SQLite (`db/schema.sql`)

```sql
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS trips (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  direction TEXT NOT NULL CHECK (direction IN ('IDA', 'VUELTA')),
  status TEXT NOT NULL CHECK (status IN ('ACTIVE', 'PAUSED', 'CLOSED')),
  started_at TEXT NOT NULL,
  ended_at TEXT NULL
);

CREATE TABLE IF NOT EXISTS payments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  trip_id INTEGER NULL,
  payer_name TEXT NOT NULL,
  amount_cents INTEGER NOT NULL CHECK (amount_cents > 0),
  security_code TEXT NULL,
  received_at TEXT NOT NULL,
  source TEXT NOT NULL CHECK (source IN ('WEBHOOK', 'SIMULATOR')),
  raw_text TEXT NOT NULL,
  dedupe_key TEXT NOT NULL UNIQUE,
  lat REAL NULL,
  lng REAL NULL,
  stop_name TEXT NULL,
  status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'ATTENDED')),
  attended_at TEXT NULL,
  FOREIGN KEY (trip_id) REFERENCES trips(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_payments_trip_id ON payments(trip_id);
CREATE INDEX IF NOT EXISTS idx_payments_received_at ON payments(received_at);
```

## 5. MVP vs Arquitectura Objetivo

| Dimensión | MVP Implementado (Web App + Node.js v24) | Arquitectura Objetivo (Documentada) |
|---|---|---|
| Cliente | Web App responsiva móvil (marco 9:16, HTML/CSS/JS) | App móvil nativa multi-unidad (flota) |
| Backend | Monolito modular en capas (Express + `ws` local) | Microservicios / API Gateway distribuido |
| Entrada de pagos | Webhook HTTP local + simulador integrado | Webhooks productivos vía API Gateway |
| Tiempo real | WebSockets (`ws`) directo en memoria | RabbitMQ / Kafka + cluster WebSockets |
| Base de datos | SQLite (`node:sqlite`, archivo local persistente) | PostgreSQL + Redis |
| Geolocalización | GPS navegador / ruta simulada + Haversine + `paraderos.json` | Geocodificación inversa como servicio |
| Asistente | Consultas SQL directas (`Asistente de caja`) | LLM para análisis semántico y glosas |
| Despliegue | `localhost` (cero nube, cero costo) | Infraestructura cloud con TLS y dominio |
