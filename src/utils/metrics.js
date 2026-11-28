const GAME_LABELS = {
  visual_search: 'Busqueda Visual Selectiva',
  cancellation: 'Cancelacion de Estimulos',
  stroop: 'Control Inhibitorio (Stroop)',
  tracking: 'Atencion Dividida (Rastreo)',
  change_detection: 'Deteccion de Cambios',
  time_pressure: 'Atencion Bajo Presion Temporal'
};

const RECOMMENDATIONS = {
  visual_search: 'Practica busquedas visuales cotidianas: localizar un objeto especifico en un estante o una palabra en un texto.',
  cancellation: 'Realiza ejercicios de tachado de letras o simbolos en hojas impresas para entrenar atencion sostenida.',
  stroop: 'Entrena inhibicion nombrando el color de la tinta de palabras incongruentes en voz alta.',
  tracking: 'Practica deportes o juegos que exijan seguir varios objetos a la vez.',
  change_detection: 'Juega a encontrar diferencias entre imagenes similares y describe escenas de memoria.',
  time_pressure: 'Incorpora respiracion diafragmatica y pausas activas para regular el rendimiento bajo presion.'
};

const LEVELS = [
  { min: 0, level: 1, name: 'Explorador Cognitivo' },
  { min: 500, level: 2, name: 'Aprendiz de Atencion' },
  { min: 1500, level: 3, name: 'Analista Visual' },
  { min: 3500, level: 4, name: 'Estratega Cognitivo' },
  { min: 7000, level: 5, name: 'Maestro BAEC' }
];

function determineLevel(xp) {
  let current = LEVELS[0];
  for (const item of LEVELS) {
    if (xp >= item.min) current = item;
  }
  return current;
}

function calculateCognitiveProfile(results) {
  const empty = {
    overallScore: 0, strengths: [], weaknesses: [], gameMetrics: {},
    recommendations: ['Completa al menos un desafio para generar tu perfil cognitivo.']
  };
  if (!results || results.length === 0) return empty;

  const gameMetrics = {};
  Object.keys(GAME_LABELS).forEach(type => {
    const rows = results.filter(r => r.game_type === type);
    if (rows.length > 0) {
      const best = rows.reduce((a, b) => (b.score > a.score ? b : a));
      gameMetrics[type] = {
        accuracy: best.accuracy,
        reactionTime: best.avg_reaction_time,
        score: best.score,
        level: best.level_reached,
        attempts: rows.length
      };
    }
  });

  const values = Object.values(gameMetrics);
  const overallScore = values.length
    ? Math.round(values.reduce((sum, m) => sum + m.score, 0) / values.length)
    : 0;

  const strengths = [];
  const weaknesses = [];
  const recommendations = [];

  Object.entries(gameMetrics).forEach(([type, m]) => {
    if (m.accuracy >= 80 && m.score >= 70) strengths.push(GAME_LABELS[type]);
    else if (m.accuracy < 60 || m.score < 40) {
      weaknesses.push(GAME_LABELS[type]);
      recommendations.push(RECOMMENDATIONS[type]);
    }
  });

  if (strengths.length === 0) strengths.push('Disposicion constante al entrenamiento cognitivo');
  if (recommendations.length === 0) {
    recommendations.push('Manten la practica regular para consolidar tu rendimiento atencional.');
    recommendations.push('Intenta superar tus marcas personales en cada desafio.');
  }
  recommendations.push('Recuerda: este perfil es educativo y orientativo, no un diagnostico clinico.');

  return { overallScore, strengths, weaknesses, recommendations, gameMetrics };
}

module.exports = { calculateCognitiveProfile, determineLevel, GAME_LABELS, LEVELS };