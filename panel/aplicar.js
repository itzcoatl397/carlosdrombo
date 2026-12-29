// Aplica el contenido editado sobre la página base.
// Lo usan el panel (navegador) y herramientas/construir.mjs (al publicar), así lo que se ve al editar es lo que sale.
//
// contenido = {
//   v: 1,
//   tema: { red:'#E11D3F', ... },        solo los colores cambiados
//   orden: ['stats','ribbon',...],       apartados entre la portada y el pie
//   ocultos: ['galeria'],
//   apartados: { carlos:{html}, 'n-ab12':{html, clase, nombre} }   solo los modificados o agregados
// }

export const COLORES = [
  { id: 'red',   nombre: 'Principal',            ayuda: 'Botones y detalles',                   base: '#E11D3F' },
  { id: 'warm',  nombre: 'Destacado',            ayuda: 'Palabras resaltadas en la portada',    base: '#F6D7A7' },
  { id: 'bg',    nombre: 'Fondo oscuro',         ayuda: 'Portada, conferencias y contacto',     base: '#09090B' },
  { id: 'ink',   nombre: 'Texto en fondo oscuro', ayuda: 'Títulos y textos claros',             base: '#F5F3F0' },
  { id: 'paper', nombre: 'Fondo claro',          ayuda: 'Método, galería y preguntas',          base: '#FFFFFF' },
  { id: 'pink',  nombre: 'Fondo suave',          ayuda: 'Mentalidad Imparable',                 base: '#FBF4F2' },
  { id: 'dark',  nombre: 'Texto en fondo claro', ayuda: 'Títulos en apartados claros',          base: '#121214' },
];

export const NOMBRES = {
  nav: 'Menú', inicio: 'Portada', stats: 'Cifras', ribbon: 'Cinta de reconocimientos', accion: 'Video en acción',
  conferencias: 'Conferencias y talleres', metodo: 'Cómo se prepara', carlos: 'Sobre Carlos', imparable: 'Mentalidad Imparable',
  consultoria: 'Consultoría', galeria: 'Galería de fotos', preguntas: 'Preguntas frecuentes', contratar: 'Contacto y formulario',
  final: 'Cierre', footer: 'Pie de página',
};

// Piezas con código propio: siempre salen de la página base, aunque el apartado esté editado.
export const FIJOS = 'form, #qs, #meter, #verdict, .gal-nav';
export const FONDOS = [{ clase: 'band', nombre: 'Oscuro', color: 'bg' }, { clase: 'band light', nombre: 'Claro', color: 'paper' }, { clase: 'band pink', nombre: 'Suave', color: 'pink' }, { clase: 'band x-acento', nombre: 'Principal', color: 'red' }];
const CLASES_NUEVAS = FONDOS.map(f => f.clase);

