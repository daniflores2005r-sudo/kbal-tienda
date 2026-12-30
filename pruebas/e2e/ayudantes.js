'use strict';
/*
 * Ayudantes de las pruebas de punta a punta (navegador real) de la tienda Kbal.
 *
 *   node --test pruebas/e2e/*.test.js
 *
 * Cada archivo de pruebas arranca su propio servidor local y un navegador; cada prueba usa un contexto
 * nuevo (como un celular recién estrenado). Ninguna prueba sale a internet: los servicios que reciben los
 * pedidos se simulan aquí y cualquier otra petición externa se corta y hace fallar la prueba.
 *
 * Para depurar: KBAL_CAPTURAS=/una/carpeta guarda una captura de pantalla de cada prueba que falle.
 */
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const { test, before, after } = require('node:test');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');
const { iniciarServidor } = require('../servidor.js');

const RAIZ = process.env.KBAL_RAIZ ? path.resolve(process.env.KBAL_RAIZ) : path.join(__dirname, '..', '..');
const REPOSITORIO = path.join(__dirname, '..', '..');
const N = require('../../recursos/nucleo.js');

// ------------------------------------------------------------------------------------------------
//  Datos reales de la tienda (los que edita el dueño)
// ------------------------------------------------------------------------------------------------
function leerDatos(archivo) {
  const ventana = {};
  vm.runInNewContext(fs.readFileSync(path.join(REPOSITORIO, archivo), 'utf8'), { window: ventana });
  return JSON.parse(JSON.stringify(ventana));
}
const CONFIG_REAL = leerDatos('configuracion.js').KBAL_CONFIG;
const DEPARTAMENTOS = leerDatos('recursos/departamentos.js').KBAL_DEPARTAMENTOS;
const datosProductos = leerDatos('productos.js');
const REAL = N.prepararCatalogo(datosProductos.KBAL_PRODUCTOS, datosProductos.KBAL_CATEGORIAS);
// Las categorías que ve el cliente: las que tienen algún producto
const VISIBLES = REAL.categorias.filter((c) => REAL.productos.some((p) => p.categoria === c.id));

// ------------------------------------------------------------------------------------------------
//  Catálogo fijo de prueba: así las pruebas del carrito y del pedido no dependen de lo que venda el dueño
// ------------------------------------------------------------------------------------------------
const SVG = 'data:image/svg+xml,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><circle cx="200" cy="200" r="150" fill="#246"/></svg>');
const CATEGORIAS = [
  { id: 'tecnologia', nombre: 'Tecnología' },
  { id: 'hogar', nombre: 'Decoración para el hogar' },
  { id: 'ecologicos', nombre: 'Productos ecológicos' },
  { id: 'cuidado-personal', nombre: 'Cuidado personal' },
  { id: 'ropa-accesorios', nombre: 'Ropa y accesorios' },
  { id: 'oficina', nombre: 'Artículos de oficina' },
  { id: 'deportes-gym', nombre: 'Deportes y gym' }
];
const PRODUCTOS = [
  { id: 'gorra-agotada', nombre: 'Gorra de colección', categoria: 'ropa-accesorios', precio: 8.99, disponible: false,
    destacado: true, descripcion: 'Una gorra que ya se terminó.', imagen: SVG },
  { id: 'cargador', nombre: 'Cargador rápido', categoria: 'tecnologia', precio: 12.99,
    descripcion: 'Cargador de pared compacto.', imagen: SVG },
  { id: 'audifonos', nombre: 'Audífonos inalámbricos', categoria: 'tecnologia', precio: 24.99, precioAnterior: 29.99,
    descripcion: 'Escucha tu música sin cables.', detalles: ['Batería de 20 horas', 'Incluye cable de carga'],
    etiqueta: 'Más vendido', opciones: [{ nombre: 'Color', valores: ['Negro', 'Blanco'] }], destacado: true, imagen: SVG },
  { id: 'lampara', nombre: 'Lámpara de mesa', categoria: 'hogar', precio: 21.99, destacado: true,
    descripcion: 'Luz cálida y regulable.', etiqueta: 'Nuevo', imagen: SVG },
  { id: 'cepillos', nombre: 'Cepillos de bambú', categoria: 'ecologicos', precio: 7.99,
    descripcion: 'Paquete de cuatro cepillos.', imagen: SVG },
  { id: 'crema', nombre: 'Crema de argán', categoria: 'cuidado-personal', precio: 13.5,
    descripcion: 'Hidrata la piel.', imagen: SVG },
  { id: 'camiseta', nombre: 'Camiseta básica de algodón', categoria: 'ropa-accesorios', precio: 9.99,
    descripcion: 'Suave y fresca para todos los días.', detalles: ['100 % algodón'], imagen: SVG,
    opciones: [{ nombre: 'Talla', valores: ['S', 'M', 'L', 'XL'] }, { nombre: 'Color', valores: ['Blanco', 'Negro', 'Gris'] }] },
  { id: 'agenda', nombre: 'Agenda planificadora', categoria: 'oficina', precio: 11.99,
    descripcion: 'Organiza tu semana.', imagen: SVG },
  { id: 'mouse', nombre: 'Mouse ergonómico', categoria: 'oficina', precio: 12.99,
    descripcion: 'Silencioso y cómodo.', imagen: SVG },
  { id: 'mat', nombre: 'Mat de yoga', categoria: 'deportes-gym', precio: 1017.99,
    descripcion: 'Antideslizante.', imagen: SVG }
];
const PRUEBA = N.prepararCatalogo(PRODUCTOS, CATEGORIAS);

