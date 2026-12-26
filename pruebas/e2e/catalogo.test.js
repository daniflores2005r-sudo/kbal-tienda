'use strict';
/* Catálogo: productos, categorías, orden, búsqueda y contenido fijo de la portada. */
const {
  N, assert, prueba, hasta, limpio, visible, oculto, texto, textoEs, contiene, tieneFoco,
  REAL, PRUEBA, PRODUCTOS, CATEGORIAS, FORMSUBMIT, ESCRITORIO, producto
} = require('./ayudantes.js');

const plural = (n) => n + (n === 1 ? ' producto' : ' productos');
const filtrar = (filtros, catalogo) => N.filtrarProductos((catalogo || PRUEBA).productos, filtros);

prueba('muestra todos los productos de productos.js, primero los destacados, con su nombre y su precio', { catalogo: 'real', config: 'real' }, async (t) => {
  await t.abrir();
  const esperados = filtrar({}, REAL);
  await t.muestraProductos(esperados);
  await textoEs(t.el('contador-resultados'), plural(esperados.length));
  const vistos = await t.fichas.evaluateAll((fichas) => fichas.map((f) => ({
    enlace: f.querySelector('[data-prueba="enlace-producto"]').getAttribute('href'),
    texto: f.textContent,
    precio: f.querySelector('[data-prueba="precio"]').textContent
  })));
  esperados.forEach((p, i) => {
    assert.equal(vistos[i].enlace, '#/producto/' + p.id);
    assert.ok(limpio(vistos[i].texto).includes(p.nombre), 'falta el nombre de ' + p.id);
    assert.ok(vistos[i].precio.includes(N.formatearPrecio(p.precio)), 'precio de ' + p.id + ': ' + vistos[i].precio);
  });
});

prueba('una oferta muestra la etiqueta, el porcentaje y el precio anterior tachado', async (t) => {
  await t.abrir();
  const ficha = t.ficha('audifonos');
  await contiene(ficha, 'Más vendido');
  await contiene(ficha, /[-−–]\s?17\s?%/);
  await contiene(t.enFicha('audifonos', 'precio'), '$24.99');
  const tachado = await ficha.evaluate((f) => Array.from(f.querySelectorAll('*')).some(
    (e) => e.textContent.includes('$29.99') && !e.textContent.includes('$24.99') && getComputedStyle(e).textDecorationLine.includes('line-through')));
  assert.ok(tachado, 'el precio anterior ($29.99) debe verse tachado');
  assert.doesNotMatch(await texto(t.ficha('cargador')), /%/, 'un producto sin oferta no lleva porcentaje');
});

prueba('el botón de la ficha depende del producto: Agregar, Elegir opciones o Agotado', async (t) => {
  await t.abrir();
  await textoEs(t.enFicha('mouse', 'agregar'), 'Agregar');
  await textoEs(t.enFicha('camiseta', 'agregar'), 'Elegir opciones');
  await contiene(t.ficha('gorra-agotada'), 'Agotado');
  assert.ok(await t.enFicha('gorra-agotada', 'agregar').isDisabled(), 'un producto agotado no se puede agregar');
  assert.ok(await t.enFicha('mouse', 'agregar').isEnabled());
  assert.equal(await t.el('agregar', t.pagina.locator('a')).count(), 0, 'el botón no va dentro del enlace');
});

prueba('las imágenes llevan texto alternativo, tamaño y carga diferida', async (t) => {
  await t.abrir();
  const imagenes = await t.fichas.locator('img').evaluateAll((lista) => lista.map((i) => ({
    alt: i.alt, carga: i.getAttribute('loading'), decodificacion: i.getAttribute('decoding'),
    ancho: i.getAttribute('width'), alto: i.getAttribute('height')
  })));
  assert.equal(imagenes.length, PRODUCTOS.length);
  filtrar({}).forEach((p, i) => assert.deepEqual(imagenes[i],
    { alt: p.nombre, carga: 'lazy', decodificacion: 'async', ancho: '400', alto: '400' }));
});

