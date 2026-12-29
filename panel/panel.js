import config from './config.js';
import { COLORES, NOMBRES, FIJOS, aplicar, apartadosDe, clave, contraste, cssTema, esMovible, limpiar, normalizar, ordenCompleto, vacio } from './aplicar.js';

const $ = id => document.getElementById(id);
if (config.supabaseUrl) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'supabase.js'; s.onload = ok; s.onerror = no; document.head.append(s); });
const { default: almacen } = await import('./almacen.js');

const ICONOS = {
  subir: 'M12 19V5M6 11l6-6 6 6', bajar: 'M12 5v14M6 13l6 6 6-6',
  ver: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
  nover: 'M3 3l18 18M10 5.2A9 9 0 0 1 12 5c6 0 10 7 10 7a17 17 0 0 1-3 3.6M6 7a17 17 0 0 0-4 5s4 7 10 7a9 9 0 0 0 4-1',
  borrar: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13', original: 'M4 4v6h6M4.5 15a8 8 0 1 0 1-8L4 10',
};
// Piezas repetibles dentro de un apartado: se pueden mover, duplicar y eliminar.
const PIEZAS = '.talk,.also>div,.stop,.fact,.keys>li,.step,.gal>li,details,.promise>div,.stats .wrap>div,.track>span,.tags>span,.btns>a,.links>a,footer .wrap>div>a';
const EN_LINEA = new Set(['A', 'B', 'BR', 'EM', 'I', 'SMALL', 'SPAN', 'STRONG', 'SUP']);
const IMG_MUESTRA = 'img/escenario-1.jpg';
const PLANTILLAS = [
  { nombre: 'Texto', ayuda: 'Un título y un párrafo', clase: 'band light',
    html: '<div class="wrap"><h2>Escribe aquí el título</h2><p class="lead" style="margin-top:18px">Escribe aquí el texto de este apartado.</p></div>' },
  { nombre: 'Texto con imagen', ayuda: 'Texto y botón a un lado, foto al otro', clase: 'band',
    html: `<div class="wrap action"><div><h2>Escribe aquí el título</h2><p class="lead" style="margin-top:18px">Escribe aquí el texto de este apartado.</p><a class="btn b-red arrow" href="#contratar">Solicitar disponibilidad</a></div><div class="reel"><img src="${IMG_MUESTRA}" alt=""></div></div>` },
  { nombre: 'Tarjetas', ayuda: 'Tres tarjetas con foto, título y texto', clase: 'band',
    html: `<div class="wrap"><div class="head"><h2>Escribe aquí el título</h2></div><div class="talks">${[1, 2, 3].map(n => `<article class="talk" style="color:var(--ink)"><div class="ph"><img src="img/escenario-${n}.jpg" alt=""></div><div class="in"><h3>Título de la tarjeta</h3><p>Texto de la tarjeta.</p></div></article>`).join('')}</div></div>` },
  { nombre: 'Fotos', ayuda: 'Una fila de fotos que se desliza', clase: 'band light',
    html: `<div class="wrap"><div class="head"><h2>Escribe aquí el título</h2></div><ul class="gal" tabindex="0">${[1, 2, 3].map(n => `<li><figure><img src="img/escenario-${n}.jpg" alt=""><figcaption>Pie de foto</figcaption></figure></li>`).join('')}</ul></div>` },
  { nombre: 'Llamado a la acción', ayuda: 'Una frase grande con un botón', clase: 'band pink',
    html: '<div class="wrap" style="text-align:center"><p class="big" style="margin-bottom:26px;color:inherit">Escribe aquí tu frase.</p><div class="btns" style="justify-content:center"><a class="btn b-red arrow" href="#contratar">Consulta fechas disponibles</a></div></div>' },
];

let baseHtml, contenido = vacio(), orden = [], doc, sel = null;
let pasado = [], futuro = [], guardarEn, guardando = Promise.resolve(), pendiente = false, bloqueado = false;

