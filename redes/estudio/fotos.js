'use strict';
/*
 * Prepara las fotos de los productos para las redes: recorta la parte sin letreros, la
 * amplía al doble y, si se pide, le quita el fondo. El resultado queda en redes/fotos/.
 *
 *   HERRAMIENTAS=/tmp/fotos node redes/estudio/fotos.js id-del-producto [otro-id …]
 *   (sin ids prepara todas las de fotos.json que falten)
 *
 * Solo hace falta para productos nuevos. Las herramientas pesan mucho y no son parte de la
 * tienda: se instalan aparte, en una carpeta temporal (la que se pone en HERRAMIENTAS).
 *   npm install upscaler @upscalerjs/esrgan-medium @tensorflow/tfjs-node @imgly/background-removal-node sharp
 *
 * En fotos.json, por producto:
 *   modo    "suelto" (sin fondo) o "foto" (con su fondo, en un marco)
 *   zona    [x, y, ancho, alto] de la parte que se usa, de 0 a 1. Sin zona, la foto entera.
 *   borra   zonas dentro de la anterior que se tapan antes de quitar el fondo (letreros, cajas)
 *   tapa    zonas de una "foto" que se cubren con el color de alrededor, o con el que se ponga de quinto (restos de letreros)
 *   rellena true = no deja huecos dentro del recorte (pantallas, vidrios)
 *   x4      true = amplía cuatro veces (para zonas muy pequeñas)
 */
const fs = require('node:fs'), path = require('node:path'), url = require('node:url'), { createRequire } = require('node:module');
const RAIZ = path.join(__dirname, '..', '..'), SALIDA = path.join(__dirname, '..', 'fotos');
const taller = path.resolve(process.env.HERRAMIENTAS || RAIZ), mods = path.join(taller, 'node_modules'), req = createRequire(path.join(taller, 'x.js'));
const { productos } = require('./datos.js');

/* Deja opaco lo que es producto, limpia los restos tenues y borra manchas sueltas. */
function limpiaAlfa(px, an, al) {
  const n = an * al, marca = new Int32Array(n), areas = [0], pila = new Int32Array(n);
  for (let i = 0; i < n; i++) px[i * 4 + 3] = Math.max(0, Math.min(255, Math.round((px[i * 4 + 3] - 70) * 255 / 130)));
  for (let s = 0; s < n; s++) {
    if (marca[s] || px[s * 4 + 3] < 60) continue;
    const id = areas.length; let p = 0, a = 0; pila[p++] = s; marca[s] = id;
    while (p) { const i = pila[--p], x = i % an; a++;
      for (const j of [x ? i - 1 : -1, x < an - 1 ? i + 1 : -1, i - an, i + an]) if (j >= 0 && j < n && !marca[j] && px[j * 4 + 3] >= 60) { marca[j] = id; pila[p++] = j; } }
    areas.push(a);
  }
  const tope = Math.max(...areas) * 0.02;
  for (let i = 0; i < n; i++) if (!marca[i] || areas[marca[i]] < tope) { if (px[i * 4 + 3] >= 60 || !marca[i]) px[i * 4 + 3] = marca[i] ? 0 : Math.min(px[i * 4 + 3], 0); }
}

