// Recorre el panel en un navegador real: modo de prueba y modo con cuentas.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { createServer } from 'node:http';
import { readFile, rm } from 'node:fs/promises';
import { chromium } from 'playwright-core';
import { crear, servir } from './falso-supabase.mjs';

const raiz = new URL('../', import.meta.url).pathname, FOTO = raiz + 'img/escenario-2.jpg', CAP = process.env.CAPTURAS;
const TIPOS = { html: 'text/html', js: 'text/javascript', css: 'text/css', jpg: 'image/jpeg', mp4: 'video/mp4' };
const DESTINO = `dist/prueba-${process.pid}`; // cada proceso usa su carpeta, para poder correr en paralelo
const construir = env => promisify(execFile)('node', ['herramientas/construir.mjs'], { cwd: raiz, env: { ...process.env, SUPABASE_URL: '', SUPABASE_CLAVE: '', DESTINO, ...env } });
const sitio = createServer(async (q, r) => { let p = new URL(q.url, 'http://x').pathname; if (p.endsWith('/')) p += 'index.html';
  try { const d = await readFile(raiz + DESTINO + p); r.writeHead(200, { 'content-type': TIPOS[p.split('.').pop()] || 'text/plain' }); r.end(d); } catch { r.writeHead(404); r.end(); } });
await new Promise(ok => sitio.listen(0, '127.0.0.1', ok));
const url = `http://127.0.0.1:${sitio.address().port}`;
const nav = await chromium.launch({ executablePath: process.env.CHROME || '/opt/pw-browsers/chromium' });
test.after(async () => { await nav.close(); sitio.closeAllConnections(); sitio.close(); await rm(raiz + DESTINO, { recursive: true, force: true }); });

async function abrir(t, op = {}) {
  const ctx = await nav.newContext({ viewport: { width: 1360, height: 850 }, ...op }), p = await ctx.newPage(), errores = [];
  p.setDefaultTimeout(8000);
  await ctx.route(u => u.hostname !== '127.0.0.1', r => r.abort()); // sin red externa
  if (!op.primera) await ctx.addInitScript(() => { try { localStorage.setItem('panel-guia', '1'); } catch {} });
  p.on('pageerror', e => errores.push(e.message));
  t.after(() => ctx.close());
  return { p, errores, f: p.frameLocator('#pagina') };
}
const menu = async (p, v) => { while (await p.locator('#volver').isVisible()) await p.click('#volver'); await p.click(`[data-ir=${v}]`); };
const guardado = p => p.waitForFunction(() => /Todo guardado/.test(document.getElementById('estado').textContent));
const borrador = p => p.evaluate(() => JSON.parse(localStorage.getItem('panel-borrador')));

