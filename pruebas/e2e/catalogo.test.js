'use strict';
/* Catálogo: productos, categorías, orden, búsqueda y contenido fijo de la portada. */
const {
  N, assert, prueba, hasta, limpio, visible, oculto, texto, textoEs, contiene, tieneFoco, enfocado,
  REAL, VISIBLES, PRUEBA, PRODUCTOS, CATEGORIAS, WEB3FORMS, EXITO, MOVIL, ESCRITORIO, producto, catalogoDe, TANDA,
  QUIETO, CELULARES, centro, dobleToque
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

prueba('el botón de la ficha depende del producto: «+» para agregar, «Elegir» si hay opciones, o Agotado', async (t) => {
  await t.abrir();
  const boton = async (id) => {
    const el = t.enFicha(id, 'agregar');
    return [await texto(el), await el.getAttribute('aria-label'), await el.locator('use').getAttribute('href')];
  };
  await visible(t.fichas.first());
  assert.deepEqual(await boton('mouse'), ['Agregar', 'Agregar Mouse ergonómico al carrito', '#i-mas']);
  assert.deepEqual(await boton('camiseta'), ['Elegir', 'Elegir opciones de Camiseta básica de algodón', '#i-opciones']);
  assert.deepEqual(await boton('gorra-agotada'), ['Agotado', 'Agotado: Gorra de colección', '#i-menos']);
  const ancho = (id) => t.enFicha(id, 'agregar').locator('[data-parte="accion"]').evaluate((e) => e.getBoundingClientRect().width);
  assert.ok(await ancho('camiseta') > 20, '«Elegir» se lee');
  assert.ok(await ancho('mouse') <= 1, '«Agregar» lo dice el «+»');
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
  assert.deepEqual(fichas.map((f) => f[0]), ['categoria-todos'].concat(VISIBLES.map((c) => 'categoria-' + c.id)));
  fichas.forEach((f, i) => assert.ok(f[1].includes(i ? VISIBLES[i - 1].nombre : 'Todos'), f.join(': ')));
  await t.categoriaActiva('todos');
});

const CON_ICONO = ['tecnologia', 'hogar', 'cocina', 'ecologicos', 'cuidado-personal', 'ropa-accesorios', 'oficina', 'deportes-gym',
  'auto', 'mascotas', 'juguetes', 'salud', 'herramientas', 'viaje'];
prueba('cada categoría lleva su propio ícono, y una que la tienda no conoce lleva el genérico', {
  catalogo: {
    categorias: CON_ICONO.concat('inventada').map((id) => ({ id: id, nombre: 'De ' + id })),
    productos: CON_ICONO.concat('inventada').map((id) => ({ id: 'algo-de-' + id, nombre: 'Algo de ' + id, categoria: id, precio: 5 }))
  }
}, async (t) => {
  await t.abrir();
  const iconos = await t.el('categorias').locator('use').evaluateAll((lista) => lista.map((uso) => {
    const dibujo = uso.getBBox();
    return [uso.getAttribute('href'), dibujo.width > 5 && dibujo.height > 5];
  }));
  assert.deepEqual(iconos.slice(-15), CON_ICONO.concat('categoria').map((id) => ['#i-' + id, true]), 'el ícono y si dibuja algo');
});

prueba('cada categoría filtra sus productos, cambia la ruta, el título y el contador', { catalogo: 'real' }, async (t) => {
  await t.abrir();
  for (const c of VISIBLES) {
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
  await t.tituloEs('Kbal — Tienda en línea en El Salvador');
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
    const categoria = VISIBLES[0].id;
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

[
  ['un teléfono', { width: 390, height: 844 }],
  ['un teléfono girado', { width: 844, height: 390 }],
  ['una computadora con zoom al 200 %', { width: 683, height: 384 }]
].forEach(([donde, pantalla]) => {
  prueba('en ' + donde + ' los resultados de la búsqueda quedan a la vista', { pantalla: pantalla }, async (t) => {
    await t.abrir();
    await visible(t.fichas.first());
    await t.buscar('gorra');
    await t.muestraProductos([producto('gorra-agotada')]);
    await hasta(async () => {
      const cabecera = await t.pagina.locator('#cabecera-barra').boundingBox();
      const conteo = await t.el('contador-resultados').boundingBox();
      const ficha = await t.fichas.first().boundingBox();
      assert.ok(conteo.y >= cabecera.y + cabecera.height, 'la cabecera no tapa el conteo, que empieza en ' + conteo.y);
      assert.ok(ficha.y < pantalla.height * 0.6, 'la primera ficha empieza en ' + ficha.y + ' de ' + pantalla.height);
    });
  });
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
  await contiene(vista, 'Elige lo que te guste, dinos dónde entregarlo y paga cuando lo recibas.');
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
  await t.el('categoria-' + VISIBLES[1].id).evaluate((e) => (e.matches('a, button') ? e : e.querySelector('a, button')).click());
  await t.categoriaActiva(VISIBLES[1].id);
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

prueba('la franja de demostración sale en todas las vistas mientras no se activen los pedidos', {
  carrito: [{ id: 'mouse', opciones: {}, cantidad: 1 }]
}, async (t) => {
  await t.abrir();
  await contiene(t.el('franja-demo'), 'Modo demostración: esta tienda todavía no envía pedidos. Falta activarlos en configuracion.js.');
  await visible(t.el('franja-demo'));
  await t.ir('#/pagar');
  await visible(t.el('vista-pagar'));
  await visible(t.el('franja-demo'));
});

prueba('con los pedidos activados no hay franja de demostración', { config: { pedidos: WEB3FORMS }, pantalla: ESCRITORIO }, async (t) => {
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

// ------------------------------------------------------------------------------------------------
//  Búsqueda como la escribe la gente
// ------------------------------------------------------------------------------------------------
const VARIADO = PRODUCTOS.concat(
  { id: 'gorra', nombre: 'Gorra ajustable', categoria: 'ropa-accesorios', precio: 8.99, opciones: [{ nombre: 'Color', valores: ['Negro', 'Beige'] }] },
  { id: 'reloj', nombre: 'Reloj clásico', categoria: 'ropa-accesorios', precio: 24.99 },
  { id: 'luces', nombre: 'Guirnalda de luces', categoria: 'hogar', precio: 9.99 },
  { id: 'bateria', nombre: 'Batería portátil', categoria: 'tecnologia', precio: 22.99, descripcion: 'Un power bank de 10,000 mAh con puerto USB-C.' }
);
[
  ['en plural', { gorras: ['gorra', 'gorra-agotada'], relojes: ['reloj'], camisetas: ['camiseta'], 'lámparas': ['lampara'], cargadores: ['cargador'] }],
  ['en singular lo que se llama en plural', { luz: ['lampara', 'luces'], cepillo: ['cepillos'], 'audífono inalámbrico': ['audifonos'] }],
  ['con el color o la talla, en femenino o en plural', { 'camiseta negra': ['camiseta'], 'camisetas negras XL': ['camiseta'], 'gorra negra': ['gorra'], 'audífonos blancos': ['audifonos'],
    'gorra de color negro': ['gorra'], 'camiseta talla M': ['camiseta'] }],
  ['con artículos y signos', { 'la lámpara de mesa': ['lampara'], 'una lámpara para el hogar': ['lampara'], '¿relojes?': ['reloj'], 'audífonos.': ['audifonos'] }],
  ['junto lo que va separado', { powerbank: ['bateria'], 'power-bank': ['bateria'], usbc: ['bateria'], '10000 mah': ['bateria'], 'powerbank usbc': ['bateria'] }]
].forEach(([como, busquedas]) => {
  prueba('encuentra el producto aunque se escriba ' + como, { catalogo: VARIADO }, async (t) => {
    await t.abrir();
    for (const termino of Object.keys(busquedas)) {
      await t.control('buscador').fill(termino);
      await hasta(async () => assert.deepEqual(await t.idsVisibles(), busquedas[termino], '«' + termino + '»'));
    }
  });
});

prueba('las palabras cortas también se encuentran en plural y en femenino', {
  catalogo: [
    { id: 'vela', nombre: 'Vela aromática', categoria: 'hogar', precio: 5 },
    { id: 'taza', nombre: 'Taza de cerámica', categoria: 'hogar', precio: 6, opciones: [{ nombre: 'Color', valores: ['Rojo', 'Azul'] }] }
  ]
}, async (t) => {
  await t.abrir();
  for (const [termino, esperado] of [['velas', 'vela'], ['tazas', 'taza'], ['taza roja', 'taza'], ['tazas azules', 'taza']]) {
    await t.control('buscador').fill(termino);
    await hasta(async () => assert.deepEqual(await t.idsVisibles(), [esperado], '«' + termino + '»'));
  }
});

prueba('un color que el producto no tiene no lo encuentra', { catalogo: VARIADO }, async (t) => {
  await t.abrir();
  await t.buscar('gorra morada');
  await visible(t.el('sin-resultados'));
});

// ------------------------------------------------------------------------------------------------
//  «Atrás», «adelante», recargar y volver
// ------------------------------------------------------------------------------------------------
const OTRA_PAGINA = '404.html'; // hace de página ajena a la tienda (Instagram, WhatsApp…)
// Un catálogo largo, para poder bajar: 30 espejos (hogar) y 20 libretas (oficina) con precios revueltos
const LARGO = Array.from({ length: 50 }, (_, i) => ({
  id: 'producto-' + i, nombre: (i % 5 < 3 ? 'Espejo número ' : 'Libreta número ') + (i + 1), categoria: i % 5 < 3 ? 'hogar' : 'oficina', precio: 5 + (i * 7) % 50
}));
const DEL_LARGO = N.prepararCatalogo(LARGO, CATEGORIAS);
const altura = (t) => t.pagina.evaluate(() => Math.round(window.scrollY));
const alturaEs = (t, y, mensaje) => hasta(async () => {
  const ahora = await altura(t);
  assert.ok(Math.abs(ahora - y) <= 2, (mensaje || 'posición de la página') + ': se esperaba ' + y + ' y está en ' + ahora);
});
const terminoEs = (t, termino) => hasta(async () => assert.equal(await t.control('buscador').inputValue(), termino, 'texto del buscador'));
/**
 * Las letras de la tienda llegan antes que app.js, ahora y al recargar. Si llegan justo después de recuperar la altura,
 * lo de arriba cambia de alto y el navegador corre la página unos píxeles para que se siga viendo lo mismo.
 */
async function letrasPrimero(t) {
  const cargarlas = () => t.pagina.evaluate(async () => {
    while (!document.fonts.size) await new Promise((listo) => requestAnimationFrame(listo));
    await Promise.all(Array.from(document.fonts, (letra) => letra.load()));
  });
  await cargarlas();
  await t.pagina.route('**/recursos/app.js', async (ruta) => {
    await cargarlas().catch(() => {});
    await ruta.continue().catch(() => {});
  });
}
async function bajar(t, y) {
  await visible(t.fichas.first());
  await letrasPrimero(t);
  await t.pagina.evaluate((d) => window.scrollTo(0, d), y);
  await alturaEs(t, y);
}

prueba('la ✕ del buscador borra lo escrito sin mandar la página hasta arriba', { catalogo: LARGO }, async (t) => {
  await t.abrir();
  await t.buscar('espejo');
  await t.muestraProductos(filtrar({ busqueda: 'espejo' }, DEL_LARGO));
  const resultados = await altura(t);
  assert.ok(resultados > 100, 'la búsqueda bajó hasta los resultados');
  await t.el('borrar-busqueda').tap();
  await t.muestraProductos(filtrar({}, DEL_LARGO));
  await enfocado(t.control('buscador'));
  await alturaEs(t, resultados);
});

prueba('«atrás» quita la búsqueda sin salir de la tienda y «adelante» la repone', async (t) => {
  await t.pagina.goto(t.base + OTRA_PAGINA);
  await t.abrir();
  await t.buscar('yoga');
  await t.muestraProductos([producto('mat')]);
  await t.pagina.goBack();
  await t.muestraProductos(filtrar({}), 'vuelve todo el catálogo');
  await terminoEs(t, '');
  await oculto(t.el('borrar-busqueda'));
  await t.pagina.goForward();
  await t.muestraProductos([producto('mat')], '«adelante» repone la búsqueda');
  await terminoEs(t, 'yoga');
  await visible(t.el('borrar-busqueda'));
  await t.pagina.goBack();
  await t.pagina.goBack();
  assert.match(t.pagina.url(), new RegExp(OTRA_PAGINA), 'el siguiente «atrás» sí sale');
});

prueba('una búsqueda hecha desde una categoría: «atrás» devuelve a la categoría, donde estaba', { catalogo: LARGO }, async (t) => {
  const enHogar = filtrar({ categoria: 'hogar' }, DEL_LARGO);
  await t.abrir();
  await t.el('categoria-hogar').click();
  await t.muestraProductos(enHogar);
  await bajar(t, 900);
  const caja = await t.control('buscador').boundingBox();
  await t.pagina.touchscreen.tap(caja.x + 60, caja.y + 20); // con .tap(), Playwright movería la página
  await t.pagina.keyboard.type('libreta'); // letra a letra: la página no debe moverse con cada una
  await t.muestraProductos(filtrar({ busqueda: 'libreta' }, DEL_LARGO));
  await t.rutaEs('#/');
  assert.ok(await t.fichas.first().evaluate((f) => f.getBoundingClientRect().top < window.innerHeight / 2), 'los resultados quedan a la vista');
  await t.pagina.goBack();
  await t.rutaEs('#/categoria/hogar');
  await t.muestraProductos(enHogar);
  await t.categoriaActiva('hogar');
  await terminoEs(t, '');
  await alturaEs(t, 900);
});

prueba('corregir lo buscado no gasta un «atrás» por cada letra', async (t) => {
  await t.abrir('#/categoria/oficina');
  await t.buscar('lamp');
  await t.muestraProductos([producto('lampara')]);
  await t.control('buscador').pressSequentially('ara');
  await terminoEs(t, 'lampara');
  await t.control('buscador').fill('yoga');
  await t.muestraProductos([producto('mat')]);
  await t.pagina.goBack();
  await t.rutaEs('#/categoria/oficina');
  await t.muestraProductos(filtrar({ categoria: 'oficina' }));
});

prueba('cada entrada del historial recuerda su búsqueda, también al pasar por categorías, un producto y el carrito', async (t) => {
  await t.abrir();
  await t.buscar('ca');
  await t.muestraProductos(filtrar({ busqueda: 'ca' }));
  await t.el('categoria-tecnologia').click();
  const enTecnologia = filtrar({ busqueda: 'ca', categoria: 'tecnologia' });
  await t.muestraProductos(enTecnologia);
  await t.abrirProducto('cargador');
  await t.pagina.goBack();
  await oculto(t.ventana);
  await t.abrirCarrito();
  await t.pagina.goBack();
  await oculto(t.panel);
  await t.muestraProductos(enTecnologia, 'las ventanas no cambian lo que hay detrás');
  await t.el('borrar-busqueda').click();
  await t.muestraProductos(filtrar({ categoria: 'tecnologia' }));
  await t.pagina.goBack();
  await t.rutaEs('#/');
  await t.muestraProductos(filtrar({ busqueda: 'ca' }));
  await terminoEs(t, 'ca');
  await t.pagina.goBack();
  await t.muestraProductos(filtrar({}));
  await terminoEs(t, '');
  await t.pagina.goForward();
  await t.pagina.goForward();
  await t.rutaEs('#/categoria/tecnologia');
  await t.muestraProductos(filtrar({ categoria: 'tecnologia' }));
  await terminoEs(t, '');
});

prueba('en la primera visita, tocar el logotipo no gasta un «atrás»', async (t) => {
  await t.pagina.goto(t.base + OTRA_PAGINA);
  await t.abrir('');
  await t.muestraProductos(filtrar({}));
  await t.pagina.locator('header a[href="#/"]').click();
  await t.pagina.goBack();
  assert.match(t.pagina.url(), new RegExp(OTRA_PAGINA));
});

prueba('buscar y borrar varias veces gasta un solo «atrás»', async (t) => {
  await t.pagina.goto(t.base + OTRA_PAGINA);
  await t.abrir('');
  for (const [termino, id] of [['yoga', 'mat'], ['lampara', 'lampara'], ['mouse', 'mouse']]) {
    await t.buscar(termino);
    await t.muestraProductos([producto(id)]);
    await t.el('borrar-busqueda').click();
    await t.muestraProductos(filtrar({}));
  }
  await t.pagina.goBack();
  await t.rutaEs('#/');
  await t.muestraProductos(filtrar({}));
  await t.pagina.goBack();
  assert.match(t.pagina.url(), new RegExp(OTRA_PAGINA));
});

[
  ['el logotipo', 'yoga', ['mat'], (t) => t.pagina.locator('#marca').click()],
  ['«Ver todos los productos»', 'zzzz', [], (t) => t.el('ver-todos').click()]
].forEach(([caso, termino, ids, tocar]) => {
  prueba('después de buscar, ' + caso + ' muestra toda la tienda y «atrás» vuelve a los resultados', async (t) => {
    await t.abrir();
    await t.buscar(termino);
    await t.muestraProductos(ids.map(producto));
    await tocar(t);
    await t.muestraProductos(filtrar({}));
    await t.rutaEs('#/');
    await terminoEs(t, '');
    await t.pagina.goBack();
    await t.muestraProductos(ids.map(producto));
    await terminoEs(t, termino);
    await t.pagina.goBack();
    await t.muestraProductos(filtrar({}));
    await terminoEs(t, '');
  });
});

prueba('tocar un enlace a donde ya está el cliente no borra lo que esa entrada del historial recuerda', async (t) => {
  await t.abrir('#/categoria/oficina');
  await t.muestraProductos(filtrar({ categoria: 'oficina' }));
  const recuerdo = () => t.pagina.evaluate(() => history.state);
  const antes = await recuerdo();
  // Firefox le quitaría el recuerdo a la entrada: la tienda debe detener el enlace antes
  const detenido = await t.el('categoria-oficina').evaluate((enlace) => {
    let detuvo;
    window.addEventListener('click', (evento) => { detuvo = evento.defaultPrevented; }, { once: true });
    enlace.click();
    return detuvo;
  });
  assert.equal(detenido, true);
  assert.deepEqual(await recuerdo(), antes);
  await t.muestraProductos(filtrar({ categoria: 'oficina' }));
});

prueba('si toca el carrito apenas termina de escribir, se abre y al cerrarlo la búsqueda sigue puesta', { reloj: true }, async (t) => {
  await t.abrir('#/categoria/oficina');
  await t.muestraProductos(filtrar({ categoria: 'oficina' }));
  await t.control('buscador').fill('lampara');
  await t.el('boton-carrito').click();
  await visible(t.panel);
  await t.pagina.clock.runFor(1000);
  await t.muestraProductos([producto('lampara')], 'detrás ya se buscó');
  assert.ok(await t.panel.isVisible(), 'el carrito sigue abierto');
  await t.rutaEs('#/carrito');
  await t.enPanel('carrito-cerrar').click();
  await oculto(t.panel);
  await t.muestraProductos([producto('lampara')]);
  await terminoEs(t, 'lampara');
});

prueba('si toca una categoría apenas termina de escribir, se aplican las dos cosas', { reloj: true }, async (t) => {
  await t.abrir();
  await visible(t.fichas.first());
  await t.control('buscador').fill('ca');
  await t.el('categoria-tecnologia').click();
  await t.pagina.clock.runFor(1000);
  await t.rutaEs('#/categoria/tecnologia');
  await t.muestraProductos(filtrar({ busqueda: 'ca', categoria: 'tecnologia' }));
});

prueba('si toca la categoría en la que ya estaba apenas termina de escribir, busca dentro de ella', { reloj: true }, async (t) => {
  await t.abrir('#/categoria/tecnologia');
  await t.muestraProductos(filtrar({ categoria: 'tecnologia' }));
  await t.control('buscador').fill('ca');
  await t.el('categoria-tecnologia').click();
  await t.pagina.clock.runFor(1000);
  await t.rutaEs('#/categoria/tecnologia');
  await t.muestraProductos(filtrar({ busqueda: 'ca', categoria: 'tecnologia' }));
});

prueba('borrar lo escrito antes de que se busque no gasta un «atrás»', { reloj: true }, async (t) => {
  await t.pagina.goto(t.base + OTRA_PAGINA);
  await t.abrir();
  await visible(t.fichas.first());
  await t.control('buscador').fill('lampara');
  await t.el('borrar-busqueda').click();
  await t.pagina.clock.runFor(1000);
  await t.muestraProductos(filtrar({}));
  await t.pagina.goBack();
  assert.match(t.pagina.url(), new RegExp(OTRA_PAGINA));
});

const alVolver = {
  'recargar la página': (t) => t.pagina.reload(),
  'volver desde otra página': async (t) => {
    await t.pagina.goto(t.base + OTRA_PAGINA);
    await t.pagina.goBack();
  }
};
Object.keys(alVolver).forEach((como) => {
  prueba('al ' + como + ' siguen la búsqueda, el orden y la altura', { catalogo: LARGO }, async (t) => {
    const espejos = filtrar({ busqueda: 'espejos', orden: 'precio-asc' }, DEL_LARGO);
    await t.abrir();
    await t.buscar('espejos');
    await t.ordenar('Precio: menor a mayor');
    await t.muestraProductos(espejos);
    await bajar(t, 1200);
    await alVolver[como](t);
    await t.muestraProductos(espejos);
    await terminoEs(t, 'espejos');
    assert.equal(await t.control('orden').inputValue(), 'precio-asc');
    await alturaEs(t, 1200);
    await t.pagina.goBack();
    await t.muestraProductos(filtrar({ orden: 'precio-asc' }, DEL_LARGO), '«atrás» sigue quitando la búsqueda');
    await terminoEs(t, '');
  });
});

prueba('si el celular descarta la pestaña, al volver siguen la altura y el orden', { catalogo: LARGO }, async (t) => {
  // Android descarta la pestaña sin avisar: solo llega visibilitychange, nunca pagehide
  await t.pagina.addInitScript(() => window.addEventListener('pagehide', (e) => e.stopImmediatePropagation(), true));
  await t.abrir();
  await t.ordenar('Nombre (A–Z)');
  await bajar(t, 1500);
  await t.pagina.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await t.pagina.reload();
  await t.muestraProductos(filtrar({ orden: 'nombre' }, DEL_LARGO));
  await alturaEs(t, 1500);
});

prueba('recargar con un producto abierto conserva la altura de la lista que hay detrás', { catalogo: LARGO }, async (t) => {
  await t.abrir();
  await bajar(t, 1600);
  await t.pagina.evaluate(() => { location.hash = '#/producto/producto-20'; });
  await visible(t.ventana);
  await t.pagina.reload();
  await visible(t.ventana);
  await t.pagina.goBack();
  await oculto(t.ventana);
  await alturaEs(t, 1600);
});

prueba('después de recargar en el pago, «atrás» devuelve a la altura del catálogo donde estaba', {
  catalogo: LARGO, carrito: [{ id: 'producto-1', opciones: {}, cantidad: 1 }]
}, async (t) => {
  await t.abrir();
  await bajar(t, 1800);
  await t.ir('#/pagar');
  await visible(t.el('vista-pagar'));
  await t.pagina.reload();
  await visible(t.el('vista-pagar'));
  await t.pagina.goBack();
  await visible(t.el('vista-catalogo'));
  await alturaEs(t, 1800);
});

prueba('en Safari, volver desde otra página (de la memoria del navegador) deja la lista a la misma altura', { catalogo: LARGO }, async (t) => {
  await t.abrir();
  await bajar(t, 1500);
  await t.pagina.evaluate(() => { // lo que hace Safari: guarda la página entera y la devuelve arriba del todo
    window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true }));
    window.scrollTo(0, 0);
    window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
  });
  await alturaEs(t, 1500);
});

prueba('en Safari, volver desde otra página conserva lo buscado, aunque el navegador vacíe el buscador', async (t) => {
  await t.abrir();
  await t.buscar('yoga');
  await t.muestraProductos([producto('mat')]);
  await t.pagina.evaluate(() => { // Safari lo vacía justo después de avisar que la página volvió
    window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true }));
    window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
    document.getElementById('buscar').value = '';
  });
  await terminoEs(t, 'yoga');
  await t.muestraProductos([producto('mat')]);
});

// ------------------------------------------------------------------------------------------------
//  Con cientos de productos la lista se pinta por tandas
// ------------------------------------------------------------------------------------------------
const CIENTOS = catalogoDe(400);
const DE_CIENTOS = N.prepararCatalogo(CIENTOS, CATEGORIAS);
const idsDe = (filtros) => filtrar(filtros || {}, DE_CIENTOS).map((p) => p.id);
/** Están pintadas las primeras n fichas de esa lista, sin saltarse ni repetir ninguna. */
const hayFichas = (t, n, filtros, mensaje) => hasta(async () => assert.deepEqual(await t.idsVisibles(), idsDe(filtros).slice(0, n), mensaje));

/** Baja la página como con el dedo hasta donde se pueda. Devuelve las veces que se vio el final antes de que llegaran las fichas. */
const deslizar = (t) => t.pagina.evaluate(async (total) => {
  const cuadricula = document.getElementById('cuadricula');
  let huecos = 0;
  for (let antes = -1; antes !== window.scrollY;) {
    antes = window.scrollY;
    window.scrollBy(0, 500);
    const seVeElFinal = cuadricula.getBoundingClientRect().bottom < window.innerHeight;
    if (seVeElFinal && cuadricula.childElementCount < total && document.getElementById('ver-mas').hidden) huecos += 1;
    await new Promise((listo) => requestAnimationFrame(() => requestAnimationFrame(listo)));
  }
  return huecos;
}, CIENTOS.length);

/** Dónde va el cliente: la altura de la página, cuántas fichas hay y cuál tiene a media pantalla. */
const dondeVa = (t) => t.pagina.evaluate(() => {
  const fichas = Array.from(document.getElementById('cuadricula').children);
  const enMedio = fichas.find((f) => f.getBoundingClientRect().bottom > window.innerHeight / 2);
  return { altura: Math.round(window.scrollY), fichas: fichas.length, enMedio: enMedio && enMedio.textContent.match(/número \d+/)[0] };
});
const sigueEn = (t, lugar, mensaje) => hasta(async () => assert.deepEqual(await dondeVa(t), lugar, mensaje));

const LEJANO = idsDe()[230];
/** El cliente ya tocó «Ver más productos» y va por la ficha 231. Devuelve dónde quedó. */
async function irLejos(t) {
  await hayFichas(t, TANDA);
  await letrasPrimero(t);
  await t.deslizarHasta(5 * TANDA);
  await t.ficha(LEJANO).evaluate((f) => f.scrollIntoView({ block: 'center' }));
  await hayFichas(t, 6 * TANDA, {}, 'cerca del final llega otra tanda');
  const lugar = await dondeVa(t);
  assert.equal(lugar.enMedio, 'número 231');
  return lugar;
}

[['un celular', MOVIL], ['una computadora', ESCRITORIO]].forEach(([donde, pantalla]) => {
  prueba('en ' + donde + ' se pinta solo la primera tanda y el contador dice cuántos productos hay en total', { catalogo: CIENTOS, pantalla: pantalla }, async (t) => {
    await t.abrir();
    await hayFichas(t, TANDA);
    await textoEs(t.el('contador-resultados'), '400 productos');
    await t.pagina.waitForTimeout(300);
    assert.equal(await t.fichas.count(), TANDA, 'sin deslizar no llegan más');
    await oculto(t.el('ver-mas'));
  });
});

prueba('al deslizar llegan solas tres tandas seguidas; después las trae «Ver más productos» y el pie queda al alcance', { catalogo: CIENTOS }, async (t) => {
  await t.abrir();
  await hayFichas(t, TANDA);
  await letrasPrimero(t);
  await t.pagina.evaluate(() => {
    window.llegadas = []; // de a cuántas llegan; lo que ya estaba no se quita, no se mueve ni se vuelve a crear
    new MutationObserver((cambios) => cambios.forEach((c) => window.llegadas.push(
      c.removedNodes.length || c.nextSibling ? 'cambió lo que ya estaba' : c.addedNodes.length))).observe(document.getElementById('cuadricula'), { childList: true });
    window.saltos = []; // lo que se ve no cambia de lugar (al tocar el botón, lo de abajo sí baja)
    new PerformanceObserver((lista) => lista.getEntries().filter((e) => !e.hadRecentInput).forEach((e) => window.saltos.push(e.value))).observe({ type: 'layout-shift' });
  });
  const llegaAlPie = () => hasta(async () => assert.ok(
    await t.pagina.locator('footer:not(dialog *)').evaluate((pie) => pie.getBoundingClientRect().bottom <= window.innerHeight + 1), 'se ve el final del pie'));
  for (const [solas, conElBoton] of [[4 * TANDA, 5 * TANDA], [8 * TANDA, 400]]) {
    assert.equal(await deslizar(t), 0, 'al deslizar no se ve un hueco');
    await hayFichas(t, solas);
    await llegaAlPie();
    await t.pagina.waitForTimeout(300);
    assert.equal(await t.fichas.count(), solas, 'sin tocar el botón no llegan más');
    await textoEs(t.el('ver-mas'), 'Ver más productos');
    assert.ok((await t.el('ver-mas').boundingBox()).height >= 44, 'se puede tocar cómodamente');
    await t.el('ver-mas').tap();
    await hayFichas(t, conElBoton);
    await oculto(t.el('ver-mas'));
  }
  await deslizar(t);
  await llegaAlPie();
  await textoEs(t.el('contador-resultados'), '400 productos');
  assert.deepEqual(await t.pagina.evaluate(() => window.llegadas), [48, 48, 48, 48, 48, 48, 48, 16]);
  assert.deepEqual(await t.pagina.evaluate(() => window.saltos), []);
});

prueba('si el cliente salta al final antes de que lleguen las fichas, aparecen ahí mismo y no escondidas más arriba', {
  catalogo: CIENTOS, pantalla: { width: 844, height: 390 } // un teléfono girado: en el final de la página no cabe ninguna ficha
}, async (t) => {
  await t.abrir();
  await hayFichas(t, TANDA);
  await letrasPrimero(t);
  const final = await t.pagina.evaluate(() => {
    window.scrollTo(0, document.documentElement.scrollHeight);
    return Math.round(window.scrollY);
  });
  await hayFichas(t, 2 * TANDA);
  assert.equal(await altura(t), final);
  assert.ok(await t.fichas.evaluateAll((f) => f.some((e) => e.getBoundingClientRect().top < window.innerHeight && e.getBoundingClientRect().bottom > 0)), 'se ven fichas');
});

[
  ['tocar', MOVIL, (t) => t.el('ver-mas').tap()],
  ['pulsar con el teclado', ESCRITORIO, (t) => t.pagina.keyboard.press('Enter')]
].forEach(([como, pantalla, activar]) => {
  prueba('al ' + como + ' «Ver más productos» el foco pasa a la primera ficha nueva y la página no se mueve', { catalogo: CIENTOS, pantalla: pantalla }, async (t) => {
    await t.abrir();
    await hayFichas(t, TANDA);
    await t.deslizarHasta(4 * TANDA);
    const primera = idsDe()[4 * TANDA];
    await t.el('ver-mas').evaluate((boton) => { // apenas asoma abajo, como cuando se acaba de llegar a él
      boton.focus();
      window.scrollBy(0, Math.round(boton.getBoundingClientRect().bottom - window.innerHeight + 12));
    });
    const antes = await altura(t);
    await activar(t);
    await enfocado(t.enFicha(primera, 'enlace-producto'));
    assert.equal(await altura(t), antes);
    assert.ok(await t.ficha(primera).evaluate((f) => f.getBoundingClientRect().top < window.innerHeight), 'la primera ficha nueva está a la vista');
    await t.pagina.keyboard.press('Tab');
    await enfocado(t.enFicha(primera, 'agregar'), 'Tab sigue desde ahí');
  });
});

prueba('un producto abierto por su dirección después de tocar «Ver más productos» devuelve el foco a donde estaba, no a ese botón', { catalogo: CIENTOS }, async (t) => {
  await t.abrir();
  await hayFichas(t, TANDA);
  await t.deslizarHasta(8 * TANDA); // tocó el botón una vez, siguió bajando y ya salió de nuevo
  await visible(t.el('ver-mas'));
  await t.ir('#/producto/' + LEJANO);
  await visible(t.ventana);
  await t.pagina.keyboard.press('Escape');
  await oculto(t.ventana);
  await enfocado(t.enFicha(idsDe()[4 * TANDA], 'enlace-producto'));
});

Object.keys(CELULARES).forEach((celular) => {
  prueba('en ' + celular + ', un doble toque en «Ver más productos» no abre la ficha que aparece debajo del dedo', { catalogo: CIENTOS, contexto: QUIETO }, async (t) => {
    await CELULARES[celular](t);
    await t.abrir();
    await hayFichas(t, TANDA);
    await t.deslizarHasta(4 * TANDA);
    await t.el('ver-mas').evaluate((boton) => boton.scrollIntoView({ block: 'center' }));
    const [x, y] = await centro(t.el('ver-mas'));
    assert.equal(await dobleToque(t, [x - 60, y], () => oculto(t.el('ver-mas'))), 'enlace-producto'); // en el centro no hay ficha
    await t.pagina.waitForTimeout(300);
    await oculto(t.ventana);
    await t.rutaEs('#/');
    await hayFichas(t, 5 * TANDA);
  });
});

prueba('sin IntersectionObserver las tandas llegan solo con el botón', { catalogo: catalogoDe(130) }, async (t) => {
  await t.pagina.addInitScript(() => { delete window.IntersectionObserver; });
  await t.abrir();
  for (const n of [48, 96, 130]) {
    await hasta(async () => assert.equal(await t.fichas.count(), n));
    await t.pagina.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await t.pagina.waitForTimeout(200);
    assert.equal(await t.fichas.count(), n, 'deslizar no trae más');
    assert.equal(await t.el('ver-mas').isVisible(), n < 130, 'el botón está mientras falte algo');
    if (n < 130) await t.el('ver-mas').tap();
  }
});

prueba('recién publicada, con el index.html anterior (sin el botón) guardado en el navegador, la tienda abre y llegan todas las fichas', {
  catalogo: catalogoDe(250)
}, async (t) => {
  await t.pagina.route(t.base, async (ruta) => {
    const respuesta = await ruta.fetch();
    await ruta.fulfill({ response: respuesta, body: (await respuesta.text()).replace(/<button[^>]*id="ver-mas".*?<\/button>/, '') });
  });
  await t.abrir();
  await hasta(async () => assert.equal(await t.fichas.count(), TANDA));
  assert.equal(await t.el('ver-mas').count(), 0, 'la página no trae el botón');
  await t.deslizarHasta(250);
});

prueba('al cerrar un producto lejano la lista sigue exactamente donde iba y el foco vuelve a su ficha', { catalogo: CIENTOS }, async (t) => {
  await t.abrir();
  const lugar = await irLejos(t);
  for (const [como, cerrar] of [
    ['con la ✕', () => t.enVentana('producto-cerrar').click()],
    ['con Escape', () => t.pagina.keyboard.press('Escape')],
    ['con «atrás»', () => t.pagina.goBack()],
    ['con «atrás» después de recargar', async () => {
      await t.pagina.reload();
      await visible(t.ventana);
      await t.pagina.goBack();
    }]
  ]) {
    await t.abrirProducto(LEJANO);
    await cerrar();
    await oculto(t.ventana);
    await t.rutaEs('#/');
    await sigueEn(t, lugar, como);
    await enfocado(t.enFicha(LEJANO, 'enlace-producto'), como);
  }
  await hayFichas(t, lugar.fichas);
});

prueba('volver desde una búsqueda, una categoría u otra página, o recargar, deja la lista exactamente donde iba', { catalogo: CIENTOS }, async (t) => {
  await t.abrir();
  const lugar = await irLejos(t);
  const caja = await t.control('buscador').boundingBox();
  await t.pagina.touchscreen.tap(caja.x + 60, caja.y + 20); // con .tap(), Playwright movería la página
  await t.pagina.keyboard.type('cuadro');
  await hayFichas(t, TANDA, { busqueda: 'cuadro' });
  await t.pagina.goBack();
  await sigueEn(t, lugar, 'desde una búsqueda');
  await t.pagina.goForward();
  await hayFichas(t, TANDA, { busqueda: 'cuadro' });
  await t.el('borrar-busqueda').evaluate((boton) => boton.click());
  await hayFichas(t, TANDA);
  await t.pagina.goBack();
  await sigueEn(t, lugar, 'desde una búsqueda ya borrada: la misma lista, con menos fichas');

  await t.el('categoria-oficina').evaluate((enlace) => enlace.click());
  await hayFichas(t, TANDA, { categoria: 'oficina' });
  await t.pagina.goBack();
  await sigueEn(t, lugar, 'desde una categoría');

  for (const como of Object.keys(alVolver)) {
    await alVolver[como](t);
    await sigueEn(t, lugar, 'al ' + como);
  }
  await t.pagina.evaluate(() => { // Safari devuelve la página entera de su memoria, pero arriba del todo
    window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true }));
    window.scrollTo(0, 0);
    window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
  });
  await sigueEn(t, lugar, 'en Safari');
  await hayFichas(t, lugar.fichas);
});

