(function () {
  const STEP_COUNT = 4;
  const START_TIMER_SECONDS = 5 * 60;

  const els = {
    ritualCard: document.getElementById('ritual-card'),
    stepsContainer: document.getElementById('steps-container'),
    startBtn: document.getElementById('start-ritual-btn'),

    timerCard: document.getElementById('timer-card'),
    timerDisplay: document.getElementById('timer-display'),
    pauseBtn: document.getElementById('timer-pause-btn'),
    skipBtn: document.getElementById('timer-skip-btn'),

    sessionCard: document.getElementById('session-card'),
    sessionClock: document.getElementById('session-clock'),
    endSessionBtn: document.getElementById('end-session-btn'),

    topCard: document.getElementById('top-list'),
    historyCard: document.getElementById('history-list'),

    modalOverlay: document.getElementById('end-modal-overlay'),
    modalNote: document.getElementById('end-modal-note'),
    modalConfirm: document.getElementById('end-modal-confirm'),
    modalSkip: document.getElementById('end-modal-skip')
  };

  const STEPS = [
    'Налил кофе или чай',
    'Открыл IDE на проекте',
    'Просмотрел git log за вчера',
    'Включил lofi-плейлист'
  ];

  let checkedSteps = new Array(STEP_COUNT).fill(false);
  let startTimerInterval = null;
  let startTimerRemaining = START_TIMER_SECONDS;
  let startTimerRunning = false;

  let sessionInterval = null;
  let activeSessionId = null;
  let activeSessionStart = null;
  let pendingNoteSessionId = null;

  function fmt(seconds) {
    const s = Math.max(0, Math.floor(seconds));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    if (h > 0) {
      return `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
    }
    return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  }

  function fmtDuration(totalSeconds) {
    if (totalSeconds == null) return '—';
    const h = Math.floor(totalSeconds / 3600);
    const m = Math.floor((totalSeconds % 3600) / 60);
    if (h > 0) return `${h} ч ${m} мин`;
    return `${m} мин`;
  }

  function fmtDate(isoString) {
    if (!isoString) return '';
    const d = new Date(isoString);
    return d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' }) + ', ' +
      d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
  }

  // ---------- Ритуал ----------
  function renderSteps() {
    els.stepsContainer.innerHTML = '';
    STEPS.forEach((label, i) => {
      const row = document.createElement('label');
      row.className = 'step-row' + (checkedSteps[i] ? ' checked' : '');
      row.innerHTML = `<input type="checkbox" data-i="${i}" ${checkedSteps[i] ? 'checked' : ''} /><span>${label}</span>`;
      els.stepsContainer.appendChild(row);
    });
    const allChecked = checkedSteps.every(Boolean);
    els.startBtn.disabled = !allChecked;
  }

  els.stepsContainer.addEventListener('change', (e) => {
    const i = parseInt(e.target.dataset.i, 10);
    if (Number.isNaN(i)) return;
    checkedSteps[i] = e.target.checked;
    renderSteps();
  });

  els.startBtn.addEventListener('click', () => {
    els.ritualCard.classList.add('hidden');
    els.timerCard.classList.remove('hidden');
    startStartTimer();
  });

  // ---------- Таймер запуска (5 минут) ----------
  function startStartTimer() {
    startTimerRunning = true;
    startTimerInterval = setInterval(() => {
      startTimerRemaining -= 1;
      els.timerDisplay.textContent = fmt(startTimerRemaining);
      if (startTimerRemaining <= 0) {
        clearInterval(startTimerInterval);
        proceedToSession();
      }
    }, 1000);
  }

  els.pauseBtn.addEventListener('click', () => {
    if (startTimerRunning) {
      clearInterval(startTimerInterval);
      startTimerRunning = false;
      els.pauseBtn.textContent = 'Продолжить';
    } else {
      startTimerRunning = true;
      startTimerInterval = setInterval(() => {
        startTimerRemaining -= 1;
        els.timerDisplay.textContent = fmt(startTimerRemaining);
        if (startTimerRemaining <= 0) {
          clearInterval(startTimerInterval);
          proceedToSession();
        }
      }, 1000);
      els.pauseBtn.textContent = 'Пауза';
    }
  });

  els.skipBtn.addEventListener('click', () => {
    clearInterval(startTimerInterval);
    proceedToSession();
  });

  function proceedToSession() {
    els.timerCard.classList.add('hidden');
    els.sessionCard.classList.remove('hidden');
    beginOrResumeSession();
  }

  // ---------- Активная сессия ----------
  async function beginOrResumeSession() {
    try {
      const res = await fetch('/api/sessions/start', { method: 'POST' });
      if (!res.ok) throw new Error('start failed');
      const data = await res.json();
      activeSessionId = data.sessionId;
      activeSessionStart = new Date(data.startedAt);
      runSessionClock();
    } catch (e) {
      els.sessionClock.innerHTML = '<p class="empty-hint">Не удалось связаться с сервером. Проверь, что Ktor и Postgres запущены.</p>';
    }
  }

  function runSessionClock() {
    if (sessionInterval) clearInterval(sessionInterval);
    sessionInterval = setInterval(updateClockDisplay, 1000);
    updateClockDisplay();
  }

  function updateClockDisplay() {
    if (!activeSessionStart) return;
    const elapsed = Math.floor((Date.now() - activeSessionStart.getTime()) / 1000);
    els.sessionClock.innerHTML = `
      <div class="big-time">${fmt(elapsed)}</div>
      <div class="label"><span class="session-status-dot"></span>сессия активна</div>
    `;
  }

  els.endSessionBtn.addEventListener('click', () => {
    pendingNoteSessionId = activeSessionId;
    els.modalOverlay.classList.remove('hidden');
    els.modalNote.value = '';
    els.modalNote.focus();
  });

  async function finishSession(note) {
    if (!pendingNoteSessionId) return;
    try {
      const res = await fetch(`/api/sessions/${pendingNoteSessionId}/end`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ note: note || null })
      });
      if (!res.ok) throw new Error('end failed');
    } catch (e) {
      // даже если сеть подвисла, сворачиваем UI — данные на сервере уже считались по времени старта
    }
    clearInterval(sessionInterval);
    els.modalOverlay.classList.add('hidden');
    activeSessionId = null;
    activeSessionStart = null;
    pendingNoteSessionId = null;

    // сброс UI на начальный экран ритуала для следующей сессии
    checkedSteps = new Array(STEP_COUNT).fill(false);
    startTimerRemaining = START_TIMER_SECONDS;
    els.timerDisplay.textContent = fmt(START_TIMER_SECONDS);
    els.pauseBtn.textContent = 'Пауза';
    renderSteps();

    els.sessionCard.classList.add('hidden');
    els.ritualCard.classList.remove('hidden');

    loadTopThree();
    loadHistory();
  }

  els.modalConfirm.addEventListener('click', () => finishSession(els.modalNote.value.trim()));
  els.modalSkip.addEventListener('click', () => finishSession(null));

  // ---------- Топ-3 ----------
  async function loadTopThree() {
    try {
      const res = await fetch('/api/sessions/top');
      const data = await res.json();
      if (!data.length) {
        els.topCard.innerHTML = '<p class="empty-hint">Пока нет завершённых сессий — начни первую</p>';
        return;
      }
      const medals = ['I', 'II', 'III'];
      els.topCard.innerHTML = data.map((s, i) => `
        <div class="top-row">
          <div class="top-rank">${medals[i]}</div>
          <div class="top-info">
            <div class="top-duration">${fmtDuration(s.durationSeconds)}</div>
            <div class="top-date">${fmtDate(s.startedAt)}</div>
          </div>
        </div>
      `).join('');
    } catch (e) {
      els.topCard.innerHTML = '<p class="empty-hint">Не удалось загрузить рекорды</p>';
    }
  }

  // ---------- История ----------
  async function loadHistory() {
    try {
      const res = await fetch('/api/sessions/history');
      const data = await res.json();
      if (!data.length) {
        els.historyCard.innerHTML = '<p class="empty-hint">История пока пуста</p>';
        return;
      }
      els.historyCard.innerHTML = data.map(s => `
        <div class="history-row">
          <div>
            <div class="history-date">${fmtDate(s.startedAt)}</div>
            ${s.note ? `<div class="history-note">${escapeHtml(s.note)}</div>` : ''}
          </div>
          <div class="history-duration">${fmtDuration(s.durationSeconds)}</div>
        </div>
      `).join('');
    } catch (e) {
      els.historyCard.innerHTML = '<p class="empty-hint">Не удалось загрузить историю</p>';
    }
  }

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  // ---------- Восстановление активной сессии после перезагрузки страницы ----------
  async function checkActiveSessionOnLoad() {
    try {
      const res = await fetch('/api/sessions/active');
      if (res.status === 204) return false;
      const data = await res.json();
      activeSessionId = data.sessionId;
      activeSessionStart = new Date(data.startedAt);
      els.ritualCard.classList.add('hidden');
      els.timerCard.classList.add('hidden');
      els.sessionCard.classList.remove('hidden');
      runSessionClock();
      return true;
    } catch (e) {
      return false;
    }
  }

  // ---------- Инициализация ----------
  renderSteps();
  els.timerDisplay.textContent = fmt(START_TIMER_SECONDS);
  loadTopThree();
  loadHistory();
  checkActiveSessionOnLoad();
})();