/** Producto normalizado del catálogo de prueba. */
function producto(id) {
  const encontrado = PRUEBA.productos.find((p) => p.id === id);
  assert.ok(encontrado, 'no existe el producto de prueba ' + id);
  return encontrado;
}

/** Un catálogo de n productos con nombres distintos: la mitad en «hogar» y los demás en «oficina» y «tecnologia». */
const catalogoDe = (n) => Array.from({ length: n }, (_, i) => ({
  id: 'articulo-' + (i + 1),
  nombre: ['Vela', 'Taza', 'Lámpara', 'Cuadro'][i % 4] + ' número ' + (i + 1),
  categoria: ['hogar', 'hogar', 'oficina', 'tecnologia'][i % 4],
  precio: 5 + (i * 7) % 50,
  imagen: SVG
}));
const TANDA = 48; // fichas que la tienda pinta de una vez

// ------------------------------------------------------------------------------------------------
//  Configuraciones
// ------------------------------------------------------------------------------------------------
const CORREO_TIENDA = 'pedidos@tienda-kbal.com';
const URL_PROPIA = 'https://pedidos.servidor-propio.com/recibir?tienda=kbal';
const SIN_PEDIDOS = { proveedor: 'web3forms', web3formsClave: '', correo: '', urlPersonalizada: '' };
const WEB3FORMS = Object.assign({}, SIN_PEDIDOS, { web3formsClave: '4c1f2a6e-1b2c-4d5e-8f90-a1b2c3d4e5f6' });
const FORMSUBMIT = Object.assign({}, SIN_PEDIDOS, { proveedor: 'formsubmit', correo: CORREO_TIENDA });
const PERSONALIZADO = Object.assign({}, SIN_PEDIDOS, { proveedor: 'personalizado', urlPersonalizada: URL_PROPIA });

function configuracion(cambios) {
  return Object.assign({
    nombreTienda: 'Kbal',
    lema: 'Todo lo que buscas, directo a tu puerta',
    pedidos: SIN_PEDIDOS,
    prefijoPedido: 'KB',
    maximoPorProducto: 20,
    contacto: { whatsapp: '', instagram: '', facebook: '', tiktok: '' }
  }, cambios || {});
}

// Cliente de ejemplo y cómo debe llegar al dueño después de normalizarse.
const SAN_SALVADOR = DEPARTAMENTOS.find((d) => d.nombre === 'San Salvador') || DEPARTAMENTOS[0];
const CLIENTE = {
  nombre: 'Ana María',
  apellido: 'Pérez Núñez',
  correo: 'Ana.Perez@Correo.com',
  telefono: '71234567',
  departamento: SAN_SALVADOR.nombre,
  ciudad: SAN_SALVADOR.ciudades[SAN_SALVADOR.ciudades.length - 1],
  direccion: 'Col. Escalón, pasaje "Los Pinos" #5 & 7',
  referencia: 'Frente a la farmacia, portón negro',
  indicaciones: 'Llamar al llegar; entregar después de las 2 p. m.'
};
const CLIENTE_NORMALIZADO = Object.assign({}, CLIENTE, { correo: 'ana.perez@correo.com', telefono: '+503 7123-4567' });
const CAMPOS = ['nombre', 'apellido', 'correo', 'telefono', 'departamento', 'ciudad', 'direccion', 'referencia', 'indicaciones'];
const OBLIGATORIOS = CAMPOS.slice(0, 8);