prueba('«atrás» y «adelante» entre dos listas largas dejan cada una donde iba, también si se recargó en medio', { catalogo: CIENTOS }, async (t) => {
  await t.abrir();
  const enTodos = await irLejos(t);
  await t.el('categoria-hogar').evaluate((enlace) => enlace.click());
  await hayFichas(t, TANDA, { categoria: 'hogar' });
  await t.deslizarHasta(3 * TANDA);
  await bajar(t, 15000);
  const enHogar = await dondeVa(t);
  for (const como of ['', ' después de recargar']) {
    if (como) await t.pagina.reload();
    await sigueEn(t, enHogar);
    await t.pagina.goBack();
    await sigueEn(t, enTodos, '«atrás»' + como);
    if (como) await t.pagina.reload();
    await t.pagina.goForward();
    await sigueEn(t, enHogar, '«adelante»' + como);
  }
  await hayFichas(t, enHogar.fichas, { categoria: 'hogar' });
});

const CON_CARRITO = { catalogo: CIENTOS, carrito: [{ id: 'articulo-1', opciones: {}, cantidad: 1 }], config: { pedidos: WEB3FORMS }, respuestas: EXITO };

prueba('al regresar del pago la lista sigue exactamente donde iba, también si se recargó allí', CON_CARRITO, async (t) => {
  await t.abrir();
  const lugar = await irLejos(t);
  const enlace = t.pagina.locator('#pagar-volver');
  for (const [como, regresar] of [
    ['con «atrás»', () => t.pagina.goBack()],
    ['con «Seguir comprando»', () => enlace.click()],
    ['con «atrás» después de recargar', async () => { await t.pagina.reload(); await visible(enlace); await t.pagina.goBack(); }],
    ['con «Seguir comprando» después de recargar', async () => { await t.pagina.reload(); await enlace.click(); }]
  ]) {
    await t.ir('#/pagar');
    await visible(enlace);
    await regresar();
    await visible(t.el('vista-catalogo'));
    await sigueEn(t, lugar, como);
  }
});

