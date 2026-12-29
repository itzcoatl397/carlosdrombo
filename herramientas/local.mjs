// Muestra dist/ en esta computadora: http://localhost:4173/panel/
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = normalize(fileURLToPath(new URL('../dist/', import.meta.url)));
const tipos = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.xml': 'application/xml', '.txt': 'text/plain', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon' };

createServer(async (req, res) => {
  try {
    let ruta = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    if (ruta === '/panel') return res.writeHead(302, { location: '/panel/' }).end();
    if (ruta.endsWith('/')) ruta += 'index.html';
    const archivo = join(raiz, ruta);
    if (!archivo.startsWith(raiz.endsWith(sep) ? raiz : raiz + sep)) throw new Error('fuera');
    const datos = await readFile(archivo);
    const tipo = tipos[extname(archivo).toLowerCase()] || 'application/octet-stream';
    res.writeHead(200, { 'content-type': /^text|xml$/.test(tipo) ? `${tipo}; charset=utf-8` : tipo, 'cache-control': 'no-store' }).end(datos);
  } catch { res.writeHead(404).end('No encontrado'); }
}).on('error', e => {
  console.error(e.code === 'EADDRINUSE' ? 'El panel ya está abierto en otra ventana: http://localhost:4173/panel/' : e.message);
  process.exit(1);
}).listen(4173, 'localhost', () => console.log('\nPanel:  http://localhost:4173/panel/\nPagina: http://localhost:4173/\n\nPara cerrarlo, cierra esta ventana.'));
