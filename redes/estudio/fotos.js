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
 *   tapa    zonas que se cubren continuando los colores que tienen alrededor (restos de letreros)
 *   corta   zonas que se vuelven transparentes después de quitar el fondo (lo que quedó pegado al producto)
 *           Una zona es [x, y, ancho, alto], de 0 a 1 dentro de la foto ya recortada; en tapa y corta también puede ser un polígono [[x, y], …],
 *           y en tapa, { "p": zona, "color": "#rrggbb" } la pinta de ese color antes de continuar lo de alrededor.
 *   opaca   zonas (iguales que en corta) que quedan enteras, con la foto original: partes del producto que se llevó el recorte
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
  // la orilla (3 puntos) queda suave; de ahí para adentro, opaco del todo
  let orilla = Uint8Array.from(fuera); for (let r = 0; r < 3; r++) { const o = Uint8Array.from(orilla); for (let i = 0; i < n; i++) if (orilla[i]) { const x = i % an; if (x) o[i - 1] = 1; if (x < an - 1) o[i + 1] = 1; if (i >= an) o[i - an] = 1; if (i < n - an) o[i + an] = 1; } orilla = o; }
  for (let i = 0; i < n; i++) if (!fuera[i] && px[i * 4 + 3] < 255) { for (let k = 0; k < 3; k++) px[i * 4 + k] = foto[i * 3 + k]; if (px[i * 4 + 3] < 128 || !orilla[i]) px[i * 4 + 3] = 255; }
}
/* Dibuja zonas ([x, y, ancho, alto] o un polígono [[x, y], …]) en blanco sobre negro. El borde se suaviza con margen, para que las orillas de la foto queden cubiertas del todo. */
async function mascara(sharp, W, H, zonas, crece, suave) {
  const m = 40, d = zonas.map(z => z.p || z).map(z => (Array.isArray(z[0]) ? z : [[z[0], z[1]], [z[0] + z[2], z[1]], [z[0] + z[2], z[1] + z[3]], [z[0], z[1] + z[3]]]).map(([x, y]) => [x <= 0 ? -m : x >= 1 ? W + m : x * W, y <= 0 ? -m : y >= 1 ? H + m : y * H].map(v => (v + m).toFixed(1)).join(' ')));
  let i = sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W + 2 * m}" height="${H + 2 * m}"><rect width="100%" height="100%" fill="#000"/>${d.map(p => `<path d="M${p.join('L')}Z" fill="#fff" stroke="#fff" stroke-width="${crece}" stroke-linejoin="round"/>`).join('')}</svg>`)).removeAlpha().greyscale();
  if (suave) i = sharp(await i.png().toBuffer()).blur(suave);
  return sharp(await i.png().toBuffer()).extract({ left: m, top: m, width: W, height: H }).toColourspace('b-w').raw().toBuffer();
}
/* Cubre letreros continuando los colores que tienen alrededor. */
async function cubre(sharp, img, zonas) {
  const { width: W, height: H } = await sharp(img).metadata(), k = Math.min(1, 440 / Math.max(W, H)), w = Math.round(W * k), h = Math.round(H * k);
  const px = Float32Array.from(await sharp(img).removeAlpha().resize(w, h, { fit: 'fill' }).raw().toBuffer()), fijo = zonas.filter(z => z.color), libre = zonas.filter(z => !z.color);
  for (const z of fijo) { const q = await mascara(sharp, w, h, [z], 2, 0), c = [1, 3, 5].map(i => parseInt(z.color.slice(i, i + 2), 16)); for (let i = 0; i < w * h; i++) if (q[i] > 20) for (let j = 0; j < 3; j++) px[i * 3 + j] = c[j]; }
  if (libre.length) {
    const q = await mascara(sharp, w, h, libre, 5, 0), no = fijo.length ? await mascara(sharp, w, h, fijo, 0, 0) : null, L = []; for (let i = 0; i < w * h; i++) { if (no && no[i] > 20) q[i] = 0; if (q[i] > 20) L.push(i); }
    const c = [0, 0, 0]; let n = 0; for (const i of L) for (const j of [i - 1, i + 1, i - w, i + w]) if (j >= 0 && j < w * h && q[j] <= 20) { for (let t = 0; t < 3; t++) c[t] += px[j * 3 + t]; n++; }
    for (const i of L) for (let t = 0; t < 3; t++) px[i * 3 + t] = c[t] / (n || 1);
    for (let r = 0; r < 1500; r++) for (const i of L) { const x = i % w, y = (i - x) / w, A = x ? i - 1 : i + 1, B = x < w - 1 ? i + 1 : i - 1, C = y ? i - w : i + w, D = y < h - 1 ? i + w : i - w; for (let t = 0; t < 3; t++) { const v = px[i * 3 + t]; px[i * 3 + t] = v + 1.85 * ((px[A * 3 + t] + px[B * 3 + t] + px[C * 3 + t] + px[D * 3 + t]) / 4 - v); } }
  }
  const capa = await sharp(Buffer.from(Uint8ClampedArray.from(px)), { raw: { width: w, height: h, channels: 3 } }).resize(W, H, { fit: 'fill' }).raw().toBuffer(), al = await mascara(sharp, W, H, zonas, W * .008, Math.max(1, W * .004));
  return sharp(img).removeAlpha().composite([{ input: await sharp(capa, { raw: { width: W, height: H, channels: 3 } }).joinChannel(al, { raw: { width: W, height: H, channels: 1 } }).png().toBuffer() }]).png().toBuffer();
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
      if (c.corta) { const q = await mascara(sharp, info.width, info.height, c.corta, 0, 1); for (let i = 0; i < q.length; i++) data[i * 4 + 3] = Math.round(data[i * 4 + 3] * (1 - q[i] / 255)); }
      if (c.opaca) { const q = await mascara(sharp, info.width, info.height, c.opaca, 0, 1), o = await sharp(img).removeAlpha().raw().toBuffer(); for (let i = 0; i < q.length; i++) if (q[i] > data[i * 4 + 3]) { for (let k = 0; k < 3; k++) data[i * 4 + k] = o[i * 3 + k]; data[i * 4 + 3] = q[i]; } }
      if (c.rellena) rellenaHuecos(data, info.width, info.height, await sharp(img).removeAlpha().raw().toBuffer());
      sal = sharp(await sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } }).trim({ background: { r: 0, g: 0, b: 0, alpha: 0 }, threshold: 8 }).png().toBuffer());
    }
    const i = await sal.resize(1080, 1080, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 86, alphaQuality: 92 }).toFile(path.join(SALIDA, id + '.webp'));
    console.log('✓', id, c.modo, `${i.width}×${i.height}`, Math.round(i.size / 1024) + ' KB');
  }
})().catch(e => { console.error(e); process.exit(1); });