prueba('después de comprar, «Seguir comprando» empieza desde arriba y «atrás» lleva a donde iba la lista', CON_CARRITO, async (t) => {
  await t.abrir();
  const lugar = await irLejos(t);
  const [x, y] = await centro(t.el('boton-carrito'));
  await t.pagina.touchscreen.tap(x, y); // con .click(), Playwright movería la página
  await t.enPanel('carrito-finalizar').click();
  await t.llenarFormulario();
  await t.confirmar();
  await t.muestraGracias();
  await t.el('seguir-comprando', t.el('vista-gracias')).click();
  await visible(t.el('vista-catalogo'));
  await alturaEs(t, 0);
  await t.pagina.goBack();
  await t.muestraGracias();
  await t.pagina.goBack();
  await visible(t.el('vista-catalogo'));
  await sigueEn(t, lugar);
});

prueba('otra categoría, otro orden u otra búsqueda empiezan de nuevo con la primera tanda', { catalogo: CIENTOS }, async (t) => {
  await t.abrir();
  const pasos = [
    [{ categoria: 'hogar' }, () => t.el('categoria-hogar').click()],
    [{}, () => t.el('categoria-todos').click()],
    [{ orden: 'precio-desc' }, () => t.ordenar('Precio: mayor a menor')],
    [{ orden: 'precio-desc', busqueda: 'vela' }, () => t.buscar('vela')],
    [{ orden: 'precio-desc' }, () => t.el('borrar-busqueda').click()]
  ];
  await hayFichas(t, TANDA);
  for (const [filtros, cambiar] of pasos) {
    await t.deslizarHasta(2 * TANDA);
    await t.pagina.evaluate(() => window.scrollTo(0, 0));
    await cambiar();
    await hayFichas(t, TANDA, filtros);
    await textoEs(t.el('contador-resultados'), plural(idsDe(filtros).length));
  }
});

