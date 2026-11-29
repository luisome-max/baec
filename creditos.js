const fs = require('fs');
const path = require('path');

const siteUrl = 'https://baec.onrender.com';

const creators = [
  'Britney Zharick Gaviria Acosta',
  'Eliana Yaritza Bambagüe Llanten',
  'Luis Alejandro Anacona Ome',
  'Sofía Catalina Martínez Figueroa'
];
const developer = 'Luis Alejandro Anacona Ome';

const academicContext = 'Trabajo estudiantil de carácter educativo, elaborado en el marco de la asignatura de Neuropsicología del Programa de Psicología.';
const disclaimer = 'BAEC es un proyecto académico independiente desarrollado por estudiantes. No es un producto oficial de la Fundación Universitaria de Popayán, no está avalado ni certificado por ella, y no representa su posición institucional.';

function patchHtml() {
  const file = path.join(__dirname, 'public', 'index.html');
  let html = fs.readFileSync(file, 'utf8');
  const before = html;

  // 1. Reemplazar el bloque de creditos visible
  const creditsStart = html.indexOf('<div class="credits-section">');
  const creditsEndMarker = '</div>\n  </div>\n</section>';
  if (creditsStart !== -1) {
    const closing = html.indexOf('</div>', html.indexOf('</ul>', creditsStart));
    if (closing !== -1) {
      const end = closing + '</div>'.length;
      const newCredits = [
        '<div class="credits-section">',
        '      <h3>Créditos</h3>',
        '      <p><strong>Trabajo creado por:</strong></p>',
        '      <ul class="credits-list">',
        ...creators.map(n => '        <li>' + n + '</li>'),
        '      </ul>',
        '      <p style="margin-top:.6rem"><strong>Desarrollo de la plataforma:</strong> ' + developer + '</p>',
        '      <p style="margin-top:.8rem">' + academicContext + '</p>',
        '      <p style="margin-top:.6rem;font-size:.78rem;opacity:.85">' + disclaimer + '</p>',
        '    </div>'
      ].join('\n');
      html = html.slice(0, creditsStart) + newCredits + html.slice(end);
      console.log('Bloque de creditos actualizado.');
    } else {
      console.log('AVISO: no se pudo delimitar el bloque de creditos.');
    }
  } else {
    console.log('AVISO: no se encontro credits-section.');
  }

  // 2. Quitar la insignia institucional y poner contexto academico
  html = html.replace(
    '<span class="badge-inst">Fundacion Universitaria de Popayan</span>',
    '<span class="badge-inst">Proyecto estudiantil independiente</span>'
  );
  html = html.replace(
    '<span class="badge-inst">Fundación Universitaria de Popayán</span>',
    '<span class="badge-inst">Proyecto estudiantil independiente</span>'
  );

  // 3. Corregir meta author si existe
  html = html.replace(
    /<meta name="author" content="[^"]*">/,
    '<meta name="author" content="' + creators.join(', ') + '">'
  );

  // 4. Corregir descripcion si existe
  html = html.replace(
    /<meta name="description" content="[^"]*">/,
    '<meta name="description" content="BAEC - Batería de Atención y Evaluación Cognitiva. Proyecto estudiantil independiente para la evaluación y el entrenamiento de la atención selectiva. Creado por ' + creators.join(', ') + '.">'
  );

  // 5. Reemplazar datos estructurados completos
  const ldStart = html.indexOf('<script type="application/ld+json">');
  if (ldStart !== -1) {
    const ldEnd = html.indexOf('</script>', ldStart);
    if (ldEnd !== -1) {
      const jsonLd = {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'WebSite',
            '@id': siteUrl + '/#website',
            url: siteUrl + '/',
            name: 'BAEC',
            alternateName: ['Batería de Atención y Evaluación Cognitiva', 'BAEC Atención Selectiva'],
            description: 'Proyecto estudiantil independiente de evaluación y entrenamiento de la atención selectiva.',
            inLanguage: 'es-CO',
            author: creators.map(n => ({ '@type': 'Person', name: n })),
            creator: creators.map(n => ({ '@type': 'Person', name: n })),
            copyrightHolder: creators.map(n => ({ '@type': 'Person', name: n })),
            disclaimer: disclaimer
          },
          {
            '@type': 'SoftwareApplication',
            '@id': siteUrl + '/#application',
            name: 'BAEC - Batería de Atención y Evaluación Cognitiva',
            applicationCategory: 'EducationalApplication',
            operatingSystem: 'Web',
            url: siteUrl + '/',
            description: 'Plataforma educativa para la evaluación y el fortalecimiento de la atención selectiva mediante seis desafíos neurocognitivos.',
            inLanguage: 'es-CO',
            isAccessibleForFree: true,
            offers: { '@type': 'Offer', price: '0', priceCurrency: 'COP' },
            author: creators.map(n => ({ '@type': 'Person', name: n })),
            creator: creators.map(n => ({ '@type': 'Person', name: n })),
            maintainer: { '@type': 'Person', name: developer },
            featureList: [
              'Búsqueda Visual Selectiva',
              'Cancelación de Estímulos',
              'Stroop Interactivo',
              'Rastreo de Objetivos en Movimiento',
              'Detección de Cambios',
              'Atención Bajo Presión Temporal'
            ]
          },
          {
            '@type': 'CreativeWork',
            '@id': siteUrl + '/#work',
            name: 'BAEC - Trabajo académico estudiantil',
            description: academicContext + ' ' + disclaimer,
            author: creators.map(n => ({ '@type': 'Person', name: n })),
            inLanguage: 'es-CO',
            isAccessibleForFree: true,
            educationalUse: 'Trabajo de curso',
            learningResourceType: 'Aplicación educativa'
          }
        ]
      };
      const block = '<script type="application/ld+json">\n' + JSON.stringify(jsonLd, null, 2) + '\n</script>';
      html = html.slice(0, ldStart) + block + html.slice(ldEnd + '</script>'.length);
      console.log('Datos estructurados corregidos: sin publisher institucional.');
    }
  } else {
    console.log('AVISO: no hay datos estructurados todavia. Ejecuta seo.js primero.');
  }

  // 6. Reemplazar bloque noscript
  const nsStart = html.indexOf('<noscript>');
  if (nsStart !== -1) {
    const nsEnd = html.indexOf('</noscript>', nsStart);
    if (nsEnd !== -1) {
      const ns = [
        '<noscript>',
        '<div style="max-width:820px;margin:2rem auto;padding:2rem;font-family:system-ui,sans-serif;line-height:1.7;color:#141a33;background:#fff">',
        '<h1>BAEC - Batería de Atención y Evaluación Cognitiva</h1>',
        '<p><strong>Plataforma Interactiva de Evaluación Neuropsicológica: Atención Selectiva.</strong></p>',
        '<p>' + academicContext + '</p>',
        '<p>BAEC incluye seis desafíos neurocognitivos: Búsqueda Visual Selectiva, Cancelación de Estímulos, Stroop Interactivo, Rastreo de Objetivos en Movimiento, Detección de Cambios y Atención Bajo Presión Temporal. Registra precisión, tiempo de reacción, errores, omisiones y nivel alcanzado, y genera un perfil cognitivo con recomendaciones educativas.</p>',
        '<h2>Créditos</h2>',
        '<p><strong>Trabajo creado por:</strong> ' + creators.join(', ') + '.</p>',
        '<p><strong>Desarrollo de la plataforma:</strong> ' + developer + '.</p>',
        '<p>' + disclaimer + '</p>',
        '<p>Herramienta de carácter académico y educativo. No constituye un diagnóstico clínico.</p>',
        '<p>Para usar la plataforma es necesario activar JavaScript.</p>',
        '</div>',
        '</noscript>'
      ].join('\n');
      html = html.slice(0, nsStart) + ns + html.slice(nsEnd + '</noscript>'.length);
      console.log('Bloque noscript actualizado.');
    }
  }

  if (html === before) {
    console.log('No hubo cambios. Verifica que seo.js se haya ejecutado antes.');
  } else {
    fs.writeFileSync(file, html, 'utf8');
    console.log('index.html guardado.');
  }
}

