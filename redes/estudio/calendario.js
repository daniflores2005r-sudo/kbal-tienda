'use strict';
/*
 * Qué publicación sigue, en qué red, qué día y a qué hora. Lo ya programado queda anotado
 * en redes/calendario.json, para que nada se publique dos veces en la misma red.
 *
 *   node redes/estudio/calendario.js instagram facebook            lo que falta, con su día
 *   node redes/estudio/calendario.js instagram facebook --json     lo mismo, listo para Metricool
 *   node redes/estudio/calendario.js anotar 03-tres-cocina instagram,facebook 2027-01-02T18:00
 *
 *   --desde 2027-01-02   primer día (si no se pone, mañana o el día siguiente a lo último anotado);
 *                        si es hoy, se saltan las horas que ya pasaron
 *   --dias 14            hasta cuántos días por delante (si no se pone, 14)
 *
 * Una por día: las imágenes al mediodía y los videos a las seis de la tarde, hora de El
 * Salvador. En una red que empieza de cero, el primer día van tres para que el perfil no se
 * vea vacío. Las que tienen fecha límite («hasta») se adelantan o, si ya pasó, se saltan.
 * YouTube solo recibe los videos. Una red que se conecta después se pide sola la primera vez.
 */
const fs = require('node:fs'), path = require('node:path');
const { publicaciones } = require('./hacer.js');
const ARCHIVO = path.join(__dirname, '..', 'calendario.json');
const REDES = ['instagram', 'facebook', 'tiktok', 'youtube'], ZONA = 'America/El_Salvador', DESFASE = '-06:00';
const HORA = { reel: '18:00', post: '12:00' }, ARRANQUE = ['12:00', '15:00', '18:00'];

const reloj = (min = 0) => new Date(Date.now() - 6 * 36e5 + min * 6e4).toISOString().slice(0, 16);
const suma = (dia, n) => new Date(Date.parse(dia + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const cabe = (p, red) => red !== 'youtube' || p.formato === 'reel';

/* Reparte lo pendiente en los días que siguen. */
function planea(piezas, anotado, redes, { desde, dias = 14, ahora = reloj(20) } = {}) {
  const hecho = new Set(anotado.flatMap(a => a.redes.map(r => a.id + ' ' + r))), ocupado = new Set(anotado.filter(a => a.redes.some(r => redes.includes(r))).map(a => a.fecha.slice(0, 10)));
  const ultimo = [...ocupado].sort().pop(), manana = suma(ahora.slice(0, 10), 1);
  let dia = desde || (ultimo && ultimo >= manana ? suma(ultimo, 1) : manana);
  const fin = suma(dia, dias - 1), nuevo = !ocupado.size, plan = [];
  let cola = piezas.map(p => ({ p, redes: redes.filter(r => cabe(p, r) && !hecho.has(p.id + ' ' + r)) })).filter(x => x.redes.length);
  for (let primero = true; cola.length && dia <= fin; dia = suma(dia, 1), primero = false) {
    cola = cola.filter(x => !x.p.hasta || x.p.hasta >= dia);
    for (const hora of primero && nuevo ? ARRANQUE : [null]) {
      if (!cola.length) break;
      // si una con fecha límite ya no alcanzaría en su turno, pasa adelante
      const urge = cola.findIndex((x, i) => x.p.hasta && suma(dia, i) > x.p.hasta), n = urge > 0 ? urge : 0, fecha = `${dia}T${hora || HORA[cola[n].p.formato]}`;
      if (fecha <= ahora) continue;
      const [x] = cola.splice(n, 1); plan.push({ pieza: x.p, redes: x.redes, fecha });
    }
  }
  return { plan, quedan: cola.length };
}

/* Los datos que pide Metricool (createScheduledPost) para una publicación. */
function paraMetricool({ pieza: p, redes, fecha }) {
  const video = p.formato === 'reel', tipo = video ? 'REEL' : 'POST';
  const info = { autoPublish: true, draft: false, text: p.texto, media: p.medios, mediaAltText: p.medios.map((_, i) => p.titulo + (p.medios.length > 1 ? ` (${i + 1} de ${p.medios.length})` : '')),
    providers: redes.map(network => ({ network })), publicationDate: { dateTime: fecha + ':00', timezone: ZONA } };
  if (p.portada) info.videoCoverMilliseconds = p.portada;
  if (redes.includes('instagram')) info.instagramData = { type: tipo, showReelOnFeed: true, isAiGenerated: p.ia };
  if (redes.includes('facebook')) info.facebookData = { type: tipo, ...(video ? { title: p.titulo } : {}) };
  if (redes.includes('tiktok')) info.tiktokData = { privacyOption: 'PUBLIC_TO_EVERYONE', commercialContentOwnBrand: true, title: p.titulo, isAigc: p.ia, photoCoverIndex: 0 };
  if (redes.includes('youtube')) info.youtubeData = { title: `${p.titulo} | Kbal`, type: 'short', privacy: 'public', madeForKids: false, isAiGeneratedContent: p.ia, category: 'HOWTO_STYLE', tags: ['Kbal', 'El Salvador', 'envío gratis', 'tienda en línea'] };
  return { pieza: p.id, redes, date: `${fecha}:00${DESFASE}`, info };
}

const lee = () => (fs.existsSync(ARCHIVO) ? JSON.parse(fs.readFileSync(ARCHIVO, 'utf8')) : []);
function anota(id, redes, fecha) {
  if (!publicaciones().some(p => p.id === id)) throw new Error(`No existe la publicación «${id}»`);
  if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(fecha || '')) throw new Error('La fecha va así: 2027-01-02T18:00');
  const L = lee(), ya = redes.filter(r => L.some(a => a.id === id && a.redes.includes(r))); if (ya.length) throw new Error(`«${id}» ya estaba anotada en ${ya.join(' y ')}`);
  L.push({ id, redes, fecha }); L.sort((a, b) => a.fecha.localeCompare(b.fecha));
  fs.writeFileSync(ARCHIVO, '[\n' + L.map(a => '  ' + JSON.stringify(a)).join(',\n') + '\n]\n');
}

module.exports = { planea, paraMetricool, suma, REDES };

if (require.main === module) try {
  const arg = process.argv.slice(2), opcion = n => { const i = arg.indexOf(n); return i < 0 ? undefined : arg.splice(i, 2)[1]; };
  const desde = opcion('--desde'), dias = +(opcion('--dias') || 14), json = arg.includes('--json'), revisa = L => { const mal = L.filter(r => !REDES.includes(r)); if (!L.length || mal.length) throw new Error(`Las redes son: ${REDES.join(', ')}`); return L; };
  if (arg[0] === 'anotar') { anota(arg[1], revisa((arg[2] || '').split(',')), arg[3]); console.log('Anotada', arg[1]); }
  else {
    const redes = revisa(arg.filter(a => !a.startsWith('--'))), { plan, quedan } = planea(publicaciones(), lee(), redes, { desde, dias });
    if (json) console.log(JSON.stringify(plan.map(paraMetricool), null, 1));
    else { for (const x of plan) console.log(x.fecha.replace('T', ' '), x.pieza.id.padEnd(20), x.redes.join(', ')); console.log(plan.length ? `${plan.length} por programar${quedan ? `, y ${quedan} más después` : ''}.` : 'No queda nada por programar en esas redes: hay que crear más.'); }
  }
} catch (e) { console.error('ERROR:', e.message); process.exit(1); }
