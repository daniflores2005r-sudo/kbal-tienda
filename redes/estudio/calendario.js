'use strict';
/*
 * Qué publicación sigue, en qué red, qué día y a qué hora. Lo ya programado queda anotado
 * en redes/calendario.json, para que nada se publique dos veces en la misma red.
 *
 *   node redes/estudio/calendario.js instagram facebook            lo que falta, con su día
 *   node redes/estudio/calendario.js instagram facebook --buffer   lo mismo, listo para Buffer: una entrada por red
 *   node redes/estudio/calendario.js instagram facebook --json     lo mismo, listo para Metricool
 *   node redes/estudio/calendario.js anotar 03-tres-cocina instagram,facebook 2027-01-02T18:00
 *   node redes/estudio/calendario.js quitar 03-tres-cocina facebook          si se borró de la cola: vuelve a la lista
 *
 * Buffer no toma las fotos ni los videos de un enlace. Primero se sube cada dirección de «subir» con upload_asset, y
 * el id que devuelve va en «assets», en el mismo orden. Los ids de una pieza sirven para todas sus redes.
 *
 * Se anota cada una apenas la red la acepta, con la hora de El Salvador (la «fecha» de --buffer), y al terminar
 * se guarda redes/calendario.json en el repositorio: la próxima sesión empieza de lo que está guardado ahí.
 *
 *   --desde 2027-01-02   primer día (si no se pone, mañana); si es hoy, se saltan las horas que ya pasaron
 *   --dias 14            hasta cuántos días por delante (si no se pone, 14); solo se llenan los que están libres
 *   --max 5              hasta cuántas publicaciones. Con --buffer se calcula solo: el plan gratis
 *                        guarda diez por red a la vez, y ya se descuentan las que esperan turno
 *
 * Una por día: las imágenes al mediodía y los videos a las seis de la tarde, hora de El
 * Salvador. En una red que empieza de cero, el primer día van tres para que el perfil no se
 * vea vacío. Las que tienen fecha límite («hasta») se adelantan o, si ya pasó, se saltan.
 * YouTube solo recibe los videos. Cada red lleva su propia cuenta: una que se conecta después
 * empieza por la primera pieza sin quitarles días a las demás.
 */
const fs = require('node:fs'), path = require('node:path');
const { publicaciones, atrasada } = require('./hacer.js'), { PIEZAS } = require('../piezas.js');
const ARCHIVO = process.env.CALENDARIO || path.join(__dirname, '..', 'calendario.json');
const REDES = ['instagram', 'facebook', 'tiktok', 'youtube'], ZONA = 'America/El_Salvador', DESFASE = '-06:00';
const HORA = { reel: '18:00', post: '12:00' }, ARRANQUE = ['12:00', '15:00', '18:00'], COLA_BUFFER = 10;

