const state = {
  trip: null,
  stats: { totalCents: 0, count: 0 },
  busy: false,
};

const els = {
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

function formatTime(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString);
  return Number.isNaN(date.getTime())
    ? isoString
    : date.toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' });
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
  const buttons = [
    els.btnStartIda,
    els.btnStartVuelta,
    els.btnPauseResume,
    els.btnCloseTrip,
  ];
  buttons.forEach((btn) => {
    btn.disabled = busy;
  });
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
    return;
  }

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

async function loadActiveTrip() {
  showError('');
  try {
    const data = await apiRequest('/api/trips/active');
    state.trip = data.trip;
    state.stats = data.stats || { totalCents: 0, count: 0 };
    render();
  } catch (err) {
    showError(err.message);
  }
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

loadActiveTrip();
