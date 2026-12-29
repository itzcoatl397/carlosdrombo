// Diseños para agregar apartados. Cada uno recibe los mismos datos (título, texto, puntos y fotos),
// así el contenido se escribe una vez y se ve en todos.

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const FOTOS = ['img/galeria/evento-corporativo.jpg', 'img/galeria/foro-viajes-eventos.jpg', 'img/galeria/en-escenario.jpg', 'img/galeria/convencion-yucatan.jpg'];

// "Título", párrafos y puntos ("- punto", "Nombre: detalle", "¿Pregunta?" + respuesta) a partir de texto pegado.
export function leerTexto(t) {
  const lineas = t.split(/\r?\n/).map(l => l.trim()).filter(Boolean), d = { titulo: '', intro: [], puntos: [] };
  if (lineas[0] && lineas[0].length <= 120) d.titulo = lineas.shift().replace(/^#+\s*|:$/g, '');
  let pregunta = null;
  for (const l of lineas) {
    const sin = l.replace(/^([-•*–]|\d{1,2}[.)])\s+/, ''), vineta = sin !== l;
    if (pregunta) { pregunta.d = sin; pregunta = null; continue; }
    if (/^¿.*\?$/.test(sin)) { d.puntos.push(pregunta = { t: sin, d: '' }); continue; }
    const m = sin.match(/^(.{1,60}?)(?::\s+|\s+[|–—-]\s+)(.+)$/);
    if (m && (vineta || !/[.!?]\s/.test(m[1]))) d.puntos.push({ t: m[1], d: m[2] });
    else if (vineta) d.puntos.push({ t: sin, d: '' });
    else if (d.puntos.length) { const u = d.puntos.at(-1); u.d += (u.d ? ' ' : '') + sin; }
    else d.intro.push(sin);
  }
  return d;
}

const titulo = (d, x = 'Escribe aquí el título') => `<h2>${esc(d.titulo || x)}</h2>`;
const intro = (d, x) => (d.intro.length ? d.intro : x ? [x] : []).map((p, i) => `<p${i ? '' : ' class="lead"'} style="margin-top:18px">${esc(p)}</p>`).join('');
const cabeza = (d, x) => `<div class="x-cabeza">${titulo(d, x)}${intro(d)}</div>`;
const puntos = (d, ...x) => d.puntos.length ? d.puntos : x.map(([t, e]) => ({ t, d: e }));
const foto = (d, i) => d.fotos.length ? d.fotos[i % d.fotos.length] : FOTOS[i % FOTOS.length];
const img = src => `<img src="${esc(src)}" alt="">`;
const p = t => t ? `<p>${esc(t)}</p>` : '';
const boton = t => `<a class="btn b-red arrow" href="#contratar">${t}</a>`;
const caja = h => `<div class="wrap">${h}</div>`;

