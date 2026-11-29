const fs = require('fs');
const path = require('path');

// Reemplazos escritos con escapes Unicode para que no se rompan al guardar
const fixes = [
  // Apellidos y nombres
  ['Bambague', 'Bambag\u00fce'],
  ['Sofia Catalina Martinez Figueroa', 'Sof\u00eda Catalina Mart\u00ednez Figueroa'],
  ['Britney Zharick Gaviria Acosta', 'Britney Zharick Gaviria Acosta'],

  // Titulos y textos visibles
  ['Bateria de Atencion y Evaluacion Cognitiva', 'Bater\u00eda de Atenci\u00f3n y Evaluaci\u00f3n Cognitiva'],
  ['Plataforma Interactiva de Evaluacion Neuropsicologica', 'Plataforma Interactiva de Evaluaci\u00f3n Neuropsicol\u00f3gica'],
  ['Atencion Selectiva', 'Atenci\u00f3n Selectiva'],
  ['Programa de Psicologia', 'Programa de Psicolog\u00eda'],
  ['Asignatura de Neuropsicologia', 'Asignatura de Neuropsicolog\u00eda'],
  ['Creditos', 'Cr\u00e9ditos'],
  ['Registro de Participante', 'Registro de Participante'],
  ['Ingresaras al centro virtual', 'Ingresar\u00e1s al centro virtual'],
  ['Tu mision', 'Tu misi\u00f3n'],
  ['desafios de atencion selectiva', 'desaf\u00edos de atenci\u00f3n selectiva'],
  ['perfil cognitivo', 'perfil cognitivo'],
  ['Elige tu Companero Neurocognitivo', 'Elige tu Compa\u00f1ero Neurocognitivo'],
  ['Tu mascota te guiara, motivara y acompanara durante toda la mision', 'Tu mascota te guiar\u00e1, motivar\u00e1 y acompa\u00f1ar\u00e1 durante toda la misi\u00f3n'],
  ['Confirmar Companero', 'Confirmar Compa\u00f1ero'],
  ['Resultados del Desafio', 'Resultados del Desaf\u00edo'],
  ['Mi Perfil Neuropsicologico', 'Mi Perfil Neuropsicol\u00f3gico'],
  ['Logros, Insignias y Trofeos', 'Logros, Insignias y Trofeos'],
  ['Certificado de Participacion', 'Certificado de Participaci\u00f3n'],
  ['Dashboard Administrativo', 'Dashboard Administrativo'],
  ['Desafios', 'Desaf\u00edos'],
  ['Iniciar Mision Neurocognitiva', 'Iniciar Misi\u00f3n Neurocognitiva'],
  ['Modo Exposicion', 'Modo Exposici\u00f3n'],
  ['Contrasena', 'Contrase\u00f1a'],
  ['Buscar participante por nombre', 'Buscar participante por nombre'],
  ['Mas reciente', 'M\u00e1s reciente'],
  ['Comenzar Desafio', 'Comenzar Desaf\u00edo'],
  ['Volver al centro', 'Volver al centro'],
  ['Jugar de nuevo', 'Jugar de nuevo'],
  ['Precision', 'Precisi\u00f3n'],
  ['T. reaccion', 'T. reacci\u00f3n'],
  ['Nivel alcanzado', 'Nivel alcanzado'],
  ['Tiempo invertido', 'Tiempo invertido'],
  ['Puntaje general sobre 100', 'Puntaje general sobre 100'],
  ['Posicion en ranking', 'Posici\u00f3n en ranking'],
  ['Aspectos por fortalecer', 'Aspectos por fortalecer'],
  ['Recomendaciones educativas', 'Recomendaciones educativas'],
  ['Este perfil es educativo y orientativo. No constituye un diagnostico clinico neuropsicologico', 'Este perfil es educativo y orientativo. No constituye un diagn\u00f3stico cl\u00ednico neuropsicol\u00f3gico'],
  ['Trabajo estudiantil de caracter educativo', 'Trabajo estudiantil de car\u00e1cter educativo'],
  ['proyecto academico independiente', 'proyecto acad\u00e9mico independiente'],
  ['no cuenta con aval institucional y no representa la posicion de ninguna entidad', 'no cuenta con aval institucional y no representa la posici\u00f3n de ninguna entidad'],
  ['No es un producto oficial de ninguna institucion', 'No es un producto oficial de ninguna instituci\u00f3n'],
  ['Herramienta de caracter academico y educativo', 'Herramienta de car\u00e1cter acad\u00e9mico y educativo'],
  ['No constituye un diagnostico clinico', 'No constituye un diagn\u00f3stico cl\u00ednico'],
  ['Para usar la plataforma es necesario activar JavaScript', 'Para usar la plataforma es necesario activar JavaScript'],
  ['Busqueda Visual Selectiva', 'B\u00fasqueda Visual Selectiva'],
  ['Cancelacion de Estimulos', 'Cancelaci\u00f3n de Est\u00edmulos'],
  ['Rastreo de Objetivos en Movimiento', 'Rastreo de Objetivos en Movimiento'],
  ['Deteccion de Cambios', 'Detecci\u00f3n de Cambios'],
  ['Atencion Bajo Presion Temporal', 'Atenci\u00f3n Bajo Presi\u00f3n Temporal'],
  ['Bateria de Atencion', 'Bater\u00eda de Atenci\u00f3n'],
  ['Evaluacion Cognitiva', 'Evaluaci\u00f3n Cognitiva'],
  ['atencion selectiva', 'atenci\u00f3n selectiva'],
  ['neuropsicologia', 'neuropsicolog\u00eda'],
  ['evaluacion', 'evaluaci\u00f3n'],
  ['entrenamiento cognitivo', 'entrenamiento cognitivo'],
  ['Proyecto estudiantil independiente', 'Proyecto estudiantil independiente']
];

