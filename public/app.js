const state = {
  trip: null,
  stats: { totalCents: 0, count: 0 },
  payments: [],
  busy: false,
};

const els = {
  wsStatus: document.getElementById('ws-status'),
  tripBadge: document.getElementById('trip-badge'),
  tripMeta: document.getElementById('trip-meta'),
  errorBanner: document.getElementById('error-banner'),
  tripTotal: document.getElementById('trip-total'),
  tripCount: document.getElementById('trip-count'),
  controlsIdle: document.getElementById('controls-idle'),
  controlsOpen: document.getElementById('controls-open'),
  btnStartIda: document.getElementById('btn-start-ida'),
  btnStartVuelta: document.getElementById('btn-start-vuelta'),
  btnPauseResume: document.getElementById('btn-pause-resume'),
  btnCloseTrip: document.getElementById('btn-close-trip'),
  paymentsList: document.getElementById('payments-list'),
  summaryModal: document.getElementById('summary-modal'),
  summaryDirection: document.getElementById('summary-direction'),
  summaryTotal: document.getElementById('summary-total'),
  summaryCount: document.getElementById('summary-count'),
  btnCloseModal: document.getElementById('btn-close-modal'),
};

function formatSoles(totalCents) {
  const safeCents = Number.isInteger(totalCents) ? totalCents : 0;
  return `S/ ${(safeCents / 100).toFixed(2)}`;
}

function formatTime(isoString, withSeconds = false) {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return date.toLocaleTimeString('es-PE', {
    hour: '2-digit',
    minute: '2-digit',
    ...(withSeconds ? { second: '2-digit' } : {}),
  });
}

function showError(message) {
  if (!message) {
    els.errorBanner.textContent = '';
    els.errorBanner.classList.add('hidden');
    return;
  }
  els.errorBanner.textContent = message;
  els.errorBanner.classList.remove('hidden');
}

function setBusy(busy) {
  state.busy = busy;
  [
    els.btnStartIda,
    els.btnStartVuelta,
    els.btnPauseResume,
    els.btnCloseTrip,
  ].forEach((btn) => {
    btn.disabled = busy;
  });
}

function renderPayments() {
  if (state.payments.length === 0) {
    els.paymentsList.innerHTML = '<p class="payments-empty">Aún no hay pagos registrados.</p>';
    return;
  }

  els.paymentsList.innerHTML = '';
  for (const payment of state.payments) {
    const card = document.createElement('article');
    card.className = 'payment-card';

    const top = document.createElement('div');
    top.className = 'payment-top';

    const payer = document.createElement('span');
    payer.className = 'payment-payer';
    payer.textContent = payment.payerName;

    const amount = document.createElement('span');
    amount.className = 'payment-amount';
    amount.textContent = payment.amountFormatted || formatSoles(payment.amountCents);

    top.append(payer, amount);

    const meta = document.createElement('div');
    meta.className = 'payment-meta';

    const timeSpan = document.createElement('span');
    timeSpan.textContent = formatTime(payment.receivedAt, true);
    meta.appendChild(timeSpan);

    if (payment.securityCode) {
      const codeTag = document.createElement('span');
      codeTag.className = 'tag tag-code';
      codeTag.textContent = `Cód: ${payment.securityCode}`;
      meta.appendChild(codeTag);
    }

    if (payment.tripId === null) {
      const offTripTag = document.createElement('span');
      offTripTag.className = 'tag tag-offtrip';
      offTripTag.textContent = 'Fuera de viaje';
      meta.appendChild(offTripTag);
    }

    const srcTag = document.createElement('span');
    srcTag.className = 'tag tag-source';
    srcTag.textContent = payment.source;
    meta.appendChild(srcTag);

    card.append(top, meta);
    els.paymentsList.appendChild(card);
  }
}

function render() {
  const { trip, stats } = state;

  els.tripTotal.textContent = formatSoles(stats.totalCents);
  els.tripCount.textContent = `${stats.count} ${stats.count === 1 ? 'pago' : 'pagos'}`;

  els.tripBadge.className = 'badge';
  if (!trip) {
    els.tripBadge.classList.add('badge-idle');
    els.tripBadge.textContent = 'SIN VIAJE';
    els.tripMeta.textContent = 'Inicia un viaje para registrar pagos';
    els.controlsIdle.classList.remove('hidden');
    els.controlsOpen.classList.add('hidden');
  } else {
    els.controlsIdle.classList.add('hidden');
    els.controlsOpen.classList.remove('hidden');

    if (trip.status === 'ACTIVE') {
      els.tripBadge.classList.add('badge-active');
      els.tripBadge.textContent = `ACTIVO · ${trip.direction}`;
      els.btnPauseResume.textContent = 'Pausar';
    } else {
      els.tripBadge.classList.add('badge-paused');
      els.tripBadge.textContent = `EN PAUSA · ${trip.direction}`;
      els.btnPauseResume.textContent = 'Reanudar';
    }

    els.tripMeta.textContent = `Viaje #${trip.id} · Iniciado a las ${formatTime(trip.startedAt)}`;
  }

  renderPayments();
}