prueba('la búsqueda encuentra productos que todavía no estaban pintados', { catalogo: CIENTOS }, async (t) => {
  await t.abrir();
  await hayFichas(t, TANDA);
  assert.equal(await t.ficha('articulo-391').count(), 0);
  await t.buscar('lámpara número 391');
  await hasta(async () => assert.deepEqual(await t.idsVisibles(), ['articulo-391']));
  await textoEs(t.el('contador-resultados'), '1 producto');
  await oculto(t.el('ver-mas'));
  await t.abrirProducto('articulo-391');
  await textoEs(t.enVentana('producto-nombre'), 'Lámpara número 391');
});

[
  ['enseguida', async () => {}],
  ['después de verlo un rato', (t) => hayFichas(t, 5 * TANDA, {}, 'mientras tanto se pintan las fichas hasta la suya')]
].forEach(([cuando, esperar]) => {
  prueba('al entrar por el enlace de un producto lejano y cerrarlo ' + cuando + ', el foco queda en su ficha y la lista está completa', { catalogo: CIENTOS }, async (t) => {
    await t.abrir('#/producto/' + LEJANO);
    await visible(t.ventana);
    await esperar(t);
    await t.enVentana('producto-cerrar').click();
    await oculto(t.ventana);
    await t.rutaEs('#/');
    await enfocado(t.enFicha(LEJANO, 'enlace-producto'));
    await hayFichas(t, 5 * TANDA);
    assert.equal(await altura(t), 0);
    await t.muestraProductos(filtrar({}, DE_CIENTOS));
  });
});

