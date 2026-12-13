# 01 - Especificación de Requisitos (MVP ViewPay)

> **Rectificación vigente**: Por límite de tiempo (24 h) y espacio en disco, el MVP se implementa como **Web App móvil responsiva (9:16)** con backend real en **Node.js v24 (Express + WebSockets `ws` + SQLite)** y frontend en **HTML/CSS/JS limpio**. Se descartan RF11 (lector nativo Yape) y RF12 (aviso por voz), y se incorporan pruebas unitarias y pruebas de carga locales.

## Requisitos Funcionales

### RF01 — Gestión de viajes (IDA / VUELTA)
- **Dado** que no existe ningún viaje activo ni pausado, **cuando** el conductor inicia un viaje seleccionando dirección `IDA` o `VUELTA`, **entonces** se crea un viaje en SQLite con estado `ACTIVE` y hora de inicio.
- **Dado** que existe un viaje `ACTIVE` o `PAUSED`, **cuando** se intenta iniciar otro viaje, **entonces** el sistema rechaza la operación (solo uno abierto a la vez).
- **Dado** un viaje `ACTIVE`, **cuando** el conductor lo pausa, reanuda o cierra, **entonces** su estado cambia respectivamente a `PAUSED`, `ACTIVE` o `CLOSED` (registrando `ended_at` al cerrar).

### RF02 — Recepción en tiempo real por Webhook y WebSocket
- **Dado** un cliente conectado por WebSocket al backend, **cuando** llega un pago válido vía Webhook (`POST /api/webhooks/payment`) o desde el simulador integrado, **entonces** el backend persiste el pago en SQLite y lo emite por WebSocket para mostrarse al instante en la UI móvil sin recargar la página.

### RF03 — Parseo de notificación de pago
- **Dado** un texto de notificación (ej. `"MARIA LOPEZ te envió un pago por S/ 2.50. El cód. de seguridad es: 419"`), **cuando** el parser lo procesa, **entonces** extrae `payer_name`, `amount_cents` (entero en céntimos, ej. `250`) y `security_code` (`419` o `NULL` si no viene).
- **Dado** un texto con formato inválido o sin monto positivo, **cuando** se intenta parsear, **entonces** se rechaza con error controlado y no se inserta en SQLite.

### RF04 — Deduplicación de notificaciones
- **Dado** un pago ya registrado con un `dedupe_key` único, **cuando** llega exactamente la misma notificación repetida (mismo identificador/payload de evento), **entonces** SQLite/dominio la rechaza o ignora sin duplicar el registro ni alterar el total.
- **Dado** un segundo pago distinto con el mismo nombre y monto (pero distinto evento/marca temporal/código/idempotency key), **cuando** ingresa al sistema, **entonces** genera un `dedupe_key` distinto y sí se registra.

### RF05 — Asociación al viaje activo
- **Dado** un viaje en estado `ACTIVE`, **cuando** se registra un pago, **entonces** se guarda con `trip_id` igual al ID de ese viaje.
- **Dado** que no hay viaje activo o el viaje actual está `PAUSED`, **cuando** se registra un pago, **entonces** se guarda con `trip_id = NULL` y se etiqueta en la UI como `"Fuera de viaje"`.

### RF06 — Geolocalización y paradero más cercano
- **Dado** que el proveedor de ubicación entrega `lat` y `lng` (GPS del navegador o ruta simulada), **cuando** se registra un pago, **entonces** se calcula por distancia Haversine el paradero más cercano de `paraderos.json` y se guardan `lat`, `lng` y `stop_name`.
- **Dado** que la ubicación no está disponible, **cuando** se registra un pago, **entonces** el pago se guarda igual con `lat = NULL`, `lng = NULL` y `stop_name = "Ubicación no disponible"`.

### RF07 — Validación / Atención del pago (Check)
- **Dado** un pago en estado `PENDING`, **cuando** el conductor presiona el botón de check, **entonces** su estado cambia a `ATTENDED`, se guarda `attended_at`, el botón queda bloqueado y el cambio se persiste en SQLite y se refleja por WebSocket.
- **Dado** un pago ya en estado `ATTENDED`, **cuando** se intenta atender de nuevo, **entonces** la operación es rechazada/idempotente y no altera `attended_at`.

### RF08 — Total recaudado del viaje
- **Dado** un viaje `ACTIVE` o `PAUSED`, **cuando** llegan pagos asociados a ese viaje, **entonces** la pantalla principal muestra en vivo el total recaudado (calculado en céntimos desde `payments`).
- **Dado** un viaje que pasa a `CLOSED`, **cuando** finaliza, **entonces** se muestra el resumen del viaje con total recaudado y cantidad de pagos.

### RF09 — Historial de viajes y total del día
- **Dado** uno o más viajes registrados en SQLite, **cuando** el conductor abre la pestaña/vista de historial, **entonces** visualiza la lista de viajes (dirección, estado, horario, cantidad de pagos, subtotal) y el total recaudado del día actual.

### RF10 — Asistente de caja (sin IA)
- **Dado** el botón flotante `"Asistente de caja"` abajo a la derecha, **cuando** el conductor envía **cualquier mensaje**, **entonces** el sistema consulta SQLite y responde con el total recaudado y número de pagos del viaje activo (o del último viaje cerrado si no hay uno activo; si no existe ninguno, lo indica explícitamente).

### RF13 — Pantalla "Base de datos" (solo lectura)
- **Dado** la vista `"Base de datos"` de solo lectura, **cuando** el usuario la abre o llega/cambia un pago por WebSocket, **entonces** muestra las tablas `trips` y `payments` con su conteo de registros y filas actualizadas en vivo directamente desde SQLite.

## Requisitos No Funcionales (Calidad y Rendimiento)

### RNF-01 — Pruebas unitarias de dominio y aplicación
- **Dado** la suite de pruebas en `node:test`, **cuando** se ejecuta `npm test`, **entonces** todas las pruebas de parser, deduplicación, aritmética en céntimos, Haversine, reglas de viaje y atención pasan al 100% sin depender de Express ni SQLite.

### RNF-02 — Pruebas de carga locales
- **Dado** el servidor local levantado (Express + `ws` + SQLite), **cuando** se ejecuta el script de carga concurrente simulando ráfagas de webhooks (incluyendo duplicados intencionales) con clientes WebSocket conectados, **entonces** el sistema responde sin caídas, mantiene cero duplicados en `dedupe_key`, conserva consistencia exacta de totales en SQLite y reporta latencia y tasa de éxito.

## Fuera del MVP
- App Flutter nativa, lector real de notificaciones Android (RF11), aviso por voz (RF12), login/cuentas, nube, colas externas (RabbitMQ/Kafka), pasarelas de pago e IA/LLM real.
