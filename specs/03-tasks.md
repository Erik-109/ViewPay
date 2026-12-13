# 03 - Plan de Tareas (SDD ViewPay)

| ID | Tarea | Requisitos | Archivos clave | Criterio de cierre |
|---|---|---|---|---|
| **T01** | Documentación base SDD (`AGENTS.md` y `specs/*`) | Base SDD | `AGENTS.md`, `specs/*.md` | Los 5 archivos existen, son coherentes y están aprobados. |
| **T02** | Inicializar Node.js v24, capa `domain` pura y persistencia SQLite | RF03, RF04, BD | `package.json`, `db/schema.sql`, `src/domain/**`, `src/infrastructure/db/**` | Esquema con `foreign_keys=ON`, `CHECK` y `UNIQUE(dedupe_key)`; repositorios SQLite operativos sin acoplar `domain`. |
| **T03** | Gestión de viajes (casos de uso + API `/api/trips`) y shell UI móvil 9:16 | RF01, RF08 | `src/application/trips/**`, `src/infrastructure/http/**`, `src/presentation/**` | Permite iniciar (`IDA`/`VUELTA`), pausar, reanudar y cerrar un único viaje activo desde UI 9:16 con resumen al cerrar. |
| **T04** | Webhook real + Parser + Deduplicación + WebSocket (`ws`) + Simulador | RF02, RF03, RF04, RF05 | `src/application/payments/**`, `src/infrastructure/realtime/**`, `src/presentation/**` | `POST /api/webhooks/payment` parsea, deduplica, asocia a viaje activo (o `NULL` si pausado/sin viaje) y empuja por `ws` al instante. |
| **T05** | Check de pago atendido y total en vivo | RF07, RF08 | `src/application/payments/AttendPayment.js`, UI y API `PATCH /attend` | Botón cambia `PENDING` → `ATTENDED` con hora, queda bloqueado y sincronizado en SQLite y `ws`. |
| **T06** | Geolocalización, Haversine y catálogo `paraderos.json` | RF06 | `src/domain/services/Haversine.js`, `src/infrastructure/location/**`, `assets/paraderos.json` | Calcula paradero más cercano (coordenadas reales de Ayacucho a confirmar con usuario) y guarda `"Ubicación no disponible"` sin GPS. |
| **T07** | Historial de viajes, total del día y "Asistente de caja" | RF09, RF10 | `src/application/trips/GetTripsSummary.js`, `QueryCashierAssistant.js`, UI | Historial muestra viajes y total del día; botón flotante responde cualquier mensaje desde SQLite sin IA. |
| **T08** | Pantalla "Base de datos" de solo lectura en vivo | RF13 | `src/application/db/GetDatabaseSnapshot.js`, UI pestaña BD | Muestra tablas `trips` y `payments`, conteo de filas y actualización en vivo vía `ws`. |
| **T09** | Suite de pruebas unitarias (`node:test`) | RNF-01 | `tests/unit/*.test.js` | `npm test` pasa al 100% cubriendo parser, deduplicación, céntimos, Haversine, viajes y atención. |
| **T10** | Pruebas de carga locales (Webhook + SQLite + WebSocket) | RNF-02 | `tests/load/load-test.js` | Ráfaga concurrente con duplicados completa sin errores, 0 duplicados en BD y totales consistentes. |
