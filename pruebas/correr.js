/* Corre todas las pruebas de la app.
   Desde la carpeta del proyecto:   node pruebas/correr.js

   Saca el código de adentro de Waterpolo-Stats.html, le pone delante la
   pantalla de mentira (stubs.js) y detrás cada archivo test-*.js, y corre
   cada uno en su propio Node para que no se pisen entre ellos. */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const aqui = __dirname;
const raiz = path.join(aqui, '..');
const html = fs.readFileSync(path.join(raiz, 'Waterpolo-Stats.html'), 'utf8');

const ini = html.indexOf('<script>\n"use strict"');
if (ini < 0) { console.error('No encontré el código adentro del HTML'); process.exit(1); }
const js = html.slice(html.indexOf('>', ini) + 1, html.indexOf('</script>', ini));

const stubs = fs.readFileSync(path.join(aqui, 'stubs.js'), 'utf8');
const tests = fs.readdirSync(aqui).filter(n => /^test-.+\.js$/.test(n)).sort();
if (!tests.length) { console.error('No hay pruebas para correr'); process.exit(1); }

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'wp-pruebas-'));
let bien = 0, mal = 0;

for (const t of tests) {
  const archivo = path.join(tmp, t);
  fs.writeFileSync(archivo, stubs + '\n' + js + '\n' + fs.readFileSync(path.join(aqui, t), 'utf8'));
  const r = spawnSync(process.execPath, [archivo], { encoding: 'utf8' });
  const salida = (r.stdout || '') + (r.stderr || '');
  const ok = (salida.match(/ {2}ok · /g) || []).length;
  const fallos = salida.split('\n').filter(l => l.indexOf('FALLO') >= 0);
  bien += ok; mal += fallos.length;
  console.log(t.replace(/^test-|\.js$/g, '').padEnd(14) + ok + ' bien / ' + fallos.length + ' mal');
  fallos.forEach(l => console.log('   ' + l.trim()));
  if (r.status !== 0 && !fallos.length) {
    mal++;
    console.log('   se rompió: ' + salida.trim().split('\n').slice(-3).join(' | '));
  }
}

fs.rmSync(tmp, { recursive: true, force: true });
console.log('');
console.log(mal ? ('HAY ' + mal + ' PROBLEMA(S)') : ('todo bien: ' + bien + ' controles'));
process.exit(mal ? 1 : 0);