// Carrito de ejemplo ya guardado en el dispositivo (2 camisetas M negras + 1 mouse).
const CARRITO = [
  { id: 'camiseta', opciones: { Talla: 'M', Color: 'Negro' }, cantidad: 2 },
  { id: 'mouse', opciones: {}, cantidad: 1 }
];

// ------------------------------------------------------------------------------------------------
//  Respuestas de los servicios de pedidos
// ------------------------------------------------------------------------------------------------
const EXITO = { estado: 200, cuerpo: { success: true, message: 'Email sent successfully!' } };
const EXITO_FORMSUBMIT = { estado: 200, cuerpo: { success: 'true', message: 'The form was submitted successfully.' } };
const ACTIVACION = { estado: 200, cuerpo: { success: 'false', message: 'This form needs Activation. We\'ve sent you an email.' } };
const ERROR_500 = { estado: 500, cuerpo: { message: 'Internal error' } };
const NO_JSON = { estado: 200, cuerpo: '<html><body>Mantenimiento</body></html>' };
const ABORTAR = 'abortar';     // la conexión se corta (y también la del segundo intento)
const SIN_CONSULTA = 'sin-consulta'; // algo bloquea la consulta previa: el JSON no sale; el segundo intento toma la siguiente respuesta
const RETENER = 'retener';     // no responde hasta llamar a servicio.liberar(respuesta)

const SITIO_FORMSUBMIT = 'https://formsubmit.co/';
const SERVICIOS = [/^https:\/\/formsubmit\.co\//, /^https:\/\/api\.web3forms\.com\//, /^https:\/\/pedidos\.servidor-propio\.com\//];
const esServicio = (url) => SERVICIOS.some((r) => r.test(url));
// Lo que un formulario común puede mandar a otra página sin que el navegador haga antes una consulta (CORS)
const COMO_FORMULARIO = /^(application\/x-www-form-urlencoded|multipart\/form-data|text\/plain)(;|$)/i;

/** Los campos de un formulario con archivos adjuntos (multipart). Web3Forms lee mal los nombres con tildes; aquí también. */
async function leerFormulario(peticion, tipo) {
  const datos = await new Response(peticion.postDataBuffer(), { headers: { 'Content-Type': tipo } }).formData();
  return Object.fromEntries(Array.from(datos, ([nombre, valor]) => [Buffer.from(nombre, 'utf8').toString('latin1'), valor]));
}

class Servicio {
  constructor(respuestas) {
    this.peticiones = [];
    this.segundos = []; // segundos intentos: el mismo pedido, como formulario, cuando el primero se quedó sin respuesta
    this.inesperadas = [];
    this.esperando = [];
    this.responder.apply(this, respuestas === undefined ? [] : [].concat(respuestas));
  }

  /** Respuestas que dará, en orden; la última se repite. Sin respuestas = no debe llegar ninguna petición. */
  responder() {
    this.cola = Array.from(arguments);
  }

  async atender(ruta) {
    const peticion = ruta.request();
    if (peticion.method() === 'OPTIONS') {
      await ruta.fulfill({ status: 204, headers: CORS });
      return;
    }
    const tipo = peticion.headers()['content-type'] || '';
    if (peticion.url().startsWith(SITIO_FORMSUBMIT) && !COMO_FORMULARIO.test(tipo)) { // rechaza la consulta previa: el pedido no sale
      this.inesperadas.push('FormSubmit con consulta previa (' + tipo + ')');
      await ruta.abort();
      return;
    }
    if (/^multipart\/form-data/i.test(tipo)) {
      await this.atenderSegundo(ruta, await leerFormulario(peticion, tipo));
      return;
    }
    const texto = peticion.postData() || '';
    let cuerpo = null;
    if (/^application\/x-www-form-urlencoded/i.test(tipo)) {
      cuerpo = {}; // los espacios fijos de los nombres se ven igual que los normales
      new URLSearchParams(texto).forEach((valor, nombre) => { cuerpo[nombre.replace(/\u00a0/g, ' ')] = valor; });
    } else {
      try { cuerpo = JSON.parse(texto); } catch (error) { /* no era JSON */ }
    }
    const anotada = {
      url: peticion.url(), metodo: peticion.method(), cabeceras: peticion.headers(), texto: texto, cuerpo: cuerpo
    };
    this.peticiones.push(anotada);
    if (!this.cola.length) {
      this.inesperadas.push(peticion.method() + ' ' + peticion.url());
      await ruta.abort();
      return;
    }
    anotada.respuesta = await this.siguiente();
    await this.contestar(ruta, anotada.respuesta);
  }

  /** Un segundo intento solo puede ser el mismo pedido de un primero que se quedó sin respuesta, y uno por cada uno. */
  async atenderSegundo(ruta, cuerpo) {
    const peticion = ruta.request();
    const primero = this.peticiones.find((p) => (p.respuesta === ABORTAR || p.respuesta === SIN_CONSULTA) && !p.segundo &&
      p.url === peticion.url() && p.cuerpo.Pedido === cuerpo.Pedido);
    this.segundos.push({ url: peticion.url(), metodo: peticion.method(), cabeceras: peticion.headers(), cuerpo: cuerpo });
    if (!primero) {
      this.inesperadas.push('segundo intento de un pedido que no se quedó sin respuesta: ' + cuerpo.Pedido);
      await ruta.abort();
      return;
    }
    primero.segundo = true;
    await this.contestar(ruta, primero.respuesta === ABORTAR ? ABORTAR : await this.siguiente());
  }

  async siguiente() {
    const respuesta = this.cola.length > 1 ? this.cola.shift() : this.cola[0];
    return respuesta === RETENER ? new Promise((listo) => this.esperando.push(listo)) : respuesta;
  }

  async contestar(ruta, respuesta) {
    if (respuesta === ABORTAR || respuesta === SIN_CONSULTA) {
      await ruta.abort('connectionreset');
      return;
    }
    const esTexto = typeof respuesta.cuerpo === 'string';
    await ruta.fulfill({
      status: respuesta.estado,
      headers: Object.assign({ 'Content-Type': esTexto ? 'text/html; charset=utf-8' : 'application/json' }, CORS),
      body: esTexto ? respuesta.cuerpo : JSON.stringify(respuesta.cuerpo)
    });
  }

  liberar(respuesta) {
    assert.ok(this.esperando.length, 'no hay ninguna petición retenida');
    this.esperando.shift()(respuesta);
  }

  /** Espera a que hayan llegado n peticiones y devuelve la última. */
  async llegaron(n) {
    await hasta(() => assert.equal(this.peticiones.length, n, 'peticiones recibidas por el servicio de pedidos'));
    return this.peticiones[n - 1];
  }
}
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': '*, Content-Type, Accept',
  'Access-Control-Allow-Methods': 'POST, OPTIONS'
};

