const Certificate = (() => {
  async function generate() {
    try {
      const data = await Core.apiRequest('/certificate/' + Core.state.participant.id);
      render(data);
      Core.navigate('certificate');
    } catch (err) {
      Core.showToast('No fue posible generar el certificado: ' + err.message, 'error');
    }
  }

  function render(data) {
    const preview = document.getElementById('certificate-preview');
    preview.textContent = '';
    preview.appendChild(Core.element('div', 'cert-header', 'BAEC - Certificado de Participacion'));
    preview.appendChild(Core.element('div', 'cert-subtitle',
      'Bateria de Atencion y Evaluacion Cognitiva | Fundacion Universitaria de Popayan'));
    preview.appendChild(Core.element('div', 'cert-body', 'Se certifica que'));
    preview.appendChild(Core.element('div', 'cert-name', data.participant.name));
    preview.appendChild(Core.element('div', 'cert-body',
      'ha completado la bateria de evaluacion de atencion selectiva BAEC, alcanzando el nivel "'
      + data.participant.level_name + '" con un puntaje general de ' + data.profile.overallScore + '/100.'));

    if (data.profile.strengths.length) {
      preview.appendChild(Core.element('div', 'cert-body',
        'Fortalezas identificadas: ' + data.profile.strengths.join(', ') + '.'));
    }
    preview.appendChild(Core.element('div', 'cert-body',
      'Desafios completados: ' + data.results.length
      + ' | Insignias obtenidas: ' + data.achievements.length
      + ' | XP: ' + data.participant.xp
      + ' | Monedas BAEC: ' + data.participant.coins));

    const date = new Date().toLocaleDateString('es-CO', { year: 'numeric', month: 'long', day: 'numeric' });
    preview.appendChild(Core.element('div', 'cert-footer',
      'Fecha de expedicion: ' + date + ' | Programa de Psicologia - Asignatura de Neuropsicologia'));
    preview.appendChild(Core.element('div', 'cert-footer',
      'Documento de caracter academico y educativo. No constituye un diagnostico clinico.'));
  }

  function download() {
    const preview = document.getElementById('certificate-preview');
    const win = window.open('', '_blank');
    if (!win) {
      Core.showToast('Permite las ventanas emergentes para descargar el certificado', 'error', 5000);
      return;
    }
    const doc = win.document;
    doc.open();
    doc.write('<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>Certificado BAEC</title></head><body></body></html>');
    doc.close();

    const style = doc.createElement('style');
    style.textContent = 'body{font-family:Georgia,serif;padding:2.5cm;text-align:center;color:#1a1a2e}'
      + '.cert-header{font-size:1.7rem;font-weight:bold;color:#1a237e;margin-bottom:.5rem}'
      + '.cert-subtitle{font-size:.9rem;color:#555;margin-bottom:1.8rem}'
      + '.cert-name{font-size:2.1rem;font-weight:bold;color:#0d1642;border-bottom:3px solid #00bcd4;display:inline-block;padding-bottom:.3rem;margin:1.4rem 0}'
      + '.cert-body{font-size:1rem;line-height:1.9;margin:1rem 0}'
      + '.cert-footer{margin-top:1.6rem;font-size:.8rem;color:#777}';
    doc.head.appendChild(style);

    Array.from(preview.children).forEach(child => {
      doc.body.appendChild(child.cloneNode(true));
    });

    const script = doc.createElement('script');
    script.textContent = 'window.onload = function () { window.print(); };';
    doc.body.appendChild(script);
  }

  return { generate, download };
})();