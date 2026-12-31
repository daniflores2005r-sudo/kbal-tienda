'use strict';
/* La tienda aguanta errores del dueño (y le dice qué corregir), enlaces raros, navegadores viejos y dispositivos sin almacenamiento. */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { setTimeout: esperar } = require('node:timers/promises');
const {
  N, assert, prueba, hasta, limpio, visible, oculto, textoEs, contiene, enfocado,
  RAIZ, CONFIG_REAL, REAL, VISIBLES, PRUEBA, PRODUCTOS, CATEGORIAS, SVG, CARRITO, CORREO_TIENDA, SIN_PEDIDOS, WEB3FORMS, FORMSUBMIT, PERSONALIZADO, CLIENTE,
  EXITO, ESCRITORIO, producto, catalogoDe
} = require('./ayudantes.js');

const TODOS = N.filtrarProductos(PRUEBA.productos, {});

prueba('la tienda publicada carga sin errores ni peticiones externas con los archivos reales', { config: 'real', catalogo: 'real' }, async (t) => {
  const pedidas = [];
  t.pagina.on('request', (p) => pedidas.push(p.url()));
  const respuesta = await t.pagina.goto(t.base);
  assert.equal(respuesta.status(), 200);
  await t.muestraProductos(N.filtrarProductos(REAL.productos, {}));
  pedidas.filter((u) => !u.startsWith('data:')).forEach((u) => assert.ok(u.startsWith(t.base), 'ruta fuera de la carpeta: ' + u));
  const demo = !N.pedidosConfigurados(CONFIG_REAL.pedidos);
  assert.equal(await t.el('franja-demo').isVisible(), demo, 'la franja de demostración corresponde a configuracion.js');
  assert.deepEqual(t.consola.filter((m) => m.texto.startsWith('[Kbal]')), []);
});

prueba('la página lleva los datos para compartir, la política de seguridad y los scripts en orden', async (t) => {
  await t.abrir();
  const cabeza = await t.pagina.evaluate(() => {
    const meta = (s) => { const m = document.querySelector(s); return m && m.getAttribute('content'); };
    return {
      idioma: document.documentElement.lang,
      viewport: meta('meta[name="viewport"]'),
      descripcion: meta('meta[name="description"]'),
      csp: meta('meta[http-equiv="Content-Security-Policy"]'),
      og: ['title', 'description', 'image', 'type', 'locale', 'site_name'].map((p) => meta('meta[property="og:' + p + '"]')),
      direccion: meta('meta[property="og:url"]'),
      tarjeta: meta('meta[name="twitter:card"]'),
      color: meta('meta[name="theme-color"]'),
      iconos: Array.from(document.querySelectorAll('link[rel~="icon"], link[rel="apple-touch-icon"]')).map((l) => l.getAttribute('href')),
      scripts: Array.from(document.scripts).map((s) => [s.getAttribute('src'), s.defer, s.type]),
      noscript: document.querySelectorAll('noscript').length,
      absolutas: Array.from(document.querySelectorAll('[src], link[href]:not([rel="canonical"])')).map((e) => e.getAttribute('src') || e.getAttribute('href'))
        .filter((r) => r && (r.startsWith('/') || /^https?:/.test(r)))
    };
  });
  assert.equal(cabeza.idioma, 'es-SV');
  assert.match(cabeza.viewport, /width=device-width/);
  assert.doesNotMatch(cabeza.viewport, /user-scalable\s*=\s*no|maximum-scale/);
  assert.ok(cabeza.descripcion && cabeza.og.every(Boolean), 'descripción y Open Graph: ' + JSON.stringify(cabeza.og));
  // Sirven en cualquier alojamiento: sin og:url, y la imagen desde el repositorio
  assert.equal(cabeza.direccion, null, 'no lleva og:url');
  const compartir = 'https://raw.githubusercontent.com/daniflores2005r-sudo/kbal-tienda/HEAD/';
  assert.equal(cabeza.og[2], compartir + 'imagenes/marca/compartir.jpg');
  assert.ok(fs.existsSync(path.join(RAIZ, cabeza.og[2].replace(compartir, ''))), 'la imagen para compartir existe');
  assert.equal(cabeza.tarjeta, 'summary_large_image');
  assert.ok(cabeza.color);
  assert.ok(cabeza.iconos.length >= 3, 'favicon SVG, PNG y apple-touch-icon');
  for (const regla of ["default-src 'self'", "script-src 'self'", "style-src 'self'", "img-src 'self' data: https:", "font-src 'self'", "connect-src 'self' https:", "form-action 'self'", "base-uri 'self'", "object-src 'none'"]) {
    assert.ok(limpio(cabeza.csp).includes(regla), 'CSP: ' + regla);
  }
  assert.deepEqual(cabeza.scripts.map((s) => s[0]), ['configuracion.js', 'productos.js', 'recursos/departamentos.js', 'recursos/nucleo.js', 'recursos/app.js']);
  assert.ok(cabeza.scripts.every((s) => s[1] && s[2] !== 'module'), 'scripts clásicos con defer');
  assert.ok(cabeza.noscript >= 1);
  assert.deepEqual(cabeza.absolutas, [], 'todas las rutas son relativas');
});

prueba('sin JavaScript se muestra un mensaje', { contexto: { javaScriptEnabled: false } }, async (t) => {
  await t.pagina.goto(t.base);
  const mensaje = t.pagina.locator('noscript').first();
  await hasta(async () => assert.match(await t.pagina.locator('body').innerText(), /JavaScript/i));
  assert.equal(await mensaje.count(), 1);
  await oculto(t.pagina.getByText('Cargando productos'));
});

