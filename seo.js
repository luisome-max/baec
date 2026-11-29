const fs = require('fs');
const path = require('path');

const siteUrl = 'https://baec.onrender.com';
const today = new Date().toISOString().slice(0, 10);

const creators = [
  'Britney Zharick Gaviria Acosta',
  'Eliana Yaritza Bambagüe Llanten',
  'Luis Alejandro Anacona Ome',
  'Sofía Catalina Martínez Figueroa'
];
const developer = 'Luis Alejandro Anacona Ome';

const academicContext = 'Trabajo estudiantil de carácter educativo, elaborado en el marco de la asignatura de Neuropsicología del Programa de Psicología.';
const disclaimer = 'BAEC es un proyecto académico independiente desarrollado por estudiantes. No es un producto oficial de la Fundación Universitaria de Popayán, no está avalado ni certificado por ella, y no representa su posición institucional.';

const headTags = [
  '<meta name="description" content="BAEC - Batería de Atención y Evaluación Cognitiva. Proyecto estudiantil independiente para la evaluación y el entrenamiento de la atención selectiva. Creado por ' + creators.join(', ') + '.">',
  '<meta name="keywords" content="BAEC, batería de atención y evaluación cognitiva, atención selectiva, neuropsicología, evaluación cognitiva, entrenamiento cognitivo, ' + creators.join(', ') + ', proyecto estudiantil psicología">',
  '<meta name="author" content="' + creators.join(', ') + '">',
  '<meta name="robots" content="index, follow, max-image-preview:large">',
  '<link rel="canonical" href="' + siteUrl + '/">',
  '<meta property="og:type" content="website">',
  '<meta property="og:site_name" content="BAEC">',
  '<meta property="og:title" content="BAEC - Batería de Atención y Evaluación Cognitiva">',
  '<meta property="og:description" content="Proyecto estudiantil independiente de evaluación y entrenamiento de la atención selectiva. Seis desafíos neurocognitivos con perfil automático y certificación académica.">',
  '<meta property="og:url" content="' + siteUrl + '/">',
  '<meta property="og:locale" content="es_CO">',
  '<meta name="twitter:card" content="summary_large_image">',
  '<meta name="twitter:title" content="BAEC - Batería de Atención y Evaluación Cognitiva">',
  '<meta name="twitter:description" content="Proyecto estudiantil de evaluación de la atención selectiva desde la neuropsicología.">',
  '<meta name="theme-color" content="#0a0e27">'
].join('\n');

const people = creators.map(function (name) {
  return { '@type': 'Person', name: name };
});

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
      author: people,
      creator: people,
      copyrightHolder: people,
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
      author: people,
      creator: people,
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
      author: people,
      inLanguage: 'es-CO',
      isAccessibleForFree: true,
      educationalUse: 'Trabajo de curso',
      learningResourceType: 'Aplicación educativa'
    }
  ]
};

const robotsTxt = [
  'User-agent: *',
  'Allow: /$',
  'Disallow: /api/',
  '',
  'Sitemap: ' + siteUrl + '/sitemap.xml',
  ''
].join('\n');

const sitemapXml = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  '  <url>',
  '    <loc>' + siteUrl + '/</loc>',
  '    <lastmod>' + today + '</lastmod>',
  '    <changefreq>monthly</changefreq>',
  '    <priority>1.0</priority>',
  '  </url>',
  '</urlset>',
  ''
].join('\n');

const noscriptBlock = [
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

const file = path.join(__dirname, 'public', 'index.html');
let html = fs.readFileSync(file, 'utf8');

if (html.includes('rel="canonical"')) {
  console.log('Las etiquetas SEO ya existian. No se duplicaron.');
} else {
  const marker = '<link rel="stylesheet" href="/css/main.css">';
  if (!html.includes(marker)) {
    console.log('ERROR: no encontre el punto de insercion.');
    process.exit(1);
  }
  const injection = headTags + '\n<script type="application/ld+json">\n'
    + JSON.stringify(jsonLd, null, 2) + '\n</script>\n' + marker;
  html = html.replace(marker, injection);
  console.log('Etiquetas SEO y datos estructurados insertados.');
}

if (html.includes('<noscript>')) {
  console.log('El bloque noscript ya existia (correcto).');
} else {
  html = html.replace('<body>', '<body>\n' + noscriptBlock);
  console.log('Bloque noscript insertado.');
}

fs.writeFileSync(file, html, 'utf8');
fs.writeFileSync(path.join(__dirname, 'public', 'robots.txt'), robotsTxt, 'utf8');
fs.writeFileSync(path.join(__dirname, 'public', 'sitemap.xml'), sitemapXml, 'utf8');
console.log('robots.txt y sitemap.xml creados.');
console.log('LISTO.');