prueba('las categorías aparecen en orden, con «Todos» al principio y activo', { catalogo: 'real' }, async (t) => {
  await t.abrir();
  const fichas = await t.el('categorias').locator('[data-prueba^="categoria-"]').evaluateAll(
    (lista) => lista.map((e) => [e.getAttribute('data-prueba'), e.textContent.replace(/\s+/g, ' ').trim()]));
  assert.deepEqual(fichas.map((f) => f[0]), ['categoria-todos'].concat(REAL.categorias.map((c) => 'categoria-' + c.id)));
  fichas.forEach((f, i) => assert.ok(f[1].includes(i ? REAL.categorias[i - 1].nombre : 'Todos'), f.join(': ')));
  await t.categoriaActiva('todos');
});

prueba('cada categoría filtra sus productos, cambia la ruta, el título y el contador', { catalogo: 'real' }, async (t) => {
  await t.abrir();
  for (const c of REAL.categorias) {
    await t.el('categoria-' + c.id).click();
    await t.rutaEs('#/categoria/' + c.id);
    const esperados = filtrar({ categoria: c.id }, REAL);
    await t.muestraProductos(esperados, c.nombre);
    await textoEs(t.el('contador-resultados'), plural(esperados.length));
    await t.categoriaActiva(c.id);
    await t.tituloEs(c.nombre + ' — Kbal');
  }
  await t.el('categoria-todos').click();
  await t.rutaEs('#/');
  await t.muestraProductos(filtrar({}, REAL));
  await t.tituloEs('Kbal — Tienda en línea');
});

prueba('un enlace directo a una categoría la abre ya filtrada y «atrás» recorre las categorías visitadas', async (t) => {
  await t.abrir('#/categoria/oficina');
  await t.muestraProductos(filtrar({ categoria: 'oficina' }));
  await t.categoriaActiva('oficina');
  await t.el('categoria-tecnologia').click();
  await t.muestraProductos(filtrar({ categoria: 'tecnologia' }));
  await t.pagina.goBack();
  await t.rutaEs('#/categoria/oficina');
  await t.muestraProductos(filtrar({ categoria: 'oficina' }));
});

[['Destacados', 'destacados'], ['Precio: menor a mayor', 'precio-asc'], ['Precio: mayor a menor', 'precio-desc'], ['Nombre (A–Z)', 'nombre']].forEach(([etiqueta, orden]) => {
  prueba('ordena por «' + etiqueta + '», también dentro de una categoría', { catalogo: 'real' }, async (t) => {
    await t.abrir();
    if (orden === 'destacados') await t.ordenar('Nombre (A–Z)');
    await t.ordenar(etiqueta);
    await t.muestraProductos(filtrar({ orden: orden }, REAL));
    const categoria = REAL.categorias[0].id;
    await t.el('categoria-' + categoria).click();
    await t.muestraProductos(filtrar({ orden: orden, categoria: categoria }, REAL));
  });
});

prueba('el selector de orden ofrece las cuatro opciones y empieza en Destacados', async (t) => {
  await t.abrir();
  const opciones = await t.control('orden').evaluate((s) => Array.from(s.options).map((o) => o.text.trim()));
  assert.deepEqual(opciones, ['Destacados', 'Precio: menor a mayor', 'Precio: mayor a menor', 'Nombre (A–Z)']);
  assert.equal(await t.control('orden').evaluate((s) => s.selectedOptions[0].text.trim()), 'Destacados');
});

prueba('la búsqueda filtra mientras se escribe, sin distinguir acentos ni mayúsculas', async (t) => {
  await t.abrir();
  for (const termino of ['camiseta basica', 'CAMISETA BÁSICA', 'básica camiseta', 'algodon']) {
    await t.buscar(termino);
    await t.muestraProductos([producto('camiseta')], termino);
    await textoEs(t.el('contador-resultados'), '1 producto');
  }
  await t.buscar('ecológicos');
  await t.muestraProductos([producto('cepillos')], 'también busca por el nombre de la categoría');
});

prueba('buscar desde una categoría busca en todo el catálogo', async (t) => {
  await t.abrir('#/categoria/deportes-gym');
  await t.muestraProductos([producto('mat')]);
  await t.buscar('lampara');
  await t.muestraProductos([producto('lampara')]);
  await t.rutaEs('#/');
  await t.categoriaActiva('todos');
});

