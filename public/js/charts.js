const Charts = (() => {
  const LABELS = {
    visual_search: 'Busqueda Visual',
    cancellation: 'Cancelacion',
    stroop: 'Stroop',
    tracking: 'Rastreo',
    change_detection: 'Deteccion',
    time_pressure: 'Presion Temporal'
  };

  function barChart(container, data, title) {
    const wrapper = Core.element('div', 'chart-container');
    if (title) wrapper.appendChild(Core.element('div', 'chart-title', title));
    const chart = Core.element('div', 'bar-chart');
    const max = Math.max.apply(null, data.map(d => d.value).concat([1]));
    data.forEach(item => {
      const column = Core.element('div', 'bar-item');
      column.appendChild(Core.element('div', 'bar-value', String(Math.round(item.value))));
      const fill = Core.element('div', 'bar-fill');
      fill.style.height = Math.max(4, (item.value / max) * 110) + 'px';
      if (item.color) fill.style.background = item.color;
      column.appendChild(fill);
      column.appendChild(Core.element('div', 'bar-label', item.label));
      chart.appendChild(column);
    });
    wrapper.appendChild(chart);
    container.appendChild(wrapper);
  }

  function metricGrid(container, metrics) {
    const wrapper = Core.element('div', 'chart-container');
    wrapper.appendChild(Core.element('div', 'chart-title', 'Perfil por desafio'));
    const grid = Core.element('div');
    grid.style.display = 'grid';
    grid.style.gridTemplateColumns = 'repeat(auto-fit, minmax(140px, 1fr))';
    grid.style.gap = '.8rem';
    Object.keys(LABELS).forEach(key => {
      const metric = metrics ? metrics[key] : null;
      const card = Core.element('div');
      card.style.background = 'rgba(0,188,212,.07)';
      card.style.borderRadius = '8px';
      card.style.padding = '.8rem';
      card.style.textAlign = 'center';
      const name = Core.element('div', null, LABELS[key]);
      name.style.fontSize = '.75rem';
      name.style.color = 'var(--text-secondary)';
      const score = Core.element('div', null, metric ? String(Math.round(metric.score)) : 'sin datos');
      score.style.fontSize = '1.4rem';
      score.style.fontWeight = '800';
      score.style.color = metric ? 'var(--accent)' : 'var(--text-muted)';
      const acc = Core.element('div', null, metric ? Math.round(metric.accuracy) + '% precision' : 'aun no jugado');
      acc.style.fontSize = '.7rem';
      acc.style.color = 'var(--text-muted)';
      card.appendChild(name);
      card.appendChild(score);
      card.appendChild(acc);
      grid.appendChild(card);
    });
    wrapper.appendChild(grid);
    container.appendChild(wrapper);
  }

  function resultCharts(container, result) {
    container.textContent = '';
    barChart(container, [
      { label: 'Precision', value: result.accuracy, color: 'linear-gradient(to top,#4caf50,#81c784)' },
      { label: 'Puntaje', value: result.score, color: 'linear-gradient(to top,#00bcd4,#4dd0e1)' },
      { label: 'Nivel x20', value: result.levelReached * 20, color: 'linear-gradient(to top,#ffd700,#ffeb3b)' }
    ], 'Rendimiento del desafio');
  }

  function dashboardCharts(container, stats) {
    container.textContent = '';
    if (stats.gameStats && stats.gameStats.length) {
      barChart(container, stats.gameStats.map(g => ({
        label: LABELS[g.game_type] || g.game_type, value: g.avg_score || 0
      })), 'Puntaje promedio por desafio');
    }
    if (stats.levelDistribution && stats.levelDistribution.length) {
      barChart(container, stats.levelDistribution.map(l => ({
        label: l.level_name.split(' ')[0], value: l.count
      })), 'Distribucion de participantes por nivel');
    }
    if (!stats.totalGames) {
      container.appendChild(Core.element('p', 'chart-title', 'Aun no hay desafios registrados.'));
    }
  }

  return { LABELS, barChart, metricGrid, resultCharts, dashboardCharts };
})();