'use strict';
/* Las publicaciones de las redes: que los textos sirvan y que el calendario no repita nada. */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { publicaciones, datos } = require('../../redes/estudio/hacer.js');
const { planea, paraMetricool, suma } = require('../../redes/estudio/calendario.js');
const { PIEZAS } = require('../../redes/piezas.js');
const TODAS = publicaciones(), AHORA = '2026-12-28T09:00';
const plan = (redes, anotado = [], o = {}) => planea(TODAS, anotado, redes, { ahora: AHORA, dias: 60, ...o });

test('cada publicación usa productos y fotos que existen, y un texto que las redes aceptan', () => {
  assert.equal(new Set(TODAS.map(p => p.id)).size, TODAS.length, 'hay ids repetidos');
  for (const z of PIEZAS) assert.doesNotThrow(() => datos(z), z.id);
  for (const p of TODAS) {
    assert.ok(!/[{}]|undefined|NaN/.test(p.texto), `${p.id}: quedó algo sin llenar`);
    assert.ok((p.texto.match(/#/g) || []).length <= 5, `${p.id}: más de cinco etiquetas`);
    assert.ok(p.texto.length <= 2200 && p.titulo.length <= 90, `${p.id}: texto o título muy largo`);
    assert.ok(p.medios.length >= 1 && p.medios.length <= 10 && p.medios.every(m => /^https:\/\/[^ ]+\/redes\/[a-z0-9-]+\.(mp4|jpg)$/.test(m)), `${p.id}: archivos`);
    assert.equal(p.medios[0].endsWith('.mp4'), p.formato === 'reel', `${p.id}: un reel lleva video y un post, imágenes`);
  }
});

test('el video ya terminado está en el repositorio', () => {
  for (const z of PIEZAS.filter(z => z.tipo === 'hecho')) assert.ok(fs.existsSync(path.join(__dirname, '../../redes/hechos', z.id + '.mp4')), z.id);
});

test('una red nueva empieza con tres y sigue con una por día, sin repetir ni pasarse de la fecha límite', () => {
  const { plan: L, quedan } = plan(['instagram', 'facebook']), porDia = {};
  assert.equal(quedan, 0); assert.equal(new Set(L.map(x => x.pieza.id)).size, L.length); assert.equal(L.length, TODAS.filter(p => !p.hasta || p.hasta >= '2026-12-29').length);
  for (const x of L) { const d = x.fecha.slice(0, 10); porDia[d] = (porDia[d] || 0) + 1; assert.ok(!x.pieza.hasta || d <= x.pieza.hasta, x.pieza.id); assert.deepEqual(x.redes, ['instagram', 'facebook']); }
  assert.equal(L[0].fecha, '2026-12-29T12:00'); assert.equal(porDia['2026-12-29'], 3);
  assert.ok(Object.entries(porDia).every(([d, n]) => d === '2026-12-29' || n === 1));
});

test('lo anotado no se vuelve a programar en esa red, y lo nuevo va después', () => {
  const anotado = [{ id: TODAS[0].id, redes: ['instagram', 'facebook'], fecha: '2026-12-29T12:00' }, { id: TODAS[1].id, redes: ['instagram'], fecha: '2026-12-30T12:00' }];
  const { plan: L } = plan(['instagram', 'facebook'], anotado);
  assert.ok(!L.some(x => x.pieza.id === TODAS[0].id)); assert.deepEqual(L.find(x => x.pieza.id === TODAS[1].id).redes, ['facebook']); assert.equal(L[0].fecha.slice(0, 10), '2026-12-31');
  // una red que se conecta después empieza de cero por su cuenta
  const t = plan(['tiktok'], anotado).plan; assert.equal(t[0].pieza.id, TODAS[0].id); assert.equal(t.filter(x => x.fecha.startsWith('2026-12-29')).length, 3);
});

test('si empieza hoy, se saltan las horas que ya pasaron', () => {
  const L = plan(['instagram'], [], { desde: '2026-12-28', ahora: '2026-12-28T13:10' }).plan.filter(x => x.fecha.startsWith('2026-12-28'));
  assert.deepEqual(L.map(x => x.fecha), ['2026-12-28T15:00', '2026-12-28T18:00']);
});

test('una pieza con fecha límite se adelanta para alcanzar, y si ya pasó no sale', () => {
  const P = ['a', 'b', 'c', 'd', 'e'].map(id => ({ id, formato: 'post', ...(id === 'e' ? { hasta: '2027-01-02' } : {}) })), ya = [{ id: 'z', redes: ['instagram'], fecha: '2026-12-31T12:00' }];
  const L = planea(P, ya, ['instagram'], { ahora: '2026-12-31T13:00' }).plan; assert.ok(L.find(x => x.pieza.id === 'e').fecha.slice(0, 10) <= '2027-01-02'); assert.equal(L.length, 5);
  assert.ok(!planea(P, ya, ['instagram'], { ahora: AHORA, desde: '2027-01-03' }).plan.some(x => x.pieza.id === 'e'));
});

test('los datos para Metricool llevan lo que pide cada red', () => {
  const L = plan(['instagram', 'facebook', 'tiktok', 'youtube']).plan.map(paraMetricool);
  for (const m of L) {
    const video = m.info.media[0].endsWith('.mp4'), tipo = video ? 'REEL' : 'POST';
    assert.deepEqual(m.info.providers.map(p => p.network), m.redes); assert.equal(m.redes.includes('youtube'), video, m.pieza); assert.equal('videoCoverMilliseconds' in m.info, video, m.pieza);
    assert.equal(m.info.instagramData.type, tipo); assert.equal(m.info.facebookData.type, tipo); assert.equal(m.info.tiktokData.commercialContentOwnBrand, true);
    assert.equal(m.date.slice(0, 19), m.info.publicationDate.dateTime); assert.match(m.date, /-06:00$/); assert.equal(m.info.mediaAltText.length, m.info.media.length);
  }
  const ia = L.find(m => m.pieza === '01-ya-esta').info; assert.ok(ia.instagramData.isAiGenerated && ia.tiktokData.isAigc && ia.youtubeData.isAiGeneratedContent, 'el video hecho con IA se declara');
});

test('las cuentas de los días cruzan bien de mes y de año', () => { assert.equal(suma('2026-12-31', 1), '2027-01-01'); assert.equal(suma('2027-02-28', 1), '2027-03-01'); });