const reloj = (min = 0) => new Date(Date.now() - 6 * 36e5 + min * 6e4).toISOString().slice(0, 16);
const suma = (dia, n) => new Date(Date.parse(dia + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const cabe = (p, red) => red !== 'youtube' || p.formato === 'reel';

/* Reparte lo pendiente en los días que siguen. */
function planea(piezas, anotado, redes, { desde, dias = 14, max = Infinity, ahora = reloj(20) } = {}) {
  const hecho = new Set(anotado.flatMap(a => a.redes.map(r => a.id + ' ' + r))), ocupado = new Set(anotado.filter(a => a.redes.some(r => redes.includes(r))).map(a => a.fecha.slice(0, 10)));
  let dia = desde || suma(ahora.slice(0, 10), 1);
  const fin = suma(dia, dias - 1), nuevo = !ocupado.size, plan = [], vencidas = [];
  let cola = piezas.map(p => ({ p, redes: redes.filter(r => cabe(p, r) && !hecho.has(p.id + ' ' + r)) })).filter(x => x.redes.length);
  for (let primero = true; cola.length && plan.length < max && dia <= fin; dia = suma(dia, 1), primero = false) {
    cola = cola.filter(x => !x.p.hasta || x.p.hasta >= dia || !vencidas.push(x.p.id));
    if (ocupado.has(dia)) continue; // ese día ya tiene la suya
    for (const hora of primero && nuevo ? ARRANQUE : [null]) {
      if (!cola.length || plan.length >= max) break;
      // si una con fecha límite ya no alcanzaría en su turno, pasa adelante
      const urge = cola.filter((x, i) => x.p.hasta && suma(dia, i) > x.p.hasta).sort((a, b) => a.p.hasta.localeCompare(b.p.hasta))[0], n = urge ? cola.indexOf(urge) : 0, fecha = `${dia}T${hora || HORA[cola[n].p.formato]}`;
      if (fecha <= ahora) continue;
      const [x] = cola.splice(n, 1); plan.push({ pieza: x.p, redes: x.redes, fecha });
    }
  }
  return { plan, quedan: cola.length, faltan: cola.map(x => x.p.id), vencidas };
}

/* Cada red lleva su propia cuenta, para que una que va atrasada no les quite días a las demás. Lo que
   coincide en pieza y hora sale junto. «max» puede ser una función: cuántas le caben a cada red. */
function reparte(piezas, anotado, redes, o = {}) {
  const junto = new Map(), faltan = new Set(), vencidas = new Set();
  for (const red of new Set(redes)) {
    const r = planea(piezas, anotado, [red], { ...o, max: typeof o.max === 'function' ? o.max(red) : o.max }); r.faltan.forEach(id => faltan.add(id)); r.vencidas.forEach(id => vencidas.add(id));
    for (const x of r.plan) { const k = x.fecha + x.pieza.id; if (junto.has(k)) junto.get(k).redes.push(red); else junto.set(k, x); }
  }
  return { plan: [...junto.values()].sort((a, b) => a.fecha.localeCompare(b.fecha)), quedan: faltan.size, vencidas: [...vencidas] };
}

/* Cuántas caben todavía en la cola de Buffer, según la red que tiene más esperando turno. */
const cabenEnBuffer = (anotado, redes, ahora = reloj()) => Math.max(0, COLA_BUFFER - Math.max(...redes.map(r => anotado.filter(a => a.redes.includes(r) && a.fecha > ahora).length)));

/* Los datos que pide Buffer (create_post): una entrada por red. Falta el channelId, que da list_channels, y el id de
   cada archivo: queda en null hasta subirlo, y Buffer no acepta la publicación si se olvida. El plan gratis son tres redes. */
function paraBuffer({ pieza: p, redes, fecha }) {
  const video = p.formato === 'reel', type = video ? 'reel' : 'post';
  const assets = p.medios.map((_, i) => (video ? { video: { id: null, metadata: { thumbnailOffset: p.portada } } } : { image: { id: null, metadata: { altText: p.alt[i] } } }));
  const propio = { instagram: { type, shouldShareToFeed: true, isAiGenerated: p.ia }, facebook: { type }, tiktok: { isBrandOrganic: true, ...(video ? { isAiGenerated: p.ia } : { title: p.titulo }) } };
  return redes.map(red => ({ pieza: p.id, red, fecha, subir: p.medios, datos: { schedulingType: 'automatic', mode: 'customScheduled', dueAt: `${fecha}:00${DESFASE}`, text: p.texto, assets, metadata: { [red]: propio[red] } } }));
}

/* Los datos que pide Metricool (createScheduledPost) para una publicación. */
function paraMetricool({ pieza: p, redes, fecha }) {
  const video = p.formato === 'reel', tipo = video ? 'REEL' : 'POST';
  const info = { autoPublish: true, draft: false, text: p.texto, media: p.medios, mediaAltText: p.alt,
    providers: redes.map(network => ({ network })), publicationDate: { dateTime: fecha + ':00', timezone: ZONA } };
  if (p.portada) info.videoCoverMilliseconds = p.portada;
  if (redes.includes('instagram')) info.instagramData = { type: tipo, showReelOnFeed: true, isAiGenerated: p.ia };
  if (redes.includes('facebook')) info.facebookData = { type: tipo, ...(video ? { title: p.titulo } : {}) };
  if (redes.includes('tiktok')) info.tiktokData = { privacyOption: 'PUBLIC_TO_EVERYONE', commercialContentOwnBrand: true, title: p.titulo, isAigc: p.ia, photoCoverIndex: 0 };
  if (redes.includes('youtube')) info.youtubeData = { title: `${p.titulo} | Kbal`, type: 'short', privacy: 'public', madeForKids: false, isAiGeneratedContent: p.ia, category: 'HOWTO_STYLE', tags: ['Kbal', 'El Salvador', 'envío gratis', 'tienda en línea'] };
  return { pieza: p.id, redes, date: `${fecha}:00${DESFASE}`, info };
}

const esDia = d => /^\d{4}-\d\d-\d\d$/.test(d) && !isNaN(Date.parse(d + 'T00:00:00Z')) && suma(d, 0) === d;
function lee() {
  if (!fs.existsSync(ARCHIVO)) throw new Error('Falta redes/calendario.json: sin él se repetiría todo. Si de verdad se empieza de cero, créalo con []');
  try { return JSON.parse(fs.readFileSync(ARCHIVO, 'utf8')); } catch (e) { throw new Error('redes/calendario.json está mal escrito: ' + e.message); }
}
const guarda = L => fs.writeFileSync(ARCHIVO, L.length ? '[\n' + L.sort((a, b) => a.fecha.localeCompare(b.fecha)).map(a => '  ' + JSON.stringify(a)).join(',\n') + '\n]\n' : '[]\n');
function anota(id, redes, cuando) {
  if (!PIEZAS.some(z => z.id === id)) throw new Error(`No existe la publicación «${id}»`);
  const [, dia, hora] = /^(\d{4}-\d\d-\d\d)T((?:[01]\d|2[0-3]):[0-5]\d)(?::00(?:-06:00)?)?$/.exec(cuando || '') || [], hoy = reloj().slice(0, 10);
  if (!dia || !esDia(dia) || dia < suma(hoy, -30) || dia > suma(hoy, 90)) throw new Error(`La fecha «${cuando || ''}» no sirve: va en hora de El Salvador, así: 2027-01-02T18:00, y a menos de 90 días`);
  if (hora < '06:00') throw new Error(`¿A las ${hora}, de madrugada? La fecha va en hora de El Salvador, no en UTC`);
  const L = lee(), ya = redes.filter(r => L.some(a => a.id === id && a.redes.includes(r))); if (ya.length) throw new Error(`«${id}» ya estaba anotada en ${ya.join(' y ')}`);
  guarda([...L, { id, redes, fecha: `${dia}T${hora}` }]);
}
function quita(id, redes) {
  const L = lee(); if (!L.some(a => a.id === id && a.redes.some(r => redes.includes(r)))) throw new Error(`«${id}» no está anotada en ${redes.join(' ni en ')}`);
  guarda(L.map(a => (a.id === id ? { ...a, redes: a.redes.filter(r => !redes.includes(r)) } : a)).filter(a => a.redes.length));
}

module.exports = { planea, reparte, paraBuffer, paraMetricool, cabenEnBuffer, suma, REDES };

if (require.main === module) try {
  const arg = process.argv.slice(2).flatMap(a => (/^--\w+=/.test(a) ? [a.slice(0, a.indexOf('=')), a.slice(a.indexOf('=') + 1)] : [a])), opcion = n => { const i = arg.indexOf(n); return i < 0 ? undefined : arg.splice(i, 2)[1] || ''; };
  const desde = opcion('--desde'), dias = opcion('--dias') ?? '14', tope = opcion('--max'), json = arg.includes('--json'), buffer = arg.includes('--buffer'), revisa = L => { const mal = L.filter(r => !REDES.includes(r)); if (!L.length || mal.length) throw new Error(`Las redes son: ${REDES.join(', ')}`); return L; };
  const rara = arg.find(a => a.startsWith('--') && a !== '--json' && a !== '--buffer'); if (rara) throw new Error(`No conozco la opción «${rara}»`);
  for (const [n, v] of [['--dias', dias], ['--max', tope]]) if (v !== undefined && !/^[1-9]\d*$/.test(v)) throw new Error(`${n} va con un número, así: ${n} 10`);
  if (desde !== undefined && (!esDia(desde) || desde < reloj().slice(0, 10))) throw new Error('--desde va con un día de hoy en adelante, así: --desde 2027-01-02');
  const nota = '(al terminar, guarda redes/calendario.json en el repositorio)';
  if (arg[0] === 'anotar') { anota(arg[1], revisa((arg[2] || '').split(',')), arg[3]); console.log('Anotada', arg[1], nota); }
  else if (arg[0] === 'quitar') { quita(arg[1], revisa((arg[2] || '').split(','))); console.log('Quitada', arg[1], nota); }
  else {
    const redes = revisa(arg.filter(a => !a.startsWith('--'))); if (buffer && redes.includes('youtube')) throw new Error('En Buffer van instagram, facebook y tiktok');
    const mal = {}, P = publicaciones(mal).filter(p => { const por = atrasada(PIEZAS.find(z => z.id === p.id)); if (por) mal[p.id] = por; return !por; });
    const L = lee(), max = red => Math.min(buffer ? cabenEnBuffer(L, [red]) : Infinity, tope ? +tope : Infinity), { plan, quedan, vencidas } = reparte(P, L, redes, { desde, dias: +dias, max });
    if (json || buffer) console.log(JSON.stringify(plan.flatMap(buffer ? paraBuffer : paraMetricool), null, 1));
    else for (const x of plan) console.log(x.fecha.replace('T', ' '), x.pieza.id.padEnd(20), x.redes.join(', '));
    const avisa = json || buffer ? console.error : console.log, falta = id => redes.some(r => !L.some(a => a.id === id && a.redes.includes(r)));
    const detenidas = Object.keys(mal).filter(falta); for (const id of detenidas) avisa(`OJO: ${id} no se programa: ${mal[id]}`);
    for (const a of L) if (mal[a.id] && a.fecha > reloj()) avisa(`OJO: ${a.id} ya está en cola para ${a.fecha.replace('T', ' ')} en ${a.redes.join(', ')}. Bórrala de la cola y corre «calendario.js quitar ${a.id} ${a.redes.join(',')}» antes de que salga: ${mal[a.id]}`);
    if (vencidas.length) avisa(`OJO: ya no hay día libre antes de su fecha límite para ${vencidas.join(', ')}`);
    const llega = redes.map(r => r + ' ' + (L.filter(a => a.redes.includes(r)).map(a => a.fecha.slice(0, 10)).sort().pop() || 'nada')).join(', ');
    avisa(plan.length ? `${plan.length} por programar${quedan ? `, y ${quedan} más después` : ''}.` : quedan ? `Por ahora está completo; quedan ${quedan} para la próxima revisión. Lo programado llega a: ${llega}.` : `${detenidas.length ? 'Solo quedan las detenidas de arriba' : 'No queda nada nuevo para esas redes: hay que crear más'}. Lo programado llega a: ${llega}.`);
  }
} catch (e) { console.error('ERROR:', e.message); process.exit(1); }
