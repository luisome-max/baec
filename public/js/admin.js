const Admin = (() => {
  let page = 1;

  async function login(username, password) {
    try {
      const response = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || 'Credenciales invalidas');
      Core.state.adminToken = payload.token;
      sessionStorage.setItem('baec_admin_token', payload.token);
      document.getElementById('admin-pass').value = '';
      await openDashboard();
    } catch (err) {
      Core.showToast(err.message, 'error');
    }
  }

  function logout() {
    Core.state.adminToken = null;
    sessionStorage.removeItem('baec_admin_token');
    Core.navigate('home');
  }

  async function openDashboard() {
    Core.navigate('dashboard');
    await loadStats();
    await loadParticipants();
  }

  async function loadStats() {
    try {
      const stats = await Core.apiRequest('/admin/stats');
      const container = document.getElementById('dashboard-stats');
      container.textContent = '';
      [
        { value: stats.totalParticipants, label: 'Participantes' },
        { value: stats.totalGames, label: 'Desafios completados' },
        { value: stats.avgScore, label: 'Puntaje promedio' },
        { value: stats.avgAccuracy + '%', label: 'Precision promedio' }
      ].forEach(item => {
        const box = Core.element('div', 'dash-stat');
        box.appendChild(Core.element('span', 'dash-stat-value', String(item.value)));
        box.appendChild(Core.element('span', 'dash-stat-label', item.label));
        container.appendChild(box);
      });
      Charts.dashboardCharts(document.getElementById('dashboard-charts'), stats);
    } catch (err) {
      Core.showToast('Sesion administrativa expirada, ingresa de nuevo', 'error');
      logout();
    }
  }

  async function loadParticipants(search, sortBy) {
    try {
      const params = new URLSearchParams({ page: String(page), limit: '25' });
      if (search) params.set('search', search);
      if (sortBy) params.set('sortBy', sortBy);
      const data = await Core.apiRequest('/admin/participants?' + params.toString());
      renderTable(data.participants);
    } catch (err) {
      Core.showToast('No fue posible cargar participantes', 'error');
    }
  }

  function renderTable(rows) {
    const tbody = document.getElementById('dashboard-tbody');
    tbody.textContent = '';
    if (!rows.length) {
      const tr = document.createElement('tr');
      const td = document.createElement('td');
      td.colSpan = 6;
      td.textContent = 'Sin registros todavia.';
      tr.appendChild(td);
      tbody.appendChild(tr);
      return;
    }
    rows.forEach(p => {
      const tr = document.createElement('tr');
      [p.name, p.level_name, String(p.xp), String(p.games_played), String(Math.round(p.avg_score))]
        .forEach(text => tr.appendChild(Core.element('td', null, text)));
      const actions = document.createElement('td');
      const view = Core.element('button', 'btn-view', 'Ver');
      view.addEventListener('click', () => viewParticipant(p.id));
      const remove = Core.element('button', 'btn-delete', 'Eliminar');
      remove.addEventListener('click', () => confirmDelete(p.id, p.name));
      actions.appendChild(view);
      actions.appendChild(remove);
      tr.appendChild(actions);
      tbody.appendChild(tr);
    });
  }

  async function viewParticipant(id) {
    try {
      const data = await Core.apiRequest('/admin/participant/' + id);
      const box = Core.element('div');
      const title = Core.element('h3', null, data.participant.name);
      title.style.marginBottom = '1rem';
      box.appendChild(title);
      box.appendChild(Core.element('p', null,
        'Nivel: ' + data.participant.level_name + ' | XP: ' + data.participant.xp
        + ' | Monedas: ' + data.participant.coins + ' | Edad: ' + (data.participant.age || 'N/A')));
      box.appendChild(Core.element('p', null,
        'Desafios: ' + data.results.length + ' | Puntaje general: ' + data.profile.overallScore + '/100'));
      if (data.profile.strengths.length) {
        box.appendChild(Core.element('p', null, 'Fortalezas: ' + data.profile.strengths.join(', ')));
      }
      if (data.profile.weaknesses.length) {
        box.appendChild(Core.element('p', null, 'Por fortalecer: ' + data.profile.weaknesses.join(', ')));
      }
      const charts = Core.element('div');
      box.appendChild(charts);
      Charts.metricGrid(charts, data.profile.gameMetrics);
      const close = Core.element('button', 'btn-secondary', 'Cerrar');
      close.style.marginTop = '1rem';
      close.addEventListener('click', Core.hideModal);
      box.appendChild(close);
      Core.showModal(box);
    } catch (err) {
      Core.showToast('No fue posible cargar el detalle', 'error');
    }
  }

  function confirmDelete(id, name) {
    const box = Core.element('div');
    const message = Core.element('p', null,
      'Eliminar a "' + name + '" borrara tambien todos sus resultados y logros. Esta accion no se puede deshacer.');
    message.style.marginBottom = '1rem';
    box.appendChild(message);
    const yes = Core.element('button', 'btn-primary', 'Confirmar eliminacion');
    yes.style.marginRight = '.5rem';
    yes.addEventListener('click', async () => {
      try {
        await Core.apiRequest('/admin/participant/' + id, { method: 'DELETE' });
        Core.hideModal();
        Core.showToast('Registro eliminado', 'success');
        await loadParticipants(document.getElementById('admin-search').value, document.getElementById('admin-sort').value);
        await loadStats();
      } catch (err) {
        Core.showToast('No fue posible eliminar', 'error');
      }
    });
    const no = Core.element('button', 'btn-secondary', 'Cancelar');
    no.addEventListener('click', Core.hideModal);
    box.appendChild(yes);
    box.appendChild(no);
    Core.showModal(box);
  }

  function changePassword() {
    const box = Core.element('div');
    const title = Core.element('h3', null, 'Cambiar contrasena administrativa');
    title.style.marginBottom = '1rem';
    box.appendChild(title);

    const makeField = (labelText, id) => {
      const group = Core.element('div', 'form-group');
      const label = Core.element('label', null, labelText);
      label.setAttribute('for', id);
      const input = Core.element('input');
      input.type = 'password';
      input.id = id;
      group.appendChild(label);
      group.appendChild(input);
      box.appendChild(group);
      return input;
    };
    const current = makeField('Contrasena actual', 'cp-current');
    const next = makeField('Nueva contrasena (minimo 8 caracteres)', 'cp-next');

    const save = Core.element('button', 'btn-primary', 'Guardar');
    save.style.marginRight = '.5rem';
    save.addEventListener('click', async () => {
      try {
        await Core.apiRequest('/admin/password', {
          method: 'PUT',
          body: JSON.stringify({ currentPassword: current.value, newPassword: next.value })
        });
        Core.hideModal();
        Core.showToast('Contrasena actualizada', 'success');
      } catch (err) {
        Core.showToast(err.message, 'error');
      }
    });
    const cancel = Core.element('button', 'btn-secondary', 'Cancelar');
    cancel.addEventListener('click', Core.hideModal);
    box.appendChild(save);
    box.appendChild(cancel);
    Core.showModal(box);
  }

  async function downloadFile(endpoint, filename) {
    try {
      const response = await fetch('/api/admin' + endpoint, {
        headers: { Authorization: 'Bearer ' + Core.state.adminToken }
      });
      if (!response.ok) throw new Error('Respuesta ' + response.status);
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      Core.showToast('Archivo descargado: ' + filename, 'success');
    } catch (err) {
      Core.showToast('No fue posible exportar: ' + err.message, 'error');
    }
  }

  function restore() {
    const token = sessionStorage.getItem('baec_admin_token');
    if (token) Core.state.adminToken = token;
  }

  return {
    login, logout, openDashboard, loadParticipants, changePassword, restore,
    exportPDF: () => downloadFile('/export/pdf', 'BAEC_Reporte.pdf'),
    exportExcel: () => downloadFile('/export/excel', 'BAEC_Datos.xlsx')
  };
})();