const targets = [
  path.join(__dirname, 'public', 'index.html'),
  path.join(__dirname, 'public', 'js', 'app.js'),
  path.join(__dirname, 'public', 'js', 'certificate.js'),
  path.join(__dirname, 'public', 'js', 'games.js'),
  path.join(__dirname, 'public', 'js', 'mascots.js'),
  path.join(__dirname, 'public', 'js', 'gamification.js'),
  path.join(__dirname, 'public', 'js', 'charts.js'),
  path.join(__dirname, 'public', 'js', 'admin.js')
];

let grandTotal = 0;

targets.forEach(function (file) {
  if (!fs.existsSync(file)) {
    console.log('No existe, se omite: ' + path.basename(file));
    return;
  }
  let text = fs.readFileSync(file, 'utf8');
  let fileChanges = 0;

  fixes.forEach(function (pair) {
    const from = pair[0];
    const to = pair[1];
    if (from === to) return;
    const parts = text.split(from);
    const count = parts.length - 1;
    if (count > 0) {
      text = parts.join(to);
      fileChanges += count;
    }
  });

  if (fileChanges > 0) {
    fs.writeFileSync(file, text, 'utf8');
    console.log(path.basename(file) + ': ' + fileChanges + ' correcciones');
    grandTotal += fileChanges;
  } else {
    console.log(path.basename(file) + ': sin cambios');
  }
});

console.log('---');
console.log('Total de correcciones: ' + grandTotal);

// Verificacion de nombres
const indexText = fs.readFileSync(targets[0], 'utf8');
console.log('--- VERIFICACION ---');
console.log('Bambague con diereis: ' + indexText.includes('Bambag\u00fce'));
console.log('Sofia con tilde: ' + indexText.includes('Sof\u00eda'));
console.log('Martinez con tilde: ' + indexText.includes('Mart\u00ednez'));
console.log('Queda "Bambague" sin diereis: ' + indexText.includes('Bambague'));
console.log('--------------------');
console.log('Revisa con npm start, luego sube con git push.');