// ------------------------------------------------------------------------------------------------
//  Esperas y textos
// ------------------------------------------------------------------------------------------------
/** Repite la comprobación hasta que pase (o se acabe el tiempo y muestre su error). */
async function hasta(comprobacion, milisegundos) {
  const fin = Date.now() + (milisegundos || 4000);
  for (;;) {
    try {
      return await comprobacion();
    } catch (error) {
      if (Date.now() >= fin) throw error;
    }
    await new Promise((listo) => setTimeout(listo, 40));
  }
}
const limpio = (texto) => String(texto === null || texto === undefined ? '' : texto).replace(/\s+/g, ' ').trim();
const visible = (localizador) => localizador.waitFor({ state: 'visible' });
const oculto = (localizador) => localizador.waitFor({ state: 'hidden' });
/** Texto que se ve del elemento (o su valor, si es un campo), con los espacios normalizados. Si está oculto, todo su texto. */
const texto = async (localizador) => limpio(await localizador.evaluate((el) => {
  if (el.matches('input, select, textarea')) return el.value;
  if (!el.checkVisibility()) return el.textContent;
  const recorrido = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  let visto = '';
  while (recorrido.nextNode()) {
    if (recorrido.currentNode.parentElement.checkVisibility()) visto += recorrido.currentNode.data;
  }
  return visto;
}));
const textoEs = (localizador, esperado, mensaje) => hasta(async () => assert.equal(await texto(localizador), esperado, mensaje));
async function contiene(localizador, esperado) {
  await hasta(async () => {
    const actual = await texto(localizador);
    const cumple = esperado instanceof RegExp ? esperado.test(actual) : actual.includes(esperado);
    assert.ok(cumple, 'se esperaba ' + (esperado instanceof RegExp ? esperado : '«' + esperado + '»') + ' en «' + actual + '»');
  });
}
/** Comprueba que el foco está en el elemento, dentro de él o en el control del que es etiqueta. */
const tieneFoco = (localizador) => localizador.evaluate((el) => {
  const a = document.activeElement;
  return el === a || (el.contains(a) && a !== document.body) ||
    Array.from(a.labels || []).some((e) => e === el || e.contains(el) || el.contains(e));
});
const enfocado = (localizador, mensaje) => hasta(async () =>
  assert.ok(await tieneFoco(localizador), mensaje || 'el foco debería estar en ' + localizador));