/* ---------- acceso ---------- */
let modo = 'entrar', recuperando = false;
const TEXTOS = {
  entrar: ['Entra a tu página', 'Usa el correo con el que creaste tu cuenta.', 'Entrar'],
  crear: ['Crea tu cuenta', 'Usa el correo autorizado y una contraseña de al menos 10 caracteres.', 'Crear cuenta'],
  recuperar: ['Recupera tu contraseña', 'Te enviaremos un enlace para cambiarla.', 'Enviar enlace'],
  nueva: ['Escribe tu contraseña nueva', 'Debe tener al menos 10 caracteres.', 'Guardar contraseña'],
};
function verAcceso(m, texto) {
  modo = m;
  $('acceso').hidden = false; $('f-acceso').hidden = false; $('sin-permiso').hidden = true; $('editor').hidden = true;
  [$('acceso-titulo').textContent, $('acceso-texto').textContent, $('acceso-boton').textContent] = TEXTOS[m];
  if (texto) $('acceso-texto').textContent = texto;
  $('acceso-error').textContent = '';
  $('c-correo').hidden = $('correo').disabled = m === 'nueva';
  $('c-clave').hidden = $('clave').disabled = m === 'recuperar';
  $('clave').autocomplete = m === 'entrar' ? 'current-password' : 'new-password';
  for (const b of document.querySelectorAll('[data-modo]')) b.hidden = b.dataset.modo === m || m === 'nueva';
}
for (const b of document.querySelectorAll('[data-modo]')) b.addEventListener('click', () => verAcceso(b.dataset.modo));
$('f-acceso').addEventListener('submit', async e => {
  e.preventDefault();
  const correo = $('correo').value.trim(), pass = $('clave').value;
  $('acceso-boton').disabled = true; $('acceso-error').textContent = '';
  try {
    if (modo === 'entrar') { await almacen.entrar(correo, pass); await iniciar(); }
    else if (modo === 'crear') { if (await almacen.crear(correo, pass)) await iniciar(); else verAcceso('entrar', 'Te enviamos un correo. Abre el enlace para confirmar tu cuenta y después entra aquí.'); }
    else if (modo === 'recuperar') { await almacen.recuperar(correo); verAcceso('entrar', 'Si ese correo tiene cuenta, te llegará un enlace para cambiar la contraseña.'); }
    else { await almacen.cambiarClave(pass); recuperando = false; await iniciar(); }
    $('clave').value = '';
  } catch (err) { $('acceso-error').textContent = err.message; }
  $('acceso-boton').disabled = false;
});
const salir = async () => { await vaciar(); if (pendiente && !await confirmar('¿Salir sin guardar?', 'Hay cambios que no se pudieron guardar y se perderán.', 'Salir')) return; pendiente = false; await almacen.salir(); location.reload(); };
$('salir').addEventListener('click', salir);
$('otra-cuenta').addEventListener('click', async () => { await almacen.salir(); location.reload(); });

async function iniciar() {
  const u = await almacen.usuario();
  if (recuperando) return;
  if (!u) return verAcceso('entrar');
  if (!await almacen.permitido()) { $('acceso').hidden = false; $('f-acceso').hidden = true; $('sin-permiso').hidden = false; $('quien').textContent = u.email; return; }
  const [r, d] = await Promise.all([fetch(config.base), almacen.cargar()]);
  if (!r.ok) throw new Error('No se encontró la página original.');
  baseHtml = await r.text();
  if (recuperando) return;
  contenido = normalizar(d.borrador);
  $('acceso').hidden = true; $('editor').hidden = false;
  $('aviso-prueba').hidden = !almacen.prueba; $('salir').hidden = almacen.prueba;
  estado(d.publicadoEn ? `Última publicación: ${fecha(d.publicadoEn)}` : 'Todo guardado');
  await abrirPagina();
  pintarColores(); pintarBarra();
}