test('modo de prueba: textos, fotos, piezas, apartados, colores, deshacer e historial', async t => {
  await construir();
  const { p, errores, f } = await abrir(t);
  await p.goto(url + '/panel/');
  await f.locator('.hero h1').waitFor();
  if (CAP) await p.screenshot({ path: CAP + '/1-inicio.png' });

  await f.locator('#imparable h2').click();
  await p.keyboard.press('Control+A'); await p.keyboard.type('Título nuevo');
  await guardado(p);
  assert.match((await borrador(p)).apartados.imparable.html, /<h2>Título nuevo<\/h2>/);
  assert.doesNotMatch((await borrador(p)).apartados.imparable.html, /data-ed|contenteditable/);

  await p.keyboard.press('Control+A'); await p.click('text=Resaltar');
  await guardado(p);
  assert.match((await borrador(p)).apartados.imparable.html, /<h2><em>Título nuevo<\/em><\/h2>/);

  // foto de portada, que está detrás del degradado
  const caja = await p.locator('#pagina').boundingBox();
  await menu(p, 'ordenar');
  await p.click('#lista [data-k=inicio] .ir');
  await p.mouse.click(caja.x + caja.width - 80, caja.y + 160);
  const [sel] = await Promise.all([p.waitForEvent('filechooser'), p.click('text=Cambiar foto')]);
  await sel.setFiles(FOTO);
  await f.locator('.hero img[src^="data:image/jpeg"]').waitFor();
  assert.equal(await f.locator('.hero img').getAttribute('srcset'), null);

  // galería: agregar foto
  await f.locator('#gal li img').first().click();
  const [s2] = await Promise.all([p.waitForEvent('filechooser'), p.click('text=Agregar foto')]);
  await s2.setFiles(FOTO);
  await p.waitForFunction(() => document.getElementById('pagina').contentDocument.querySelectorAll('#gal li').length === 12);

  // pregunta: duplicar, espacio en el título y eliminar
  await f.locator('#preguntas summary').first().click();
  await p.keyboard.press('End'); await p.keyboard.type(' a b');
  assert.match(await f.locator('#preguntas summary').first().textContent(), / a b$/);
  await p.click('.barra >> text=Duplicar');
  assert.equal(await f.locator('#preguntas details').count(), 10);
  await p.click('.barra >> text=Eliminar');
  assert.equal(await f.locator('#preguntas details').count(), 9);
  await guardado(p);
  assert.equal(((await borrador(p)).apartados.preguntas.html.match(/<details open/g) || []).length, 1, 'solo la primera pregunta queda abierta');

  // apartado nuevo, mover, ocultar
  await menu(p, 'ordenar'); await p.click('#lista [data-k=final] .ir'); await p.click('#lista [data-k=contratar] .ir'); await p.evaluate(() => { const w = document.getElementById('pagina').contentWindow; w.scrollBy(0, -w.innerHeight * .7); });
  await menu(p, 'agregar'); await p.click('[data-d=tarjetas]');
  assert.equal(await f.locator('[id^="n-"] .talk').count(), 3);
  await p.keyboard.type('Apartado nuevo');
  assert.equal(await f.locator('[id^="n-"] h2').textContent(), 'Apartado nuevo', 'el título queda listo para escribir');
  await menu(p, 'ordenar');
  await p.click('#lista [aria-label^="Subir Apartado nuevo"]');
  await p.click('[aria-label="Ocultar Cómo se prepara"]');
  if (CAP) await p.screenshot({ path: CAP + '/2-apartado.png' });
  await guardado(p);
  let b = await borrador(p);
  const nuevo = b.orden.find(k => k.startsWith('n-'));
  assert.equal(b.orden.indexOf(nuevo), b.orden.indexOf('final') - 3);
  assert.deepEqual(b.ocultos, ['metodo']);

  // colores
  await menu(p, 'colores');
  await p.fill('#h-bg', '#F0E0D0'); await p.press('#h-bg', 'Enter');
  assert.match(await p.textContent('#contraste'), /texto sobre el fondo oscuro/);
  await p.fill('#h-bg', '#10243F'); await p.press('#h-bg', 'Enter');
  await p.fill('#h-red', '#0A7A5A'); await p.press('#h-red', 'Enter');
  assert.equal(await p.textContent('#contraste'), '');
  assert.equal(await f.locator('body').evaluate(e => getComputedStyle(e).backgroundColor), 'rgb(16, 36, 63)');
  if (CAP) { await p.evaluate(() => document.getElementById('pagina').contentWindow.scrollTo(0, 0)); await p.screenshot({ path: CAP + '/3-colores.png' }); }
  await p.click('#deshacer');
  assert.equal(await f.locator('body').evaluate(e => getComputedStyle(e.ownerDocument.documentElement).getPropertyValue('--red')), '#E11D3F');
  await p.click('#rehacer');

  // publicar y recuperar
  await p.click('#publicar'); await p.click('#dc-si');
  await menu(p, 'historial');
  assert.equal(await p.locator('#versiones li').count(), 1);
  await menu(p, 'colores'); await p.click('#colores-originales');
  await menu(p, 'historial'); await p.click('#versiones button');
  await p.locator('text=Versión recuperada').waitFor();
  await guardado(p);
  b = await borrador(p);
  assert.equal(b.tema.bg, '#10243F');

  // al recargar sigue todo
  await p.reload();
  await f.locator('#imparable h2 em').waitFor();
  assert.equal(await f.locator('#gal li').count(), 12);

  // lo que se publica funciona en la página real, sin errores de su propio código
  const { generar } = await import('../herramientas/construir.mjs');
  const html = await generar(await readFile(raiz + 'index.html', 'utf8'), b);
  const x = await abrir(t);
  await x.p.route('**/publicada.html', r => r.fulfill({ contentType: 'text/html', body: html }));
  await x.p.goto(url + '/publicada.html');
  assert.equal(await x.p.locator('#gal li').count(), 12);
  assert.equal(await x.p.locator('#metodo').count(), 0);
  await x.p.locator('#q0').check();
  assert.equal(await x.p.locator('#meter .on').count(), 1);
  if (CAP) await x.p.screenshot({ path: CAP + '/4-publicada.png', fullPage: true });
  assert.deepEqual([...errores, ...x.errores], []);
});