prueba('una dirección que no existe muestra la página 404 con un enlace a la portada de la tienda', { tolerar: [/no-existe/] }, async (t) => {
  // Cómo la entrega GitHub Pages: en su subcarpeta, a cualquier profundidad, y también con dominio propio.
  await t.contexto.route(/no-existe/, (r) => r.fulfill({ status: 404, contentType: 'text/html; charset=utf-8', path: path.join(RAIZ, '404.html') }));
  for (const [direccion, portada] of [
    ['https://usuario.github.io/kbal-tienda/no-existe.html', 'https://usuario.github.io/kbal-tienda/'],
    ['https://usuario.github.io/kbal-tienda/a/b/no-existe', 'https://usuario.github.io/kbal-tienda/'],
    ['https://www.mi-tienda-kbal.com/no-existe', 'https://www.mi-tienda-kbal.com/']
  ]) {
    await t.pagina.goto(direccion);
    await visible(t.pagina.locator('h1'));
    const destinos = await t.pagina.locator('a[href]').evaluateAll((a) => a.map((e) => e.href.replace(/(index\.html)?(#\/?)?$/, '')));
    assert.ok(destinos.includes(portada), direccion + ' → ' + destinos);
  }
  await textoEs(t.pagina.locator('header'), 'Kbal');
  assert.equal(fs.readFileSync(path.join(RAIZ, '404.html'), 'utf8').match(/Kbal/g).length, 2, 'el dueño cambia el nombre en dos lugares: título y cabecera');
});

// Al abrir el archivo sin servidor, Chromium se queja de la precarga de la fuente aunque después la usa: no afecta a la tienda.
prueba('abierta con doble clic (file://) funciona y permite un pedido de prueba', { archivo: true, tolerar: [/\.woff2/] }, async (t) => {
  await t.abrir();
  await t.muestraProductos(TODOS);
  await visible(t.el('franja-demo'));
  await t.agregar('mouse');
  await t.contadorEs(1);
  await t.abrirCarrito();
  await t.enPanel('carrito-finalizar').click();
  await visible(t.el('vista-pagar'));
  await t.llenarFormulario();
  await t.confirmar();
  await t.muestraGracias();
  await visible(t.el('gracias-demo'));
});

// ------------------------------------------------------------------------------ Un archivo falta o está dañado
/** En lugar del catálogo sale el aviso: qué hacer si estás comprando y, para el dueño, qué archivo corregir. */
async function noCarga(t, paraElDueno) {
  await contiene(t.el('catalogo-error'), 'No pudimos cargar la tienda. Revisa tu conexión a internet y recarga la página.');
  await contiene(t.el('catalogo-error'), paraElDueno);
  assert.equal(await t.fichas.count(), 0, 'no hay productos');
  await oculto(t.pagina.getByText('Cargando productos'));
  await oculto(t.el('franja-demo'));
}
const revisa = (archivo) => 'Si eres el dueño de la tienda, revisa el archivo ' + archivo + '. Casi siempre es una coma o una comilla que falta, o comillas curvas';

[
  ['configuracion.js vacío', { config: '/* vacío */' }, 'configuracion.js'],
  ['configuracion.js con algo que no es una configuración', { config: 'window.KBAL_CONFIG = "hola";' }, 'configuracion.js'],
  ['productos.js sin la lista de categorías', { catalogo: 'window.KBAL_PRODUCTOS = [];' }, 'productos.js'],
  ['productos.js sin la lista de productos', { catalogo: 'window.KBAL_CATEGORIAS = [];' }, 'productos.js']
].forEach(([caso, opciones, archivo]) => {
  prueba(caso + ': la tienda no vende y dice qué archivo revisar', Object.assign({ carrito: CARRITO }, opciones), async (t) => {
    await t.abrir();
    await noCarga(t, revisa(archivo));
    await visible(t.el('boton-carrito'));
    for (const ruta of ['#/pagar', '#/producto/mouse']) {
      await t.ir(ruta);
      await t.pagina.reload();
      await noCarga(t, revisa(archivo));
      await oculto(t.el('vista-pagar'));
    }
    assert.deepEqual(await t.carritoGuardado(), CARRITO, 'el carrito del cliente sigue ahí');
  });
});

// Los archivos reales con un error de escritura metido: el aviso dice en qué línea está (o en la siguiente, «o en la anterior»)
const NOMBRE = /^ *nombre: "(.*)",$/m;
const PRECIO = /^ *precio: (\d+)\.(\d+),$/m;
[
  ['le falta la coma a un precio', 'productos.js', PRECIO, '    precio: $1.$2'],
  ['le falta la comilla que cierra un nombre', 'productos.js', NOMBRE, '    nombre: "$1,'],
  ['un nombre lleva comillas curvas', 'productos.js', NOMBRE, '    nombre: “$1”,'],
  ['un nombre lleva comillas por dentro', 'productos.js', NOMBRE, '    nombre: "$1 de 15" de alto",'],
  ['un precio lleva coma decimal', 'productos.js', PRECIO, '    precio: $1,$2,'],
  ['un precio lleva signo de dólar', 'productos.js', PRECIO, '    precio: $$$1.$2,'],
  ['le falta la coma entre dos productos', 'productos.js', /^  \},(?=\n\n  \{)/m, '  }'],
  ['el WhatsApp lleva comillas curvas', 'configuracion.js', /^ *whatsapp: ".*",$/m, '    whatsapp: “50371234567”,'],
  ['al WhatsApp le falta la comilla que cierra', 'configuracion.js', /^ *whatsapp: ".*",$/m, '    whatsapp: "50371234567,'],
  ['le falta la coma al lema', 'configuracion.js', /^ *lema: (".*"),$/m, '  lema: $1'],
  ['le falta la coma al correo', 'configuracion.js', /^ *correo: ".*",$/m, '    correo: "yo@tienda.com"'],
  ['al proveedor le faltan las comillas', 'configuracion.js', /^ *proveedor: ".*",$/m, '    proveedor: formsubmit,']
].forEach(([caso, archivo, bien, mal]) => {
  const original = fs.readFileSync(path.join(__dirname, '..', '..', archivo), 'utf8');
  const donde = original.search(bien);
  const linea = original.slice(0, donde).split('\n').length;
  const danado = original.replace(bien, mal);
  prueba('si en ' + archivo + ' ' + caso + ', el aviso dice en qué línea', Object.assign(
    { config: 'real', catalogo: 'real', tolerar: [/SyntaxError|ReferenceError/] }, archivo === 'productos.js' ? { catalogo: danado } : { config: danado }
  ), async (t) => {
    assert.notEqual(donde, -1, 'en ' + archivo + ' ya no hay ' + bien);
    await t.abrir();
    await noCarga(t, 'hay un error en ' + archivo + ', en la línea');
    const aviso = await t.el('catalogo-error').innerText();
    const dichas = aviso.match(/\d+/g).map(Number);
    assert.ok(dichas.includes(linea) || (dichas.includes(linea + 1) && /o en la anterior/.test(aviso)), 'el error está en la línea ' + linea + ' y el aviso dice: ' + aviso);
    assert.match(aviso, /una coma o una comilla que falta, o comillas curvas \(“ ”\) en lugar de rectas \("\)/);
  });
});

['configuracion.js', 'productos.js', 'recursos/departamentos.js', 'recursos/nucleo.js'].forEach((archivo) => {
  prueba('si no llega ' + archivo + ' el cliente sabe que debe recargar, y al hacerlo la tienda abre con su carrito', { carrito: CARRITO, tolerar: [new RegExp(archivo)] }, async (t) => {
    const cortar = (r) => r.abort('connectionreset');
    const esEse = (url) => url.pathname.endsWith('/' + archivo);
    await t.contexto.route(esEse, cortar);
    await t.abrir('#/pagar');
    await noCarga(t, 'Si eres el dueño de la tienda, no se pudo abrir el archivo ' + archivo + ': revisa que siga en su lugar y con ese nombre.');
    await oculto(t.el('vista-pagar'));
    await t.contexto.unroute(esEse, cortar);
    await t.pagina.getByRole('link', { name: 'recarga la página' }).click();
    await t.muestraProductos(TODOS);
    await t.contadorEs(3);
  });
});

prueba('si el dueño borra o cambia de nombre un archivo (error 404), el aviso lo dice', { tolerar: [/productos\.js/] }, async (t) => {
  await t.contexto.route((url) => url.pathname.endsWith('/productos.js'), (r) => r.fulfill({ status: 404, contentType: 'text/html', body: '<h1>404</h1>' }));
  await t.abrir();
  await noCarga(t, 'no se pudo abrir el archivo productos.js');
});

// Con file:// de verdad (una copia de la tienda): ahí el navegador no dice la línea
prueba('abierta con doble clic (file://) con productos.js dañado o borrado, dice qué archivo revisar', {
  config: 'real', catalogo: 'real', tolerar: [/\.woff2/, /SyntaxError|Script error/, /productos\.js/]
}, async (t) => {
  const copia = fs.mkdtempSync(path.join(os.tmpdir(), 'kbal-'));
  try {
    ['index.html', 'configuracion.js', 'recursos', 'imagenes/portada'].forEach((f) => fs.cpSync(path.join(RAIZ, f), path.join(copia, f), { recursive: true }));
    fs.writeFileSync(path.join(copia, 'productos.js'), 'window.KBAL_PRODUCTOS = [{ id: "x" nombre: "y" }];');
    await t.pagina.goto(pathToFileURL(path.join(copia, 'index.html')).href);
    await noCarga(t, revisa('productos.js'));
    fs.unlinkSync(path.join(copia, 'productos.js'));
    await t.pagina.reload();
    await noCarga(t, 'no se pudo abrir el archivo productos.js');
  } finally {
    fs.rmSync(copia, { recursive: true, force: true });
  }
});

// ------------------------------------------------------------------------------ Mientras carga
prueba('mientras llegan los productos se lee «Cargando productos…», y desaparece al abrir la tienda', async (t) => {
  let soltar;
  const retenido = new Promise((listo) => { soltar = listo; });
  await t.contexto.route((url) => url.pathname.endsWith('/productos.js'), async (r) => { await retenido; await r.fallback(); });
  await t.pagina.goto(t.base, { waitUntil: 'commit' });
  await visible(t.pagina.getByText('Cargando productos…'));
  soltar();
  await t.muestraProductos(TODOS);
  await oculto(t.pagina.getByText('Cargando productos…'));
});

[['', {}], [', también con movimiento reducido', { reducedMotion: 'reduce' }]].forEach(([caso, contexto]) => {
  prueba('si la tienda no termina de cargar, a los 8 segundos propone recargar la página' + caso, { contexto: contexto, tolerar: [/app\.js/] }, async (t) => {
    await t.contexto.route((url) => url.pathname.endsWith('/app.js'), (r) => r.abort());
    await t.abrir();
    const inicio = Date.now();
    const demora = t.pagina.getByText('Está tardando más de lo normal: recarga la página.');
    await visible(t.pagina.getByText('Cargando productos…'));
    await esperar(6500);
    assert.equal(await demora.isVisible(), false, 'todavía no');
    await visible(demora);
    const tardo = Date.now() - inicio;
    assert.ok(tardo > 7000 && tardo < 10000, 'salió a los ' + tardo + ' ms');
  });
});

// ------------------------------------------------------------------------------ Configuración incompleta o mal escrita
prueba('una configuración incompleta usa los valores por defecto y queda en demostración', {
  config: 'window.KBAL_CONFIG = { pedidos: null, contacto: "nada", maximoPorProducto: "muchos", lema: 5, prefijoPedido: null };',
  carrito: [{ id: 'mouse', opciones: {}, cantidad: 50 }]
}, async (t) => {
  await t.abrir();
  await t.muestraProductos(TODOS);
  await visible(t.el('franja-demo'));
  await t.contadorEs(20);
  await t.pedir();
  await t.muestraGracias();
  await visible(t.el('gracias-demo'));
  await contiene(t.el('gracias-numero'), /KB-\d{6}-.{4}/);
});

prueba('un KBAL_CONFIG vacío usa el nombre y el lema de siempre', { config: 'window.KBAL_CONFIG = {};' }, async (t) => {
  await t.abrir();
  await contiene(t.el('vista-catalogo'), 'Todo lo que buscas, directo a tu puerta');
  await textoEs(t.pagina.locator('#marca'), 'Kbal');
  await visible(t.el('franja-demo'));
});

[
  ['el correo y sin la clave', { correo: CORREO_TIENDA }, /falta tu clave/],
  ['el correo en el lugar de la clave', { web3formsClave: CORREO_TIENDA }, /es un correo/],
  ['la clave a medias', { web3formsClave: '4c1f2a6e-1b2c-4d5e' }, /mal copiada/],
  ['la clave secreta de Web3Forms', { web3formsClave: 'w3f_live_a1b2c3d4e5f6' }, /es secreta/],
  ['el correo sin arroba', { proveedor: 'formsubmit', correo: 'tienda.kbalgmail.com' }, /correo/],
  ['el correo con un espacio', { proveedor: 'formsubmit', correo: 'tienda.kbal @gmail.com' }, /correo/],
  ['el correo con una coma', { proveedor: 'formsubmit', correo: 'tienda.kbal@gmail,com' }, /correo/],
  ['el proveedor mal escrito', { proveedor: 'form submit', correo: CORREO_TIENDA }, /proveedor/],
  ['la clave en el lugar equivocado', Object.assign({}, WEB3FORMS, { proveedor: 'formsubmit' }), /correo/],
  ['una dirección propia sin https', Object.assign({}, PERSONALIZADO, { urlPersonalizada: 'http://mi-servidor.com/pedidos' }), /https/]
].forEach(([caso, pedidos, motivo]) => {
  prueba('con ' + caso + ' una franja roja le dice al dueño qué corregir', { config: { pedidos: Object.assign({}, SIN_PEDIDOS, pedidos) } }, async (t) => {
    await t.abrir();
    await contiene(t.el('franja-error'), /^Esta tienda no puede recibir pedidos\. Corrige configuracion\.js: .{15,}/);
    await contiene(t.el('franja-error'), motivo);
    await oculto(t.el('franja-demo'));
    await t.muestraProductos(TODOS);
  });
});

prueba('con el correo mal escrito un cliente nunca lee «¡Gracias!»: conserva su carrito y sus datos, y puede mandarlo por otro lado', {
  config: { pedidos: Object.assign({}, FORMSUBMIT, { correo: 'tienda.kbal@gmail' }), contacto: { whatsapp: '50371234567' } }, carrito: CARRITO
}, async (t) => {
  await t.pedir();
  await contiene(t.el('error-envio'), 'No pudimos enviar tu pedido.');
  await contiene(t.el('error-envio-dueno'), 'Si eres el dueño de la tienda, corrige configuracion.js: ');
  await enfocado(t.el('error-envio'));
  await oculto(t.el('reintentar'));
  await visible(t.el('enviar-whatsapp'));
  await visible(t.el('copiar-pedido'));
  await oculto(t.el('vista-gracias'));
  await t.rutaEs('#/pagar');
  assert.deepEqual(await t.carritoGuardado(), CARRITO);
  assert.equal(await t.campo('nombre').inputValue(), CLIENTE.nombre);
  assert.equal(t.servicio.peticiones.length, 0);
});

prueba('una configuración con solo la clave completa lo demás y envía pedidos, aunque la clave se pegue con algo más', {
  config: 'window.KBAL_CONFIG = { pedidos: { web3formsClave: "Access Key:  ' + WEB3FORMS.web3formsClave + ' " } };', carrito: CARRITO, respuestas: EXITO
}, async (t) => {
  await t.pedir();
  await t.muestraGracias();
  const p = await t.servicio.llegaron(1);
  assert.equal(p.url, 'https://api.web3forms.com/submit');
  assert.equal(p.cuerpo.access_key, WEB3FORMS.web3formsClave);
  assert.match(p.cuerpo.Pedido, /^KB-/);
});

// ------------------------------------------------------------------------------ Productos y contacto mal escritos
prueba('los productos mal escritos se omiten con un aviso en la consola y los demás se muestran', {
  catalogo: [
    { id: 'Con Espacios', nombre: 'Malo', categoria: 'hogar', precio: 5 },
    { id: 'sin-precio', nombre: 'Sin precio', categoria: 'hogar' },
    { id: 'precio-texto', nombre: 'Precio raro', categoria: 'hogar', precio: '$24,99' },
    { id: 'sin-categoria', nombre: 'Sin categoría', categoria: 'no-existe', precio: 5 },
    null, 'texto',
    { id: 'minimo', nombre: 'Producto mínimo', categoria: 'hogar', precio: 5 },
    { id: 'minimo', nombre: 'Repetido', categoria: 'hogar', precio: 6 },
    { id: 'raro', nombre: 'Datos raros', categoria: 'hogar', precio: 7, detalles: 'no es lista', opciones: 'Talla', imagen: 42, etiqueta: null, descripcion: null }
  ]
}, async (t) => {
  await t.abrir();
  await hasta(async () => assert.deepEqual(await t.idsVisibles(), ['minimo', 'raro']));
  const avisos = t.consola.filter((m) => m.tipo === 'warning' && m.texto.startsWith('[Kbal] '));
  assert.ok(avisos.length >= 7, 'un aviso por problema; hubo ' + avisos.length);
  assert.ok(avisos.some((a) => a.texto.includes('sin-precio')), 'el aviso dice qué producto es');
  await t.abrirProducto('raro');
  await textoEs(t.enVentana('producto-nombre'), 'Datos raros');
  await t.enVentana('producto-agregar').click();
  await t.contadorEs(1);
});

// Lo que el dueño suele escribir mal: el aviso nombra el producto y dice qué corregir
const CON_ERRORES = {
  categorias: CATEGORIAS.concat({ id: 'mascotas' }),
  productos: [
    { id: 'con-coma', nombre: 'Taza', categoria: 'hogar', precio: '8,99' },
    { id: 'con-dolar', nombre: 'Plato', categoria: 'hogar', precio: '$8.99' },
    { id: 'Gorra Negra', nombre: 'Gorra negra', categoria: 'hogar', precio: 5 },
    { id: 'con-tilde', nombre: 'Cable', categoria: 'tecnología', precio: 5 },
    { id: 'una', nombre: 'Una', categoria: 'hogar', precio: 5 },
    { id: 'una', nombre: 'Copia de una', categoria: 'hogar', precio: 5 },
    { id: 'oferta-menor', nombre: 'Oferta menor', categoria: 'hogar', precio: 5, precioAnterior: 4 },
    { id: 'oferta-texto', nombre: 'Oferta con coma', categoria: 'hogar', precio: 5, precioAnterior: '11,99' },
    { id: 'sin-valores', nombre: 'Sin valores', categoria: 'hogar', precio: 5, opciones: 'Talla' },
    { id: 'quizas', nombre: 'Quizás', categoria: 'hogar', precio: 5, disponible: 'quizás' },
    { id: 'mal-dato', nombre: 'Mal dato', categoria: 'hogar', precio: 5, disponble: false }
  ]
};
const ERRORES = [/con-coma.*precio/, /con-dolar.*precio/, /Gorra Negra.*id/, /con-tilde.*tecnología/, /una.*repetido/, /oferta-menor.*precioAnterior/,
  /oferta-texto.*precioAnterior/, /sin-valores.*opciones/, /quizas.*disponible/, /mal-dato.*"disponble"/, /[Cc]ategoría.*id o el nombre/];

/** La sección «Revisa N detalles de tu tienda» tiene un renglón por cada expresión y ninguno más. */
async function revisionDice(t, esperados) {
  const n = esperados.length;
  await contiene(t.el('revision'), 'Revisa ' + n + (n === 1 ? ' detalle' : ' detalles') + ' de tu tienda');
  const renglones = await t.el('revision').getByRole('listitem').allInnerTexts();
  esperados.forEach((e) => assert.ok(renglones.some((r) => e.test(r)), 'falta ' + e + ' en:\n' + renglones.join('\n')));
  assert.equal(renglones.length, n, renglones.join('\n'));
}

prueba('en demostración el dueño ve en la página qué productos escribió mal y qué corregir', { catalogo: CON_ERRORES }, async (t) => {
  await t.abrir();
  await revisionDice(t, ERRORES);
  await contiene(t.el('revision'), '6 productos en 1 categoría. ');
  await contiene(t.el('revision'), 'Los pedidos todavía no se envían.');
  assert.deepEqual((await t.idsVisibles()).sort(), ['mal-dato', 'oferta-menor', 'oferta-texto', 'quizas', 'sin-valores', 'una']);
});

prueba('con ?revisar el dueño sabe qué dato escribió con otro nombre en configuracion.js', {
  config: { nombretienda: 'Mi tienda', pedidos: Object.assign({ Correo: 'yo@tienda.com' }, WEB3FORMS), contacto: { whatsap: '71234567' }, maximoPorProducto: 'muchos' }
}, async (t) => {
  await t.abrir('?revisar');
  await revisionDice(t, [/configuracion\.js.*"nombretienda"/, /configuracion\.js.*"Correo"/, /configuracion\.js.*"whatsap"/, /configuracion\.js: maximoPorProducto.*número/]);
});

prueba('con ?revisar el dueño sabe por qué no sale la franja «Por menos de $15»', {
  catalogo: catalogoDe(120).map((p, i) => Object.assign(p, { precio: i < 11 ? 14.99 : 15 }))
}, async (t) => {
  await t.abrir('?revisar');
  await revisionDice(t, [/«Por menos de \$15» no sale en la portada.*12 productos.*TOPE_ESTANTE/]);
  await oculto(t.el('estante'));
});

prueba('un producto puede llevar cualquier nombre corto, hasta «constructor»', {
  catalogo: PRODUCTOS.concat({ id: 'constructor', nombre: 'Juego de construcción', categoria: 'hogar', precio: 5, imagen: SVG }), carrito: CARRITO
}, async (t) => {
  await t.abrir();
  await t.contadorEs(3);
  await t.agregar('constructor');
  await t.contadorEs(4);
  await t.pagina.reload();
  await t.contadorEs(4);
  assert.equal(await t.fichas.count(), PRODUCTOS.length + 1);
});

prueba('en demostración, con todo bien escrito, no sale la revisión', async (t) => {
  await t.abrir();
  await t.muestraProductos(TODOS);
  await visible(t.el('franja-demo'));
  await oculto(t.el('revision'));
});

prueba('en una tienda que ya vende, los clientes no ven los avisos del dueño; con ?revisar sí salen', {
  config: { pedidos: WEB3FORMS, contacto: { whatsapp: '5037123456', instagram: 'instagram' } }, catalogo: CON_ERRORES, carrito: [{ id: 'una', opciones: {}, cantidad: 1 }]
}, async (t) => {
  await t.abrir();
  await visible(t.ficha('una'));
  for (const ruta of ['#/', '#/producto/una', '#/carrito', '#/pagar']) {
    await t.ir(ruta);
    await t.pagina.waitForLoadState('networkidle');
    for (const ayuda of ['revision', 'franja-demo', 'franja-error', 'catalogo-error']) await oculto(t.el(ayuda));
  }
  await t.abrir('?revisar');
  await revisionDice(t, ERRORES.concat(/WhatsApp "5037123456"/));
  await contiene(t.el('revision'), 'Los pedidos se envían de verdad: haz uno de prueba para confirmar que te llegan.');
});

['?revisar', '#/?revisar'].forEach((direccion) => {
  prueba('con ' + direccion + ' el dueño sabe qué foto no abre', {
    config: { pedidos: WEB3FORMS }, tolerar: [/fotos?\//],
    catalogo: PRODUCTOS.slice(0, 2).concat(
      { id: 'sin-foto', nombre: 'Sin foto', categoria: 'hogar', precio: 5, imagen: '' },
      { id: 'mal-foto', nombre: 'Taza grande', categoria: 'hogar', precio: 5, imagen: 'imagenes/productos/Taza Grande.JPG' })
  }, async (t) => {
    await t.contexto.route(/Taza%20Grande/, (r) => r.fulfill({ status: 200, contentType: 'image/jpeg', body: 'no es una foto' }));
    await t.abrir(direccion);
    await revisionDice(t, [/No se pudo abrir la foto de «Taza grande»: imagenes\/productos\/Taza Grande\.JPG\. Revisa que esté en esa carpeta/]);
    await visible(t.ficha('sin-foto'));
  });
});

// La barra ya termina en «#/»: agregar «/?revisar» solo cambia lo que va después del «#» y el navegador no recarga
['', '#/categoria/hogar', '#/producto/mouse'].forEach((ruta) => {
  prueba('la revisión sale aunque el dueño escriba /?revisar con la tienda ya abierta' + (ruta && ' en ' + ruta), {
    config: { pedidos: WEB3FORMS }, catalogo: PRODUCTOS.concat({ id: 'sin-precio', nombre: 'Sin precio', categoria: 'hogar' })
  }, async (t) => {
    await t.abrir(ruta);
    await visible(t.fichas.first());
    await oculto(t.el('revision'));
    await t.pagina.evaluate(() => { window.location.href = window.location.href + '/?revisar'; });
    await revisionDice(t, [/sin-precio.*precio/]);
    await visible(t.el('revision'));
  });
});

prueba('con ?revisar el dueño ve enseguida lo que ya se sabe; las fotos, cuando terminan de probarse', {
  config: { pedidos: WEB3FORMS, contacto: { whatsapp: '5037123456' } }, tolerar: [/lenta/],
  catalogo: PRODUCTOS.slice(0, 2).concat({ id: 'pesada', nombre: 'Foto pesada', categoria: 'hogar', precio: 5, imagen: 'imagenes/lenta.jpg' })
}, async (t) => {
  let soltar;
  const espera = new Promise((listo) => { soltar = listo; });
  await t.contexto.route(/lenta/, async (r) => { await espera; await r.fulfill({ status: 404, body: '' }); });
  await t.abrir('?revisar');
  await contiene(t.el('revision'), 'Revisando tus fotos…');
  await contiene(t.el('revision'), 'WhatsApp "5037123456"');
  await contiene(t.el('revision'), 'Este recuadro es solo para ti: a tus clientes mándales la dirección sin «?revisar».');
  assert.equal(await t.el('revision').getByRole('listitem').count(), 1);
  soltar();
  await revisionDice(t, [/WhatsApp "5037123456"/, /«Foto pesada»: imagenes\/lenta\.jpg/]);
});

prueba('con ?revisar el catálogo publicado está «Todo en orden» y abren todas sus fotos', { config: 'real', catalogo: 'real', pantalla: ESCRITORIO }, async (t) => {
  const fotos = new Set();
  t.pagina.on('requestfinished', (p) => { if (/imagenes\/productos\//.test(p.url())) fotos.add(p.url()); });
  await t.abrir('?revisar');
  await contiene(t.el('revision'), 'Todo en orden');
  await contiene(t.el('revision'), REAL.productos.length + ' productos en ' + VISIBLES.length + ' categorías.');
  assert.equal(await t.el('revision').getByRole('listitem').count(), 0);
  assert.equal(fotos.size, new Set(REAL.productos.map((p) => p.imagen).filter(Boolean)).size, 'probó todas las fotos');
});

prueba('con ?revisar el dueño sabe qué categorías no se ven por no tener productos', {
  catalogo: PRODUCTOS.filter((p) => p.categoria !== 'ecologicos' && p.categoria !== 'oficina')
}, async (t) => {
  await t.abrir('?revisar');
  await contiene(t.el('revision'), 'Todo en orden');
  await contiene(t.el('revision'), 'en 5 categorías. Categorías ocultas hasta que tengan productos: «Productos ecológicos», «Artículos de oficina».');
});

prueba('con ?revisar y el correo mal escrito, lo primero de la lista son los pedidos', { config: { pedidos: Object.assign({}, FORMSUBMIT, { correo: 'yo@tienda' }) } }, async (t) => {
  await t.abrir('?revisar');
  await revisionDice(t, [/^Los pedidos no se pueden enviar: .*correo/]);
  await contiene(t.el('revision'), 'Los pedidos todavía no se envían.');
  await visible(t.el('franja-error'));
});

prueba('lo que el dueño escribe a su manera se entiende: «no» es agotado, «sí» es destacado y «S, M, L» son tres tallas', {
  catalogo: [
    { id: 'normal', nombre: 'Normal', categoria: 'hogar', precio: 5 },
    { id: 'agotado-texto', nombre: 'Agotado', categoria: 'hogar', precio: 5, disponible: 'false' },
    { id: 'agotado-no', nombre: 'Agotado también', categoria: 'hogar', precio: 5, disponible: 'no' },
    { id: 'primero', nombre: 'Primero', categoria: 'hogar', precio: 5, destacado: 'sí', opciones: [{ nombre: 'Talla', valores: 'S, M, L' }] }
  ]
}, async (t) => {
  await t.abrir();
  await hasta(async () => assert.deepEqual(await t.idsVisibles(), ['primero', 'normal', 'agotado-texto', 'agotado-no']));
  await contiene(t.ficha('agotado-texto'), 'Agotado');
  await contiene(t.ficha('agotado-no'), 'Agotado');
  await oculto(t.el('revision'));
  await t.abrirProducto('primero');
  await t.elegir('Talla', 'M');
  await t.enVentana('producto-agregar').click();
  await hasta(async () => assert.deepEqual(await t.carritoGuardado(), [{ id: 'primero', opciones: { Talla: 'M' }, cantidad: 1 }]));
});

prueba('el contacto escrito como «@usuario» o «www…» sale en la tienda, y un WhatsApp incompleto no abre el chat de otra persona', {
  config: { contacto: { whatsapp: '5037123456', instagram: '@kbal.sv', facebook: 'www.facebook.com/kbal', tiktok: 'http://www.tiktok.com/@kbal' } }
}, async (t) => {
  await t.abrir();
  await visible(t.pagina.getByRole('link', { name: 'Instagram' }));
  assert.deepEqual(await t.pagina.locator('#lista-contacto a').evaluateAll((a) => a.map((e) => [e.textContent, e.href])), [
    ['Instagram', 'https://www.instagram.com/kbal.sv'], ['Facebook', 'https://www.facebook.com/kbal'], ['TikTok', 'https://www.tiktok.com/@kbal']
  ]);
  await revisionDice(t, [/WhatsApp "5037123456" no se muestra en la tienda: debe tener 503 y los 8 dígitos/]);
});

prueba('un nombre con HTML se muestra tal cual en el catálogo, la ventana, el carrito y el pago', {
  catalogo: [{ id: 'hostil', nombre: '<img src=x onerror=window.intruso=1> & "co"', categoria: 'hogar', precio: 5, etiqueta: '<b>Nuevo</b>',
    descripcion: '<script>window.intruso=1</script>', detalles: ['<i>uno</i>'], opciones: [{ nombre: 'Talla', valores: ['<u>M</u>'] }] }],
  carrito: [{ id: 'hostil', opciones: { Talla: '<u>M</u>' }, cantidad: 1 }], pantalla: ESCRITORIO
}, async (t) => {
  const nombre = '<img src=x onerror=window.intruso=1> & "co"';
  await t.abrir();
  await contiene(t.ficha('hostil'), nombre);
  await contiene(t.ficha('hostil'), '<b>Nuevo</b>');
  await t.abrirProducto('hostil');
  await textoEs(t.enVentana('producto-nombre'), nombre);
  await contiene(t.ventana, '<script>window.intruso=1</script>');
  await contiene(t.ventana, '<i>uno</i>');
  await t.pagina.goBack();
  await oculto(t.ventana);
  await t.abrirCarrito();
  await contiene(t.lineas.first(), nombre);
  await contiene(t.lineas.first(), 'Talla: <u>M</u>');
  await t.enPanel('carrito-finalizar').click();
  await contiene(t.el('resumen-pedido'), nombre);
  assert.equal(await t.pagina.locator('img[src="x"]').count(), 0);
  assert.equal(await t.pagina.evaluate(() => window.intruso), undefined);
});

prueba('las fotos cubren la ficha, las ilustraciones se ven completas y sin imagen sale un marcador con la categoría', {
  catalogo: [
    { id: 'foto', nombre: 'Foto', categoria: 'hogar', precio: 5, imagen: 'imagenes/productos/foto.jpg' },
    { id: 'foto-version', nombre: 'Foto con versión', categoria: 'hogar', precio: 5, imagen: 'imagenes/productos/foto.webp?v=2' },
    { id: 'dibujo', nombre: 'Dibujo', categoria: 'hogar', precio: 5, imagen: SVG },
    { id: 'recorte', nombre: 'Recorte', categoria: 'hogar', precio: 5, imagen: 'imagenes/productos/recorte.png?v=3' },
    { id: 'sin-imagen', nombre: 'Sin imagen', categoria: 'oficina', precio: 5, imagen: '' },
    { id: 'rota', nombre: 'Rota', categoria: 'tecnologia', precio: 5, imagen: 'imagenes/productos/no-existe-esta.svg' }
  ],
  carrito: [{ id: 'sin-imagen', opciones: {}, cantidad: 1 }, { id: 'rota', opciones: {}, cantidad: 1 }]
}, async (t) => {
  const pixel = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
  await t.contexto.route(/imagenes\/productos\/(foto|recorte)\./, (r) => r.fulfill({ contentType: 'image/png', body: pixel }));
  await t.abrir();
  const ajuste = (id) => t.ficha(id).locator('img').evaluate((i) => getComputedStyle(i).objectFit);
  assert.equal(await ajuste('foto'), 'cover');
  assert.equal(await ajuste('foto-version'), 'cover');
  assert.equal(await ajuste('dibujo'), 'contain');
  assert.equal(await ajuste('recorte'), 'contain');
  for (const [id, categoria] of [['sin-imagen', 'Artículos de oficina'], ['rota', 'Tecnología']]) {
    await t.ficha(id).scrollIntoViewIfNeeded();
    await visible(t.ficha(id).getByText(categoria).first());
    await hasta(async () => assert.equal(await t.ficha(id).locator('img').filter({ visible: true }).count(), 0, 'no queda una imagen rota a la vista'));
  }
  // En el carrito y en la ventana tampoco hay imágenes rotas.
  await t.abrirCarrito();
  await hasta(async () => assert.equal(await t.lineas.locator('img').filter({ visible: true }).count(), 0));
  await t.enPanel('carrito-cerrar').click();
  await oculto(t.panel);
  await t.abrirProducto('rota');
  await hasta(async () => assert.equal(await t.ventana.locator('img').filter({ visible: true }).count(), 0));
  await visible(t.ventana.getByText('Tecnología').first());
});

prueba('un producto que cambió de precio se cobra al precio actual del catálogo', {
  catalogo: PRODUCTOS.map((p) => (p.id === 'mouse' ? Object.assign({}, p, { precio: 15.25 }) : p)), carrito: [{ id: 'mouse', opciones: {}, cantidad: 2, precio: 1 }],
  config: { pedidos: WEB3FORMS }, respuestas: EXITO
}, async (t) => {
  await t.pedir();
  await t.muestraGracias();
  assert.equal((await t.servicio.llegaron(1)).cuerpo['Total a cobrar'], '$30.50');
});

// ------------------------------------------------------------------------------ Rutas y navegadores
['#/no-existe', '#/categoria/no-existe', '#/categoria', '#/producto', '#/%E0%A4%A', '#/categoria/%E0%A4%A', '#algo', '#//', '#/constructor', '#/categoria/__proto__'].forEach((ruta) => {
  prueba('la ruta desconocida ' + ruta + ' muestra el catálogo', async (t) => {
    await t.abrir(ruta);
    await visible(t.el('vista-catalogo'));
    await t.muestraProductos(TODOS);
    await oculto(t.el('vista-pagar'));
    await oculto(t.el('vista-gracias'));
    await oculto(t.ventana);
    await oculto(t.panel);
  });
});

prueba('#/gracias sin pedido (o con uno dañado) lleva al catálogo', async (t) => {
  await t.abrir('#/gracias');
  await t.rutaEs('#/');
  await t.muestraProductos(TODOS);
  for (const basura of ['{{{', 'null', '{"pedido":null}', '{"pedido":{}}']) {
    await t.pagina.evaluate((b) => sessionStorage.setItem('kbal.ultimoPedido.v1', b), basura);
    await t.ir('#/gracias');
    await t.pagina.reload();
    await hasta(async () => assert.ok(await t.el('vista-catalogo').isVisible() || await t.el('vista-gracias').isVisible(), 'la página no queda en blanco'));
  }
});

prueba('sin permiso para guardar en el dispositivo se puede comprar igual', { config: { pedidos: WEB3FORMS }, respuestas: EXITO }, async (t) => {
  await t.contexto.addInitScript(() => {
    ['localStorage', 'sessionStorage'].forEach((nombre) => Object.defineProperty(window, nombre, {
      configurable: true, get() { throw new DOMException('bloqueado', 'SecurityError'); }
    }));
  });
  await t.abrir();
  await t.agregar('mouse');
  await t.contadorEs(1);
  await t.abrirCarrito();
  await t.enPanel('carrito-finalizar').click();
  await visible(t.el('vista-pagar'));
  await t.llenarFormulario();
  await t.confirmar();
  await t.muestraGracias();
  await contiene(t.el('gracias-numero'), (await t.servicio.llegaron(1)).cuerpo.Pedido);
  await t.contadorEs(0);
});

prueba('con el almacenamiento lleno la tienda sigue funcionando', async (t) => {
  await t.contexto.addInitScript(() => {
    Storage.prototype.setItem = function () { throw new DOMException('lleno', 'QuotaExceededError'); };
  });
  await t.abrir();
  await t.agregar('mouse');
  await t.agregar('crema');
  await t.contadorEs(2);
  await t.abrirCarrito();
  assert.equal(await t.lineas.count(), 2);
});

// Los iPhone sin actualizar desde principios de 2021 no conocen showModal() ni estas propiedades de CSS
const CSS_NUEVO = /(^|[;{\s])(?:inset|(?:margin|padding)-(?:inline|block))\s*:[^;}]*;?/g;

prueba('la hoja de estilos coloca todo con propiedades que los celulares viejos entienden', async (t) => {
  await t.abrir();
  const css = fs.readFileSync(path.join(RAIZ, 'recursos', 'estilos.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.deepEqual(css.match(CSS_NUEVO) || [], []);
});

prueba('en un navegador viejo, sin showModal, las ventanas abren dentro de la pantalla y cierran con ✕', { carrito: CARRITO }, async (t) => {
  await t.contexto.addInitScript(() => { delete HTMLDialogElement.prototype.showModal; });
  await t.contexto.route(/\/recursos\/estilos\.css/, (r) => r.fulfill({
    contentType: 'text/css', body: fs.readFileSync(path.join(RAIZ, 'recursos', 'estilos.css'), 'utf8').replace(CSS_NUEVO, '$1')
  }));
  const dentro = (ventana) => hasta(async () => assert.deepEqual(await ventana.evaluate((v) => {
    const c = v.getBoundingClientRect();
    return [c.left >= 0, c.top >= 0, c.right <= window.innerWidth, c.bottom <= window.innerHeight, c.height > 200];
  }), [true, true, true, true, true]));
  await t.abrir();
  await t.abrirProducto('lampara');
  await dentro(t.ventana);
  await textoEs(t.enVentana('producto-nombre'), producto('lampara').nombre);
  assert.ok(await t.enVentana('producto-agregar').evaluate((b) => {
    const c = b.getBoundingClientRect();
    return b.contains(document.elementFromPoint(c.x + c.width / 2, c.y + c.height / 2));
  }), 'la ventana queda por encima de todo');
  await t.enVentana('producto-cerrar').click();
  await oculto(t.ventana);
  await t.rutaEs('#/');
  await t.abrirCarrito();
  await dentro(t.panel);
  await t.enPanel('carrito-cerrar').click();
  await oculto(t.panel);
});

prueba('la página no lleva scripts, estilos ni eventos en línea (los bloquearía su política de seguridad)', async (t) => {
  await t.abrir();
  const html = fs.readFileSync(path.join(RAIZ, 'index.html'), 'utf8').replace(/<!--[\s\S]*?-->/g, '');
  assert.doesNotMatch(html, /<[a-z][^>]*\sstyle\s*=/i, 'style=""');
  assert.doesNotMatch(html, /<[a-z][^>]*\son[a-z]+\s*=/i, 'eventos en línea');
  assert.doesNotMatch(html, /<style[\s>]/i, '<style>');
  assert.doesNotMatch(html, /<script(?![^>]*\ssrc=)[^>]*>/i, '<script> en línea');
  assert.ok(fs.existsSync(path.join(RAIZ, '.nojekyll')), 'falta .nojekyll');
});