/* ---------- página editable ---------- */
const CSS_EDITOR = `*{animation:none!important;scroll-behavior:auto!important}.track{flex-wrap:wrap;width:auto!important;padding:0 16px;gap:16px!important}.track [aria-hidden]{display:none!important}
.pic{position:relative!important;top:0!important}[data-ed-aqui]{outline:2px dashed #4C8DFF!important;outline-offset:4px;cursor:pointer}[data-ed-sel]{outline:3px solid #4C8DFF!important;outline-offset:4px}[contenteditable]{cursor:text}
nav{position:absolute!important}[data-oculto]{opacity:.28;filter:grayscale(1)}.wa{pointer-events:none}`;
function preparar() {
  const d = new DOMParser().parseFromString(baseHtml, 'text/html');
  ({ orden } = aplicar(d, contenido, { editor: true }));
  for (const s of d.querySelectorAll('script')) s.remove();
  for (const e of d.querySelectorAll('[onerror]')) e.removeAttribute('onerror');
  for (const x of d.querySelectorAll('details:not([open])')) { x.setAttribute('open', ''); x.setAttribute('data-ed-cerrado', ''); }
  const logo = d.querySelector('.brand img'); // mientras no exista el logo se muestra el nombre, igual que en el sitio
  if (logo) { logo.hidden = true; logo.nextElementSibling.hidden = false; }
  return d;
}
async function abrirPagina() {
  const d = preparar(), f = $('pagina');
  const meta = d.createElement('meta'); meta.httpEquiv = 'Content-Security-Policy'; meta.content = "script-src 'none'";
  const b = d.createElement('base'); b.href = new URL(config.raiz, document.baseURI).href;
  const st = d.createElement('style'); st.textContent = CSS_EDITOR;
  d.head.prepend(meta, b); d.head.append(st);
  await new Promise(ok => { f.onload = ok; f.srcdoc = '<!DOCTYPE html>' + d.documentElement.outerHTML; });
  doc = f.contentDocument;
  escuchar(); pintarLista();
}
function pintar() {
  soltar();
  const d = preparar(), y = doc.defaultView.scrollY;
  doc.body.innerHTML = d.body.innerHTML;
  doc.getElementById('tema-editado').textContent = cssTema(contenido.tema);
  doc.defaultView.scrollTo(0, y);
  pintarLista();
}
const nodo = k => apartadosDe(doc).find(e => clave(e) === k);
const apartadoDe = el => { while (el && el.parentElement !== doc.body) el = el.parentElement; return el; };

function leerApartado(el) {
  const c = el.cloneNode(true);
  for (const x of c.querySelectorAll('[data-ed-cerrado]')) x.removeAttribute('open');
  const cinta = c.querySelector('.track');
  if (cinta) {
    for (const x of cinta.querySelectorAll('[aria-hidden]')) x.remove();
    for (const x of [...cinta.children]) { const y = x.cloneNode(true); y.setAttribute('aria-hidden', 'true'); cinta.append(y); }
  }
  c.querySelectorAll('.steps').forEach(s => s.querySelectorAll('.step>i').forEach((i, n) => i.textContent = n + 1));
  return limpiar(c).innerHTML;
}
function anotarApartado(el) {
  const k = clave(el), a = contenido.apartados[k] || {};
  contenido.apartados[k] = { ...a, html: leerApartado(el) };
  if (k.startsWith('n-')) contenido.apartados[k].nombre = (el.querySelector('h2,.big')?.textContent || 'Apartado nuevo').trim().slice(0, 60);
}

/* ---------- cambios, deshacer y guardado ---------- */
const foto = () => JSON.stringify(contenido);
function antes() { pasado.push(foto()); if (pasado.length > 60) pasado.shift(); futuro = []; botones(); }
function botones() { $('deshacer').disabled = !pasado.length; $('rehacer').disabled = !futuro.length; }
function saltar(de, a) { if (!de.length) return; soltar(); if (!de.length) return; a.push(foto()); contenido = JSON.parse(de.pop()); botones(); pintar(); pintarColores(); programar(); }
$('deshacer').addEventListener('click', () => { soltar(); saltar(pasado, futuro); });
$('rehacer').addEventListener('click', () => { soltar(); saltar(futuro, pasado); });

function estado(t, mal = false) { $('estado').textContent = t; $('estado').classList.toggle('mal', mal); }
function programar() { pendiente = true; if (bloqueado) return; estado('Guardando…'); clearTimeout(guardarEn); guardarEn = setTimeout(guardar, 1200); }
function guardar() {
  clearTimeout(guardarEn);
  return guardando = guardando.then(async () => {
    if (!pendiente || bloqueado) return;
    const c = foto(); pendiente = false;
    try { await almacen.guardar(JSON.parse(c)); if (!pendiente) estado('Todo guardado'); }
    catch (e) { pendiente = true; if (e.conflicto) bloqueado = true; else guardarEn = setTimeout(guardar, 8000); estado(e.message, true); }
  });
}
async function vaciar() { soltar(); await guardar(); }
addEventListener('beforeunload', e => { if (pendiente) e.preventDefault(); });

