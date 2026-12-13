# Estado del Proyecto (ViewPay MVP)

**Fase actual**: F2 — Dominio y Persistencia SQLite  
**Última actualización**: 2026-12-13  
**Estado**: `F2 | T02 completada | 2 hechas | 8 pendientes | esperando aprobación para iniciar T03`

## Registro de Decisiones
- **Rectificación MVP aprobada**: Se reemplaza Flutter por Web App responsiva (vista móvil 9:16) + Backend Node.js v24 (`express` + `ws` + `node:sqlite`). Se descartan RF11 (lector Yape nativo) y RF12 (voz). Se añaden pruebas unitarias (`T09`) y de carga (`T10`).
- **T02 verificada**: `npm test` (4/4 pruebas en verde) con `node:sqlite`, `PRAGMA foreign_keys = ON`, `UNIQUE(dedupe_key)` y capa `domain` 100% en JS puro.

## Checklist de Tareas
- [x] **T01** — Documentación base SDD (`AGENTS.md`, `specs/01-requirements.md`, `specs/02-design.md`, `specs/03-tasks.md`, `specs/progress.md`)
- [x] **T02** — Base Node.js v24, dominio puro y persistencia SQLite
- [ ] **T03** — Gestión de viajes y shell UI móvil 9:16
- [ ] **T04** — Webhook real, parser, deduplicación, WebSocket y simulador
- [ ] **T05** — Check de pago atendido y total en vivo
- [ ] **T06** — Geolocalización, Haversine y `paraderos.json`
- [ ] **T07** — Historial de viajes, total del día y Asistente de caja
- [ ] **T08** — Pantalla "Base de datos" de solo lectura en vivo
- [ ] **T09** — Pruebas unitarias (`node:test`)
- [ ] **T10** — Pruebas de carga locales
