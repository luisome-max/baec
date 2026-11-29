const Gamification = (() => {
  const LEVELS = [
    { min: 0, level: 1, name: 'Explorador Cognitivo', icon: '\u{1F50D}' },
    { min: 500, level: 2, name: 'Aprendiz de Atencion', icon: '\u{1F4D6}' },
    { min: 1500, level: 3, name: 'Analista Visual', icon: '\u{1F52C}' },
    { min: 3500, level: 4, name: 'Estratega Cognitivo', icon: '\u{265F}' },
    { min: 7000, level: 5, name: 'Maestro BAEC', icon: '\u{1F451}' }
  ];

  const ACHIEVEMENTS = [
    { key: 'first_game', name: 'Primer Desafio', icon: '\u{1F3AF}', desc: 'Completa tu primer desafio' },
    { key: 'perfect_score', name: 'Perfeccion Absoluta', icon: '\u{1F48E}', desc: 'Logra 100% de precision' },
    { key: 'speed_demon', name: 'Velocidad Mental', icon: '\u{26A1}', desc: 'Puntaje superior a 90' },
    { key: 'level_3', name: 'Nivel Intermedio', icon: '\u{1F4C8}', desc: 'Alcanza el nivel 3 en un desafio' },
    { key: 'level_5', name: 'Nivel Maximo', icon: '\u{1F3D4}', desc: 'Alcanza el nivel 5 en un desafio' },
    { key: 'high_accuracy', name: 'Precisión Quirurgica', icon: '\u{1F3AF}', desc: 'Precisión mayor al 95%' },
    { key: 'all_games', name: 'Explorador Completo', icon: '\u{1F31F}', desc: 'Juega los seis desafios' },
    { key: 'dedicated', name: 'Dedicacion Total', icon: '\u{1F525}', desc: 'Completa 10 sesiones' },
    { key: 'master_hidden', name: 'Maestro Oculto', icon: '\u{1F977}', desc: 'Logro oculto: 30 sesiones' }
  ];

  function levelInfo(xp) {
    let current = LEVELS[0];
    LEVELS.forEach(l => { if (xp >= l.min) current = l; });
    return current;
  }

  function nextLevel(xp) {
    for (let i = 0; i < LEVELS.length; i += 1) { if (xp < LEVELS[i].min) return LEVELS[i]; }
    return null;
  }

  function progress(xp) {
    const current = levelInfo(xp);
    const next = nextLevel(xp);
    if (!next) return 100;
    return Core.clamp(((xp - current.min) / (next.min - current.min)) * 100, 0, 100);
  }

  function updateHub() {
    const p = Core.state.participant;
    if (!p) return;
    const info = levelInfo(p.xp || 0);
    const next = nextLevel(p.xp || 0);
    const mascot = Mascots.get(p.mascot);
    document.getElementById('hub-avatar').textContent = mascot.emoji;
    document.getElementById('hub-name').textContent = p.name;
    document.getElementById('hub-level').textContent = info.icon + ' ' + info.name;
    document.getElementById('hub-xp').textContent = p.xp || 0;
    document.getElementById('hub-coins').textContent = p.coins || 0;
    document.getElementById('xp-bar').style.width = progress(p.xp || 0) + '%';
    document.getElementById('xp-label').textContent = next
      ? (p.xp || 0) + ' / ' + next.min + ' XP hacia ' + next.name
      : 'Nivel maximo alcanzado';
    document.getElementById('companion-avatar').textContent = mascot.emoji;
    document.getElementById('companion-speech').textContent = Mascots.randomMessage(p.mascot, 'encouragement');
  }

  function renderAchievements(unlockedKeys) {
    const grid = document.getElementById('achievements-grid');
    grid.textContent = '';
    ACHIEVEMENTS.forEach(ach => {
      const unlocked = unlockedKeys.indexOf(ach.key) !== -1;
      const card = Core.element('div', 'achievement-card ' + (unlocked ? 'unlocked' : 'locked'));
      card.appendChild(Core.element('div', 'achievement-icon', unlocked ? ach.icon : '\u{1F512}'));
      card.appendChild(Core.element('div', 'achievement-name', unlocked || ach.key !== 'master_hidden' ? ach.name : '???'));
      card.appendChild(Core.element('div', 'achievement-desc', unlocked ? ach.desc : 'Bloqueado'));
      grid.appendChild(card);
    });
  }

  function showRewards(rewards) {
    const container = document.getElementById('results-rewards');
    container.textContent = '';
    const add = text => container.appendChild(Core.element('span', 'reward-item', text));
    if (rewards.xpEarned) add('\u{26A1} +' + rewards.xpEarned + ' XP');
    if (rewards.coinsEarned) add('\u{1FA99} +' + rewards.coinsEarned + ' monedas');
    if (rewards.newAchievements && rewards.newAchievements.length) {
      rewards.newAchievements.forEach(a => add('\u{1F3C6} ' + a.name));
      AudioSystem.reward();
    }
    if (rewards.leveledUp && rewards.levelInfo) {
      Core.showToast('Ascendiste a ' + rewards.levelInfo.name, 'reward', 5000);
    }
  }

  return { LEVELS, ACHIEVEMENTS, levelInfo, nextLevel, progress, updateHub, renderAchievements, showRewards };
})();