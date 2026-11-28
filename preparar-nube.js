const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const file = path.join(__dirname, 'src', 'config', 'database.js');

if (!fs.existsSync(file)) {
  console.log('ERROR: No existe src/config/database.js');
  console.log('Verifica que estas dentro de C:\\Users\\User\\baec');
  process.exit(1);
}

let text = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');

const oldBlock = [
  "  const dir = path.join(__dirname, '..', '..', 'data');",
  "  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });",
  "  db = new DatabaseSync(path.join(dir, 'baec.db'));"
].join('\n');

const newBlock = [
  "  const configured = process.env.DB_PATH;",
  "  const dbFile = configured",
  "    ? path.resolve(configured)",
  "    : path.join(__dirname, '..', '..', 'data', 'baec.db');",
  "  const dir = path.dirname(dbFile);",
  "  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });",
  "  db = new DatabaseSync(dbFile);",
  "  console.log('Base de datos en uso: ' + dbFile);"
].join('\n');

if (text.includes(oldBlock)) {
  text = text.replace(oldBlock, newBlock);
  fs.writeFileSync(file, text, 'utf8');
  console.log('database.js actualizado correctamente.');
} else if (text.includes('process.env.DB_PATH')) {
  console.log('database.js ya estaba preparado. No se hizo nada.');
} else {
  console.log('ATENCION: No encontre el bloque exacto.');
  console.log('No se modifico nada.');
  console.log('Mandame captura de src/config/database.js para ajustarlo.');
  process.exit(1);
}

const check = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });

if (check.status === 0) {
  console.log('SINTAXIS CORRECTA.'); 
  console.log('Ahora prueba con: npm start');
} else {
  console.log('ERROR DE SINTAXIS:');
  console.log(check.stderr);
  process.exit(1);
}