// ------------------------------------------------------------------------------------------------
//  La tienda abierta en una pestaña
// ------------------------------------------------------------------------------------------------
class Tienda {
  constructor(entorno, pagina) {
    this.entorno = entorno;
    this.pagina = pagina;
    this.contexto = entorno.contexto;
    this.servicio = entorno.servicio;
    this.base = entorno.base;
  }

  async abrir(ruta) {
    await this.pagina.goto(this.base + (ruta === undefined ? '#/' : ruta), { waitUntil: 'domcontentloaded' });
  }

  /** Cambia el # como quien pega un enlace en la misma pestaña. */
  async ir(ruta) {
    await this.pagina.evaluate((r) => { location.hash = r; }, ruta);
  }

  async otraPestana(ruta) {
    const otra = new Tienda(this.entorno, await this.contexto.newPage());
    await otra.abrir(ruta);
    return otra;
  }

  /** Elemento por su atributo data-prueba. */
  el(nombre, dentro) {
    return (dentro || this.pagina).locator('[data-prueba="' + nombre + '"]');
  }

  /** Campo (input/select) marcado con data-prueba, o contenido en el elemento marcado. */
  control(nombre) {
    return this.pagina.locator(':is(input, select)[data-prueba="' + nombre + '"], [data-prueba="' + nombre + '"] :is(input, select)');
  }

  campo(id) { return this.pagina.locator('#' + id); }
  ficha(id) { return this.el('ficha-' + id); }
  enFicha(id, nombre) { return this.el(nombre, this.ficha(id)); }
  get fichas() { return this.pagina.locator('[data-prueba="cuadricula"] [data-prueba^="ficha-"]'); }
  get ventana() { return this.el('ventana-producto'); }
  enVentana(nombre) { return this.el(nombre, this.ventana); }
  get panel() { return this.el('panel-carrito'); }
  enPanel(nombre) { return this.el(nombre, this.panel); }
  get lineas() { return this.enPanel('carrito-linea'); }
  linea(clave) { return this.panel.locator('[data-prueba="carrito-linea"][data-clave="' + clave + '"]'); }
  aviso(contenido) { return this.el('aviso').filter({ hasText: contenido }); }

  async idsVisibles() {
    return this.fichas.evaluateAll((fichas) => fichas
      .filter((f) => f.getClientRects().length > 0).map((f) => f.getAttribute('data-prueba').replace('ficha-', '')));
  }

  /** Va hasta el final de la lista, y toca «Ver más productos» si hace falta, hasta que haya n fichas pintadas. */
  async deslizarHasta(n) {
    for (let hay = await this.fichas.count(); hay < n;) {
      if (await this.el('ver-mas').isVisible()) await this.el('ver-mas').click();
      else await this.pagina.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
      hay = await hasta(async () => {
        const ahora = await this.fichas.count();
        assert.ok(ahora > hay, 'no llegan más fichas: hay ' + hay + ' de ' + n);
        return ahora;
      });
    }
  }

  /**
   * La cuadrícula muestra esos productos y ninguno más, en ese orden. Las listas largas se pintan por tandas: al
   * principio están los primeros y, al deslizar, tienen que llegar todos. Después la página vuelve a donde estaba.
   */
  async muestraProductos(esperados, mensaje) {
    const ids = esperados.map((p) => p.id);
    await hasta(async () => {
      const vistos = await this.idsVisibles();
      assert.deepEqual(vistos, ids.slice(0, Math.max(vistos.length, TANDA)), mensaje);
    });
    if (ids.length <= TANDA) return;
    const altura = await this.pagina.evaluate(() => window.scrollY);
    await hasta(async () => {
      await this.deslizarHasta(ids.length);
      assert.deepEqual(await this.idsVisibles(), ids, mensaje);
    });
    await this.pagina.evaluate((y) => window.scrollTo(0, y), altura);
  }

  hash() { return this.pagina.evaluate(() => location.hash); }

  async rutaEs(ruta) {
    const canonica = (r) => (r === '' || r === '#' ? '#/' : decodeURIComponent(r));
    await hasta(async () => assert.equal(canonica(await this.hash()), canonica(ruta), 'ruta (#) de la página'));
  }

  tituloEs(titulo) { return hasta(async () => assert.equal(await this.pagina.title(), titulo)); }

