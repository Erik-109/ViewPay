# Estado del Proyecto (ViewPay MVP)

**Fase actual**: F4 — Webhook, Deduplicación, WebSocket y Simulador  
**Última actualización**: 2026-12-13  
**Estado**: `F4 | T04 completada | 4 hechas | 6 pendientes | esperando aprobación para iniciar T05`

## Registro de Decisiones
- **Rectificación MVP aprobada**: Se reemplaza Flutter por Web App responsiva (vista móvil 9:16) + Backend Node.js v24 (`express` + `ws` + `node:sqlite`). Se descartan RF11 (lector Yape nativo) y RF12 (voz). Se añaden pruebas unitarias (`T09`) y de carga (`T10`).
- **T02 verificada**: `npm test` (4/4 pruebas en verde) con `node:sqlite`, `PRAGMA foreign_keys = ON`, `UNIQUE(dedupe_key)` y capa `domain` 100% en JS puro.
- **T03 verificada**: Casos de uso `src/application/trips/`, API `/api/trips` en `src/server.js` (`0.0.0.0:3000`) y shell móvil 9:16 en `public/` verificados con `npm test` (4/4) y prueba HTTP end-to-end.
- **T04 verificada**: `RegisterPayment`, `WsRealtimeNotifier`, `POST /webhook/yape`, `GET /api/payments`, feed WebSocket en `/` y `/simulador` verificados (`npm test` 4/4 + prueba real de pago válido, duplicado y fuera de viaje por WS).

## Checklist de Tareas
- [x] **T01** — Documentación base SDD (`AGENTS.md`, `specs/01-requirements.md`, `specs/02-design.md`, `specs/03-tasks.md`, `specs/progress.md`)
- [x] **T02** — Base Node.js v24, dominio puro y persistencia SQLite
- [x] **T03** — Gestión de viajes y shell UI móvil 9:16
- [x] **T04** — Webhook real, parser, deduplicación, WebSocket y simulador
- [ ] **T05** — Check de pago atendido y total en vivo
- [ ] **T06** — Geolocalización, Haversine y `paraderos.json`
- [ ] **T07** — Historial de viajes, total del día y Asistente de caja
- [ ] **T08** — Pantalla "Base de datos" de solo lectura en vivo
- [ ] **T09** — Pruebas unitarias (`node:test`)
- [ ] **T10** — Pruebas de carga locales