prueba('lo que guardó una versión anterior de la tienda, o algo dañado, no deja la lista vacía', { catalogo: CIENTOS }, async (t) => {
  await t.abrir();
  await bajar(t, 3000);
  for (const guardado of [{}, { fichas: { 0: 'x' }, ultimasFichas: 'x' }, { fichas: 'x', ultimasFichas: {} }, { fichas: { 0: 1e9 }, ultimasFichas: -5 }]) {
    await t.pagina.addInitScript((cambios) => {
      const anotado = JSON.parse(sessionStorage.getItem('kbal.posicion.v1'));
      delete anotado.fichas;
      delete anotado.ultimasFichas;
      sessionStorage.setItem('kbal.posicion.v1', JSON.stringify(Object.assign(anotado, cambios)));
    }, guardado);
    await t.pagina.reload();
    await hasta(async () => {
      const vistos = await t.idsVisibles();
      assert.ok(vistos.length >= TANDA);
      assert.deepEqual(vistos, idsDe().slice(0, vistos.length));
    });
    await alturaEs(t, 3000);
  }
});

// ------------------------------------------------------------------------------------------------
//  Conexión lenta: la página ya se ve, pero todavía no llega app.js
// ------------------------------------------------------------------------------------------------
async function abrirSinGuion(t, ruta) {
  let soltar;
  const espera = new Promise((listo) => { soltar = listo; });
  await t.pagina.route('**/recursos/app.js', async (r) => {
    await espera;
    await r.continue().catch(() => {});
  });
  await t.pagina.goto(t.base + (ruta || ''), { waitUntil: 'commit' });
  await visible(t.control('buscador'));
  return soltar;
}

