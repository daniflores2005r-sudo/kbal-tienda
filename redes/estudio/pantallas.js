'use strict';
/*
 * Capturas de la tienda (en un teléfono) para los videos y las imágenes de «cómo comprar».
 * Se repite cuando cambia el diseño o los precios de lo que se ve:
 *
 *   node redes/estudio/pantallas.js
 *
 * El pedido de muestra lleva datos inventados y nunca sale de esta computadora: el servicio
 * que recibe los pedidos se simula aquí mismo.
 */
const fs = require('node:fs'), path = require('node:path'), { chromium } = require('playwright');
const { iniciarServidor } = require('../../pruebas/servidor.js');
const SAL = path.join(__dirname, 'pantallas'), PRODUCTO = 'proyector-astronauta-galaxia';
const MUESTRA = { nombre: 'Ana', apellido: 'Martínez', correo: 'ana@ejemplo.com', telefono: '70000000', departamento: 'Santa Ana', ciudad: 'Metapán', direccion: 'Barrio Santa Cruz, casa 12', referencia: 'Frente al parque' };

(async () => {
  fs.mkdirSync(SAL, { recursive: true });
  const s = await iniciarServidor({ puerto: 0 }), base = s.url || `http://127.0.0.1:${(s.puerto || s.address().port)}/kbal-tienda/`;
  const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 390, height: 806 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'es-SV', reducedMotion: 'reduce' }), p = await c.newPage();
  await c.route(u => !u.href.startsWith('http://127.0.0.1') && !/^(data|blob):/.test(u.href), r => /api\.web3forms\.com/.test(r.request().url())
    ? r.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }, contentType: 'application/json', body: '{"success":true,"message":"Email sent successfully!"}' }) : r.abort());
  const foto = (n, o) => p.screenshot({ path: path.join(SAL, n), type: 'jpeg', quality: 88, ...o });
  const quieto = async () => { await p.waitForTimeout(300); await p.evaluate(() => Promise.all([...document.images].filter(i => { const r = i.getBoundingClientRect(); return r.top < innerHeight + 200 && r.bottom > -200; }).map(i => { i.loading = 'eager'; return i.decode().catch(() => 0); }))); };
  await p.goto(base, { waitUntil: 'networkidle' }); await p.evaluate(() => document.fonts.ready);
  // el catálogo, en una tira larga, y su cabecera aparte
  await p.setViewportSize({ width: 390, height: 2400 }); await quieto(); await foto('inicio.jpg');
  const cab = await p.evaluate(() => { const r = document.querySelector('.cabecera').getBoundingClientRect(); return { x: 0, y: r.top, width: 390, height: Math.ceil(r.height) }; }); await foto('cabecera.jpg', { clip: cab });
  await p.setViewportSize({ width: 390, height: 806 });
  // el producto que se agrega
  const boton = p.locator(`[data-id="${PRODUCTO}"] button, #producto-${PRODUCTO} button`).first(), alt = p.getByRole('button', { name: /astronauta/i }).first();
  const q = (await boton.count()) ? boton : alt; await q.scrollIntoViewIfNeeded(); await p.evaluate(y => scrollBy(0, y), (await q.boundingBox()).y - 520); await quieto(); await foto('producto.jpg');
  const r = await q.boundingBox(), Y = await p.evaluate(() => scrollY); await q.tap(); await p.waitForTimeout(600); await foto('agregado.jpg');
  // el formulario con datos inventados
  await p.goto(base + '#/pagar', { waitUntil: 'networkidle' }); await p.waitForSelector('#nombre', { state: 'visible' });
  for (const [k, v] of Object.entries(MUESTRA)) { const e = p.locator('#' + k); if (await e.evaluate(x => x.tagName === 'SELECT')) await e.selectOption({ label: v }); else await e.fill(v); }
  await p.evaluate(() => document.activeElement.blur()); await p.setViewportSize({ width: 390, height: 1900 }); await p.evaluate(() => scrollTo(0, 0)); await quieto();
  // en la foto, el teléfono de muestra sale tapado: un número completo podría ser de alguien
  const tel = await p.evaluate(() => { const e = document.getElementById('telefono'), v = e.value; e.value = '7••• ••••'; return v; }); await foto('datos.jpg'); await p.evaluate(v => { document.getElementById('telefono').value = v; }, tel);
  const campos = await p.evaluate(() => ['nombre', 'departamento', 'direccion', 'referencia'].map(i => Math.round(document.getElementById(i).getBoundingClientRect().top)));
  await p.setViewportSize({ width: 390, height: 806 });
  await p.locator('#formulario-pedido button[type=submit]').click(); await p.waitForTimeout(1500); await p.evaluate(() => scrollTo(0, 0)); await quieto(); await foto('listo.jpg');
  const datos = { cabecera: cab.height, toque: [Math.round(r.x + r.width / 2), Math.round(r.y + r.height / 2)], desplazado: Y, campos }; fs.writeFileSync(path.join(SAL, 'pantallas.json'), JSON.stringify(datos)); console.log(datos);
  await b.close(); await (s.cerrar ? s.cerrar() : new Promise(k => (s.servidor || s).close(k)));
})().catch(e => { console.error(e); process.exit(1); });
