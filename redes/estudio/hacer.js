'use strict';
/*
 * Hace los videos y las imágenes de redes/piezas.js.
 *
 *   node redes/estudio/hacer.js                  todas las piezas
 *   node redes/estudio/hacer.js 04 12            solo las que empiezan con 04 y con 12
 *   node redes/estudio/hacer.js --hoja 03        una hoja con cuadros sueltos del video, para revisarlo
 *   node redes/estudio/hacer.js --textos         solo publicaciones.json, con los textos y precios al día
 *   node redes/estudio/hacer.js --hechas 04 12   anota en redes/hechas.json que esas ya se subieron al sitio como están ahora
 *
 * Todo queda en redes/salida/ (o en la carpeta de SALIDA=…), que no se guarda en el repositorio.
 * Necesita Playwright (npm install) y ffmpeg.
 */
const fs = require('node:fs'), path = require('node:path'), http = require('node:http'), cp = require('node:child_process'), os = require('node:os'), crypto = require('node:crypto');
const { RAIZ, productos, dinero } = require('./datos.js');
const { PIEZAS, TIENDA, CIERRE, ETIQUETAS } = require('../piezas.js');
const SAL = path.resolve(process.env.SALIDA || path.join(RAIZ, 'redes', 'salida')), P = productos();
const VIDEO = new Set(['tres', 'mapa', 'muro', 'como']), FOTOS = JSON.parse(fs.readFileSync(path.join(__dirname, 'fotos.json'), 'utf8'));
const URL_BASE = `https://${TIENDA}/redes/`;
/* momento del video que sirve de portada en las redes, en milisegundos */
const PORTADA = { hecho: 21000, tres: 1400, mapa: 1400, como: 1400, muro: 1400 };

/* ── datos de una pieza ── */
function producto(id) { const p = P[id]; if (!p) throw new Error(`No existe el producto «${id}» en productos.js`); if (p.disponible === false) throw new Error(`«${id}» está agotado: cámbialo por otro`); return p; }
const conPrecios = s => s.replace(/\{precio:([a-z0-9-]+)\}/g, (_, id) => dinero(producto(id).precio));
/* ancho y alto de un .webp (VP8, VP8L o VP8X) sin herramientas externas */
function medidas(id) {
  const f = path.join(RAIZ, 'redes', 'fotos', id + '.webp'); if (!fs.existsSync(f)) throw new Error(`Falta la foto redes/fotos/${id}.webp (se hace con fotos.js)`);
  const d = Buffer.alloc(40), h = fs.openSync(f, 'r'); fs.readSync(h, d, 0, 40, 0); fs.closeSync(h); const t = d.toString('latin1', 12, 16);
  if (t === 'VP8X') return { an: 1 + d.readUIntLE(24, 3), al: 1 + d.readUIntLE(27, 3) };
  if (t === 'VP8L') { const n = d.readUInt32LE(21); return { an: 1 + (n & 0x3fff), al: 1 + ((n >> 14) & 0x3fff) }; }
  return { an: d.readUInt16LE(26) & 0x3fff, al: d.readUInt16LE(28) & 0x3fff };
}
function datos(z) {
  const L = (z.productos || []).map(p => typeof p === 'string' ? { id: p } : p), ids = [...L.map(p => p.id), ...(z.producto ? [z.producto] : [])], fotos = {};
  for (const id of ids) fotos[id] = { ...medidas(id), suelto: FOTOS[id] && FOTOS[id].modo === 'suelto' };
  if (z.tipo === 'muro' && !z.tope && !z.remate) throw new Error(`${z.id}: un muro lleva «tope» o «remate»`);
  if (z.tope) for (const id of ids) if (producto(id).precio >= z.tope) throw new Error(`${z.id}: «${id}» ya no cuesta menos de $${z.tope}`);
  const d = { ...z, tienda: TIENDA, fotos, productos: L.map(p => ({ ...p, precio: dinero(producto(p.id).precio) })) };
  if (z.producto) d.producto = { id: z.producto, precio: dinero(producto(z.producto).precio) };
  if (z.tipo === 'mapa') d.mapa = JSON.parse(fs.readFileSync(path.join(__dirname, 'mapa.json'), 'utf8'));
  if (z.tipo === 'como' || z.tipo === 'pasos') d.pantallas = JSON.parse(fs.readFileSync(path.join(__dirname, 'pantallas', 'pantallas.json'), 'utf8'));
  return d;
}