  /** La categoría marcada como activa es esta y solo esta. */
  async categoriaActiva(id) {
    await hasta(async () => {
      const activas = await this.el('categorias').evaluate((lista) => Array.from(lista.querySelectorAll('[aria-current]'))
        .filter((e) => e.getAttribute('aria-current') !== 'false')
        .map((e) => (e.closest('[data-prueba^="categoria-"]') || e.querySelector('[data-prueba^="categoria-"]') || e).getAttribute('data-prueba')));
      assert.deepEqual(activas, ['categoria-' + (id || 'todos')], 'categoría activa (aria-current)');
    });
  }

  /** Escribe en el buscador como lo haría una persona. */
  async buscar(termino) {
    await this.control('buscador').fill('');
    await this.control('buscador').pressSequentially(termino);
  }

  ordenar(etiqueta) { return this.control('orden').selectOption({ label: etiqueta }); }

  // --- Carrito ---
  /** El contador del carrito muestra n unidades (0 = vacío, «0» u oculto) y el botón lo dice con palabras. */
  async contadorEs(n) {
    await hasta(async () => {
      const contador = this.el('contador-carrito');
      const valor = (await contador.count()) ? await texto(contador) : '';
      if (n === 0) assert.ok(valor === '' || valor === '0' || !(await contador.isVisible()), 'el contador debería estar en cero y muestra «' + valor + '»');
      else assert.equal(valor, String(n), 'contador del carrito');
    });
    if (n > 0) {
      const etiqueta = limpio(await this.el('boton-carrito').getAttribute('aria-label'));
      assert.match(etiqueta, new RegExp('\\b' + n + '\\b'), 'aria-label del botón del carrito');
    }
  }

  carritoGuardado() {
    return this.pagina.evaluate(() => JSON.parse(localStorage.getItem('kbal.carrito.v1') || '[]'));
  }

  agregar(id) { return this.enFicha(id, 'agregar').click(); }

  async abrirCarrito() {
    await this.el('boton-carrito').click();
    await visible(this.panel);
  }

  // --- Ventana de producto ---
  async abrirProducto(id) {
    await this.enFicha(id, 'enlace-producto').first().click();
    await visible(this.ventana);
  }

  opcion(grupo, valor) { return this.enVentana('opcion-' + grupo + '-' + valor); }

  /** Toca una píldora de talla/color, sea un botón, una etiqueta o un <input type="radio"> estilizado. */
  async elegir(grupo, valor) {
    const opcion = this.opcion(grupo, valor);
    await opcion.waitFor({ state: 'attached' });
    const esCampo = await opcion.evaluate((el) => el.matches('input') && el.labels.length > 0);
    if (esCampo) {
      const id = await opcion.getAttribute('id');
      const etiqueta = id ? this.ventana.locator('label[for="' + id + '"]') : opcion.locator('xpath=ancestor::label[1]');
      await ((await etiqueta.count()) ? etiqueta.first() : opcion.locator('xpath=ancestor::label[1]')).click();
    } else {
      await opcion.click();
    }
    await hasta(async () => assert.ok(await this.estaElegida(grupo, valor), valor + ' debería quedar elegida'));
  }

  estaElegida(grupo, valor) {
    return this.opcion(grupo, valor).evaluate((el) => {
      const campo = el.matches('input') ? el : (el.control || el.querySelector('input'));
      return campo ? campo.checked : el.getAttribute('aria-checked') === 'true';
    });
  }

  // --- Pago ---
  async llenarFormulario(cambios) {
    const datos = Object.assign({}, CLIENTE, cambios || {});
    for (const id of CAMPOS) {
      if (id === 'departamento' || id === 'ciudad') {
        if (datos[id]) await this.campo(id).selectOption({ label: datos[id] });
      } else {
        await this.campo(id).fill(datos[id]);
      }
    }
  }

  confirmar() { return this.el('confirmar-pedido').click(); }

  /** Con un carrito ya guardado: abre el formulario, lo llena y confirma. */
  async pedir(cambios) {
    await this.abrir('#/pagar');
    await this.llenarFormulario(cambios);
    await this.confirmar();
  }

  async muestraGracias() {
    await this.rutaEs('#/gracias');
    await visible(this.el('vista-gracias'));
  }

  // --- Teclado ---
  /** Pulsa Tab hasta que el foco llegue al elemento. Devuelve los id por los que pasó. */
  async tabHasta(localizador, maximo) {
    const recorrido = [];
    for (let i = 0; i < (maximo || 150); i++) {
      await this.pagina.keyboard.press('Tab');
      recorrido.push(await this.pagina.evaluate(() => document.activeElement.id));
      if (await tieneFoco(localizador)) return recorrido;
    }
    throw new Error('no se pudo llegar con la tecla Tab a ' + localizador);
  }
}