// Estilos de los apartados agregados. Solo se incluyen en la página cuando hay alguno.
export const CSS_NUEVOS = `.x-cabeza{max-width:900px;margin-bottom:clamp(28px,3.5vw,48px)}.x-cabeza .lead,.x-nuevo .lead{max-width:60ch}
.x-nuevo:not(.light,.pink){color:var(--ink)}.x-nuevo:not(.light,.pink) :is(summary,.keys li,.keys b){color:inherit}.x-nuevo .talk{color:var(--ink)}.x-nuevo .ph img{position:absolute;inset:0;object-position:50% 12%}
.x-acento{background:var(--red);color:#fff!important}.x-acento :is(.lead,p,span,figcaption){color:rgba(255,255,255,.92)}.x-acento .talk p{color:var(--mute)}.x-acento .btn{background:#fff;color:#111}.x-acento :is(em,summary::after,.step i){color:#fff;border-color:#fff}
.x-nuevo :is(details,.keys,.keys li){border-color:color-mix(in srgb,currentColor 18%,transparent)}.x-nuevo:not(.light,.pink) .gal figcaption{color:inherit}
.x-mosaico{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px}.x-foto{grid-area:span 2/span 2;border-radius:24px;overflow:hidden;min-height:340px;position:relative}.x-foto img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 20%}
.x-caja{border-radius:24px;padding:24px;background:color-mix(in srgb,currentColor 7%,transparent);display:flex;flex-direction:column;justify-content:flex-end;gap:8px;min-height:180px}.x-caja p{margin:0;font-size:16px}.x-nuevo:not(.x-acento) .x-foto+.x-caja{background:var(--red);color:#fff}.x-nuevo:not(.x-acento) .x-foto+.x-caja p{color:#fff}
.x-agenda{border-top:1px solid color-mix(in srgb,currentColor 18%,transparent)}.x-fila{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,2fr);gap:8px 32px;align-items:baseline;padding:24px 0;border-bottom:1px solid color-mix(in srgb,currentColor 18%,transparent)}.x-fila b{font-size:clamp(22px,2.4vw,34px);font-weight:800;letter-spacing:-.02em;line-height:1.1}.x-fila p{margin:0;font-size:19px;color:inherit}
.x-cifras{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:32px}.x-dato strong{display:block;font-size:clamp(44px,6vw,88px);font-weight:900;letter-spacing:-.045em;line-height:1;overflow-wrap:anywhere}.x-dato span{display:block;margin-top:8px}
.x-citas{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr));gap:20px}.x-cita{margin:0;border-radius:24px;padding:clamp(24px,3vw,36px);background:color-mix(in srgb,currentColor 7%,transparent);display:flex;flex-direction:column;justify-content:space-between;gap:24px}.x-cita p{margin:0;font-family:var(--serif);font-size:clamp(22px,2vw,28px);line-height:1.25;color:inherit}.x-cita figcaption{font-weight:700}
.x-pasos{grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:28px;margin:0}
.x-frase{text-align:center}.x-frase .big{max-width:16ch;margin:0 auto 26px;color:inherit}.x-frase .lead{margin-inline:auto}.x-frase .btns{justify-content:center;margin-top:28px}
.x-caja:last-child:nth-child(even){grid-column:span 2}
@media(max-width:900px){.x-mosaico{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:520px){.x-mosaico,.x-fila{grid-template-columns:minmax(0,1fr)}.x-foto,.x-caja:last-child:nth-child(even){grid-area:auto}.x-foto{min-height:280px}.x-caja{min-height:0}}`;
const CON_CODIGO = ['consultoria', 'galeria', 'contratar'];
const FIJOS_ARRIBA_ABAJO = ['nav', 'inicio', 'footer', 'wa'];

export const vacio = () => ({ v: 1, tema: {}, orden: [], ocultos: [], apartados: {} });

export function clave(el) {
  if (el.id) return el.id;
  for (const c of ['stats', 'ribbon', 'final', 'wa']) if (el.classList.contains(c)) return c;
  return el.tagName.toLowerCase();
}
export const apartadosDe = doc => [...doc.body.children].filter(e => !['SCRIPT', 'STYLE'].includes(e.tagName));
export const esMovible = k => !FIJOS_ARRIBA_ABAJO.includes(k);

const ETIQUETAS = new Set(('A ARTICLE B BR BUTTON DETAILS DIV EM FIGCAPTION FIGURE FORM H1 H2 H3 H4 I IMG INPUT LABEL LI OL OPTION P PATH SELECT ' +
  'SMALL SOURCE SPAN STRONG SUMMARY SUP SVG TEXTAREA UL VIDEO').split(' '));
const ATRIBUTOS = new Set(('alt aria-hidden aria-label aria-live autocomplete autoplay class controls d fetchpriority fill for height hidden href id loading loop ' +
  'muted name novalidate open playsinline poster preload required rows selected sizes src srcset style tabindex type value viewbox width').split(' '));