async function apiRequest(url, options = {}) {
  const response = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || 'Error en la operación');
  }
  return data;
}

async function loadInitialState() {
  showError('');
  try {
    const activeData = await apiRequest('/api/trips/active');
    state.trip = activeData.trip;
    state.stats = activeData.stats || { totalCents: 0, count: 0 };

    const paymentsData = await apiRequest('/api/payments');
    const allPayments = paymentsData.payments || [];
    state.payments = state.trip
      ? allPayments.filter((p) => p.tripId === state.trip.id || p.tripId === null)
      : allPayments.filter((p) => p.tripId === null);

    render();
  } catch (err) {
    showError(err.message);
  }
}

function connectWebSocket() {
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  const ws = new WebSocket(`${protocol}//${window.location.host}/ws`);

  ws.addEventListener('open', () => {
    els.wsStatus.textContent = 'En vivo';
    els.wsStatus.className = 'ws-pill ws-online';
  });

  ws.addEventListener('message', (event) => {
    try {
      const msg = JSON.parse(event.data);
      if (msg.event === 'PaymentRegistered' && msg.payload?.payment) {
        const incoming = msg.payload.payment;
        if (!state.payments.some((p) => p.id === incoming.id)) {
          state.payments.unshift(incoming);
        }
        if (state.trip && incoming.tripId === state.trip.id && msg.payload.tripStats) {
          state.stats = msg.payload.tripStats;
        }
        render();
      }
    } catch {
      // Ignora mensajes WS malformados
    }
  });

  ws.addEventListener('close', () => {
    els.wsStatus.textContent = 'Reconectando...';
    els.wsStatus.className = 'ws-pill ws-offline';
    setTimeout(connectWebSocket, 2000);
  });
}

async function handleStartTrip(direction) {
  if (state.busy) return;
  showError('');
  setBusy(true);
  try {
    const data = await apiRequest('/api/trips', {
      method: 'POST',
      body: JSON.stringify({ direction }),
    });
    state.trip = data.trip;
    state.stats = data.stats;
    state.payments = state.payments.filter((p) => p.tripId === null);
    render();
  } catch (err) {
    showError(err.message);
  } finally {
    setBusy(false);
  }
}

async function handlePauseOrResume() {
  if (state.busy || !state.trip) return;
  showError('');
  setBusy(true);
  try {
    const action = state.trip.status === 'ACTIVE' ? 'pause' : 'resume';
    const data = await apiRequest(`/api/trips/${state.trip.id}/${action}`, {
      method: 'PATCH',
    });
    state.trip = data.trip;
    state.stats = data.stats;
    render();
  } catch (err) {
    showError(err.message);
  } finally {
    setBusy(false);
  }
}

async function handleCloseTrip() {
  if (state.busy || !state.trip) return;
  showError('');
  setBusy(true);
  try {
    const data = await apiRequest(`/api/trips/${state.trip.id}/close`, {
      method: 'PATCH',
    });
    state.trip = null;
    state.stats = { totalCents: 0, count: 0 };
    state.payments = state.payments.filter((p) => p.tripId === null);
    render();

    const summary = data.summary;
    els.summaryDirection.textContent = summary.direction;
    els.summaryTotal.textContent = formatSoles(summary.totalCents);
    els.summaryCount.textContent = String(summary.count);
    els.summaryModal.classList.remove('hidden');
  } catch (err) {
    showError(err.message);
  } finally {
    setBusy(false);
  }
}

els.btnStartIda.addEventListener('click', () => handleStartTrip('IDA'));
els.btnStartVuelta.addEventListener('click', () => handleStartTrip('VUELTA'));
els.btnPauseResume.addEventListener('click', handlePauseOrResume);
els.btnCloseTrip.addEventListener('click', handleCloseTrip);
els.btnCloseModal.addEventListener('click', () => {
  els.summaryModal.classList.add('hidden');
});

loadInitialState();
connectWebSocket();