/* ---------- selección ---------- */
const tieneTexto = el => [...el.childNodes].some(n => n.nodeType === 3 && n.data.trim());
const esTexto = el => tieneTexto(el) && [...el.querySelectorAll('*')].every(x => EN_LINEA.has(x.tagName));
function buscar(e) {
  let t = e.target.nodeType === 1 ? e.target : e.target.parentElement;
  if (!t || t === doc.documentElement || t === doc.body) return null;
  const fijo = t.closest(FIJOS + ',.brand');
  if (fijo) return { fijo };
  let texto = null;
  for (let x = t; x && x.parentElement !== doc.body; x = x.parentElement) if (esTexto(x)) texto = x;
  if (texto) return { texto, enlace: t.closest('a') || (texto.tagName === 'A' ? texto : null), pieza: t.closest(PIEZAS) };
  const bajo = doc.elementsFromPoint(e.clientX, e.clientY).filter(x => apartadoDe(x) === apartadoDe(t));
  const img = bajo.find(x => x.tagName === 'IMG');
  if (img) return { img, pieza: img.closest(PIEZAS) };
  const pieza = t.closest(PIEZAS);
  return pieza ? { pieza } : bajo.some(x => x.tagName === 'VIDEO') ? { video: true } : null;
}
const principalDe = s => s.texto || s.img || s.pieza || s.fijo;
function soltar() {
  if (!sel) return;
  const s = sel; sel = null;
  const el = principalDe(s);
  if (el) { el.removeAttribute('data-ed-sel'); el.removeAttribute('contenteditable'); }
  if (s.texto && s.cambio) { cerrarTexto(s); }
  pintarBarra();
}
function cerrarTexto(s) { anotarApartado(apartadoDe(s.texto)); pintarLista(); programar(); }
function elegir(s) {
  soltar();
  sel = s;
  const el = s && principalDe(s);
  if (el) el.setAttribute('data-ed-sel', '');
  if (s?.texto) { s.texto.setAttribute('contenteditable', 'true'); s.texto.focus({ preventScroll: true }); }
  pintarBarra();
}
function escuchar() {
  let aqui;
  doc.addEventListener('mouseover', e => {
    aqui?.removeAttribute('data-ed-aqui'); aqui = null;
    const s = buscar(e), el = s && !s.fijo && principalDe(s);
    if (el && el !== (sel && principalDe(sel))) { aqui = el; el.setAttribute('data-ed-aqui', ''); }
  });
  doc.addEventListener('mousedown', e => {
    const s = buscar(e);
    if (sel?.texto?.isContentEditable && s?.texto === sel.texto) return;
    aqui?.removeAttribute('data-ed-aqui');
    elegir(s);
    if (s && !s.texto) e.preventDefault();
  });
  doc.addEventListener('click', e => { e.preventDefault(); const s = buscar(e); if (s?.texto && sel?.texto === s.texto && s.enlace !== sel.enlace) { sel.enlace = s.enlace; pintarBarra(); } }, true);
  doc.addEventListener('submit', e => e.preventDefault(), true);
  doc.addEventListener('dragstart', e => e.preventDefault());
  doc.addEventListener('beforeinput', e => { if (sel?.texto && !sel.cambio) { antes(); sel.cambio = true; } if (e.inputType === 'insertParagraph') { e.preventDefault(); doc.execCommand('insertLineBreak'); } });
  doc.addEventListener('input', () => { if (sel?.texto) { anotarApartado(apartadoDe(sel.texto)); programar(); } });
  doc.addEventListener('paste', e => { e.preventDefault(); doc.execCommand('insertText', false, e.clipboardData.getData('text/plain').replace(/\s*\n\s*/g, ' ')); });
  doc.addEventListener('drop', e => e.preventDefault());
  const espacio = e => e.key === ' ' && doc.activeElement?.closest?.('summary,button');
  doc.addEventListener('keydown', e => {
    if (e.key === 'Escape') soltar();
    else if (espacio(e)) { e.preventDefault(); doc.execCommand('insertText', false, ' '); }
    else teclas(e);
  });
  doc.addEventListener('keyup', e => { if (espacio(e)) e.preventDefault(); });
}
function teclas(e) {
  if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== 'z' || e.target.closest?.('input')) return;
  e.preventDefault(); $(e.shiftKey ? 'rehacer' : 'deshacer').click();
}
addEventListener('keydown', teclas);

