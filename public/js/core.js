const Core = (() => {
  const state = {
    participant: null,
    currentScreen: 'home',
    currentGame: null,
    adminToken: null,
    settings: { theme: 'dark', fontSize: 'normal', colorblind: false, sound: true }
  };

  async function apiRequest(endpoint, options) {
    const opts = options || {};
    const headers = { 'Content-Type': 'application/json' };
    if (state.participant) headers['X-Participant-Id'] = state.participant.id;
    if (state.adminToken) headers.Authorization = 'Bearer ' + state.adminToken;
    const response = await fetch('/api' + endpoint, Object.assign({}, opts, { headers }));
    if (!response.ok) {
      const payload = await response.json().catch(() => ({ error: 'Error de red' }));
      throw new Error(payload.error || 'Error desconocido');
    }
    return response.json();
  }

  function navigate(screenId) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    const target = document.getElementById('screen-' + screenId);
    if (!target) return;
    target.classList.add('active');
    state.currentScreen = screenId;
    window.scrollTo(0, 0);
    AudioSystem.transition();
  }

  function showToast(message, type, duration) {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = 'toast ' + (type || 'info');
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      setTimeout(() => toast.remove(), 320);
    }, duration || 3200);
  }

  function showModal(node) {
    const content = document.getElementById('modal-content');
    content.textContent = '';
    content.appendChild(node);
    document.getElementById('modal-overlay').classList.remove('hidden');
  }

  function hideModal() {
    document.getElementById('modal-overlay').classList.add('hidden');
  }

  function saveSession() {
    try {
      if (state.participant) localStorage.setItem('baec_participant', JSON.stringify(state.participant));
      localStorage.setItem('baec_settings', JSON.stringify(state.settings));
    } catch (err) { /* almacenamiento no disponible */ }
  }

  function loadSession() {
    try {
      const saved = localStorage.getItem('baec_participant');
      if (saved) state.participant = JSON.parse(saved);
      const settings = localStorage.getItem('baec_settings');
      if (settings) Object.assign(state.settings, JSON.parse(settings));
    } catch (err) { /* datos corruptos ignorados */ }
  }

  function clearSession() {
    state.participant = null;
    try { localStorage.removeItem('baec_participant'); } catch (err) { /* noop */ }
  }

  function applySettings() {
    document.documentElement.setAttribute('data-theme', state.settings.theme);
    document.documentElement.setAttribute('data-colorblind', String(state.settings.colorblind));
    document.body.classList.remove('font-size-small', 'font-size-large', 'font-size-xlarge');
    if (state.settings.fontSize !== 'normal') document.body.classList.add('font-size-' + state.settings.fontSize);
    AudioSystem.setEnabled(state.settings.sound);
    const soundBtn = document.getElementById('btn-sound-toggle');
    if (soundBtn) soundBtn.textContent = state.settings.sound ? 'S' : 'M';
  }

  function formatTime(ms) {
    const total = Math.max(0, Math.floor(ms / 1000));
    const mins = Math.floor(total / 60);
    const secs = total % 60;
    return String(mins).padStart(2, '0') + ':' + String(secs).padStart(2, '0');
  }

  function randomInt(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }
  function shuffle(list) {
    const copy = list.slice();
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = copy[i]; copy[i] = copy[j]; copy[j] = tmp;
    }
    return copy;
  }
  function clamp(value, min, max) { return Math.max(min, Math.min(max, value)); }
  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  return { state, apiRequest, navigate, showToast, showModal, hideModal, saveSession, loadSession,
    clearSession, applySettings, formatTime, randomInt, shuffle, clamp, element };
})();