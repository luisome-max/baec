const Mascots = (() => {
  const catalog = {
    fox: {
      id: 'fox', emoji: '\u{1F98A}', name: 'Zorro Neuro', trait: 'Estratega',
      personality: 'Astuto y estrategico. Te guia con trucos mentales para optimizar tu atencion.',
      greetings: ['Hola explorador, soy Zorro Neuro. Juntos descifraremos los secretos de tu atencion.',
        'Mi astucia esta a tu servicio. Preparate para pensar rapido.'],
      encouragement: ['Excelente estrategia.', 'Tu mente es afilada como la mia.',
        'Sigue asi, campeon cognitivo.', 'Cada acierto fortalece tus conexiones neuronales.'],
      reactions: { success: 'Brillante.', error: 'Ajusta tu estrategia y vuelve a intentar.', levelup: 'Subiste de nivel, tu cerebro evoluciona.' }
    },
    panda: {
      id: 'panda', emoji: '\u{1F43C}', name: 'Panda Cognitivo', trait: 'Sereno',
      personality: 'Tranquilo y metódico. Te ensena a mantener la calma bajo presion.',
      greetings: ['Bienvenido aprendiz, soy Panda Cognitivo. La calma es tu superpoder.',
        'Respira profundo. La atencion fluye mejor con serenidad.'],
      encouragement: ['La paciencia es virtud cognitiva.', 'Tranquilo y constante, asi se avanza.',
        'Tu calma es tu fortaleza.', 'Cada momento de concentracion cuenta.'],
      reactions: { success: 'Armonia perfecta.', error: 'Respira e intenta con calma.', levelup: 'Tu mente alcanza un nuevo equilibrio.' }
    },
    cat: {
      id: 'cat', emoji: '\u{1F431}', name: 'Gato Concentrado', trait: 'Detallista',
      personality: 'Observador y preciso. Especialista en detectar detalles que otros pasan por alto.',
      greetings: ['Soy Gato Concentrado. Nada escapa a mi mirada, ni a la tuya.',
        'Mis ojos no pierden detalle. Entrenemos los tuyos.'],
      encouragement: ['Ojo de gato.', 'Detectaste lo que otros ignoran.',
        'Tu precision felina mejora.', 'Los detalles son tu territorio.'],
      reactions: { success: 'Reflejos felinos.', error: 'Sacudete y vuelve a enfocarte.', levelup: 'Tu agudeza visual sube de nivel.' }
    },
    owl: {
      id: 'owl', emoji: '\u{1F989}', name: 'Buho Sabio', trait: 'Sabio',
      personality: 'Reflexivo y analitico. Te ofrece perspectiva neuropsicologica de tu rendimiento.',
      greetings: ['Saludos joven mente, soy Buho Sabio. Conocer tu atencion es poder.',
        'La sabiduria comienza por conocer la propia mente.'],
      encouragement: ['El conocimiento crece con cada intento.', 'Reflexiona sobre tu proceso.',
        'La neuroplasticidad trabaja a tu favor.', 'Cada desafio es una leccion.'],
      reactions: { success: 'Sabiduria en accion.', error: 'El error tambien ensena.', levelup: 'Tu comprension cognitiva se expande.' }
    },
    rabbit: {
      id: 'rabbit', emoji: '\u{1F430}', name: 'Conejo Veloz', trait: 'Veloz',
      personality: 'Rapido y energico. Te impulsa a mejorar tus tiempos de reaccion.',
      greetings: ['Soy Conejo Veloz. La velocidad mental es lo mio.',
        'Listo para acelerar tus neuronas? Vamos.'],
      encouragement: ['Mas rapido que ayer.', 'Tus reflejos mejoran a pasos agigantados.',
        'Velocidad record.', 'Tus sinapsis estan encendidas.'],
      reactions: { success: 'Supersonico.', error: 'Un salto y seguimos.', levelup: 'Nuevo record de velocidad cognitiva.' }
    },
    axolotl: {
      id: 'axolotl', emoji: '\u{1F98E}', name: 'Axolote Inteligente', trait: 'Adaptable',
      personality: 'Adaptable y resiliente. Simboliza la neuroplasticidad y la regeneracion cognitiva.',
      greetings: ['Soy Axolote Inteligente. Asi como regenero mis celulas, tu regeneras tus habilidades.',
        'La adaptacion es la clave de la evolucion cognitiva.'],
      encouragement: ['Tu cerebro se reorganiza con cada practica.', 'Adaptarse es crecer.',
        'La neuroplasticidad es tu superpoder.', 'Cada intento crea nuevas conexiones.'],
      reactions: { success: 'Regeneracion exitosa.', error: 'Puedes regenerarte, intentalo otra vez.', levelup: 'Evolucion cognitiva completada.' }
    }
  };

  function getAll() { return Object.keys(catalog).map(k => catalog[k]); }
  function get(id) { return catalog[id] || catalog.fox; }

  function randomMessage(id, type) {
    const mascot = get(id);
    const pool = type === 'greeting' ? mascot.greetings : mascot.encouragement;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function reaction(id, event) {
    const mascot = get(id);
    return mascot.reactions[event] || mascot.encouragement[0];
  }

  function renderSelectionGrid(container, onSelect) {
    container.textContent = '';
    getAll().forEach(mascot => {
      const card = Core.element('div', 'mascot-card');
      card.tabIndex = 0;
      card.setAttribute('role', 'button');
      card.setAttribute('aria-label', mascot.name + ', ' + mascot.trait);
      card.appendChild(Core.element('span', 'mascot-emoji', mascot.emoji));
      card.appendChild(Core.element('span', 'mascot-name', mascot.name));
      card.appendChild(Core.element('span', 'mascot-trait', mascot.trait));
      card.title = mascot.personality;
      const select = () => {
        container.querySelectorAll('.mascot-card').forEach(c => c.classList.remove('selected'));
        card.classList.add('selected');
        AudioSystem.click();
        onSelect(mascot.id);
      };
      card.addEventListener('click', select);
      card.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(); }
      });
      container.appendChild(card);
    });
  }

  return { getAll, get, randomMessage, reaction, renderSelectionGrid };
})();