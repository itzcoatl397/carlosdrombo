// Genera dist/: la página con lo que Carlos publicó, más el panel en /panel/.
// Variables: SUPABASE_URL y SUPABASE_CLAVE (publicable). Sin ellas sale la página original y el panel en modo de prueba.
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { parseHTML } from 'linkedom';
import { aplicar } from '../panel/aplicar.js';

const raiz = new URL('../', import.meta.url), dist = new URL(`${process.env.DESTINO || 'dist'}/`, raiz);
const { SUPABASE_URL: url = '', SUPABASE_CLAVE: llave = '' } = process.env;
if (!url !== !llave) throw new Error('Faltan SUPABASE_URL o SUPABASE_CLAVE: van las dos o ninguna.');

export async function generar(html, contenido, traer = null) {
  const { document } = parseHTML(html);
  aplicar(document, contenido);
  if (traer) for (const img of document.querySelectorAll('img[src^="http"]')) {
    const s = await traer(img.getAttribute('src'));
    if (s) img.setAttribute('src', s);
  }
  return '<!DOCTYPE html>\n' + document.documentElement.outerHTML + '\n';
}

// Copia al sitio las imágenes subidas, para que la página no dependa de Supabase al abrirse.
async function traerImagen(src) {
  if (!src.startsWith(`${url}/storage/v1/object/public/imagenes/`)) return null;
  const r = await fetch(src);
  if (!r.ok) throw new Error(`No se pudo descargar una imagen (${r.status}).`);
  const ext = { 'image/jpeg': 'jpg', 'image/png': 'png' }[r.headers.get('content-type')?.split(';')[0]];
  if (!ext) throw new Error('Una imagen subida no es JPG ni PNG.');
  const datos = Buffer.from(await r.arrayBuffer());
  const nombre = `img/subidas/${createHash('sha256').update(datos).digest('hex').slice(0, 16)}.${ext}`;
  await mkdir(new URL('img/subidas/', dist), { recursive: true });
  await writeFile(new URL(nombre, dist), datos);
  return nombre;
}

async function principal() {
  await rm(dist, { recursive: true, force: true });
  await mkdir(new URL('panel/', dist), { recursive: true });
  for (const f of ['img', 'aviso-de-privacidad.html', 'robots.txt', 'sitemap.xml', '_headers', 'panel']) await cp(new URL(f, raiz), new URL(f, dist), { recursive: true });
  const base = await readFile(new URL('index.html', raiz), 'utf8');
  let salida = base;
  if (url) {
    const r = await fetch(`${url}/rest/v1/rpc/contenido_publicado`, { method: 'POST', headers: { apikey: llave, 'content-type': 'application/json' }, body: '{}' });
    // Si falla, se detiene: el hosting conserva la versión anterior en línea.
    if (!r.ok) throw new Error(`Supabase respondió ${r.status} al leer lo publicado.`);
    const contenido = await r.json();
    if (contenido) salida = await generar(base, contenido, traerImagen);
    const cfg = new URL('panel/config.js', dist);
    const js = (await readFile(cfg, 'utf8')).replace("supabaseUrl: ''", () => `supabaseUrl: ${JSON.stringify(url)}`).replace("supabaseClave: ''", () => `supabaseClave: ${JSON.stringify(llave)}`);
    await writeFile(cfg, js);
  }
  await writeFile(new URL('index.html', dist), salida);
  await writeFile(new URL('panel/base.html', dist), base);
  await cp(new URL('node_modules/@supabase/supabase-js/dist/umd/supabase.js', raiz), new URL('panel/supabase.js', dist));
  console.log('Sitio generado en dist/');
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await principal();