prueba('lo que se escribe en el buscador mientras carga la tienda se busca al terminar', async (t) => {
  const terminarDeCargar = await abrirSinGuion(t);
  await t.buscar('yoga');
  terminarDeCargar();
  await t.muestraProductos([producto('mat')]);
  await terminoEs(t, 'yoga');
  await visible(t.el('borrar-busqueda'));
  await t.pagina.goBack();
  await t.muestraProductos(filtrar({}), '«atrás» quita la búsqueda');
});

prueba('pulsar «Buscar» mientras carga la tienda también busca, y la dirección queda limpia', async (t) => {
  const terminarDeCargar = await abrirSinGuion(t);
  await t.buscar('camiseta básica');
  await Promise.all([t.pagina.waitForURL(/buscar=/, { waitUntil: 'commit' }), t.pagina.keyboard.press('Enter')]);
  terminarDeCargar();
  await t.muestraProductos([producto('camiseta')]);
  await terminoEs(t, 'camiseta básica');
  assert.equal(await t.pagina.evaluate(() => location.search), '', 'sin ?buscar= en la dirección');
  await t.el('borrar-busqueda').click();
  await t.pagina.reload();
  await t.muestraProductos(filtrar({}), 'la búsqueda borrada no reaparece al recargar');
});

prueba('un enlace con ?buscar= abre la tienda ya buscando', async (t) => {
  await t.abrir('?buscar=' + encodeURIComponent('lámparas'));
  await t.muestraProductos([producto('lampara')]);
  await terminoEs(t, 'lámparas');
});