prueba('elegir una categoría después de buscar conserva el término y aplica los dos filtros', async (t) => {
  await t.abrir();
  await t.buscar('cable');
  await t.muestraProductos(filtrar({ busqueda: 'cable' }));
  await t.buscar('ca');
  await t.muestraProductos(filtrar({ busqueda: 'ca' }));
  await t.el('categoria-tecnologia').click();
  await t.muestraProductos(filtrar({ busqueda: 'ca', categoria: 'tecnologia' }));
  await t.rutaEs('#/categoria/tecnologia');
  assert.equal(await t.control('buscador').inputValue(), 'ca');
  await t.categoriaActiva('tecnologia');
});

prueba('sin resultados: lo dice con el término buscado y «Ver todos los productos» quita búsqueda y categoría', async (t) => {
  await t.abrir();
  await t.buscar('lampara');
  await t.muestraProductos([producto('lampara')]);
  await t.el('categoria-oficina').click();
  await visible(t.el('sin-resultados'));
  await contiene(t.el('sin-resultados'), /No encontramos productos para ["“«]lampara["”»]/);
  await textoEs(t.el('contador-resultados'), '0 productos');
  await textoEs(t.el('ver-todos'), 'Ver todos los productos');
  await t.el('ver-todos').click();
  await t.muestraProductos(filtrar({}));
  await oculto(t.el('sin-resultados'));
  await t.rutaEs('#/');
  assert.equal(await t.control('buscador').inputValue(), '');
});

prueba('el término buscado se muestra como texto, no como código', async (t) => {
  await t.abrir();
  await t.buscar('<b id="intruso">x</b>');
  await visible(t.el('sin-resultados'));
  await contiene(t.el('sin-resultados'), '<b id="intruso">x</b>');
  assert.equal(await t.pagina.locator('#intruso').count(), 0);
});

prueba('«Borrar búsqueda» aparece al escribir y devuelve todo el catálogo', async (t) => {
  await t.abrir();
  await oculto(t.el('borrar-busqueda'));
  await t.buscar('yoga');
  await t.muestraProductos([producto('mat')]);
  await t.el('borrar-busqueda').click();
  await t.muestraProductos(filtrar({}));
  assert.equal(await t.control('buscador').inputValue(), '');
  await oculto(t.el('borrar-busqueda'));
});

prueba('Enter en el buscador cierra el teclado y no recarga la página', async (t) => {
  await t.abrir();
  await t.pagina.evaluate(() => { window.marcaDePrueba = 1; });
  await t.buscar('yoga');
  await t.pagina.keyboard.press('Enter');
  await hasta(async () => assert.equal(await tieneFoco(t.control('buscador')), false, 'el buscador debe perder el foco'));
  await t.muestraProductos([producto('mat')]);
  assert.equal(await t.pagina.evaluate(() => window.marcaDePrueba), 1, 'la página no se recargó');
});

prueba('la portada tiene anuncio, lema, garantías, cómo comprar y pie con el año actual', { config: { lema: 'Un lema escrito por el dueño' } }, async (t) => {
  await t.abrir();
  await contiene(t.el('anuncio'), /Envío GRATIS a los 14 departamentos/);
  await contiene(t.el('anuncio'), /Pagas al recibir/);
  const vista = t.el('vista-catalogo');
  await contiene(vista, 'Un lema escrito por el dueño');
  await contiene(vista, 'Envío gratis a todo El Salvador y pagas cuando recibes tu pedido.');
  await contiene(vista, /Envío gratis/);
  await contiene(vista, /Pago contra entrega/);
  await contiene(vista, /Compra sin registrarte/);
  const cuerpo = t.pagina.locator('body');
  await contiene(cuerpo, /Elige tus productos y agrégalos al carrito/);
  await contiene(cuerpo, /Completa tus datos de entrega/);
  await contiene(cuerpo, /Recibe tu pedido y paga en efectivo al recibirlo/);
  const pie = t.pagina.locator('footer:not(dialog *)');
  await contiene(pie, 'Tienda en línea en El Salvador');
  await contiene(pie, new RegExp('©\\s*' + new Date().getFullYear()));
});

prueba('en un celular se ven las categorías sin desplazarse y la cabecera se queda arriba al bajar', { catalogo: 'real' }, async (t) => {
  await t.abrir();
  const caja = await t.el('categorias').boundingBox();
  assert.ok(caja.y + caja.height <= 844, 'las categorías deben verse en la primera pantalla (terminan en ' + (caja.y + caja.height) + ')');
  await t.pagina.evaluate(() => window.scrollTo(0, 2500));
  await hasta(async () => {
    const boton = await t.el('boton-carrito').boundingBox();
    assert.ok(boton && boton.y >= 0 && boton.y < 160, 'el botón del carrito sigue a la vista');
  });
});

