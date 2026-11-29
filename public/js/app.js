const App = (() => {
  let selectedMascot = null;
  let expoIndex = 0;

  const SLIDES = [
    { icon: '\u{1F9E0}', title: 'BAEC - Batería de Atención y Evaluación Cognitiva', text: 'Proyecto estudiantil independiente de evaluación y entrenamiento de la atención selectiva, elaborado en el marco de la asignatura de Neuropsicologia del Programa de Psicología.' },
    { icon: '\u{1F3AF}', title: 'Que es la atención selectiva?', text: 'Es la capacidad de focalizar recursos atencionales en estimulos relevantes mientras se inhiben los distractores. Resulta esencial para el aprendizaje, la lectura y la vida cotidiana.' },
    { icon: '\u{1F3AE}', title: 'Seis desafios neurocognitivos', text: 'Búsqueda Visual Selectiva, Cancelación de Estímulos, Stroop Interactivo, Rastreo de Objetivos en Movimiento, Detección de Cambios y Atención Bajo Presión Temporal.' },
    { icon: '\u{1F4CA}', title: 'Metricas registradas', text: 'Precisión, tiempo de reaccion, errores, omisiones, nivel alcanzado, tiempo invertido y rendimiento general. Cada metrica se fundamenta en la neuropsicología cognitiva.' },
    { icon: '\u{1F3C6}', title: 'Gamificacion educativa', text: 'XP, monedas BAEC, logros, insignias, trofeos y logros ocultos, con cinco niveles de progreso que sostienen la practica distribuida y la motivacion.' },
    { icon: '\u{1F98A}', title: 'Mascotas neurocognitivas', text: 'Seis companeros virtuales con personalidad propia ofrecen tutoriales, reacciones y mensajes motivacionales durante toda la experiencia.' },
    { icon: '\u{1F4DC}', title: 'Perfil y certificacion', text: 'Perfil automatico con puntaje general, nivel, ranking, fortalezas, aspectos por fortalecer y recomendaciones educativas, mas certificado descargable. Sin diagnosticos clinicos.' },
    { icon: '\u{1F465}', title: 'Créditos', text: 'Trabajo creado por Britney Zharick Gaviria Acosta, Eliana Yaritza Bambagüe Llanten, Luis Alejandro Anacona Ome y Sofía Catalina Martínez Figueroa. Desarrollo de la plataforma: Luis Alejandro Anacona Ome. Proyecto academico independiente, sin aval institucional.' }
  ];

  function init() {
    Core.loadSession();
    Core.applySettings();
    Admin.restore();
    ParticleSystem.init();
    bindNavigation();
    bindAccessibility();
    if (Core.state.participant) enterHub();
    else Core.navigate('home');
  }

  function bindNavigation() {
    const on = (id, handler) => {
      const node = document.getElementById(id);
      if (node) node.addEventListener('click', handler);
    };

    on('btn-start', () => Core.navigate('register'));
    on('btn-admin-access', () => Core.navigate('admin-login'));
    on('btn-exposition', startExposition);
    on('btn-back-home', () => Core.navigate('home'));
    on('btn-back-home-admin', () => Core.navigate('home'));
    on('btn-confirm-mascot', confirmMascot);
    on('btn-start-game', () => Games.start(Core.state.currentGame));
    on('btn-back-hub', enterHub);
    on('btn-exit-game', () => { Games.cleanup(); enterHub(); });
    on('btn-play-again', () => Games.openTutorial(Core.state.currentGame));
    on('btn-back-hub-results', enterHub);
    on('btn-profile', loadProfile);
    on('btn-achievements', loadAchievements);
    on('btn-ranking', loadRanking);
    on('btn-certificate', () => Certificate.generate());
    on('btn-logout', () => { Games.cleanup(); AudioSystem.stopMusic(); Core.clearSession(); Core.navigate('home'); });
    on('btn-back-hub-profile', enterHub);
    on('btn-back-hub-achievements', enterHub);
    on('btn-back-hub-ranking', enterHub);
    on('btn-back-hub-cert', enterHub);
    on('btn-download-cert', () => Certificate.download());
    on('btn-admin-logout', Admin.logout);
    on('btn-export-pdf', Admin.exportPDF);
    on('btn-export-excel', Admin.exportExcel);
    on('btn-change-pass', Admin.changePassword);
    on('expo-prev', () => moveExpo(-1));
    on('expo-next', () => moveExpo(1));
    on('expo-exit', () => Core.navigate('home'));

    document.getElementById('form-register').addEventListener('submit', register);
    document.getElementById('form-admin-login').addEventListener('submit', e => {
      e.preventDefault();
      Admin.login(document.getElementById('admin-user').value.trim(), document.getElementById('admin-pass').value);
    });

    let searchTimer = null;
    document.getElementById('admin-search').addEventListener('input', e => {
      clearTimeout(searchTimer);
      const value = e.target.value;
      searchTimer = setTimeout(() => Admin.loadParticipants(value, document.getElementById('admin-sort').value), 350);
    });
    document.getElementById('admin-sort').addEventListener('change', e => {
      Admin.loadParticipants(document.getElementById('admin-search').value, e.target.value);
    });

    document.getElementById('modal-overlay').addEventListener('click', e => {
      if (e.target === e.currentTarget) Core.hideModal();
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        Core.hideModal();
        if (Core.state.currentScreen === 'game') { Games.cleanup(); enterHub(); }
      }
      if (Core.state.currentScreen === 'exposition') {
        if (e.key === 'ArrowRight') moveExpo(1);
        if (e.key === 'ArrowLeft') moveExpo(-1);
      }
    });
  }

  function bindAccessibility() {
    document.getElementById('btn-theme').addEventListener('click', () => {
      Core.state.settings.theme = Core.state.settings.theme === 'dark' ? 'light' : 'dark';
      Core.applySettings();
      Core.saveSession();
    });
    const sizes = ['small', 'normal', 'large', 'xlarge'];
    document.getElementById('btn-font-up').addEventListener('click', () => {
      const index = sizes.indexOf(Core.state.settings.fontSize);
      if (index < sizes.length - 1) Core.state.settings.fontSize = sizes[index + 1];
      Core.applySettings();
      Core.saveSession();
    });
    document.getElementById('btn-font-down').addEventListener('click', () => {
      const index = sizes.indexOf(Core.state.settings.fontSize);
      if (index > 0) Core.state.settings.fontSize = sizes[index - 1];
      Core.applySettings();
      Core.saveSession();
    });
    document.getElementById('btn-colorblind').addEventListener('click', () => {
      Core.state.settings.colorblind = !Core.state.settings.colorblind;
      Core.applySettings();
      Core.saveSession();
      Core.showToast(Core.state.settings.colorblind ? 'Modo daltonismo activado' : 'Modo daltonismo desactivado');
    });
    document.getElementById('btn-sound-toggle').addEventListener('click', () => {
      const enabled = AudioSystem.toggle();
      Core.state.settings.sound = enabled;
      Core.applySettings();
      Core.saveSession();
      if (enabled && Core.state.participant) AudioSystem.startMusic();
    });
  }

  async function register(event) {
    event.preventDefault();
    const name = document.getElementById('input-name').value.trim();
    const ageValue = document.getElementById('input-age').value;
    if (name.length < 2) { Core.showToast('Ingresa tu nombre completo', 'error'); return; }
    try {
      const data = await Core.apiRequest('/register', {
        method: 'POST',
        body: JSON.stringify({ name, age: ageValue ? parseInt(ageValue, 10) : null })
      });
      Core.state.participant = data;
      Core.saveSession();
      selectedMascot = null;
      document.getElementById('btn-confirm-mascot').disabled = true;
      Mascots.renderSelectionGrid(document.getElementById('mascot-grid'), id => {
        selectedMascot = id;
        document.getElementById('btn-confirm-mascot').disabled = false;
      });
      Core.navigate('mascot');
    } catch (err) {
      Core.showToast(err.message, 'error');
    }
  }

  async function confirmMascot() {
    if (!selectedMascot) return;
    try {
      await Core.apiRequest('/participant/mascot', {
        method: 'PUT',
        body: JSON.stringify({ mascot: selectedMascot })
      });
      Core.state.participant.mascot = selectedMascot;
      Core.saveSession();
      enterHub();
      AudioSystem.startMusic();
      Core.showToast(Mascots.get(selectedMascot).name + ' es tu companero', 'success');
    } catch (err) {
      Core.showToast(err.message, 'error');
    }
  }

  function enterHub() {
    Games.cleanup();
    Gamification.updateHub();
    Games.renderGrid(document.getElementById('games-grid'));
    Core.navigate('hub');
  }

  async function loadProfile() {
    try {
      const data = await Core.apiRequest('/participant/' + Core.state.participant.id);
      const container = document.getElementById('profile-content');
      container.textContent = '';

      const scoreBox = Core.element('div', 'profile-score');
      scoreBox.appendChild(Core.element('div', 'profile-score-value', String(data.profile.overallScore)));
      scoreBox.appendChild(Core.element('div', null, 'Puntaje general sobre 100'));
      container.appendChild(scoreBox);

      const meta = Core.element('p', null,
        'Nivel: ' + data.participant.level_name
        + ' | Posición en ranking: ' + data.ranking.position + ' de ' + data.ranking.total
        + ' | Desafíos completados: ' + data.results.length);
      meta.style.color = 'var(--text-secondary)';
      meta.style.marginBottom = '1.4rem';
      container.appendChild(meta);

      const grid = Core.element('div');
      container.appendChild(grid);
      Charts.metricGrid(grid, data.profile.gameMetrics);

      const section = (title, items) => {
        if (!items || !items.length) return;
        const block = Core.element('div', 'profile-section');
        block.appendChild(Core.element('h3', null, title));
        const list = Core.element('ul');
        items.forEach(text => list.appendChild(Core.element('li', null, text)));
        block.appendChild(list);
        container.appendChild(block);
      };
      section('Fortalezas', data.profile.strengths);
      section('Aspectos por fortalecer', data.profile.weaknesses);
      section('Recomendaciones educativas', data.profile.recommendations);

      const note = Core.element('p', null,
        'Este perfil es educativo y orientativo. No constituye un diagnóstico clínico neuropsicológico.');
      note.style.fontSize = '.8rem';
      note.style.color = 'var(--text-muted)';
      note.style.marginTop = '1.4rem';
      container.appendChild(note);

      Core.navigate('profile');
    } catch (err) {
      Core.showToast('No fue posible cargar el perfil: ' + err.message, 'error');
    }
  }

  async function loadAchievements() {
    try {
      const data = await Core.apiRequest('/participant/' + Core.state.participant.id);
      Gamification.renderAchievements(data.achievements.map(a => a.achievement_key));
      Core.navigate('achievements');
    } catch (err) {
      Core.showToast('No fue posible cargar los logros', 'error');
    }
  }

  async function loadRanking() {
    try {
      const rows = await Core.apiRequest('/ranking');
      const container = document.getElementById('ranking-list');
      container.textContent = '';
      if (!rows.length) container.appendChild(Core.element('p', null, 'Aun no hay participantes registrados.'));
      const medals = ['\u{1F947}', '\u{1F948}', '\u{1F949}'];
      rows.forEach((p, index) => {
        const row = Core.element('div', 'ranking-item');
        row.appendChild(Core.element('span', 'ranking-pos', index < 3 ? medals[index] : String(index + 1)));
        row.appendChild(Core.element('span', null, Mascots.get(p.mascot).emoji));
        row.appendChild(Core.element('span', 'ranking-name', p.name));
        row.appendChild(Core.element('span', 'ranking-xp', p.xp + ' XP'));
        container.appendChild(row);
      });
      Core.navigate('ranking');
    } catch (err) {
      Core.showToast('No fue posible cargar el ranking', 'error');
    }
  }

  function startExposition() {
    expoIndex = 0;
    renderSlide();
    Core.navigate('exposition');
  }

  function renderSlide() {
    const slide = SLIDES[expoIndex];
    const container = document.getElementById('expo-slide');
    container.textContent = '';
    container.appendChild(Core.element('div', 'expo-icon', slide.icon));
    container.appendChild(Core.element('h2', null, slide.title));
    container.appendChild(Core.element('p', null, slide.text));
    document.getElementById('expo-counter').textContent = (expoIndex + 1) + ' / ' + SLIDES.length;
  }

  function moveExpo(direction) {
    expoIndex = Core.clamp(expoIndex + direction, 0, SLIDES.length - 1);
    renderSlide();
    AudioSystem.transition();
  }

  return { init };
})();

document.addEventListener('DOMContentLoaded', App.init);