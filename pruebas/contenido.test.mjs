import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { parseHTML } from 'linkedom';
import { generar } from '../herramientas/construir.mjs';
import { leerTexto } from '../panel/disenos.js';
import { crear } from './falso-supabase.mjs';

const base = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const ver = async c => parseHTML(await generar(base, c)).document;

test('sin cambios conserva los apartados y su orden', async () => {
  const ids = d => [...d.body.children].map(e => e.id || e.className || e.tagName).join();
  assert.equal(ids(await ver({})), ids(parseHTML(base).document));
});
test('aplica textos, colores, orden, ocultos y apartados nuevos', async () => {
  const d = await ver({ tema: { red: '#0055AA' }, orden: ['galeria', 'n-1'], ocultos: ['metodo', 'galeria'], apartados: {
    imparable: { html: '<h2>Hola</h2>' }, 'n-1': { html: '<p>Nuevo</p>', clase: 'band light', nombre: 'x' } } });
  assert.equal(d.querySelector('#imparable h2').textContent, 'Hola');
  assert.match(d.querySelector('#tema-editado').textContent, /--red:#0055AA/);
  assert.equal(d.getElementById('metodo'), null);
  assert.ok(d.getElementById('galeria').hasAttribute('hidden'), 'la galería se conserva oculta porque el código de la página la usa');
  assert.equal(d.getElementById('n-1').className, 'band light x-nuevo');
});
test('el formulario siempre sale de la página original', async () => {
  const d = await ver({ apartados: { contratar: { html: '<h2>Otro</h2><form id="f"><p>viejo</p></form>' } } });
  assert.equal(d.querySelector('#contratar h2').textContent, 'Otro');
  assert.ok(d.getElementById('f-correo'));
});
test('quita código peligroso', async () => {
  const d = await ver({ tema: { red: 'red;}body{display:none' }, apartados: { imparable: { html: '<script>x</script><iframe src="//x"></iframe><img src="img/a.jpg" onerror="x()"><a href="javascript:x()">a</a><a href=" java\nscript:x">b</a><p style="background:url(//x)">c</p>' } } });
  const h = d.getElementById('imparable').innerHTML;
  assert.doesNotMatch(h, /script|iframe|onerror|url\(/);
  assert.equal(d.getElementById('tema-editado'), null);
});
test('las preguntas editadas llegan a los datos para buscadores', async () => {
  const d = await ver({ apartados: { preguntas: { html: '<details><summary>¿Uno?</summary><p>Sí</p></details>' } } });
  const g = JSON.parse(d.querySelector('script[type="application/ld+json"]').textContent)['@graph'];
  assert.deepEqual(g.find(x => x['@type'] === 'FAQPage').mainEntity.map(q => q.name), ['¿Uno?']);
});

test('permisos: solo los correos autorizados y confirmados pueden leer, guardar, publicar o subir', async () => {
  const { db, como, usuario } = await crear();
  await db.exec("insert into public.editores values ('carlos@prueba.mx'); update public.ajustes set gancho_publicacion='https://gancho'");
  const carlos = await usuario('Carlos@prueba.mx'), falso = await usuario('carlos@prueba.mx', false), otro = await usuario('otro@prueba.mx');
  const marca = (await como(carlos, 'select borrador_en::text m from public.sitio'))[0].m;
  for (const u of [falso, otro, null]) {
    if (u) assert.equal((await como(u, 'select * from public.sitio')).length, 0);
    await assert.rejects(como(u, "select public.guardar_borrador('{}', $1)", [marca]), /permis|denied/);
    await assert.rejects(como(u, 'select public.publicar($1)', [marca]), /permis|denied/);
    await assert.rejects(como(u, "insert into storage.objects (bucket_id,name) values ('imagenes','a.jpg')"), /row-level/);
  }
  await assert.rejects(como(carlos, "update public.sitio set publicado='{}'"), /denied/);
  await assert.rejects(como(carlos, 'select * from public.ajustes'), /denied/);
  await assert.rejects(como(otro, "insert into public.editores values ('otro@prueba.mx')"), /denied/);

  const m2 = (await como(carlos, 'select public.guardar_borrador($1, $2)::text m', ['{"v":1}', marca]))[0].m;
  assert.ok(m2);
  assert.equal((await como(carlos, 'select public.guardar_borrador($1, $2) m', ['{"v":2}', marca]))[0].m, null, 'una ventana vieja no pisa lo nuevo');
  assert.equal((await como(null, 'select public.contenido_publicado() c'))[0].c, null, 'el borrador no es público');
  assert.equal((await como(carlos, 'select public.publicar($1) g', [m2]))[0].g, 'https://gancho');
  assert.deepEqual((await como(null, 'select public.contenido_publicado() c'))[0].c, { v: 1 });
  assert.equal((await como(carlos, 'select * from public.versiones')).length, 1);
  await como(carlos, "insert into storage.objects (bucket_id,name) values ('imagenes','a.jpg')");
});

test('acomoda el texto pegado en título, párrafos y puntos', () => {
  assert.deepEqual(leerTexto('Mi título\n\nUn párrafo con hora 10:30 incluida.\n- Uno: detalle\n2) Dos\n¿Pregunta?\nRespuesta: larga'), {
    titulo: 'Mi título', intro: ['Un párrafo con hora 10:30 incluida.'],
    puntos: [{ t: 'Uno', d: 'detalle' }, { t: 'Dos', d: '' }, { t: '¿Pregunta?', d: 'Respuesta: larga' }] });
  assert.deepEqual(leerTexto(''), { titulo: '', intro: [], puntos: [] });
});
