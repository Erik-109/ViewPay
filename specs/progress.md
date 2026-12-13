# Estado del Proyecto (ViewPay MVP)

**Fase actual**: F1 — Documentación base SDD  
**Última actualización**: 2026-12-13  
**Estado**: `F1 | T01 completada | 1 hechas | 9 pendientes | esperando aprobación de specs para iniciar T02`

## Registro de Decisiones
- **Rectificación MVP aprobada**: Se reemplaza Flutter por Web App responsiva (vista móvil 9:16) + Backend Node.js v24 (`express` + `ws` + `node:sqlite`). Se descartan RF11 (lector Yape nativo) y RF12 (voz). Se añaden pruebas unitarias (`T09`) y de carga (`T10`).

## Checklist de Tareas
- [x] **T01** — Documentación base SDD (`AGENTS.md`, `specs/01-requirements.md`, `specs/02-design.md`, `specs/03-tasks.md`, `specs/progress.md`)
- [ ] **T02** — Base Node.js v24, dominio puro y persistencia SQLite
- [ ] **T03** — Gestión de viajes y shell UI móvil 9:16
- [ ] **T04** — Webhook real, parser, deduplicación, WebSocket y simulador
- [ ] **T05** — Check de pago atendido y total en vivo
- [ ] **T06** — Geolocalización, Haversine y `paraderos.json`
- [ ] **T07** — Historial de viajes, total del día y Asistente de caja
- [ ] **T08** — Pantalla "Base de datos" de solo lectura en vivo
- [ ] **T09** — Pruebas unitarias (`node:test`)
- [ ] **T10** — Pruebas de carga locales