test('agregar apartado: el texto pegado llena los diseños y se inserta donde se pidió', async t => {
  await construir();
  const { p, f, errores } = await abrir(t);
  await p.goto(url + '/panel/');
  await f.locator('.hero h1').waitFor();
  await menu(p, 'ordenar'); await p.click('#lista [data-k=carlos] .ir');
  const caja = await p.locator('#pagina').boundingBox();
  await p.mouse.move(caja.x + 300, caja.y + 10);
  await f.locator('#ed-mas button[data-cerca]').first().waitFor();
  if (CAP) await p.screenshot({ path: CAP + '/7-mas.png' });
  const lugar = await f.locator('#ed-mas button').evaluateAll(l => l.map(b => +b.dataset.lugar));
  assert.equal(lugar.length, 13);
  await f.locator('#ed-mas button[data-lugar="6"]').click();
  if (CAP) { await p.waitForTimeout(600); await p.screenshot({ path: CAP + '/8-disenos.png' }); }
  await p.fill('#texto-nuevo', 'Agenda 2027\nVen a verme en persona <b>\n12 de marzo: Foro de turismo, Cancún\n- 8 de abril: Congreso, Mérida\n15 de mayo | Cumbre, Monterrey');
  await p.setInputFiles('#archivos', [FOTO]);
  await p.locator('#fotos-nuevas button').waitFor();
  await p.locator('[data-d=agenda] .x-fila').nth(2).waitFor();
  assert.equal(await p.locator('[data-d=mosaico] .x-foto img[src^="blob:"]').count(), 1);
  if (CAP) { await p.waitForTimeout(300); await p.screenshot({ path: CAP + '/9-texto.png' }); await p.locator('[data-d=frase]').scrollIntoViewIfNeeded(); await p.screenshot({ path: CAP + '/10-texto-b.png' }); }
  await p.click('[data-d=mosaico]');
  const ids = await f.locator('body > section').evaluateAll(l => l.map(e => e.id));
  const n = ids.findIndex(i => i.startsWith('n-'));
  assert.equal(ids[n - 1], 'carlos'); // el botón 6 está debajo de "Sobre Carlos"
  assert.equal(await f.locator('[id^="n-"] .x-caja').count(), 3);
  if (CAP) { await p.waitForTimeout(300); await p.screenshot({ path: CAP + '/11-puesto.png' }); }
  await f.locator('[id^="n-"] .x-caja h3').first().click();
  await p.click('.barra [aria-label="Fondo claro"]');
  await guardado(p);
  const b = await borrador(p), a = b.apartados[ids[n]];
  assert.equal(a.clase, 'band light'); assert.equal(a.nombre, 'Agenda 2027');
  assert.match(a.html, /&lt;b&gt;/); assert.match(a.html, /src="data:image\/jpeg/); assert.doesNotMatch(a.html, /blob:|ed-mas/);
  await p.click('#deshacer'); await p.click('#deshacer');
  assert.equal(await f.locator('[id^="n-"]').count(), 0);
  assert.deepEqual(errores, []);
});

test('menú guiado: primera visita, casillas de textos y fotos, y menú de la página', async t => {
  await construir();
  const { p, f, errores } = await abrir(t, { primera: true });
  await p.goto(url + '/panel/');
  await p.locator('text=Así se cambia tu página').waitFor();
  if (CAP) await p.screenshot({ path: CAP + '/20-guia.png' });
  await p.click('text=Empezar');
  if (CAP) await p.screenshot({ path: CAP + '/21-inicio.png' });

  await menu(p, 'partes');
  if (CAP) { await p.waitForTimeout(300); await p.screenshot({ path: CAP + '/22-partes.png' }); }
  await p.click('#partes [data-k=conferencias]');
  const caja = p.locator('#p-parte .escribir').first();
  await caja.click(); await p.keyboard.press('Control+End'); await p.keyboard.type(' Hoy.');
  assert.match(await f.locator('#conferencias h2').textContent(), / Hoy\.$/);
  assert.equal(await f.locator('#conferencias h2 em').count(), 1, 'conserva las palabras resaltadas');
  await p.locator('.pieza summary').first().click();
  if (CAP) await p.screenshot({ path: CAP + '/23-parte.png' });
  const [s] = await Promise.all([p.waitForEvent('filechooser'), p.locator('.pieza[open] >> text=Cambiar foto').click()]);
  await s.setFiles(FOTO);
  await f.locator('.talk img[src^="data:"]').waitFor();
  assert.equal(await p.locator('.pieza[open]').count(), 1, 'la tarjeta sigue abierta después de cambiar la foto');
  await p.locator('#p-parte .mas').first().click();
  assert.equal(await f.locator('#conferencias .talks:not(.two) .talk').count(), 4);

  // clic en la página abre su casilla
  await f.locator('#preguntas summary').nth(2).click();
  assert.equal(await p.textContent('#titulo-vista'), 'Preguntas frecuentes');
  assert.match(await p.textContent('.activa .escribir'), /adaptar la conferencia/);

  await menu(p, 'menu');
  await p.click('#agregar-enlace');
  await p.keyboard.type('Galería');
  await p.locator('.enlace-menu select').nth(4).selectOption('#galeria');
  assert.deepEqual(await f.locator('.links a').evaluateAll(l => l.slice(-2).map(a => a.textContent + a.getAttribute('href'))), ['Preguntas frecuentes#preguntas', 'Galería#galeria']);
  await p.locator('.enlace-menu').nth(4).locator('[aria-label="Mover antes"]').click();
  await p.locator('.enlace-menu').nth(0).locator('text=Quitar').click();
  await p.locator('.enlace-menu select').nth(0).selectOption('*');
  await p.locator('.enlace-menu .destino input').first().fill('ejemplo.com/x'); await p.keyboard.press('Tab');
  assert.deepEqual(await f.locator('.links a').evaluateAll(l => l.map(a => a.textContent)), ['Sobre Carlos', 'Consultoría', 'Galería', 'Preguntas frecuentes']);
  assert.equal(await f.locator('.links a').first().getAttribute('href'), 'https://ejemplo.com/x');
  if (CAP) await p.screenshot({ path: CAP + '/24-menu.png' });
  await guardado(p);
  const b = await borrador(p);
  assert.match(b.apartados.nav.html, /href="#galeria">Galería</);
  assert.match(b.apartados.conferencias.html, / Hoy\./);
  await p.reload(); await f.locator('.hero h1').waitFor();
  assert.equal(await p.locator('#d-ayuda').isVisible(), false);
  assert.deepEqual(errores, []);
});

test('celular: el panel cabe y se puede editar', async t => {
  await construir();
  const { p, f, errores } = await abrir(t, { viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true });
  await p.goto(url + '/panel/');
  await f.locator('.hero h1').tap();
  await p.locator('.barra >> text=Negritas').waitFor();
  await p.tap('#volver'); await p.tap('#volver'); await p.tap('[data-ir=agregar]'); await p.locator('[data-d=agenda] .vista').waitFor();
  assert.ok(await p.evaluate(() => { const d = document.getElementById('d-agregar'); return d.scrollWidth <= d.clientWidth; }));
  if (CAP) await p.screenshot({ path: CAP + '/12-celular.png' });
  await p.tap('#d-agregar [data-cerrar]');
  assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  if (CAP) await p.screenshot({ path: CAP + '/5-celular.png' });
  assert.deepEqual(errores, []);
});

test('con cuentas: crear, confirmar, permiso, guardar, subir foto y publicar', async t => {
  const base = await crear(), falso = await servir(base);
  t.after(() => { falso.srv.closeAllConnections(); falso.srv.close(); });
  const env = { DESTINO, SUPABASE_URL: falso.url, SUPABASE_CLAVE: 'sb_publishable_prueba' };
  await construir(env);
  await base.db.query('update public.ajustes set gancho_publicacion=$1', [falso.url + '/gancho']);
  const { p, f, errores } = await abrir(t);
  await p.goto(url + '/panel/');
  await p.click('text=Crear mi cuenta');
  if (CAP) await p.screenshot({ path: CAP + '/6-cuenta.png' });
  await p.fill('#correo', 'carlos@prueba.mx'); await p.fill('#clave', 'una-clave-larga'); await p.click('#acceso-boton');
  await p.locator('text=Te enviamos un correo').waitFor();
  const entrar = async () => { await p.fill('#correo', 'carlos@prueba.mx'); await p.fill('#clave', 'una-clave-larga'); await p.click('#acceso-boton'); };
  await entrar(); await p.locator('text=Falta confirmar tu correo').waitFor();
  await base.db.exec('update auth.users set email_confirmed_at=now()');
  await entrar(); await p.locator('text=todavía no puede editar').waitFor();
  await base.db.exec("insert into public.editores values ('carlos@prueba.mx')");
  await p.reload();
  await f.locator('#imparable h2').click(); await p.keyboard.press('Control+A'); await p.keyboard.type('Desde la cuenta');
  await f.locator('#imparable .book img').click();
  const [s] = await Promise.all([p.waitForEvent('filechooser'), p.click('text=Cambiar foto')]);
  await s.setFiles(FOTO);
  await f.locator('#imparable .book img[src*="/storage/v1/object/public/imagenes/"]').waitFor();
  await p.click('#publicar'); await p.click('#dc-si');
  await p.locator('text=Publicado.').waitFor();
  assert.equal(falso.ganchos.length, 1);

  await construir(env);
  const html = await readFile(raiz + DESTINO + '/index.html', 'utf8');
  assert.match(html, /Desde la cuenta/);
  assert.match(html, /src="img\/subidas\/[0-9a-f]{16}\.jpg"/);

  // otra ventana guardó antes: no se pisa
  await base.db.exec('update public.sitio set borrador_en=clock_timestamp()');
  await f.locator('#imparable h2').click(); await p.keyboard.type('x');
  await p.locator('#estado >> text=otra ventana').waitFor();
  assert.deepEqual(errores, []);
});
