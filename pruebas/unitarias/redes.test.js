'use strict';
/* Las publicaciones de las redes: que los textos sirvan y que el calendario no repita nada. */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), os = require('node:os'), path = require('node:path'), cp = require('node:child_process');
const { publicaciones, datos, atrasada } = require('../../redes/estudio/hacer.js');
const { planea, reparte, paraBuffer, paraMetricool, cabenEnBuffer, suma } = require('../../redes/estudio/calendario.js');
const { PIEZAS } = require('../../redes/piezas.js');
const TODAS = publicaciones(), AHORA = '2026-12-28T09:00';
const plan = (redes, anotado = [], o = {}) => reparte(TODAS, anotado, redes, { ahora: AHORA, dias: 60, ...o });

test('cada publicación usa productos y fotos que existen, y un texto que las redes aceptan', () => {
  assert.equal(new Set(TODAS.map(p => p.id)).size, TODAS.length, 'hay ids repetidos');
  for (const z of PIEZAS) assert.doesNotThrow(() => datos(z), z.id);
  for (const p of TODAS) {
    assert.ok(!/[{}]|undefined|NaN/.test(p.texto), `${p.id}: quedó algo sin llenar`);
    assert.ok((p.texto.match(/#/g) || []).length <= 5, `${p.id}: más de cinco etiquetas`);
    assert.ok(p.texto.length <= 2200 && p.titulo.length <= 90, `${p.id}: texto o título muy largo`);
    assert.ok(p.medios.length >= 1 && p.medios.length <= 10 && p.medios.every(m => /^https:\/\/[^ ]+\/redes\/[a-z0-9-]+\.(mp4|jpg)$/.test(m)), `${p.id}: archivos`);
    assert.equal(p.medios[0].endsWith('.mp4'), p.formato === 'reel', `${p.id}: un reel lleva video y un post, imágenes`);
    assert.ok(p.alt.length === p.medios.length && p.alt.every(a => a.length > 5 && a.length <= 300 && !/undefined|[{}]/.test(a)) && new Set(p.alt).size === p.alt.length, `${p.id}: cada imagen lleva su propia descripción`);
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
  assert.ok(!L.some(x => x.pieza.id === TODAS[0].id)); assert.deepEqual(L.find(x => x.pieza.id === TODAS[1].id).redes, ['facebook']);
  assert.ok(!L.some(x => x.fecha.startsWith('2026-12-29')), 'ese día ya está ocupado en las dos');
});

test('cada red lleva su propia cuenta: una que se conecta después no les quita días a las demás', () => {
  const anotado = plan(['instagram', 'facebook'], [], { dias: 10 }).plan.map(x => ({ id: x.pieza.id, redes: x.redes, fecha: x.fecha }));
  const { plan: L } = plan(['instagram', 'facebook', 'tiktok'], anotado), de = red => L.filter(x => x.redes.includes(red)), t = de('tiktok');
  assert.equal(t[0].pieza.id, TODAS[0].id); assert.equal(t.filter(x => x.fecha.startsWith('2026-12-29')).length, 3, 'la nueva arranca con tres');
  for (const red of ['instagram', 'facebook', 'tiktok']) {
    const F = [...anotado.filter(a => a.redes.includes(red)).map(a => a.fecha), ...de(red).map(x => x.fecha)].map(f => f.slice(0, 10)).sort(), dias = [...new Set(F)];
    assert.equal(F.length, TODAS.length, red); assert.equal(dias.length, F.length - 2, `${red}: una por día después del primero`); assert.equal(suma(dias[0], dias.length - 1), dias.at(-1), `${red}: ningún día vacío`);
  }
  // si una red rechaza una pieza, sale en su siguiente día libre y las otras siguen igual
  const sin = anotado.map((a, i) => (i === 4 ? { ...a, redes: ['instagram'] } : a)), r = plan(['instagram', 'facebook'], sin).plan;
  assert.deepEqual(r[0].redes, ['facebook']); assert.equal(r[0].pieza.id, anotado[4].id); assert.equal(r[0].fecha.slice(0, 10), anotado[4].fecha.slice(0, 10));
});

test('una pieza con un producto que ya no está se deja fuera y las demás siguen', () => {
  PIEZAS.push({ ...PIEZAS.find(z => z.producto), id: '99-mala', producto: 'no-existe', texto: 'x' });
  try { const mal = {}; assert.throws(() => publicaciones(), /no-existe/); assert.equal(publicaciones(mal).length, TODAS.length); assert.match(mal['99-mala'], /no-existe/); } finally { PIEZAS.pop(); }
});

test('anotar cuida la fecha, y sin el calendario no se programa a ciegas', () => {
  const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'kbal-')), 'calendario.json'), dia = suma(new Date().toISOString().slice(0, 10), 3), id = TODAS[0].id;
  const corre = (...a) => cp.spawnSync(process.execPath, [path.join(__dirname, '../../redes/estudio/calendario.js'), ...a], { encoding: 'utf8', env: { ...process.env, CALENDARIO: f } });
  let r = corre('instagram'); assert.equal(r.status, 1); assert.match(r.stderr, /Falta/); fs.writeFileSync(f, '[]');
  for (const mala of [`${dia}T18:00:00.000Z`, `${dia}T25:00`, '2027-02-30T12:00', '2019-01-01T12:00', undefined]) { r = corre('anotar', id, 'instagram', ...(mala ? [mala] : [])); assert.equal(r.status, 1, mala); assert.match(r.stderr, /no sirve/); }
  assert.equal(corre('anotar', 'nada', 'instagram', `${dia}T12:00`).status, 1); assert.equal(fs.readFileSync(f, 'utf8'), '[]');
  assert.equal(corre('anotar', id, 'instagram,tiktok', `${dia}T12:00`).status, 0); assert.deepEqual(JSON.parse(fs.readFileSync(f, 'utf8')), [{ id, redes: ['instagram', 'tiktok'], fecha: `${dia}T12:00` }]);
  assert.equal(corre('anotar', id, 'tiktok', `${dia}T12:00`).status, 1, 'ya estaba anotada');
  assert.equal(corre('quitar', id, 'facebook').status, 1, 'ahí no estaba'); assert.equal(corre('quitar', id, 'tiktok').status, 0); assert.deepEqual(JSON.parse(fs.readFileSync(f, 'utf8'))[0].redes, ['instagram']);
  assert.equal(corre('quitar', id, 'instagram,facebook').status, 0); assert.equal(fs.readFileSync(f, 'utf8'), '[]\n', 'sin redes, la línea se va');
  for (const a of [['--dias', 'x'], ['--max=0'], ['--desde', '2019-01-01'], ['--rara']]) assert.equal(corre('instagram', ...a).status, 1, a.join(' '));
  const L = JSON.parse(corre('instagram', 'facebook', '--buffer', '--dias=5').stdout); assert.ok(L.length > 5 && L.every(x => /T(12|15|18):00$/.test(x.fecha))); fs.rmSync(path.dirname(f), { recursive: true });
});

test('una pieza que cambió desde que se hizo, o que nunca se ha subido, no se programa', () => {
  const z = PIEZAS.find(x => x.id === '04-astronauta'); assert.equal(atrasada(z), '', 'lo que está en el sitio está al día');
  assert.match(atrasada({ ...z, titular: ['Otras', 'letras'] }), /cambió/); assert.equal(atrasada({ ...z, texto: 'otro texto' }), '', 'el texto que acompaña no obliga a rehacer la imagen');
  assert.match(atrasada({ ...z, id: '99-nueva' }), /todavía no está/);
});

test('una hora en UTC no pasa por hora de El Salvador al anotar', () => {
  const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'kbal-')), 'calendario.json'); fs.writeFileSync(f, '[]');
  const r = cp.spawnSync(process.execPath, [path.join(__dirname, '../../redes/estudio/calendario.js'), 'anotar', TODAS[0].id, 'instagram', suma(new Date().toISOString().slice(0, 10), 3) + 'T00:00'], { encoding: 'utf8', env: { ...process.env, CALENDARIO: f } });
  assert.equal(r.status, 1); assert.match(r.stderr, /madrugada/); assert.equal(fs.readFileSync(f, 'utf8'), '[]'); fs.rmSync(path.dirname(f), { recursive: true });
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
    assert.deepEqual(m.info.providers.map(p => p.network), m.redes); assert.ok(video || !m.redes.includes('youtube'), m.pieza); assert.equal('videoCoverMilliseconds' in m.info, video, m.pieza);
    for (const [red, k] of [['instagram', 'instagramData'], ['facebook', 'facebookData'], ['tiktok', 'tiktokData'], ['youtube', 'youtubeData']]) assert.equal(k in m.info, m.redes.includes(red), `${m.pieza}: ${k}`);
    if (m.info.instagramData) { assert.equal(m.info.instagramData.type, tipo); assert.equal(m.info.facebookData.type, tipo); assert.equal(m.info.tiktokData.commercialContentOwnBrand, true); }
    assert.equal(m.date.slice(0, 19), m.info.publicationDate.dateTime); assert.match(m.date, /-06:00$/); assert.equal(m.info.mediaAltText.length, m.info.media.length);
  }
  const ia = Object.assign({}, ...L.filter(m => m.pieza === '01-ya-esta').map(m => m.info)); assert.ok(ia.instagramData.isAiGenerated && ia.tiktokData.isAigc && ia.youtubeData.isAiGeneratedContent, 'el video hecho con IA se declara');
});