export const DISENOS = [
  { id: 'imagen', nombre: 'Texto con foto', fondo: 'band', usaFotos: 1,
    html: d => `<div class="wrap action"><div>${titulo(d)}${intro(d, 'Escribe aquí el texto de este apartado.')}${d.puntos.length ? `<ul class="keys">${d.puntos.map(x => `<li><b>${esc(x.t)}</b> ${esc(x.d)}</li>`).join('')}</ul>` : ''}<p style="margin-top:24px">${boton('Solicitar disponibilidad')}</p></div><div class="reel">${img(foto(d, 0))}</div></div>` },
  { id: 'mosaico', nombre: 'Mosaico', fondo: 'band', usaFotos: 1,
    html: d => caja(cabeza(d) + `<div class="x-mosaico"><div class="x-foto">${img(foto(d, 0))}</div>${puntos(d, ['Primera idea', 'Explícala en una línea.'], ['Segunda idea', 'Explícala en una línea.'], ['Tercera idea', 'Explícala en una línea.'], ['Cuarta idea', 'Explícala en una línea.']).map(x => `<div class="x-caja"><h3>${esc(x.t)}</h3>${p(x.d)}</div>`).join('')}</div>`) },
  { id: 'agenda', nombre: 'Próximos eventos', fondo: 'band', ayuda: 'Escribe una línea por evento, por ejemplo "12 de marzo: Foro de turismo, Cancún".',
    html: d => caja(cabeza(d, 'Próximos eventos') + `<div class="x-agenda">${puntos(d, ['Fecha', 'Nombre del evento, ciudad'], ['Fecha', 'Nombre del evento, ciudad'], ['Fecha', 'Nombre del evento, ciudad']).map(x => `<div class="x-fila"><b>${esc(x.t)}</b><p>${esc(x.d || 'Nombre del evento, ciudad')}</p></div>`).join('')}</div>`) },
  { id: 'tarjetas', nombre: 'Tarjetas con foto', fondo: 'band light', usaFotos: 3,
    html: d => caja(cabeza(d) + `<div class="talks">${puntos(d, ['Primera tarjeta', 'Texto de la tarjeta.'], ['Segunda tarjeta', 'Texto de la tarjeta.'], ['Tercera tarjeta', 'Texto de la tarjeta.']).map((x, i) => `<article class="talk"><div class="ph">${img(foto(d, i))}</div><div class="in"><h3>${esc(x.t)}</h3>${p(x.d)}</div></article>`).join('')}</div>`) },
  { id: 'cifras', nombre: 'Cifras', fondo: 'band x-acento', ayuda: 'Escribe una línea por cifra, por ejemplo "120: conferencias impartidas".',
    html: d => caja(cabeza(d) + `<div class="x-cifras">${puntos(d, ['00', 'Qué mide esta cifra'], ['00', 'Qué mide esta cifra'], ['00', 'Qué mide esta cifra']).map(x => `<div class="x-dato"><strong>${esc(x.t)}</strong><span>${esc(x.d || 'Qué mide esta cifra')}</span></div>`).join('')}</div>`) },
  { id: 'testimonios', nombre: 'Testimonios', fondo: 'band pink', ayuda: 'Escribe una línea por persona, por ejemplo "Nombre, empresa: lo que dijo". Usa solo testimonios reales y autorizados.',
    html: d => caja(cabeza(d, 'Lo que dicen los organizadores') + `<div class="x-citas">${puntos(d, ['Nombre y empresa', 'Escribe aquí el testimonio.'], ['Nombre y empresa', 'Escribe aquí el testimonio.']).map(x => `<figure class="x-cita"><p>${esc(x.d || 'Escribe aquí el testimonio.')}</p><figcaption>${esc(x.t)}</figcaption></figure>`).join('')}</div>`) },
  { id: 'pasos', nombre: 'Pasos', fondo: 'band light',
    html: d => caja(cabeza(d) + `<div class="steps x-pasos">${puntos(d, ['Primer paso', 'Qué pasa en este paso.'], ['Segundo paso', 'Qué pasa en este paso.'], ['Tercer paso', 'Qué pasa en este paso.']).map((x, i) => `<div class="step"><i>${i + 1}</i><div><b>${esc(x.t)}</b>${p(x.d)}</div></div>`).join('')}</div>`) },
  { id: 'fotos', nombre: 'Fila de fotos', fondo: 'band light', usaFotos: 9,
    html: d => caja(cabeza(d) + `<ul class="gal" tabindex="0">${(d.fotos.length ? d.fotos : FOTOS).map((f, i) => `<li><figure>${img(f)}<figcaption>${esc(d.puntos[i]?.t || 'Pie de foto')}</figcaption></figure></li>`).join('')}</ul>`) },
  { id: 'preguntas', nombre: 'Preguntas', fondo: 'band light', ayuda: 'Escribe la pregunta en una línea y la respuesta en la siguiente.',
    html: d => `<div class="wrap faq"><div>${titulo(d)}${intro(d)}</div><div>${puntos(d, ['¿Primera pregunta?', 'Escribe aquí la respuesta.'], ['¿Segunda pregunta?', 'Escribe aquí la respuesta.'], ['¿Tercera pregunta?', 'Escribe aquí la respuesta.']).map((x, i) => `<details${i ? '' : ' open'}><summary>${esc(x.t)}</summary><p>${esc(x.d || 'Escribe aquí la respuesta.')}</p></details>`).join('')}</div></div>` },
  { id: 'frase', nombre: 'Frase con botón', fondo: 'band x-acento',
    html: d => `<div class="wrap x-frase"><p class="big">${esc(d.titulo || 'Escribe aquí tu frase.')}</p>${intro(d)}<div class="btns">${boton('Consulta fechas disponibles')}</div></div>` },
  { id: 'texto', nombre: 'Solo texto', fondo: 'band light',
    html: d => caja(titulo(d) + intro(d, 'Escribe aquí el texto de este apartado.') + (d.puntos.length ? `<ul class="keys">${d.puntos.map(x => `<li><b>${esc(x.t)}</b> ${esc(x.d)}</li>`).join('')}</ul>` : '')) },
];