/* ── servidor local para el lienzo ── */
const TIPO = { '.html': 'text/html; charset=utf-8', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.json': 'application/json', '.woff2': 'font/woff2' };
const sirve = () => new Promise(r => { const s = http.createServer((q, a) => { const f = path.normalize(path.join(RAIZ, decodeURIComponent(q.url.split('?')[0]))); if (!f.startsWith(RAIZ + path.sep) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { a.writeHead(404); return a.end(); } a.writeHead(200, { 'content-type': TIPO[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(a); }).listen(0, '127.0.0.1', () => r(s)); });
async function abre(b, s, d) {
  const p = await b.newPage({ viewport: { width: 1080, height: VIDEO.has(d.tipo) ? 1920 : 1350 } }), mal = [];
  p.on('pageerror', e => mal.push(e.message)); p.on('response', r => { if (r.status() >= 400 && !/favicon/.test(r.url())) mal.push('no cargó ' + r.url()); });
  await p.goto(`http://127.0.0.1:${s.address().port}/redes/estudio/lienzo.html`); p.info = await p.evaluate(x => prepara(x), d); if (mal.length) throw new Error(d.id + ': ' + mal.join(' · ')); return p;
}

/* ── imágenes ── */
async function imagenes(z) {
  const { chromium } = require('playwright'), s = await sirve(), b = await chromium.launch(), p = await abre(b, s, datos(z)), n = p.info.laminas, L = [];
  for (let i = 0; i < n; i++) { await p.evaluate(k => new Promise(r => { lamina(k); requestAnimationFrame(() => requestAnimationFrame(r)); }), i); const f = n > 1 ? `${z.id}-${i + 1}.jpg` : `${z.id}.jpg`; await p.screenshot({ path: path.join(SAL, f), type: 'jpeg', quality: 92 }); L.push(f); }
  await b.close(); s.close(); return L;
}

/* ── videos: los cuadros se reparten entre varios procesos ── */
async function parte(z, dir, n, de, total) {
  const { chromium } = require('playwright'), s = await sirve(), b = await chromium.launch(), p = await abre(b, s, datos(z)), c = await p.context().newCDPSession(p);
  for (let i = n; i < total; i += de) { await p.evaluate(t => new Promise(k => { pinta(t); requestAnimationFrame(() => k()); }), i / 30); const x = await c.send('Page.captureScreenshot', { format: 'jpeg', quality: 95, optimizeForSpeed: true }); fs.writeFileSync(`${dir}/${String(i).padStart(4, '0')}.jpg`, Buffer.from(x.data, 'base64')); }
  await b.close(); s.close();
}
async function duracion(z) { const { chromium } = require('playwright'), s = await sirve(), b = await chromium.launch(), p = await abre(b, s, datos(z)), d = p.info.duracion; await b.close(); s.close(); return d; }
async function video(z) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kbal-')), f = `${z.id}.mp4`, dur = await duracion(z), total = Math.round(dur * 30), de = Math.max(1, Math.min(4, +process.env.PROCESOS || os.cpus().length));
  const son = path.join(__dirname, 'sonido', `${z.tipo}-${z.pulso}.m4a`); if (!fs.existsSync(son)) throw new Error(`Falta ${path.relative(RAIZ, son)} (se hace con sonido.py)`);
  try {
    await Promise.all([...Array(de).keys()].map(n => new Promise((k, x) => cp.spawn(process.execPath, [__filename, '--parte', z.id, dir, n, de, total], { stdio: 'inherit' }).on('exit', c => c ? x(new Error('falló una parte de ' + z.id)) : k()))));
    cp.execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', '30', '-i', dir + '/%04d.jpg', '-i', son, '-vf', 'scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709:flags=lanczos+accurate_rnd+full_chroma_int,format=yuv420p',
      '-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-maxrate', '9M', '-bufsize', '18M', '-profile:v', 'high', '-level', '4.2', '-g', '60', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-c:a', 'copy', '-t', String(total / 30), '-movflags', '+faststart', path.join(SAL, f)], { stdio: 'inherit' });
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
  return [f];
}
/* hoja con cuadros sueltos: --hoja 03 [cuadros por segundo] */
async function hoja(z, cada) {
  const { chromium } = require('playwright'), s = await sirve(), b = await chromium.launch(), d = datos(z), p1 = await abre(b, s, d), dur = p1.info.duracion, ts = []; for (let t = 0; t < dur - .02; t += cada) ts.push(t); ts.push(dur - .04);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kbal-')), ps = [p1, ...await Promise.all([1, 2, 3].map(() => abre(b, s, d)))];
  await Promise.all(ps.map(async (p, n) => { for (let i = n; i < ts.length; i += ps.length) { await p.evaluate(t => pinta(t), ts[i]); await p.screenshot({ path: `${dir}/${String(i).padStart(3, '0')}.jpg`, type: 'jpeg', quality: 88 }); } }));
  await b.close(); s.close(); const col = 8, f = path.join(SAL, `hoja-${z.id}.jpg`);
  cp.execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', dir + '/%03d.jpg', '-vf', `scale=240:-1:flags=lanczos,tile=${col}x${Math.ceil(ts.length / col)}:padding=6:color=gray`, '-frames:v', '1', '-q:v', '3', f]); fs.rmSync(dir, { recursive: true, force: true }); console.log(f, ts.length, 'cuadros,', dur.toFixed(2), 's');
}

/* archivos que salen de una pieza */
function nombres(z) {
  const n = z.tipo === 'carrusel' ? z.productos.length + 2 : z.tipo === 'pasos' ? 6 : 1;
  return n > 1 ? Array.from({ length: n }, (_, i) => `${z.id}-${i + 1}.jpg`) : [z.id + (z.tipo === 'hecho' || VIDEO.has(z.tipo) ? '.mp4' : '.jpg')];
}

/* ── textos: lo que se programa en cada red ── */
/* qué se ve en cada imagen, para quien usa un lector de pantalla */
function descripciones(z, d, texto, n) {
  const lineas = r => texto.split('\n').filter(l => r.test(l)).map(l => l.replace(r, '')), con = (p, extra) => `${p.nombre}, ${p.precio} con envío gratis${extra ? '. ' + extra : ''}`, cierre = `Kbal, ${TIENDA}. Envío gratis y pago en efectivo al recibir`;
  if (z.tipo === 'producto') return [con({ nombre: z.nombre, precio: d.producto.precio }, z.nota)];
  if (z.tipo === 'carrusel') return [z.titular.join(' '), ...d.productos.map(p => con(p, p.apoyo)), cierre];
  if (z.tipo === 'pasos') return [z.titulo, ...lineas(/^\d\ufe0f?\u20e3 /).map((l, i) => `Paso ${i + 1}: ${l}`), cierre];
  if (z.tipo === 'cual') return [`${z.titulo} ${lineas(/^(?=\d\. )/).join('; ')}`];
  if (z.tipo === 'pregunta') return [[...z.pregunta, z.respuesta, z.apoyo, z.remate].filter(Boolean).join(' ')];
  return Array(n).fill(z.titulo);
}
function publicacion(z) {
  const d = datos(z), texto = conPrecios(z.texto) + '\n\n' + CIERRE + '\n\n' + ETIQUETAS + ' ' + z.etiquetas, archivos = nombres(z), n = (texto.match(/#/g) || []).length;
  if (n > 5) throw new Error(`${z.id}: lleva ${n} etiquetas; Instagram y TikTok aceptan cinco como máximo`);
  if (texto.length > 2200) throw new Error(`${z.id}: el texto pasa de 2200 caracteres`);
  return { id: z.id, titulo: z.titulo, formato: z.formato, tipo: z.tipo, ia: !!z.ia, ...(z.hasta ? { hasta: z.hasta } : {}), ...(PORTADA[z.tipo] ? { portada: PORTADA[z.tipo] } : {}), medios: archivos.map(f => URL_BASE + f), alt: descripciones(z, d, texto, archivos.length), texto };
}
/* con «salta», las que tienen un problema (un producto agotado, un precio que ya no cumple) quedan fuera y se anotan ahí */
const publicaciones = salta => PIEZAS.flatMap(z => { try { return [publicacion(z)]; } catch (e) { if (!salta) throw e; salta[z.id] = e.message; return []; } });

/* ── con qué se hizo lo que está en el sitio: si después cambia un precio, una foto o las letras, la huella ya no es la misma ── */
const HECHAS = path.join(RAIZ, 'redes', 'hechas.json'), hechas = () => (fs.existsSync(HECHAS) ? JSON.parse(fs.readFileSync(HECHAS, 'utf8')) : {});
function huella(z) {
  const { titulo, texto, etiquetas, formato, ia, hasta, ...d } = datos(z), h = crypto.createHash('sha1').update(JSON.stringify(d));
  for (const f of z.tipo === 'hecho' ? [`hechos/${z.id}.mp4`] : Object.keys(d.fotos).map(id => `fotos/${id}.webp`)) h.update(fs.readFileSync(path.join(RAIZ, 'redes', f)));
  return h.digest('hex').slice(0, 10);
}
/* por qué una pieza no puede salir todavía con lo que hay en el sitio (o nada, si está al día) */
function atrasada(z) { const h = hechas()[z.id]; return !h ? 'todavía no está en el sitio: hay que hacerla, subirla y anotarla con «hacer.js --hechas»' : h !== huella(z) ? 'cambió desde que se hizo (un precio, una foto o las letras): hay que volver a hacerla, subirla y anotarla con «hacer.js --hechas»' : ''; }

module.exports = { publicaciones, datos, atrasada };

if (require.main === module) (async () => {
  const arg = process.argv.slice(2);
  if (arg[0] === '--parte') return parte(PIEZAS.find(z => z.id === arg[1]), arg[2], +arg[3], +arg[4], +arg[5]);
  fs.mkdirSync(SAL, { recursive: true });
  const soloTextos = arg[0] === '--textos', esHoja = arg[0] === '--hoja', cada = +process.env.CADA || .4, filtro = arg.filter(a => !a.startsWith('--')), L = PIEZAS.filter(z => !filtro.length || filtro.some(f => z.id.startsWith(f)));
  if (!L.length) throw new Error('Ninguna pieza empieza así: ' + filtro.join(', '));
  if (arg[0] === '--hechas') { const H = hechas(); for (const z of L) H[z.id] = huella(z); fs.writeFileSync(HECHAS, JSON.stringify(Object.fromEntries(Object.entries(H).sort()), null, 1) + '\n'); console.log(L.length, 'anotadas en redes/hechas.json'); return; }
  if (!soloTextos) for (const z of L) { const t0 = Date.now(); if (z.tipo === 'hecho') { fs.copyFileSync(path.join(RAIZ, 'redes', 'hechos', z.id + '.mp4'), path.join(SAL, z.id + '.mp4')); console.log('✓', z.id, 'copiado'); continue; }
    if (esHoja) { if (VIDEO.has(z.tipo)) await hoja(z, cada); continue; }
    const f = VIDEO.has(z.tipo) ? await video(z) : await imagenes(z); console.log('✓', z.id, f.length > 1 ? f.length + ' imágenes' : f[0], ((Date.now() - t0) / 1000).toFixed(1) + ' s'); }
  if (!esHoja) { const mal = {}; fs.writeFileSync(path.join(SAL, 'publicaciones.json'), JSON.stringify(publicaciones(mal), null, 1)); console.log('Textos en', path.join(SAL, 'publicaciones.json')); for (const [id, por] of Object.entries(mal)) console.error(`OJO: ${id} queda fuera: ${por}`); }
})().catch(e => { console.error('ERROR:', e.message); process.exit(1); });
