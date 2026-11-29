const Games = (() => {
  const CATALOG = [
    { id: 'visual_search', name: 'Búsqueda Visual Selectiva', icon: '\u{1F50D}', desc: 'Encuentra el objetivo entre distractores visuales.', category: 'Atencion selectiva visual' },
    { id: 'cancellation', name: 'Cancelación de Estímulos', icon: '\u{270F}', desc: 'Marca todos los estimulos objetivo de la cuadricula.', category: 'Atencion sostenida' },
    { id: 'stroop', name: 'Stroop Interactivo', icon: '\u{1F3A8}', desc: 'Identifica el COLOR de la tinta, no la palabra.', category: 'Control inhibitorio' },
    { id: 'tracking', name: 'Rastreo de Objetivos en Movimiento', icon: '\u{1F3AF}', desc: 'Sigue los objetivos en movimiento y seleccionalos.', category: 'Atencion dividida' },
    { id: 'change_detection', name: 'Detección de Cambios', icon: '\u{1F504}', desc: 'Memoriza la escena y detecta que cambio.', category: 'Memoria visual y atencion' },
    { id: 'time_pressure', name: 'Atención Bajo Presión Temporal', icon: '\u{23F1}', desc: 'Responde o inhibe antes de que el tiempo se agote.', category: 'Velocidad de procesamiento' }
  ];

  const TUTORIALS = {
    visual_search: { text: 'Debes localizar un estimulo objetivo entre multiples distractores. Se evalua tu capacidad de filtrar informacion irrelevante.', steps: ['Observa el objetivo en la parte superior.', 'Buscalo en la cuadricula.', 'Haz clic sobre el cuando lo encuentres.', 'Cada nivel aumenta distractores y reduce el tiempo.'] },
    cancellation: { text: 'Marca todos los estimulos que coincidan con el objetivo indicado. Es una tarea clasica de atencion sostenida y selectiva.', steps: ['Identifica la letra objetivo.', 'Haz clic en todas las coincidencias.', 'Evita marcar letras incorrectas.', 'Completa la cuadricula antes de que termine el tiempo.'] },
    stroop: { text: 'El efecto Stroop evalua control inhibitorio: veras palabras de colores escritas en un color distinto. Debes reportar el color de la tinta.', steps: ['Lee la instruccion: identifica el COLOR.', 'Observa la palabra mostrada.', 'Selecciona el color en que esta escrita.', 'Responde rapido pero con precision.'] },
    tracking: { text: 'Varios objetos se moveran por la pantalla. Algunos seran objetivos, resaltados al inicio. Debes seguirlos y seleccionarlos al detenerse.', steps: ['Memoriza los objetos resaltados.', 'Siguelos mientras se mueven.', 'Cuando se detengan, haz clic en los objetivos.', 'Cada nivel agrega objetos y velocidad.'] },
    change_detection: { text: 'Se mostrara una cuadricula de elementos. Memorizala; luego uno cambiara y debes identificarlo.', steps: ['Observa y memoriza la cuadricula.', 'Espera la fase de cambio.', 'Identifica el elemento modificado.', 'Haz clic sobre el.'] },
    time_pressure: { text: 'Apareceran estimulos rapidamente. Decide GO o NO-GO segun la regla, bajo presion temporal decreciente.', steps: ['Lee la regla indicada.', 'Estimulo verde: presiona GO.', 'Estimulo rojo: presiona NO-GO.', 'El tiempo disponible se reduce por nivel.'] }
  };

  let session = null;
  let clock = null;
  let timers = [];
  let frames = [];
  let startedAt = 0;
  let data = null;
  let finished = false;

  function later(fn, ms) { const id = setTimeout(fn, ms); timers.push(id); return id; }
  function loop(fn, ms) { const id = setInterval(fn, ms); timers.push(id); return id; }
  function animate(fn) { const id = requestAnimationFrame(fn); frames.push(id); return id; }
  function alive(gameId) {
    return !finished && Core.state.currentScreen === 'game' && Core.state.currentGame === gameId;
  }

  function cleanup() {
    finished = true;
    if (clock) { clearInterval(clock); clock = null; }
    timers.forEach(clearTimeout);
    timers = [];
    frames.forEach(cancelAnimationFrame);
    frames = [];
    session = null;
  }

  function renderGrid(container) {
    container.textContent = '';
    CATALOG.forEach(game => {
      const card = Core.element('div', 'game-card');
      card.tabIndex = 0;
      card.setAttribute('role', 'button');
      card.setAttribute('aria-label', game.name);
      card.appendChild(Core.element('div', 'game-card-icon', game.icon));
      card.appendChild(Core.element('div', 'game-card-title', game.name));
      card.appendChild(Core.element('div', 'game-card-desc', game.desc));
      card.appendChild(Core.element('div', 'game-card-meta', game.category));
      card.addEventListener('click', () => openTutorial(game.id));
      card.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openTutorial(game.id); } });
      container.appendChild(card);
    });
  }

  function openTutorial(gameId) {
    const game = CATALOG.find(g => g.id === gameId);
    if (!game) return;
    Core.state.currentGame = gameId;
    const mascot = Mascots.get(Core.state.participant.mascot);
    document.getElementById('tutorial-mascot').textContent = mascot.emoji;
    document.getElementById('tutorial-title').textContent = game.name;
    document.getElementById('tutorial-content').textContent = TUTORIALS[gameId].text;
    const steps = document.getElementById('tutorial-steps');
    steps.textContent = '';
    TUTORIALS[gameId].steps.forEach((text, index) => {
      const row = Core.element('div', 'tutorial-step');
      row.appendChild(Core.element('span', 'tutorial-step-num', String(index + 1)));
      row.appendChild(Core.element('span', 'tutorial-step-text', text));
      steps.appendChild(row);
    });
    Core.navigate('tutorial');
  }

  function start(gameId) {
    cleanup();
    const game = CATALOG.find(g => g.id === gameId);
    if (!game) return;
    finished = false;
    session = gameId;
    Core.state.currentGame = gameId;
    startedAt = Date.now();
    data = { level: 1, score: 0, errors: 0, omissions: 0, reactions: [], trials: 0, correct: 0, subTrial: 0, subMax: 0 };

    document.getElementById('game-title').textContent = game.name;
    document.getElementById('game-mascot-mini').textContent = Mascots.get(Core.state.participant.mascot).emoji;
    refreshStats();
    tickClock();
    clock = setInterval(tickClock, 500);
    Core.navigate('game');

    const area = document.getElementById('game-area');
    area.textContent = '';
    const runners = {
      visual_search: visualSearchLevel,
      cancellation: cancellationLevel,
      stroop: stroopTrial,
      tracking: trackingLevel,
      change_detection: changeLevel,
      time_pressure: pressureTrial
    };
    if (gameId === 'stroop') { data.subMax = 8 + data.level * 4; }
    if (gameId === 'time_pressure') { data.subMax = 10 + data.level * 5; }
    runners[gameId](area);
  }

  function tickClock() {
    document.getElementById('game-timer').textContent = Core.formatTime(Date.now() - startedAt);
  }

  function refreshStats() {
    document.getElementById('game-level-display').textContent = 'Nivel ' + data.level;
    document.getElementById('game-score-display').textContent = 'Puntos: ' + data.score;
  }

  function feedback(correct) {
    const node = document.getElementById('game-feedback');
    node.textContent = correct ? '\u{2713}' : '\u{2717}';
    node.className = 'game-feedback show ' + (correct ? 'correct' : 'incorrect');
    if (correct) AudioSystem.success(); else AudioSystem.error();
    later(() => { node.className = 'game-feedback'; }, 550);
  }

  function advance(area, runner, delay) {
    data.level += 1;
    refreshStats();
    if (data.level > 5) { finish(); return; }
    Core.showToast(Mascots.reaction(Core.state.participant.mascot, 'levelup'), 'success', 1800);
    later(() => { if (alive(session)) runner(area); }, delay || 800);
  }

  function finish() {
    if (finished) return;
    const gameId = session;
    const totalTime = Date.now() - startedAt;
    const accuracy = data.trials > 0 ? (data.correct / data.trials) * 100 : 0;
    const avgRT = data.reactions.length
      ? data.reactions.reduce((a, b) => a + b, 0) / data.reactions.length : 0;
    const speedBonus = avgRT > 0 ? Core.clamp(30 - avgRT / 100, 0, 30) : 0;
    const score = Math.round(Core.clamp(accuracy * 0.6 + data.level * 8 + speedBonus, 0, 100));
    const result = {
      gameType: gameId,
      levelReached: Core.clamp(data.level, 1, 5),
      accuracy: Math.round(accuracy * 10) / 10,
      avgReactionTime: Math.round(avgRT),
      errors: data.errors,
      omissions: data.omissions,
      totalTime: Math.round(totalTime / 1000),
      score,
      details: { trials: data.trials, correct: data.correct }
    };
    cleanup();
    submit(result);
  }

  async function submit(result) {
    let rewards = { xpEarned: 0, coinsEarned: 0, newAchievements: [] };
    try {
      rewards = await Core.apiRequest('/game-result', { method: 'POST', body: JSON.stringify(result) });
      const p = Core.state.participant;
      p.xp = rewards.newXp;
      p.coins = rewards.newCoins;
      p.level = rewards.levelInfo.level;
      p.levelName = rewards.levelInfo.name;
      Core.saveSession();
    } catch (err) {
      Core.showToast('No se pudo guardar en el servidor: ' + err.message, 'error', 5000);
    }
    showResults(result, rewards);
  }

  function showResults(result, rewards) {
    const summary = document.getElementById('results-summary');
    summary.textContent = '';
    [
      { value: String(result.score), label: 'Puntaje' },
      { value: result.accuracy + '%', label: 'Precisión' },
      { value: result.avgReactionTime + ' ms', label: 'T. reacción' },
      { value: String(result.levelReached), label: 'Nivel alcanzado' },
      { value: String(result.errors), label: 'Errores' },
      { value: String(result.omissions), label: 'Omisiones' },
      { value: Core.formatTime(result.totalTime * 1000), label: 'Tiempo invertido' }
    ].forEach(stat => {
      const box = Core.element('div', 'result-stat');
      box.appendChild(Core.element('span', 'result-stat-value', stat.value));
      box.appendChild(Core.element('span', 'result-stat-label', stat.label));
      summary.appendChild(box);
    });
    Charts.resultCharts(document.getElementById('results-charts'), result);
    Gamification.showRewards(rewards);
    Core.navigate('results');
  }

  function visualSearchLevel(area) {
    area.textContent = '';
    const level = data.level;
    const size = Math.min(3 + level, 8);
    const symbols = ['\u{1F534}', '\u{1F535}', '\u{1F7E2}', '\u{1F7E1}', '\u{1F7E3}', '\u{1F7E0}', '\u{2B50}', '\u{1F48E}', '\u{1F536}', '\u{1F537}', '\u{2764}', '\u{1F300}'];
    const target = symbols[Core.randomInt(0, symbols.length - 1)];
    const distractors = symbols.filter(s => s !== target);
    const total = size * size;
    const targetCount = Math.min(1 + Math.floor(level / 2), 3);
    const positions = new Set();
    while (positions.size < targetCount) positions.add(Core.randomInt(0, total - 1));

    const banner = Core.element('div', 'vs-target-display');
    banner.appendChild(document.createTextNode('Encuentra: '));
    banner.appendChild(Core.element('span', null, target));
    area.appendChild(banner);

    const grid = Core.element('div', 'visual-search-grid');
    grid.style.gridTemplateColumns = 'repeat(' + size + ', 1fr)';
    let found = 0;
    const levelStart = Date.now();

    for (let i = 0; i < total; i += 1) {
      const isTarget = positions.has(i);
      const cell = Core.element('div', 'vs-cell', isTarget ? target : distractors[Core.randomInt(0, distractors.length - 1)]);
      cell.tabIndex = 0;
      const activate = () => {
        if (!alive('visual_search') || cell.classList.contains('found')) return;
        data.trials += 1;
        data.reactions.push(Date.now() - levelStart);
        if (isTarget) {
          cell.classList.add('found');
          data.correct += 1;
          data.score += 10;
          found += 1;
          feedback(true);
          if (found >= targetCount) advance(area, visualSearchLevel);
        } else {
          data.errors += 1;
          cell.classList.add('wrong');
          feedback(false);
          later(() => cell.classList.remove('wrong'), 320);
        }
        refreshStats();
      };
      cell.addEventListener('click', activate);
      cell.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); activate(); } });
      grid.appendChild(cell);
    }
    area.appendChild(grid);

    later(() => {
      if (alive('visual_search')) { data.omissions += targetCount - found; finish(); }
    }, Math.max(9000, 22000 - level * 2200));
  }

  function cancellationLevel(area) {
    area.textContent = '';
    const level = data.level;
    const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
    const targetLetter = letters[Core.randomInt(0, 25)];
    const cols = window.innerWidth < 480 ? 6 : (window.innerWidth < 768 ? 8 : 10);
    const rows = 4 + level;
    const total = cols * rows;
    const targetCount = Math.max(3, Math.floor(total * (0.14 + level * 0.02)));
    const positions = new Set();
    while (positions.size < targetCount) positions.add(Core.randomInt(0, total - 1));

    area.appendChild(Core.element('div', 'cancel-target-info',
      'Marca todas las letras ' + targetLetter + ' (' + targetCount + ' objetivos)'));
    const grid = Core.element('div', 'cancellation-grid');
    grid.style.gridTemplateColumns = 'repeat(' + cols + ', 1fr)';
    const others = letters.filter(l => l !== targetLetter);
    let found = 0;
    const levelStart = Date.now();

    for (let i = 0; i < total; i += 1) {
      const isTarget = positions.has(i);
      const cell = Core.element('div', 'cancel-cell', isTarget ? targetLetter : others[Core.randomInt(0, others.length - 1)]);
      cell.tabIndex = 0;
      const activate = () => {
        if (!alive('cancellation')) return;
        if (cell.classList.contains('cancelled') || cell.classList.contains('wrong-cancel')) return;
        data.trials += 1;
        data.reactions.push(Date.now() - levelStart);
        if (isTarget) {
          cell.classList.add('cancelled');
          data.correct += 1;
          data.score += 5;
          found += 1;
          feedback(true);
          if (found >= targetCount) advance(area, cancellationLevel);
        } else {
          cell.classList.add('wrong-cancel');
          data.errors += 1;
          feedback(false);
        }
        refreshStats();
      };
      cell.addEventListener('click', activate);
      cell.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); activate(); } });
      grid.appendChild(cell);
    }
    area.appendChild(grid);

    later(() => {
      if (alive('cancellation')) { data.omissions += targetCount - found; finish(); }
    }, Math.max(16000, 38000 - level * 4200));
  }

  function stroopTrial(area) {
    if (data.subTrial >= data.subMax) {
      data.subTrial = 0;
      data.level += 1;
      refreshStats();
      if (data.level > 5) { finish(); return; }
      data.subMax = 8 + data.level * 4;
      later(() => { if (alive('stroop')) stroopTrial(area); }, 600);
      return;
    }
    area.textContent = '';
    const colors = [
      { name: 'ROJO', hex: '#f44336' },
      { name: 'AZUL', hex: '#2196f3' },
      { name: 'VERDE', hex: '#4caf50' },
      { name: 'AMARILLO', hex: '#fbc02d' }
    ];
    const wordIndex = Core.randomInt(0, 3);
    let inkIndex = Core.randomInt(0, 3);
    if (data.level > 1 && Math.random() > 0.3) {
      while (inkIndex === wordIndex) inkIndex = Core.randomInt(0, 3);
    }

    const display = Core.element('div', 'stroop-display');
    display.appendChild(Core.element('div', 'stroop-instruction', 'En que COLOR esta escrita la palabra?'));
    const word = Core.element('div', 'stroop-word', colors[wordIndex].name);
    word.style.color = colors[inkIndex].hex;
    display.appendChild(word);

    const options = Core.element('div', 'stroop-options');
    const trialStart = Date.now();
    let answered = false;
    Core.shuffle(colors).forEach(color => {
      const button = Core.element('button', 'stroop-btn', color.name);
      button.addEventListener('click', () => {
        if (answered || !alive('stroop')) return;
        answered = true;
        data.trials += 1;
        data.subTrial += 1;
        data.reactions.push(Date.now() - trialStart);
        const correct = color.name === colors[inkIndex].name;
        if (correct) {
          data.correct += 1;
          data.score += 8;
          button.classList.add('correct-flash');
        } else {
          data.errors += 1;
          button.classList.add('wrong-flash');
        }
        feedback(correct);
        refreshStats();
        later(() => { if (alive('stroop')) stroopTrial(area); }, 550);
      });
      options.appendChild(button);
    });
    display.appendChild(options);
    area.appendChild(display);

    later(() => {
      if (!answered && alive('stroop')) {
        answered = true;
        data.trials += 1;
        data.subTrial += 1;
        data.omissions += 1;
        feedback(false);
        refreshStats();
        later(() => { if (alive('stroop')) stroopTrial(area); }, 450);
      }
    }, Math.max(2500, 6000 - data.level * 600));
  }

  function trackingLevel(area) {
    area.textContent = '';
    const level = data.level;
    const ballCount = 4 + level * 2;
    const targetCount = Math.min(2 + Math.floor(level / 2), 4);
    const instructions = Core.element('div', 'tracking-instructions',
      'Memoriza los ' + targetCount + ' objetos resaltados en dorado.');
    area.appendChild(instructions);
    const field = Core.element('div', 'tracking-area');
    area.appendChild(field);

    const bounds = { width: field.clientWidth || 500, height: field.clientHeight || 350 };
    const ballSize = window.innerWidth < 768 ? 32 : 40;
    const targets = new Set();
    while (targets.size < targetCount) targets.add(Core.randomInt(0, ballCount - 1));

    const balls = [];
    for (let i = 0; i < ballCount; i += 1) {
      const isTarget = targets.has(i);
      const node = Core.element('div', 'tracking-ball ' + (isTarget ? 'target highlight' : 'distractor'), '\u{25CF}');
      const ball = {
        node, isTarget,
        x: Core.randomInt(4, Math.max(5, bounds.width - ballSize - 4)),
        y: Core.randomInt(4, Math.max(5, bounds.height - ballSize - 4)),
        vx: (Math.random() < 0.5 ? -1 : 1) * (1.4 + level * 0.5),
        vy: (Math.random() < 0.5 ? -1 : 1) * (1.4 + level * 0.5)
      };
      node.style.left = ball.x + 'px';
      node.style.top = ball.y + 'px';
      balls.push(ball);
      field.appendChild(node);
    }

    later(() => {
      if (!alive('tracking')) return;
      balls.forEach(b => { b.node.className = 'tracking-ball distractor'; });
      instructions.textContent = 'Sigue los objetivos con la mirada...';
      let framesRun = 0;
      const maxFrames = 110 + level * 25;
      const mover = loop(() => {
        if (!alive('tracking')) { clearInterval(mover); return; }
        framesRun += 1;
        balls.forEach(b => {
          b.x += b.vx;
          b.y += b.vy;
          if (b.x <= 0 || b.x >= bounds.width - ballSize) b.vx *= -1;
          if (b.y <= 0 || b.y >= bounds.height - ballSize) b.vy *= -1;
          b.x = Core.clamp(b.x, 0, bounds.width - ballSize);
          b.y = Core.clamp(b.y, 0, bounds.height - ballSize);
          b.node.style.left = b.x + 'px';
          b.node.style.top = b.y + 'px';
        });
        if (framesRun >= maxFrames) {
          clearInterval(mover);
          selectionPhase();
        }
      }, 30);

      function selectionPhase() {
        if (!alive('tracking')) return;
        instructions.textContent = 'Selecciona los ' + targetCount + ' objetivos que memorizaste.';
        let selected = 0;
        const selectStart = Date.now();
        balls.forEach(b => {
          b.node.style.cursor = 'pointer';
          b.node.tabIndex = 0;
          const pick = () => {
            if (!alive('tracking') || b.node.classList.contains('selected')) return;
            b.node.classList.add('selected');
            data.trials += 1;
            data.reactions.push(Date.now() - selectStart);
            selected += 1;
            if (b.isTarget) {
              data.correct += 1;
              data.score += 12;
              b.node.style.background = 'rgba(76,175,80,.55)';
              feedback(true);
            } else {
              data.errors += 1;
              b.node.style.background = 'rgba(244,67,54,.55)';
              feedback(false);
            }
            refreshStats();
            if (selected >= targetCount) {
              data.omissions += Math.max(0, targetCount - balls.filter(x => x.isTarget && x.node.classList.contains('selected')).length);
              advance(area, trackingLevel, 1000);
            }
          };
          b.node.addEventListener('click', pick);
          b.node.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
        });
        later(() => {
          if (alive('tracking') && selected < targetCount) {
            data.omissions += targetCount - selected;
            finish();
          }
        }, 12000);
      }
    }, 2200);
  }

  function changeLevel(area) {
    area.textContent = '';
    const level = data.level;
    const size = Math.min(3 + Math.floor(level / 2), 5);
    const items = ['\u{1F34E}', '\u{1F34A}', '\u{1F34B}', '\u{1F347}', '\u{1F353}', '\u{1FAD0}', '\u{1F95D}', '\u{1F351}', '\u{1F352}', '\u{1F96D}', '\u{1F34D}', '\u{1F965}', '\u{1F34C}', '\u{1F349}', '\u{1F348}'];
    const tints = ['#ff6b6b', '#ffa502', '#2ed573', '#1e90ff', '#a55eea', '#ff6348', '#7bed9f', '#70a1ff', '#eccc68'];
    const total = size * size;

    const container = Core.element('div', 'change-container');
    const phase = Core.element('div', 'change-phase-label', 'Memoriza esta cuadricula');
    container.appendChild(phase);
    const grid = Core.element('div', 'change-grid');
    grid.style.gridTemplateColumns = 'repeat(' + size + ', 1fr)';

    const original = [];
    for (let i = 0; i < total; i += 1) {
      const item = items[Core.randomInt(0, items.length - 1)];
      original.push(item);
      const cell = Core.element('div', 'change-cell', item);
      cell.style.background = tints[Core.randomInt(0, tints.length - 1)] + '33';
      grid.appendChild(cell);
    }
    container.appendChild(grid);
    area.appendChild(container);

    later(() => {
      if (!alive('change_detection')) return;
      const changeIndex = Core.randomInt(0, total - 1);
      let replacement = items[Core.randomInt(0, items.length - 1)];
      while (replacement === original[changeIndex]) replacement = items[Core.randomInt(0, items.length - 1)];
      const cells = grid.querySelectorAll('.change-cell');
      cells[changeIndex].textContent = replacement;
      phase.textContent = 'Que elemento cambio? Haz clic en el.';
      const trialStart = Date.now();
      let resolved = false;

      cells.forEach((cell, index) => {
        cell.tabIndex = 0;
        const pick = () => {
          if (resolved || !alive('change_detection')) return;
          data.trials += 1;
          data.reactions.push(Date.now() - trialStart);
          if (index === changeIndex) {
            resolved = true;
            data.correct += 1;
            data.score += 15;
            cell.style.borderColor = 'var(--success)';
            feedback(true);
            refreshStats();
            advance(area, changeLevel, 1000);
          } else {
            data.errors += 1;
            cell.style.borderColor = 'var(--error)';
            feedback(false);
            refreshStats();
            later(() => { cell.style.borderColor = 'transparent'; }, 450);
          }
        };
        cell.addEventListener('click', pick);
        cell.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
      });

      later(() => {
        if (!resolved && alive('change_detection')) { data.omissions += 1; finish(); }
      }, Math.max(5000, 10000 - level * 800));
    }, Math.max(2200, 5200 - level * 550));
  }

  function pressureTrial(area) {
    if (data.subTrial >= data.subMax) {
      data.subTrial = 0;
      data.level += 1;
      refreshStats();
      if (data.level > 5) { finish(); return; }
      data.subMax = 10 + data.level * 5;
      later(() => { if (alive('time_pressure')) pressureTrial(area); }, 500);
      return;
    }
    area.textContent = '';
    const goSet = ['\u{1F7E2}', '\u{2705}', '\u{1F44D}', '\u{2B50}'];
    const noGoSet = ['\u{1F534}', '\u{274C}', '\u{1F44E}', '\u{1F480}'];
    const isGo = Math.random() > 0.35;
    const stimulus = isGo ? goSet[Core.randomInt(0, 3)] : noGoSet[Core.randomInt(0, 3)];
    const limit = Math.max(1100, 3200 - data.level * 420);

    const container = Core.element('div', 'pressure-container');
    container.appendChild(Core.element('div', 'pressure-rule', 'Verde = GO   |   Rojo = NO-GO'));
    const bar = Core.element('div', 'pressure-timer-bar');
    const fill = Core.element('div', 'pressure-timer-fill');
    bar.appendChild(fill);
    container.appendChild(bar);
    container.appendChild(Core.element('div', 'pressure-stimulus', stimulus));
    const buttons = Core.element('div', 'pressure-buttons');
    const goBtn = Core.element('button', 'pressure-btn go', 'GO');
    const noGoBtn = Core.element('button', 'pressure-btn nogo', 'NO-GO');
    buttons.appendChild(goBtn);
    buttons.appendChild(noGoBtn);
    container.appendChild(buttons);
    area.appendChild(container);

    const trialStart = Date.now();
    let responded = false;

    const paint = () => {
      if (responded || !alive('time_pressure')) return;
      const remaining = Math.max(0, 1 - (Date.now() - trialStart) / limit);
      fill.style.width = (remaining * 100) + '%';
      if (remaining > 0) animate(paint);
      else timeout();
    };
    animate(paint);

    const next = () => later(() => { if (alive('time_pressure')) pressureTrial(area); }, 420);

    function respond(saidGo) {
      if (responded || !alive('time_pressure')) return;
      responded = true;
      data.trials += 1;
      data.subTrial += 1;
      data.reactions.push(Date.now() - trialStart);
      const correct = (isGo && saidGo) || (!isGo && !saidGo);
      if (correct) { data.correct += 1; data.score += 6; } else { data.errors += 1; }
      feedback(correct);
      refreshStats();
      next();
    }

    function timeout() {
      if (responded) return;
      responded = true;
      data.trials += 1;
      data.subTrial += 1;
      data.omissions += 1;
      feedback(false);
      refreshStats();
      next();
    }

    goBtn.addEventListener('click', () => respond(true));
    noGoBtn.addEventListener('click', () => respond(false));
  }

  return { CATALOG, renderGrid, openTutorial, start, finish, cleanup };
})();