test('para Buffer sale una entrada por red, con la hora de El Salvador, lo que hay que subir y sin pasar de diez en cola', () => {
  const redes = ['instagram', 'facebook', 'tiktok'], { plan: L, quedan } = plan(redes, [], { max: 10 }), B = L.flatMap(paraBuffer);
  assert.equal(L.length, 10); assert.equal(L.length + quedan, TODAS.length); assert.equal(B.length, 30);
  for (const { red, fecha, subir, datos: d } of B) {
    const video = 'video' in d.assets[0], tipo = video ? 'reel' : 'post';
    assert.deepEqual(Object.keys(d.metadata), [red]); if (red === 'tiktok') assert.equal(d.metadata.tiktok.isBrandOrganic, true); else assert.equal(d.metadata[red].type, tipo);
    assert.equal(d.schedulingType, 'automatic'); assert.equal(d.mode, 'customScheduled'); assert.equal(d.dueAt, fecha + ':00-06:00'); assert.match(fecha, /T(12|15|18):00$/);
    assert.equal(subir.length, d.assets.length); for (const [i, u] of subir.entries()) { assert.match(u, video ? /^https:.*\.mp4$/ : /^https:.*\.jpg$/); assert.strictEqual(d.assets[i][video ? 'video' : 'image'].id, null, 'el id lo da Buffer al subirlo'); }
    for (const a of d.assets) if (video) assert.ok(a.video.metadata.thumbnailOffset > 0); else assert.ok(a.image.metadata.altText);
  }
  assert.equal(B[0].datos.dueAt, '2026-12-29T12:00:00-06:00');
  for (const red of ['instagram', 'tiktok']) assert.equal(B.find(x => x.pieza === '01-ya-esta' && x.red === red).datos.metadata[red].isAiGenerated, true, 'el video hecho con IA se declara');
  const cola = (n, r = redes) => Array.from({ length: n }, (_, i) => ({ id: 'x' + i, redes: r, fecha: suma('2026-12-27', i) + 'T12:00' }));
  assert.equal(cabenEnBuffer([], redes, AHORA), 10); assert.equal(cabenEnBuffer(cola(5), redes, AHORA), 6, 'la del 27 ya salió'); assert.equal(cabenEnBuffer(cola(20), redes, AHORA), 0);
  assert.equal(cabenEnBuffer(cola(5, ['instagram']), ['tiktok'], AHORA), 10, 'cada red tiene su cola');
});

test('las cuentas de los días cruzan bien de mes y de año', () => { assert.equal(suma('2026-12-31', 1), '2027-01-01'); assert.equal(suma('2027-02-28', 1), '2027-03-01'); });