// ------------------------------------------------------------------------------------------------
//  Sin productos
// ------------------------------------------------------------------------------------------------
prueba('una categoría sin productos lo dice sin prometer novedades y ofrece ver los demás', {
  catalogo: PRODUCTOS.filter((p) => p.categoria !== 'ecologicos')
}, async (t) => {
  await t.abrir('#/categoria/ecologicos');
  await contiene(t.el('sin-resultados'), 'Todavía no hay productos en esta categoría');
  assert.doesNotMatch(await texto(t.el('sin-resultados')), /secci[oó]n|novedades|pronto/i);
  await t.el('ver-todos').click();
  await t.rutaEs('#/');
  await visible(t.ficha('mouse'));
  await oculto(t.el('sin-resultados'));
});

prueba('una categoría sin productos no sale en la lista hasta que tenga uno, aunque esté agotado', {
  catalogo: PRODUCTOS.filter((p) => p.categoria !== 'ecologicos' && p.id !== 'camiseta')
}, async (t) => {
  await t.abrir();
  const enLaLista = await t.el('categorias').locator('a').evaluateAll((lista) => lista.map((e) => e.getAttribute('data-categoria')));
  assert.deepEqual(enLaLista, ['todos', 'tecnologia', 'hogar', 'cuidado-personal', 'ropa-accesorios', 'oficina', 'deportes-gym']);
});

prueba('la tienda sin ningún producto lo dice, sin un botón que no lleva a nada', { catalogo: [] }, async (t) => {
  await t.abrir();
  await contiene(t.el('sin-resultados'), /Todavía no hay productos$/);
  await oculto(t.el('ver-todos'));
});