prueba('cambiar de categoría estando abajo lleva de vuelta al inicio de los resultados', { catalogo: 'real' }, async (t) => {
  await t.abrir();
  await t.pagina.evaluate(() => window.scrollTo(0, document.body.scrollHeight * 0.6));
  await t.el('categoria-' + REAL.categorias[1].id).evaluate((e) => (e.matches('a, button') ? e : e.querySelector('a, button')).click());
  await t.categoriaActiva(REAL.categorias[1].id);
  await hasta(async () => {
    const caja = await t.el('contador-resultados').boundingBox();
    assert.ok(caja && caja.y >= 0 && caja.y < 844, 'la barra de resultados debe quedar a la vista');
  });
});

prueba('la cuadrícula tiene 2 columnas en celular, 3 en tableta y 4 en escritorio', async (t) => {
  await t.abrir();
  for (const [ancho, columnas] of [[390, 2], [768, 3], [1440, 4]]) {
    await t.pagina.setViewportSize({ width: ancho, height: 900 });
    await hasta(async () => {
      const izquierdas = await t.fichas.evaluateAll((f) => f.map((e) => Math.round(e.getBoundingClientRect().left)));
      assert.equal(new Set(izquierdas).size, columnas, 'columnas a ' + ancho + ' px');
    });
  }
});

prueba('solo se muestran los contactos configurados y con dirección https', {
  config: { contacto: { whatsapp: '7123-4567', instagram: 'https://www.instagram.com/kbal', facebook: '', tiktok: 'javascript:alert(1)' } }
}, async (t) => {
  await t.abrir();
  const enlaces = await t.pagina.locator('footer:not(dialog *) a').evaluateAll((a) => a.map((e) => ({ href: e.getAttribute('href'), target: e.target, rel: e.rel })));
  const externos = enlaces.filter((e) => /instagram|wa\.me/.test(e.href));
  assert.ok(externos.some((e) => e.href === 'https://www.instagram.com/kbal'), 'Instagram');
  assert.ok(externos.some((e) => e.href.startsWith('https://wa.me/50371234567')), 'WhatsApp con el código de país');
  externos.forEach((e) => {
    assert.equal(e.target, '_blank');
    assert.match(e.rel, /noopener/);
  });
  const todos = await t.pagina.locator('a[href]').evaluateAll((a) => a.map((e) => e.getAttribute('href')).join(' '));
  assert.doesNotMatch(todos, /javascript:/i);
  assert.doesNotMatch(await texto(t.pagina.locator('footer:not(dialog *)')), /facebook|tiktok/i, 'lo vacío o inválido no se muestra');
});

prueba('la franja de demostración sale en todas las vistas mientras no haya correo configurado', {
  carrito: [{ id: 'mouse', opciones: {}, cantidad: 1 }]
}, async (t) => {
  await t.abrir();
  await contiene(t.el('franja-demo'), 'Modo demostración: esta tienda todavía no envía pedidos. Falta configurar el correo en configuracion.js.');
  await visible(t.el('franja-demo'));
  await t.ir('#/pagar');
  await visible(t.el('vista-pagar'));
  await visible(t.el('franja-demo'));
});

prueba('con el correo configurado no hay franja de demostración', { config: { pedidos: FORMSUBMIT }, pantalla: ESCRITORIO }, async (t) => {
  await t.abrir();
  await t.muestraProductos(filtrar({}));
  await oculto(t.el('franja-demo'));
});

prueba('una categoría nueva agregada por el dueño aparece y filtra', {
  catalogo: {
    categorias: CATEGORIAS.concat({ id: 'mascotas', nombre: 'Mascotas felices' }),
    productos: PRODUCTOS.concat({ id: 'correa', nombre: 'Correa para perro', categoria: 'mascotas', precio: 6.5 })
  }
}, async (t) => {
  await t.abrir();
  await contiene(t.el('categoria-mascotas'), 'Mascotas felices');
  await t.el('categoria-mascotas').click();
  await hasta(async () => assert.deepEqual(await t.idsVisibles(), ['correa']));
  await contiene(t.enFicha('correa', 'precio'), '$6.50');
});