// ------------------------------------------------------------------------------------------------
//  Servidor y navegador (uno por archivo) y definición de pruebas
// ------------------------------------------------------------------------------------------------
let servidor = null;
let navegador = null;
before(async () => {
  servidor = await iniciarServidor({ raiz: RAIZ });
  // Sin salida a internet: si la página se cierra con un pedido en camino, el navegador lo saca del simulador
  // para enviarlo de verdad (keepalive). Este proxy no existe, así que no llega a ninguna parte
  navegador = await chromium.launch({ proxy: { server: 'http://127.0.0.1:9', bypass: '127.0.0.1' } });
});
after(async () => {
  if (navegador) await navegador.close();
  if (servidor) await servidor.cerrar();
});

const MOVIL = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 };
const ESCRITORIO = { viewport: { width: 1440, height: 900 } };
const ILUSTRACION = /\/imagenes\/productos\/[^/?#]+\.svg/;

function comoScript(datos) {
  return Object.keys(datos).map((clave) => 'window.' + clave + ' = ' + JSON.stringify(datos[clave]) + ';').join('\n');
}

/**
 * Define una prueba con un contexto nuevo del navegador.
 * opciones:
 *   config      objeto KBAL_CONFIG · texto = contenido de configuracion.js · 'real' = el archivo de la tienda
 *   catalogo    arreglo de productos · { productos, categorias } · texto = contenido de productos.js · 'real'
 *   carrito     carrito ya guardado en el dispositivo (o texto tal cual)
 *   pantalla    MOVIL (por defecto) · ESCRITORIO · { width, height }
 *   respuestas  lo que contestará el servicio de pedidos (sin esto, no debe llegarle nada)
 *   reloj       true = reloj simulado de Playwright
 *   tolerar     expresiones regulares de errores de consola/página que la prueba provoca a propósito
 *   archivo     true = abrir con file:// en lugar del servidor
 *   contexto    otras opciones de browser.newContext
 */
function prueba(nombre, opciones, cuerpo) {
  if (typeof opciones === 'function') { cuerpo = opciones; opciones = {}; }
  const o = opciones;
  test(nombre, { timeout: 45000 }, async () => {
    const problemas = [];
    const tolerar = o.tolerar || [];
    const base = o.archivo ? pathToFileURL(path.join(RAIZ, 'index.html')).href : servidor.url;
    const pantalla = o.pantalla ? (o.pantalla.width ? { viewport: o.pantalla } : o.pantalla) : MOVIL;
    const guardado = o.carrito === undefined ? [] : [{
      origin: new URL(servidor.url).origin,
      localStorage: [{ name: 'kbal.carrito.v1', value: typeof o.carrito === 'string' ? o.carrito : JSON.stringify(o.carrito) }]
    }];
    const contexto = await navegador.newContext(Object.assign(
      { locale: 'es-SV', timezoneId: 'America/El_Salvador', storageState: { cookies: [], origins: guardado } },
      pantalla, o.contexto));
    contexto.setDefaultTimeout(8000);
    if (o.reloj) await contexto.clock.install();

    const consola = [];
    contexto.on('console', (m) => {
      const donde = m.location().url || '';
      consola.push({ tipo: m.type(), texto: m.text() });
      if (m.type() !== 'error') return;
      if (/^Failed to load resource/.test(m.text()) && (ILUSTRACION.test(donde) || esServicio(donde))) return;
      if (tolerar.some((r) => r.test(m.text()) || r.test(donde))) return;
      problemas.push('error en la consola: ' + m.text() + (donde ? ' (' + donde + ')' : ''));
    });
    contexto.on('weberror', (e) => {
      const error = e.error();
      if (!tolerar.some((r) => r.test(String(error)))) problemas.push('error de JavaScript: ' + ((error && error.stack) || error));
    });

    // Todo lo que no salga de la carpeta de la tienda se corta y se anota (la última regla registrada va primero).
    const servicio = new Servicio(o.respuestas);
    await contexto.route((url) => /^https?:$/.test(url.protocol) && !url.href.startsWith(servidor.url), async (ruta) => {
      const url = ruta.request().url();
      if (esServicio(url)) return servicio.atender(ruta).catch(() => {});
      problemas.push('petición fuera de la tienda: ' + url);
      return ruta.abort();
    });
    const esArchivo = (nombre) => (url) => url.pathname.endsWith('/' + nombre); // con o sin «?revisar=…»
    const javascript = (contenido) => (ruta) => ruta.fulfill({ contentType: 'text/javascript; charset=utf-8', body: contenido });
    if (o.config !== 'real') {
      await contexto.route(esArchivo('configuracion.js'), javascript(
        typeof o.config === 'string' ? o.config : comoScript({ KBAL_CONFIG: configuracion(o.config) })));
    }
    if (o.catalogo !== 'real') {
      const c = o.catalogo === undefined ? PRODUCTOS : o.catalogo;
      await contexto.route(esArchivo('productos.js'), javascript(typeof c === 'string' ? c : comoScript({
        KBAL_CATEGORIAS: (c.categorias || CATEGORIAS), KBAL_PRODUCTOS: Array.isArray(c) ? c : c.productos
      })));
    }

    const pagina = await contexto.newPage();
    const tienda = new Tienda({ contexto: contexto, servicio: servicio, base: base }, pagina);
    tienda.consola = consola;
    let fallo = null;
    try {
      await cuerpo(tienda);
    } catch (error) {
      fallo = error;
      if (process.env.KBAL_CAPTURAS) {
        const destino = path.join(process.env.KBAL_CAPTURAS, nombre.replace(/[^\p{L}\p{N}]+/gu, '-').slice(0, 100) + '.png');
        await pagina.screenshot({ path: destino }).catch(() => {});
      }
    }
    servicio.inesperadas.forEach((p) => problemas.push('pedido enviado cuando no debía: ' + p));
    await contexto.unrouteAll({ behavior: 'ignoreErrors' }).catch(() => {});
    await contexto.close();
    if (fallo) {
      if (problemas.length && fallo instanceof Error) {
        const detalle = '\nAdemás:\n- ' + problemas.join('\n- ');
        try { fallo.message += detalle; } catch (error) { /* mensaje de solo lectura */ }
      }
      throw fallo;
    }
    assert.deepEqual(problemas, [], 'la página no debe tener errores ni peticiones inesperadas');
  });
}

// ------------------------------------------------------------------------------ Toques seguidos en el celular
const QUIETO = { reducedMotion: 'reduce' }; // las ventanas aparecen de golpe, así se sabe qué hay bajo el dedo
// En iPhone cada toque es un clic suelto (detail = 1); en Android el segundo llega marcado como doble (detail = 2)
const CELULARES = {
  Android: async () => {},
  iPhone: (t) => t.pagina.addInitScript(() => {
    const detalle = Object.getOwnPropertyDescriptor(UIEvent.prototype, 'detail').get;
    Object.defineProperty(UIEvent.prototype, 'detail', { get() { return Math.min(detalle.call(this), 1); } });
  })
};
const centro = async (localizador) => {
  const c = await localizador.boundingBox();
  return [c.x + c.width / 2, c.y + c.height / 2];
};
/** Toca dos veces el mismo punto, la segunda cuando ya cambió la pantalla, y devuelve qué botón o enlace había entonces bajo el dedo. */
async function dobleToque(t, [x, y], cambia) {
  await t.pagina.touchscreen.tap(x, y);
  await cambia();
  const debajo = await t.pagina.evaluate(([x, y]) => {
    const control = document.elementFromPoint(x, y).closest('a, button, label');
    return control ? control.getAttribute('data-prueba') || control.textContent.trim() : '';
  }, [x, y]);
  await t.pagina.touchscreen.tap(x, y);
  return debajo;
}

module.exports = {
  N, assert, prueba, hasta, limpio, visible, oculto, texto, textoEs, contiene, tieneFoco, enfocado,
  RAIZ, CONFIG_REAL, DEPARTAMENTOS, REAL, VISIBLES, PRUEBA, PRODUCTOS, CATEGORIAS, SVG, producto, catalogoDe, TANDA,
  configuracion, comoScript, CORREO_TIENDA, URL_PROPIA, SIN_PEDIDOS, WEB3FORMS, FORMSUBMIT, PERSONALIZADO,
  CLIENTE, CLIENTE_NORMALIZADO, CAMPOS, OBLIGATORIOS, CARRITO,
  EXITO, EXITO_FORMSUBMIT, ACTIVACION, ERROR_500, NO_JSON, ABORTAR, SIN_CONSULTA, RETENER, MOVIL, ESCRITORIO,
  QUIETO, CELULARES, centro, dobleToque
};
