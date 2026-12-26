'use strict';
/* La tienda aguanta errores del dueño, enlaces raros, navegadores viejos y dispositivos sin almacenamiento. */
const fs = require('node:fs');
const path = require('node:path');
const {
  N, assert, prueba, hasta, limpio, visible, oculto, textoEs, contiene,
  RAIZ, CONFIG_REAL, REAL, PRUEBA, PRODUCTOS, CATEGORIAS, SVG, CARRITO, FORMSUBMIT, EXITO, ESCRITORIO, producto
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
      og: ['title', 'description', 'image', 'url', 'type', 'locale', 'site_name'].map((p) => meta('meta[property="og:' + p + '"]')),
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
  assert.equal(cabeza.og[2], 'https://daniflores2005r-sudo.github.io/kbal-tienda/imagenes/marca/compartir.png');
  assert.equal(cabeza.og[3], 'https://daniflores2005r-sudo.github.io/kbal-tienda/');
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

// ------------------------------------------------------------------------------ Errores en los archivos del dueño
prueba('sin KBAL_CONFIG usa los valores por defecto y queda en demostración', { config: '/* vacío */', carrito: [{ id: 'mouse', opciones: {}, cantidad: 50 }] }, async (t) => {
  await t.abrir();
  await t.muestraProductos(TODOS);
  await visible(t.el('franja-demo'));
  await contiene(t.el('vista-catalogo'), 'Todo lo que buscas, directo a tu puerta');
  await t.contadorEs(20);
});

['window.KBAL_CONFIG = { pedidos: null, contacto: "nada", maximoPorProducto: "muchos", lema: 5, prefijoPedido: null };', 'window.KBAL_CONFIG = "hola";'].forEach((config) => {
  prueba('una configuración incompleta o mal escrita no rompe la compra: ' + config, { config: config, carrito: CARRITO }, async (t) => {
    await t.pedir();
    await t.muestraGracias();
    await visible(t.el('gracias-demo'));
    await contiene(t.el('gracias-numero'), /KB-\d{6}-.{4}/);
  });
});

prueba('una configuración con solo el correo completa lo demás y envía pedidos', {
  config: 'window.KBAL_CONFIG = { pedidos: { correo: "yo@tienda.com" } };', carrito: CARRITO, respuestas: EXITO
}, async (t) => {
  await t.pedir();
  await t.muestraGracias();
  const p = await t.servicio.llegaron(1);
  assert.equal(p.url, 'https://formsubmit.co/ajax/yo%40tienda.com');
  assert.match(p.cuerpo.Pedido, /^KB-/);
});

const AVISO_CATALOGO = /No pudimos cargar los productos\. Si eres el dueño de la tienda, revisa el archivo productos\.js: suele faltar una coma o una comilla\./;
[
  ['un error de sintaxis', 'window.KBAL_CATEGORIAS = [{ id: "a", nombre: "A" }]; window.KBAL_PRODUCTOS = [{ id: "x" nombre: "y" }];'],
  ['un archivo sin la lista de categorías', 'window.KBAL_PRODUCTOS = [];'],
  ['un archivo sin la lista de productos', 'window.KBAL_CATEGORIAS = [];']
].forEach(([caso, contenido]) => {
  prueba('productos.js con ' + caso + ' muestra un mensaje claro en lugar del catálogo', { catalogo: contenido, carrito: CARRITO, tolerar: [/SyntaxError/] }, async (t) => {
    await t.abrir();
    await hasta(async () => assert.match(limpio(await t.pagina.locator('body').innerText()), AVISO_CATALOGO));
    await visible(t.el('boton-carrito'));
    await t.ir('#/pagar');
    await t.rutaEs('#/');
    await t.ir('#/producto/mouse');
    await hasta(async () => assert.match(limpio(await t.pagina.locator('body').innerText()), AVISO_CATALOGO));
  });
});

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
  config: { pedidos: FORMSUBMIT }, respuestas: EXITO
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

prueba('sin permiso para guardar en el dispositivo se puede comprar igual', { config: { pedidos: FORMSUBMIT }, respuestas: EXITO }, async (t) => {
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

prueba('en un navegador sin showModal las ventanas abren y cierran con ✕', { carrito: CARRITO }, async (t) => {
  await t.contexto.addInitScript(() => { delete HTMLDialogElement.prototype.showModal; });
  await t.abrir();
  await t.abrirProducto('lampara');
  await textoEs(t.enVentana('producto-nombre'), producto('lampara').nombre);
  assert.ok(await t.enVentana('producto-agregar').evaluate((b) => {
    const c = b.getBoundingClientRect();
    return b.contains(document.elementFromPoint(c.x + c.width / 2, c.y + c.height / 2));
  }), 'la ventana queda por encima de todo');
  await t.enVentana('producto-cerrar').click();
  await oculto(t.ventana);
  await t.rutaEs('#/');
  await t.abrirCarrito();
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