/* ---------- barra de lo seleccionado ---------- */
function boton(texto, f, clase = '') {
  const b = document.createElement('button');
  if (ICONOS[texto]) { b.className = 'ico ' + clase; b.innerHTML = `<svg viewBox="0 0 24 24"><path d="${ICONOS[texto]}"/></svg>`; } else { b.textContent = texto; b.className = clase; }
  b.type = 'button';
  b.addEventListener('mousedown', e => e.preventDefault()); // conserva el texto marcado
  b.addEventListener('click', f);
  return b;
}
const conNombre = (b, n) => { b.setAttribute('aria-label', n); b.title = n; return b; };
function campo(nombre, valor, f) {
  const l = document.createElement('label'), i = document.createElement('input');
  l.append(nombre, i); i.value = valor;
  i.addEventListener('change', () => f(i.value.trim(), i));
  return l;
}
function pintarBarra() {
  const b = $('barra'), s = sel; b.replaceChildren();
  if (!s) { const p = document.createElement('p'); p.className = 'ayuda'; p.textContent = 'Haz clic en un texto o una foto de tu página para cambiarlo.'; b.append(p); return; }
  if (s.fijo || s.video) {
    const p = document.createElement('p'); p.className = 'ayuda';
    p.textContent = s.video ? 'El video no se cambia desde aquí.' : 'Esta parte tiene funciones propias y no se edita desde aquí.';
    b.append(p); return;
  }
  if (s.texto) {
    b.append(boton('Negritas', () => formato('bold')), boton('Resaltar', () => formato('italic')));
    if (s.enlace) b.append(campo('Enlace', s.enlace.getAttribute('href') || '', cambiarEnlace));
  }
  if (s.img) {
    b.append(boton('Cambiar foto', () => pedirFoto(s.img), 'principal'),
      campo('Descripción', s.img.alt, v => { antes(); s.img.alt = v; anotar(s.img); }));
  }
  if (s.pieza) {
    const g = s.pieza.matches('.gal>li');
    b.append(conNombre(boton('subir', () => mover(-1)), 'Mover antes'), conNombre(boton('bajar', () => mover(1)), 'Mover después'),
      boton(g ? 'Agregar foto' : 'Duplicar', () => duplicar(g)), boton('Eliminar', eliminar, 'peligro'));
  }
}
const anotar = el => { anotarApartado(apartadoDe(el)); pintarLista(); programar(); };
function formato(cmd) {
  if (!sel?.texto) return;
  if (doc.getSelection().isCollapsed) return avisar('Primero marca las palabras que quieres cambiar.');
  const viejas = new Set(sel.texto.querySelectorAll('i'));
  if (!sel.cambio) { antes(); sel.cambio = true; }
  doc.execCommand('styleWithCSS', false, false);
  doc.execCommand(cmd);
  for (const i of sel.texto.querySelectorAll('i')) if (!viejas.has(i)) { const em = doc.createElement('em'); em.append(...i.childNodes); i.replaceWith(em); }
  anotar(sel.texto);
}
function cambiarEnlace(v, input) {
  const a = sel?.enlace; if (!a) return;
  if (/^[\w-]+(\.[\w-]+)+(\/|$)/.test(v)) v = 'https://' + v;
  else if (/^[^\s@/:]+@[^\s@]+\.[^\s@]+$/.test(v)) v = 'mailto:' + v;
  if (!/^(https?:\/\/|mailto:|tel:|#|[\w-]+\.html)/i.test(v)) { input.value = a.getAttribute('href') || ''; return avisar('Escribe una dirección completa, por ejemplo https://ejemplo.com'); }
  antes(); a.setAttribute('href', v); input.value = v; anotar(a);
}
function mover(d) {
  const p = sel.pieza, o = d < 0 ? p.previousElementSibling : p.nextElementSibling;
  if (!o?.matches(PIEZAS) || o.hasAttribute('aria-hidden')) return;
  terminarTexto(); antes();
  if (d < 0) o.before(p); else o.after(p);
  p.scrollIntoView({ block: 'nearest', inline: 'nearest' }); anotar(p);
}
function terminarTexto() { if (sel?.texto) { sel.texto.removeAttribute('contenteditable'); sel.cambio = false; } }
function duplicar(foto) {
  const p = sel.pieza; terminarTexto();
  const c = p.cloneNode(true);
  for (const x of [c, ...c.querySelectorAll('*')]) for (const a of ['data-ed-sel', 'data-ed-aqui', 'contenteditable']) x.removeAttribute(a);
  if (foto) {
    const i = c.querySelector('img'), pie = c.querySelector('figcaption'); i.alt = ''; if (pie) pie.textContent = 'Pie de foto';
    return pedirFoto(i, () => { p.after(c); elegir({ img: i, pieza: c }); c.scrollIntoView({ block: 'nearest', inline: 'nearest' }); });
  }
  antes(); p.after(c); elegir({ pieza: c }); anotar(c);
}
function eliminar() { const p = sel.pieza, a = apartadoDe(p); terminarTexto(); antes(); sel = null; p.remove(); anotar(a); pintarBarra(); avisar('Eliminado. Puedes recuperarlo con Deshacer.'); }

/* ---------- fotos ---------- */
let fotoPara;
function pedirFoto(img, alListo) { fotoPara = { img, alListo }; $('archivo').value = ''; $('archivo').click(); }
$('archivo').addEventListener('change', async () => {
  const f = $('archivo').files[0], { img, alListo } = fotoPara || {};
  if (!f || !img) return;
  avisar('Preparando la foto…', 60000);
  try {
    const { blob, w, h } = await reducir(f);
    const url = await almacen.subir(blob);
    if (!alListo && !img.isConnected) return avisar('La página cambió mientras se subía la foto. Elígela de nuevo.');
    antes(); alListo?.();
    for (const a of ['srcset', 'sizes']) img.removeAttribute(a);
    if (img.hasAttribute('width')) { img.setAttribute('width', w); img.setAttribute('height', h); }
    img.setAttribute('src', url);
    anotar(img); avisar('Foto lista.');
  } catch (e) { console.error(e); avisar(e.message || 'No se pudo usar esa foto.', 7000); }
});
async function reducir(f) {
  let m; try { m = await createImageBitmap(f); } catch { throw new Error('No se pudo abrir esa foto. Usa un archivo JPG o PNG.'); }
  const max = almacen.prueba ? 1200 : 2400, e = Math.min(1, max / Math.max(m.width, m.height));
  const c = document.createElement('canvas'); c.width = Math.round(m.width * e); c.height = Math.round(m.height * e);
  const x = c.getContext('2d'); x.drawImage(m, 0, 0, c.width, c.height);
  let png = false;
  if (f.type === 'image/png') { const d = x.getImageData(0, 0, c.width, c.height).data; for (let i = 3; i < d.length; i += 4) if (d[i] < 250) { png = true; break; } }
  const blob = await new Promise(r => c.toBlob(r, png ? 'image/png' : 'image/jpeg', almacen.prueba ? .78 : .86));
  if (!blob) throw new Error('No se pudo preparar esa foto.');
  return { blob, w: c.width, h: c.height };
}

/* ---------- apartados ---------- */
const nombreDe = k => contenido.apartados[k]?.nombre || NOMBRES[k] || nodo(k)?.querySelector('h2')?.textContent || k;
function pintarLista() {
  const filas = ['nav', 'inicio', ...orden, 'footer'].map(k => {
    const li = document.createElement('li'), oculto = contenido.ocultos.includes(k), nuevo = k.startsWith('n-'), i = orden.indexOf(k), n = nombreDe(k);
    li.className = oculto ? 'oculto' : ''; li.dataset.k = k;
    const ir = boton(n, () => nodo(k)?.scrollIntoView()); ir.className = 'ir';
    if (oculto) { const s = document.createElement('small'); s.textContent = 'Oculto'; ir.append(s); }
    li.append(ir);
    if (contenido.apartados[k] && !nuevo) li.append(conNombre(boton('original', () => restaurar(k)), `Volver a la versión original de ${n}`));
    if (esMovible(k)) {
      const s = conNombre(boton('subir', () => moverApartado(k, -1)), `Subir ${n}`), b = conNombre(boton('bajar', () => moverApartado(k, 1)), `Bajar ${n}`);
      s.disabled = i === 0; b.disabled = i === orden.length - 1;
      li.append(s, b, nuevo ? conNombre(boton('borrar', () => borrarApartado(k)), `Eliminar ${n}`) : conNombre(boton(oculto ? 'nover' : 'ver', () => ocultar(k)), `${oculto ? 'Mostrar' : 'Ocultar'} ${n}`));
    }
    return li;
  });
  $('lista').replaceChildren(...filas);
}
function cambiar(f) { soltar(); antes(); f(); pintar(); programar(); }
function moverApartado(k, d) {
  cambiar(() => { const o = [...orden], i = o.indexOf(k); [o[i], o[i + d]] = [o[i + d], o[i]]; contenido.orden = o; });
  nodo(k).scrollIntoView();
}
async function ocultar(k) {
  const ya = contenido.ocultos.includes(k);
  if (!ya && k === 'contratar' && !await confirmar('¿Ocultar el formulario de contacto?', 'Los botones de "Contrata a Carlos" dejarán de llevar a algún lado.', 'Ocultar')) return;
  cambiar(() => { contenido.ocultos = ya ? contenido.ocultos.filter(x => x !== k) : [...contenido.ocultos, k]; });
}
async function restaurar(k) { if (await confirmar(`¿Volver a la versión original de "${nombreDe(k)}"?`, 'Se quitan tus cambios de textos y fotos en este apartado.', 'Volver a la original')) cambiar(() => { delete contenido.apartados[k]; }); }
function borrarApartado(k) { cambiar(() => { delete contenido.apartados[k]; contenido.orden = orden.filter(x => x !== k); contenido.ocultos = contenido.ocultos.filter(x => x !== k); }); avisar('Apartado eliminado. Puedes recuperarlo con Deshacer.'); }
$('agregar').addEventListener('click', () => $('d-agregar').showModal());
$('plantillas').append(...PLANTILLAS.map(p => {
  const b = document.createElement('button'), s = document.createElement('small'); b.type = 'button'; s.textContent = p.ayuda; b.append(p.nombre, s);
  b.addEventListener('click', () => {
    $('d-agregar').close();
    const k = 'n-' + Math.random().toString(36).slice(2, 9);
    cambiar(() => {
      contenido.apartados[k] = { html: p.html, clase: p.clase, nombre: 'Apartado nuevo' };
      const o = orden.filter(x => x !== k), j = o.indexOf('contratar'); // antes del formulario de contacto
      o.splice(j < 0 ? o.length : j, 0, k); contenido.orden = o;
    });
    nodo(k).scrollIntoView(); avisar('Apartado agregado antes del contacto. Muévelo con las flechas.');
  });
  return b;
}));

/* ---------- colores ---------- */
const color = id => contenido.tema[id] || COLORES.find(c => c.id === id).base;
function pintarColores() {
  $('colores').replaceChildren(...COLORES.map(c => {
    const d = document.createElement('div'); d.className = 'color';
    d.innerHTML = `<input type="color" id="c-${c.id}" aria-label="${c.nombre}"><div><b>${c.nombre}</b><small>${c.ayuda}</small></div><input id="h-${c.id}" aria-label="Código de ${c.nombre}" maxlength="7">`;
    const [i, h] = [d.children[0], d.children[2]]; i.value = color(c.id); h.value = color(c.id).toUpperCase();
    let abierto = false;
    const poner = v => { if (!abierto) { antes(); abierto = true; } if (v.toUpperCase() === c.base) delete contenido.tema[c.id]; else contenido.tema[c.id] = v; doc.getElementById('tema-editado').textContent = cssTema(contenido.tema); revisarContraste(); programar(); };
    i.addEventListener('input', () => { poner(i.value); h.value = i.value.toUpperCase(); });
    i.addEventListener('change', () => { abierto = false; });
    h.addEventListener('change', () => { const v = (h.value.startsWith('#') ? h.value : '#' + h.value).trim(); if (/^#[0-9a-f]{6}$/i.test(v)) { poner(v); i.value = v; h.value = v.toUpperCase(); abierto = false; } else { h.value = color(c.id).toUpperCase(); avisar('Escribe el código con 6 caracteres, por ejemplo #E11D3F.'); } });
    return d;
  }));
  revisarContraste();
}
function revisarContraste() {
  const malos = [['ink', 'bg', 4.5, 'El texto sobre el fondo oscuro'], ['dark', 'paper', 4.5, 'El texto sobre el fondo claro'], ['dark', 'pink', 4.5, 'El texto sobre el fondo suave'], ['warm', 'bg', 3, 'El color destacado sobre el fondo oscuro']]
    .filter(([a, b, m]) => contraste(color(a), color(b)) < m).map(x => x[3]);
  if (contraste('#FFFFFF', color('red')) < 3) malos.push('El texto blanco de los botones');
  $('contraste').replaceChildren(...malos.map(t => { const p = document.createElement('p'); p.textContent = `${t} casi no se lee. Prueba con colores más distintos.`; return p; }));
}
$('colores-originales').addEventListener('click', () => { if (!Object.keys(contenido.tema).length) return; cambiar(() => { contenido.tema = {}; }); pintarColores(); });

/* ---------- publicar e historial ---------- */
const fecha = f => new Date(f).toLocaleString('es-MX', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });
$('publicar').addEventListener('click', async () => {
  soltar();
  if (!await confirmar('¿Publicar los cambios?', almacen.prueba ? 'En modo de prueba solo se guarda una versión en el historial. La página real no cambia.' : 'Todas las personas que visiten tu página verán esta versión.', 'Publicar')) return;
  $('publicar').disabled = true;
  try {
    pendiente = true; await guardar();
    if (pendiente) return;
    const r = await almacen.publicar(JSON.parse(foto()));
    estado(`Última publicación: ${fecha(Date.now())}`);
    avisar(almacen.prueba ? 'Versión de prueba guardada en el historial.' : r.sitio ? 'Publicado. Tu página se actualiza en unos minutos.' : 'La versión quedó guardada, pero falta conectar el servicio que actualiza la página. Avisa a quien administra el sitio.', 8000);
    if (!$('p-historial').hidden) pintarVersiones();
  } catch (e) { if (e.conflicto) bloqueado = true; avisar(e.message, 8000); }
  finally { $('publicar').disabled = false; }
});
async function pintarVersiones() {
  try {
    const v = await almacen.versiones();
    $('versiones').replaceChildren(...(v.length ? v.map(x => { const li = document.createElement('li'), s = document.createElement('span'); s.textContent = fecha(x.creado);
      li.append(s, boton('Recuperar', async () => { try { const c = await almacen.version(x.id); if (c) { cambiar(() => { contenido = normalizar(c); }); pintarColores(); avisar('Versión recuperada. Revísala y publícala si es la que quieres.'); } } catch (e) { avisar(e.message); } })); return li; })
      : [Object.assign(document.createElement('li'), { textContent: 'Todavía no has publicado.' })]));
  } catch (e) { avisar(e.message); }
}

/* ---------- interfaz ---------- */
const pestanas = [...document.querySelectorAll('[role=tab]')];
pestanas.forEach((t, i) => {
  t.addEventListener('click', () => { for (const o of pestanas) { const si = o === t; o.setAttribute('aria-selected', si); $(o.getAttribute('aria-controls')).hidden = !si; } if (t.id === 't-historial') pintarVersiones(); });
  t.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { const n = pestanas[(i + d + pestanas.length) % pestanas.length]; n.focus(); n.click(); } });
});
const vista = cel => { $('marco').classList.toggle('celular', cel); $('v-cel').setAttribute('aria-pressed', cel); $('v-compu').setAttribute('aria-pressed', !cel); };
$('v-cel').addEventListener('click', () => vista(true)); $('v-compu').addEventListener('click', () => vista(false));
let tToast; function avisar(t, ms = 4500) { $('toast').textContent = t; clearTimeout(tToast); tToast = setTimeout(() => $('toast').textContent = '', ms); }
for (const b of document.querySelectorAll('[data-cerrar]')) b.addEventListener('click', () => b.closest('dialog').close());
function confirmar(titulo, texto, si) {
  const d = $('d-confirmar'); $('dc-titulo').textContent = titulo; $('dc-texto').textContent = texto; $('dc-si').textContent = si;
  return new Promise(ok => { let r = false; $('dc-si').onclick = () => { r = true; d.close(); }; d.onclose = () => ok(r); d.showModal(); });
}

almacen.alRecuperar?.(() => { recuperando = true; verAcceso('nueva'); });
try { await iniciar(); } catch (e) { console.error(e); verAcceso('entrar'); $('acceso-error').textContent = e.message; }
