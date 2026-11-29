const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, 'public', 'index.html');
let html = fs.readFileSync(file, 'utf8');

const verificationTag = '<meta name="google-site-verification" content="9KH6ClkGV-T_cJb-alp2ZPboxN4RVIKaXqpbfzGoXis" />';

const creators = [
  'Britney Zharick Gaviria Acosta',
  'Eliana Yaritza Bambague Llanten',
  'Luis Alejandro Anacona Ome',
  'Sofia Catalina Martinez Figueroa'
];
const developer = 'Luis Alejandro Anacona Ome';

const academicContext = 'Trabajo estudiantil de caracter educativo, elaborado en el marco de la asignatura de Neuropsicologia del Programa de Psicologia.';
const disclaimer = 'BAEC es un proyecto academico independiente desarrollado por estudiantes. No es un producto oficial de ninguna institucion, no cuenta con aval institucional y no representa la posicion de ninguna entidad.';

// ---- 1. Etiqueta de verificacion de Google ----
if (html.includes('google-site-verification')) {
  console.log('1. La etiqueta de Google ya existia.');
} else {
  const viewportRegex = /<meta name="viewport"[^>]*>/;
  if (viewportRegex.test(html)) {
    html = html.replace(viewportRegex, function (match) {
      return match + '\n' + verificationTag;
    });
    console.log('1. Etiqueta de verificacion de Google insertada.');
  } else {
    html = html.replace('</head>', verificationTag + '\n</head>');
    console.log('1. Etiqueta insertada antes de </head>.');
  }
}

// ---- 2. Bloque de creditos visible ----
const startMarker = '<div class="credits-section">';
const startIndex = html.indexOf(startMarker);

if (startIndex === -1) {
  console.log('2. AVISO: no se encontro credits-section.');
} else {
  const ulIndex = html.indexOf('</ul>', startIndex);
  const closeIndex = html.indexOf('</div>', ulIndex !== -1 ? ulIndex : startIndex);
  if (closeIndex === -1) {
    console.log('2. AVISO: no se pudo delimitar el bloque de creditos.');
  } else {
    const endIndex = closeIndex + '</div>'.length;
    const newBlock = [
      '<div class="credits-section">',
      '      <h3>Creditos</h3>',
      '      <p><strong>Trabajo creado por:</strong></p>',
      '      <ul class="credits-list">',
      ...creators.map(function (n) { return '        <li>' + n + '</li>'; }),
      '      </ul>',
      '      <p style="margin-top:.7rem"><strong>Desarrollo de la plataforma:</strong> ' + developer + '</p>',
      '      <p style="margin-top:.8rem">' + academicContext + '</p>',
      '      <p style="margin-top:.6rem;font-size:.78rem;opacity:.85">' + disclaimer + '</p>',
      '    </div>'
    ].join('\n');
    html = html.slice(0, startIndex) + newBlock + html.slice(endIndex);
    console.log('2. Bloque de creditos reemplazado.');
  }
}

// ---- 3. Insignias institucionales ----
const badgePatterns = [
  /<span class="badge-inst">Fundacion Universitaria de Popayan<\/span>/g,
  /<span class="badge-inst">Fundaci\u00f3n Universitaria de Popay\u00e1n<\/span>/g
];
let badgesChanged = 0;
badgePatterns.forEach(function (re) {
  html = html.replace(re, function () {
    badgesChanged += 1;
    return '<span class="badge-inst">Proyecto estudiantil independiente</span>';
  });
});
console.log('3. Insignias institucionales reemplazadas: ' + badgesChanged);

// ---- 4. Meta author y description ----
if (/<meta name="author"[^>]*>/.test(html)) {
  html = html.replace(/<meta name="author"[^>]*>/,
    '<meta name="author" content="' + creators.join(', ') + '">');
  console.log('4. Meta author actualizado.');
} else {
  console.log('4. No hay meta author (ejecuta seo.js si falta).');
}

// ---- 5. Noscript ----
const nsStart = html.indexOf('<noscript>');
if (nsStart !== -1) {
  const nsEnd = html.indexOf('</noscript>', nsStart);
  if (nsEnd !== -1) {
    const ns = [
      '<noscript>',
      '<div style="max-width:820px;margin:2rem auto;padding:2rem;font-family:system-ui,sans-serif;line-height:1.7;color:#141a33;background:#fff">',
      '<h1>BAEC - Bateria de Atencion y Evaluacion Cognitiva</h1>',
      '<p><strong>Plataforma Interactiva de Evaluacion Neuropsicologica: Atencion Selectiva.</strong></p>',
      '<p>' + academicContext + '</p>',
      '<p>BAEC incluye seis desafios neurocognitivos: Busqueda Visual Selectiva, Cancelacion de Estimulos, Stroop Interactivo, Rastreo de Objetivos en Movimiento, Deteccion de Cambios y Atencion Bajo Presion Temporal. Registra precision, tiempo de reaccion, errores, omisiones y nivel alcanzado, y genera un perfil cognitivo con recomendaciones educativas.</p>',
      '<h2>Creditos</h2>',
      '<p><strong>Trabajo creado por:</strong> ' + creators.join(', ') + '.</p>',
      '<p><strong>Desarrollo de la plataforma:</strong> ' + developer + '.</p>',
      '<p>' + disclaimer + '</p>',
      '<p>Herramienta de caracter academico y educativo. No constituye un diagnostico clinico.</p>',
      '<p>Para usar la plataforma es necesario activar JavaScript.</p>',
      '</div>',
      '</noscript>'
    ].join('\n');
    html = html.slice(0, nsStart) + ns + html.slice(nsEnd + '</noscript>'.length);
    console.log('5. Bloque noscript actualizado.');
  }
} else {
  console.log('5. No hay bloque noscript.');
}

fs.writeFileSync(file, html, 'utf8');

// ---- VERIFICACION ----
console.log('--- VERIFICACION ---');
const check = fs.readFileSync(file, 'utf8');
console.log('Etiqueta Google presente: ' + check.includes('9KH6ClkGV'));
console.log('Dice "Trabajo creado por": ' + check.includes('Trabajo creado por'));
console.log('Queda texto "Formulado por": ' + check.includes('Formulado por'));
console.log('Aparece Britney: ' + check.includes('Britney Zharick'));
console.log('Aparece Eliana: ' + check.includes('Eliana Yaritza'));
console.log('Aparece Sofia: ' + check.includes('Sofia Catalina'));
console.log('--------------------');
console.log('Ahora revisa con npm start y luego sube con git push.');