/* Vuelve opaco todo hueco que no llega al borde de la imagen, con el color de la foto original. */
function rellenaHuecos(px, an, al, foto) {
  const n = an * al, fuera = new Uint8Array(n), pila = []; const mete = i => { if (!fuera[i] && px[i * 4 + 3] < 128) { fuera[i] = 1; pila.push(i); } };
  for (let x = 0; x < an; x++) { mete(x); mete(n - 1 - x); } for (let y = 0; y < al; y++) { mete(y * an); mete(y * an + an - 1); }
  while (pila.length) { const i = pila.pop(), x = i % an; if (x) mete(i - 1); if (x < an - 1) mete(i + 1); if (i >= an) mete(i - an); if (i < n - an) mete(i + an); }
  for (let i = 0; i < n; i++) if (!fuera[i] && px[i * 4 + 3] < 255) { for (let k = 0; k < 3; k++) px[i * 4 + k] = foto[i * 3 + k]; if (px[i * 4 + 3] < 128) px[i * 4 + 3] = 255; }
}
/* Cubre una zona con el color promedio de sus bordes, difuminado. */
async function cubre(sharp, img, zonas) {
  const { data, info } = await sharp(img).removeAlpha().raw().toBuffer({ resolveWithObject: true }), { width: W, height: H } = info; let svg = '';
  for (const [a, b, d, e, col] of zonas) { const x0 = Math.round(a * W), y0 = Math.round(b * H), x1 = Math.min(W - 1, Math.round((a + d) * W)), y1 = Math.min(H - 1, Math.round((b + e) * H)), c = [0, 0, 0]; let n = 0;
    const suma = (x, y) => { for (let k = 0; k < 3; k++) c[k] += data[(y * W + x) * 3 + k]; n++; };
    if (x1 < W - 1) for (let y = y0; y <= y1; y++) suma(x1, y); if (x0 > 0) for (let y = y0; y <= y1; y++) suma(x0, y); if (y1 < H - 1) for (let x = x0; x <= x1; x++) suma(x, y1); if (y0 > 0) for (let x = x0; x <= x1; x++) suma(x, y0);
    svg += `<rect x="${x0 ? x0 : -60}" y="${y0 ? y0 : -60}" width="${x1 - (x0 ? x0 : -60) + (x1 >= W - 1 ? 60 : 0)}" height="${y1 - (y0 ? y0 : -60) + (y1 >= H - 1 ? 60 : 0)}" fill="${col || `rgb(${c.map(v => Math.round(v / n))})`}"/>`; }
  return sharp(img).composite([{ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><filter id="f" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${Math.round(W * .012)}"/></filter><g filter="url(#f)">${svg}</g></svg>`) }]).png().toBuffer();
}

(async () => {
  const conf = JSON.parse(fs.readFileSync(path.join(__dirname, 'fotos.json'), 'utf8')), P = productos();
  let ids = process.argv.slice(2); if (!ids.length) ids = Object.keys(conf).filter(i => !fs.existsSync(path.join(SALIDA, i + '.webp')));
  if (!ids.length) return console.log('No falta ninguna foto.');
  const sharp = req('sharp'), tf = req('@tensorflow/tfjs-node'), Upscaler = req('upscaler/node'), ampl = {};
  const amplia = async (buf, k) => { if (!ampl[k]) { const m = req(`@upscalerjs/esrgan-medium/${k}x`); ampl[k] = new Upscaler({ model: m.default || m }); }
    const x = tf.node.decodeImage(buf, 3), y = await ampl[k].upscale(x, { output: 'tensor', patchSize: 128, padding: 8 }), z = y.clipByValue(0, 255).toInt(), r = Buffer.from(await tf.node.encodePng(z)); tf.dispose([x, y, z]); return r; };
  fs.mkdirSync(SALIDA, { recursive: true });
  for (const id of ids) {
    const c = conf[id], p = P[id]; if (!c || !p) { console.log('✗', id, c ? 'no está en productos.js' : 'no está en fotos.json'); continue; }
    const f = path.join(RAIZ, p.imagen), m = await sharp(f).metadata(), [x, y, w, h] = c.zona || [0, 0, 1, 1];
    const z = { left: Math.round(x * m.width), top: Math.round(y * m.height) }; z.width = Math.min(m.width - z.left, Math.round(w * m.width)); z.height = Math.min(m.height - z.top, Math.round(h * m.height));
    let img = await sharp(f).extract(z).flatten({ background: '#fff' }).png().toBuffer();
    if (c.borra) img = await sharp(img).composite(c.borra.map(([a, b, d, e]) => ({ input: { create: { width: Math.max(1, Math.round(d * z.width)), height: Math.max(1, Math.round(e * z.height)), channels: 3, background: '#fff' } }, left: Math.round(a * z.width), top: Math.round(b * z.height) }))).png().toBuffer();
    img = await amplia(img, c.x4 ? 4 : 2);
    if (c.tapa) img = await cubre(sharp, img, c.tapa);
    let sal = sharp(img);
    if (c.modo === 'suelto') {
      const tmp = path.join(require('node:os').tmpdir(), `kbal-${process.pid}.png`); fs.writeFileSync(tmp, img);
      const { removeBackground } = req('@imgly/background-removal-node'), b = await removeBackground(url.pathToFileURL(tmp).href, { model: 'medium', publicPath: url.pathToFileURL(path.join(mods, '@imgly/background-removal-node/dist') + '/').href, output: { format: 'image/png' } }); fs.unlinkSync(tmp);
      const { data, info } = await sharp(Buffer.from(await b.arrayBuffer())).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
      limpiaAlfa(data, info.width, info.height);
      if (c.rellena) rellenaHuecos(data, info.width, info.height, await sharp(img).removeAlpha().raw().toBuffer());
      sal = sharp(await sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } }).trim({ background: { r: 0, g: 0, b: 0, alpha: 0 }, threshold: 8 }).png().toBuffer());
    }
    const i = await sal.resize(1080, 1080, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 86, alphaQuality: 92 }).toFile(path.join(SALIDA, id + '.webp'));
    console.log('✓', id, c.modo, `${i.width}×${i.height}`, Math.round(i.size / 1024) + ' KB');
  }
})().catch(e => { console.error(e); process.exit(1); });
