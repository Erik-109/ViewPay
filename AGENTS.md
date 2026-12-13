# AGENTS.md — Reglas Permanentes de ViewPay

## 1. Arquitectura en Capas (Estricta)
- `src/domain/`: JS puro (ESM). Entidades, parser, deduplicación, cálculo Haversine y puertos. **Prohibido** importar `express`, `ws`, `node:sqlite`, `fs` o APIs del DOM.
- `src/application/`: Casos de uso. Orquesta entidades y puertos; no conoce SQL ni HTTP.
- `src/infrastructure/`: Adaptadores concretos (Express, WebSockets `ws`, SQLite vía `node:sqlite`, lector de `paraderos.json`, simulador).
- `src/presentation/` (servido estáticamente como Web App): HTML/CSS/JS limpio, vista móvil responsiva **9:16**, sin frameworks pesados ni build complejo.

## 2. Reglas de Negocio y Datos
- **Dinero siempre en céntimos (`INTEGER`)**: ej. `S/ 1.50` = `150`. Prohibido usar punto flotante para almacenar o sumar montos.
- **SQLite real**: `PRAGMA foreign_keys = ON;`, restricciones `CHECK` en estados y `UNIQUE` en `dedupe_key`. Sin listas en memoria como sustituto de persistencia.
- **Sin servicios ni librerías de pago**: todo es local, gratuito y ejecutable offline/localhost.

## 3. Alcance MVP (Rectificación Aprobada)
- **Incluye**: Web App responsiva (9:16), Backend Node.js v24 (Express + `ws` + SQLite), RF01–RF10, RF13, Webhook + WebSocket reales, pruebas unitarias y pruebas de carga locales.
- **Excluye**: Flutter, RF11 (lector nativo Yape), RF12 (voz), login/autenticación, nube, colas distribuidas (RabbitMQ/Kafka) e IA real.

## 4. Flujo de Trabajo SDD
- No escribir código de aplicación sin especificación aprobada en `specs/`.
- Trabajar **una sola tarea a la vez** (`specs/03-tasks.md`) y no avanzar a la siguiente sin aprobación explícita.
- Al cerrar cada tarea, actualizar `specs/progress.md` y verificar criterios de aceptación con comandos reales.