function patchAppJs() {
  const file = path.join(__dirname, 'public', 'js', 'app.js');
  if (!fs.existsSync(file)) { console.log('No existe app.js'); return; }
  let text = fs.readFileSync(file, 'utf8');
  const before = text;

  text = text.replace(
    /text: 'Plataforma interactiva de evaluacion neuropsicologica centrada en la atencion selectiva\. Programa de Psicologia, asignatura de Neuropsicologia, Fundacion Universitaria de Popayan\.'/,
    "text: 'Proyecto estudiantil independiente de evaluacion y entrenamiento de la atencion selectiva, elaborado en el marco de la asignatura de Neuropsicologia del Programa de Psicologia.'"
  );
  text = text.replace(
    /text: 'Creado por Luis Alejandro Anacona Ome\. Formulado por Britney Zharick Gaviria Acosta, Eliana Yaritza Bambague Llanten, Luis Alejandro Anacona Ome y Sofia Catalina Martinez Figueroa\.'/,
    "text: 'Trabajo creado por Britney Zharick Gaviria Acosta, Eliana Yaritza Bambague Llanten, Luis Alejandro Anacona Ome y Sofia Catalina Martinez Figueroa. Desarrollo de la plataforma: Luis Alejandro Anacona Ome. Proyecto academico independiente, sin aval institucional.'"
  );

  if (text !== before) {
    fs.writeFileSync(file, text, 'utf8');
    console.log('app.js: diapositivas de exposicion actualizadas.');
  } else {
    console.log('app.js: no se encontraron los textos esperados (puede requerir ajuste manual).');
  }
}

function patchCertificate() {
  const file = path.join(__dirname, 'public', 'js', 'certificate.js');
  if (!fs.existsSync(file)) { console.log('No existe certificate.js'); return; }
  let text = fs.readFileSync(file, 'utf8');
  const before = text;

  text = text.split('Bateria de Atencion y Evaluacion Cognitiva | Fundacion Universitaria de Popayan')
    .join('Proyecto academico estudiantil independiente');
  text = text.split('Programa de Psicologia - Asignatura de Neuropsicologia')
    .join('Asignatura de Neuropsicologia - Programa de Psicologia');

  if (text !== before) {
    fs.writeFileSync(file, text, 'utf8');
    console.log('certificate.js: encabezado institucional retirado.');
  } else {
    console.log('certificate.js: sin coincidencias.');
  }
}

patchHtml();
patchAppJs();
patchCertificate();
console.log('---');
console.log('Revisa el resultado localmente con: npm start');
console.log('Luego sube con git add . / git commit / git push');