const enlaceSeguro = u => /^(https?:|mailto:|tel:|#|\/(?!\/)|[\w-][\w\-./]*(\?|#|$))/i.test(u.trim());
// 127.0.0.1 permite probar con un Supabase local
const medioSeguro = u => /^(https:\/\/|http:\/\/127\.0\.0\.1[:/]|data:image\/(png|jpeg|webp);base64,|blob:|(\.\.?\/)*[\w-][\w\-./%]*$)/i.test(u.trim());

export function limpiar(raiz) {
  for (const el of [...raiz.querySelectorAll('*')]) {
    if (!ETIQUETAS.has(el.tagName.toUpperCase())) { el.remove(); continue; }
    for (const { name, value } of [...el.attributes]) {
      const n = name.toLowerCase();
      const mal = !ATRIBUTOS.has(n) || (n === 'href' && !enlaceSeguro(value)) || (['src', 'poster'].includes(n) && !medioSeguro(value)) ||
        (n === 'srcset' && value.split(',').some(p => !medioSeguro(p.trim().split(/\s+/)[0]))) || (n === 'style' && /url\(|expression|@import/i.test(value));
      if (mal) el.removeAttribute(name);
    }
  }
  return raiz;
}

const hex = c => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c);
export function cssTema(tema = {}) {
  const t = Object.fromEntries(COLORES.filter(c => hex(tema[c.id])).map(c => [c.id, tema[c.id]]));
  if (!Object.keys(t).length) return '';
  let v = Object.entries(t).map(([k, c]) => `--${k}:${c}`).join(';'), r = '';
  if (t.red) v += `;--red2:color-mix(in srgb,${t.red} 82%,#000)`;
  if (t.dark) v += `;--soft:color-mix(in srgb,${t.dark} 72%,#fff)`;
  if (t.bg || t.ink) {
    v += ';--bg2:color-mix(in srgb,var(--bg) 95%,var(--ink));--card:color-mix(in srgb,var(--bg) 93%,var(--ink));--mute:color-mix(in srgb,var(--ink) 70%,var(--bg));--line:color-mix(in srgb,var(--ink) 14%,transparent)';
    const f = p => `color-mix(in srgb,var(--bg) ${p}%,transparent)`;
    r += `nav.solid{background:${f(92)}}.links a,.hero .lead,.hero .tagsline,.fact span,.q,.tags span,.track span,.promise div,[style*="#CFCAC4"]{color:color-mix(in srgb,var(--ink) 86%,var(--bg))!important}` +
      `.hero::before{background:linear-gradient(90deg,${f(92)} 0%,${f(70)} 38%,${f(10)} 70%),linear-gradient(0deg,var(--bg) 0%,transparent 40%)}` +
      `@media(max-width:860px){.hero::before{background:linear-gradient(0deg,var(--bg) 0%,transparent 45%)}}` +
      `.b-line{color:var(--ink);border-color:color-mix(in srgb,var(--ink) 50%,transparent)}.links a:hover,.verdict,footer b,footer .word,footer a:hover{color:var(--ink)!important}footer .word b{color:var(--red)!important}`;
  }
  return `:root{${v}}${r}`;
}

// Orden final: el guardado, más los apartados nuevos de la página base en su lugar original.
export function ordenCompleto(base, guardado, agregados = []) {
  const existe = new Set([...base, ...agregados]);
  const o = [...new Set(guardado)].filter(k => existe.has(k));
  base.forEach((k, i) => { if (!o.includes(k)) o.splice(i ? o.indexOf(base[i - 1]) + 1 : 0, 0, k); });
  agregados.forEach(k => { if (!o.includes(k)) o.push(k); });
  return o;
}

export function normalizar(c) {
  const b = vacio();
  if (!c || typeof c !== 'object') return b;
  if (c.tema && typeof c.tema === 'object') for (const x of COLORES) if (hex(c.tema[x.id])) b.tema[x.id] = c.tema[x.id];
  const texto = l => Array.isArray(l) ? l.filter(k => typeof k === 'string' && /^[\w-]{1,60}$/.test(k)) : [];
  b.orden = texto(c.orden); b.ocultos = texto(c.ocultos);
  for (const [k, a] of Object.entries(c.apartados || {})) {
    if (!/^[\w-]{1,60}$/.test(k) || typeof a?.html !== 'string') continue;
    b.apartados[k] = { html: a.html };
    if (k.startsWith('n-')) {
      b.apartados[k].clase = CLASES_NUEVAS.includes(a.clase) ? a.clase : 'band';
      b.apartados[k].nombre = String(a.nombre || 'Apartado nuevo').slice(0, 60);
    }
  }
  return b;
}

export function aplicar(doc, contenido, { editor = false } = {}) {
  const c = normalizar(contenido), cuerpo = doc.body;
  const porClave = new Map(apartadosDe(doc).map(e => [clave(e), e]));

  for (const [k, a] of Object.entries(c.apartados)) {
    let el = porClave.get(k);
    if (!el && !k.startsWith('n-')) continue;
    if (!el) {
      el = doc.createElement('section');
      el.className = a.clase + ' x-nuevo'; el.id = k;
      porClave.set(k, el);
    }
    const fijos = [...el.querySelectorAll(FIJOS)].map(f => f.cloneNode(true));
    el.innerHTML = a.html;
    limpiar(el);
    const huecos = [...el.querySelectorAll(FIJOS)];
    fijos.forEach(f => {
      const h = huecos.find(x => f.id ? x.id === f.id : x.tagName === f.tagName && x.className === f.className);
      if (h) h.replaceWith(f);
    });
  }

  const pie = porClave.get('footer');
  const base = [...porClave.keys()].filter(k => esMovible(k) && !k.startsWith('n-'));
  const nuevos = Object.keys(c.apartados).filter(k => k.startsWith('n-'));
  const orden = ordenCompleto(base, c.orden, nuevos);
  for (const k of orden) cuerpo.insertBefore(porClave.get(k), pie);

  for (const k of c.ocultos) {
    const el = porClave.get(k);
    if (!el || !esMovible(k)) continue;
    if (editor) { el.setAttribute('data-oculto', ''); continue; }
    if (CON_CODIGO.includes(k)) el.setAttribute('hidden', ''); else el.remove();
    for (const a of doc.querySelectorAll(`.links a[href="#${k}"], footer a[href="#${k}"]`)) a.remove();
  }

  if ((nuevos.length || editor) && !doc.getElementById('apartados-nuevos')) {
    const n = doc.createElement('style'); n.id = 'apartados-nuevos'; n.textContent = CSS_NUEVOS; doc.head.appendChild(n);
  }
  let st = doc.getElementById('tema-editado');
  const css = cssTema(c.tema);
  if (css || editor) {
    if (!st) { st = doc.createElement('style'); st.id = 'tema-editado'; doc.head.appendChild(st); }
    st.textContent = css;
  }
  if (!editor) faqEstructurada(doc, c);
  return { orden, contenido: c };
}

// Mantiene los datos para buscadores iguales a las preguntas visibles.
function faqEstructurada(doc, c) {
  if (!c.apartados.preguntas && !c.ocultos.includes('preguntas')) return;
  const s = doc.querySelector('script[type="application/ld+json"]');
  if (!s) return;
  let d; try { d = JSON.parse(s.textContent); } catch { return; }
  if (!Array.isArray(d['@graph'])) return;
  const t = e => (e?.textContent || '').replace(/\s+/g, ' ').trim();
  const qs = [...doc.querySelectorAll('#preguntas details')].map(e => ({ '@type': 'Question', name: t(e.querySelector('summary')),
    acceptedAnswer: { '@type': 'Answer', text: [...e.querySelectorAll('p')].map(t).join(' ') } })).filter(q => q.name && q.acceptedAnswer.text);
  d['@graph'] = d['@graph'].filter(x => x['@type'] !== 'FAQPage');
  if (qs.length) d['@graph'].push({ '@type': 'FAQPage', mainEntity: qs });
  s.textContent = '\n' + JSON.stringify(d, null, 1).replace(/</g, '\\u003c') + '\n';
}

export function contraste(a, b) {
  const l = h => { const [r, g, z] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(x => x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * z; };
  const [x, y] = [l(a), l(b)].sort((m, n) => n - m);
  return (x + .05) / (y + .05);
}
