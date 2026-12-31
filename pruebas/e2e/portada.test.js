'use strict';
/* La portada y las categorías con foto: la mesa de productos, los retazos, el rótulo de cada categoría y «Por menos de $15». */
const fs = require('node:fs');
const path = require('node:path');
const {
  N, assert, prueba, hasta, visible, oculto, texto, textoEs, tieneFoco, enfocado,
  RAIZ, REAL, VISIBLES, PRODUCTOS, CATEGORIAS, SVG, ESCRITORIO, QUIETO, WEB3FORMS, EXITO, TANDA, catalogoDe
} = require('./ayudantes.js');

const REALES = { catalogo: 'real', config: 'real' };
const EN_COMPUTADORA = Object.assign({ pantalla: ESCRITORIO }, REALES);
const mesa = (t) => t.pagina.locator('#mesa');
const rotulo = (t) => t.pagina.locator('#rotulo');
const enEstante = (t) => t.el('estante').locator('[data-prueba^="estante-"]');
/** La imagen llegó y se puede ver. */
const cargada = (imagen) => imagen.evaluate((i) => i.complete && i.naturalWidth > 0 && i.getClientRects().length > 0);
/** La lista empieza a la vista, justo debajo de la cabecera. */
const listaALaVista = (t) => hasta(async () => {
  const barra = await t.el('contador-resultados').boundingBox();
  const cabecera = await t.pagina.locator('#cabecera-barra').boundingBox();
  assert.ok(barra.y >= cabecera.y + cabecera.height && barra.y < 300, 'la lista empieza a la vista: ' + barra.y);
});
const CUANTOS = REAL.productos.length + ' productos';

// ------------------------------------------------------------------------------ La mesa
[['un celular', undefined], ['una computadora', ESCRITORIO]].forEach(([donde, pantalla]) => {
  prueba('en ' + donde + ' cada producto de la mesa se ve, se llama como en el catálogo y abre su ventana', Object.assign({ pantalla: pantalla }, REALES), async (t) => {
    await t.abrir();
    const cosas = await mesa(t).locator('a').evaluateAll((lista) => lista.map((a) => a.getAttribute('data-mesa')));
    assert.equal(cosas.length, 8);
    for (const id of cosas) {
      const producto = REAL.productos.find((p) => p.id === id);
      assert.ok(producto && producto.disponible, id + ' está a la venta');
      const enlace = mesa(t).locator('[data-mesa="' + id + '"]');
      assert.equal(await enlace.getAttribute('href'), '#/producto/' + id);
      assert.equal(await enlace.locator('img').getAttribute('alt'), producto.nombre);
      await hasta(async () => assert.ok(await cargada(enlace.locator('img')), 'se ve la foto de ' + id));
    }
    await mesa(t).locator('a').last().click(); // el que va delante de todos
    await visible(t.ventana);
    await textoEs(t.enVentana('producto-nombre'), REAL.productos.find((p) => p.id === cosas[7]).nombre);
  });
});

prueba('un producto de la mesa que se agotó o ya no está deja su lugar', {
  catalogo: { categorias: CATEGORIAS, productos: PRODUCTOS.concat(
    { id: 'peluche-capibara-naranja', nombre: 'Capibara', categoria: 'hogar', precio: 5, imagen: SVG },
    { id: 'parlante-luz-rgb-tg689', nombre: 'Parlante', categoria: 'hogar', precio: 5, imagen: SVG, disponible: false }) }
}, async (t) => {
  await t.abrir();
  await visible(t.fichas.first());
  assert.deepEqual(await mesa(t).locator('a:visible').evaluateAll((lista) => lista.map((a) => a.getAttribute('data-mesa'))), ['peluche-capibara-naranja']);
});

prueba('si en la tienda no queda ninguno de los productos de la mesa, la mesa no se muestra vacía', async (t) => {
  await t.abrir();
  await visible(t.fichas.first());
  await oculto(mesa(t));
  await visible(t.pagina.locator('#lema'));
});

prueba('si la foto de un producto de la mesa no abre, deja su lugar; si no abre ninguna, no hay mesa', Object.assign({ tolerar: [/imagenes\/portada/] }, REALES), async (t) => {
  let sinFoto = /\/freidora/;
  await t.contexto.route((url) => url.pathname.includes('/imagenes/portada/'), (r) => (sinFoto.test(r.request().url())
    ? r.fulfill({ status: 404, body: '' }) : r.fallback()));
  await t.abrir();
  await hasta(async () => assert.equal(await mesa(t).locator('a:visible').count(), 7));
  await oculto(mesa(t).locator('a:has(img[src*="freidora"])'));
  sinFoto = /./;
  await t.pagina.reload();
  await oculto(mesa(t));
  await visible(t.pagina.locator('#lema'));
});

[['un celular', undefined], ['una computadora', ESCRITORIO]].forEach(([donde, pantalla]) => {
  prueba('en ' + donde + ', al tocar la mesa se abre el producto que se ve ahí, no el recuadro del que está delante', Object.assign({ pantalla: pantalla, contexto: QUIETO }, REALES), async (t) => {
    await t.abrir();
    await visible(t.fichas.first());
    const aciertos = await t.pagina.evaluate(async () => {
      const enlaces = Array.from(document.querySelectorAll('[data-mesa]'));
      const caja = document.getElementById('mesa').getBoundingClientRect();
      const ancho = Math.ceil(caja.width);
      const alto = Math.ceil(caja.height);
      const fotos = await Promise.all(enlaces.map(async (enlace) => {
        const foto = enlace.querySelector('img');
        await foto.decode();
        const lugar = foto.getBoundingClientRect();
        const lienzo = document.createElement('canvas');
        lienzo.width = ancho;
        lienzo.height = alto;
        const pincel = lienzo.getContext('2d');
        pincel.drawImage(foto, lugar.left - caja.left, lugar.top - caja.top, lugar.width, lugar.height);
        return pincel.getImageData(0, 0, ancho, alto).data;
      }));
      const cuenta = enlaces.map((enlace) => ({ id: enlace.getAttribute('data-mesa'), bien: 0, puntos: 0 }));
      for (let y = 2; y < alto; y += 4) {
        for (let x = 2; x < ancho; x += 4) {
          const tocado = document.elementFromPoint(caja.left + x, caja.top + y);
          if (!tocado) continue;
          let visto = -1; // el de más adelante cuya foto no es transparente en ese punto
          fotos.forEach((puntos, i) => { if (puntos[(y * ancho + x) * 4 + 3] > 60) visto = i; });
          if (visto < 0) continue;
          cuenta[visto].puntos += 1;
          if (tocado.closest('[data-mesa]') === enlaces[visto]) cuenta[visto].bien += 1;
        }
      }
      return cuenta;
    });
    assert.equal(aciertos.length, 8);
    aciertos.forEach((a) => {
      assert.ok(a.puntos > 100, a.id + ' se ve en la mesa');
      assert.ok(a.bien / a.puntos > 0.9, a.id + ': se abre en ' + a.bien + ' de ' + a.puntos + ' puntos donde se ve (--toque, en estilos.css)');
    });
  });
});

// ------------------------------------------------------------------------------ Llegar a la lista
prueba('en una computadora «Ver los productos» dice cuántos hay y baja a la lista', EN_COMPUTADORA, async (t) => {
  await t.abrir();
  const boton = t.pagina.locator('#ver-catalogo');
  await textoEs(boton, 'Ver los ' + CUANTOS);
  await boton.click();
  await listaALaVista(t);
  await enfocado(t.pagina.locator('#titulo-productos'));
});

prueba('«Todos» lleva a la lista, desde la portada y desde una categoría', REALES, async (t) => {
  await t.abrir();
  await visible(t.fichas.first());
  await t.el('categoria-todos').click();
  await listaALaVista(t);
  await enfocado(t.pagina.locator('#titulo-productos'));
  await t.el('categoria-cocina').click();
  await visible(rotulo(t));
  assert.equal(await t.pagina.evaluate(() => window.scrollY), 0, 'la categoría se abre desde su cabecera');
  await t.el('categoria-todos').click();
  await t.categoriaActiva('todos');
  await oculto(rotulo(t));
  await listaALaVista(t);
  await enfocado(t.pagina.locator('#titulo-productos')); // la siguiente tecla Tab no devuelve la página arriba
  await t.pagina.goBack();
  await t.categoriaActiva('cocina');
  await visible(rotulo(t));
});

[['«Todos»', '[data-prueba="categoria-todos"]'], ['«Ver los productos»', '#ver-catalogo']].forEach(([boton, selector]) => {
  prueba('después de ' + boton + ', «atrás» vuelve a la portada en vez de salir de la tienda', EN_COMPUTADORA, async (t) => {
    await t.abrir();
    await visible(t.fichas.first());
    const enlace = t.pagina.locator(selector);
    await enlace.scrollIntoViewIfNeeded();
    const antes = await t.pagina.evaluate(() => window.scrollY);
    await enlace.click();
    await listaALaVista(t);
    await t.pagina.goBack();
    await t.rutaEs('#/');
    await hasta(async () => assert.ok(Math.abs(await t.pagina.evaluate(() => window.scrollY) - antes) < 3, 'la página vuelve a donde estaba'));
  });
});

prueba('después de «Ver más», «atrás» vuelve a la franja en vez de salir de la tienda', REALES, async (t) => {
  await t.abrir();
  const mas = t.pagina.locator('#estante-mas');
  await mas.scrollIntoViewIfNeeded();
  const antes = await t.pagina.evaluate(() => window.scrollY);
  await mas.click();
  await listaALaVista(t);
  await t.pagina.goBack();
  await t.rutaEs('#/');
  await hasta(async () => assert.ok(Math.abs(await t.pagina.evaluate(() => window.scrollY) - antes) < 3, 'la página vuelve a donde estaba'));
  await visible(t.el('estante'));
});

prueba('con algo en el buscador, «Ver los productos» y «Ver más» enseñan toda la tienda, y «atrás» devuelve la búsqueda', EN_COMPUTADORA, async (t) => {
  for (const boton of ['#ver-catalogo', '#estante-mas']) {
    await t.abrir();
    await t.buscar('audífonos');
    await hasta(async () => assert.notEqual(await texto(t.el('contador-resultados')), CUANTOS));
    const hallados = await texto(t.el('contador-resultados'));
    await t.pagina.locator(boton).click();
    await textoEs(t.el('contador-resultados'), CUANTOS, boton);
    assert.equal(await t.control('buscador').inputValue(), '');
    await listaALaVista(t);
    await t.pagina.goBack();
    await textoEs(t.el('contador-resultados'), hallados);
    assert.equal(await t.control('buscador').inputValue(), 'audífonos');
    await t.pagina.goto('about:blank');
  }
});

prueba('al buscar con Enter, la tecla Tab sigue en los resultados y no en la portada', EN_COMPUTADORA, async (t) => {
  await t.abrir();
  await t.buscar('audífonos');
  await t.pagina.keyboard.press('Enter');
  await enfocado(t.pagina.locator('#titulo-productos'));
  await t.pagina.keyboard.press('Tab');
  await enfocado(t.control('orden'));
  await t.pagina.keyboard.press('Tab');
  assert.ok(await t.fichas.first().evaluate((ficha) => ficha.contains(document.activeElement)), 'y de ahí, al primer resultado');
});

prueba('abrir un producto desde la mesa no obliga a pintar la lista entera, y al cerrarlo el foco vuelve a la mesa', REALES, async (t) => {
  await t.abrir();
  await visible(t.fichas.first());
  const orden = N.filtrarProductos(REAL.productos, {}).map((p) => p.id);
  const ids = await mesa(t).locator('a').evaluateAll((lista) => lista.map((a) => a.getAttribute('data-mesa')));
  const id = ids.sort((a, b) => orden.indexOf(b) - orden.indexOf(a))[0];
  assert.ok(orden.indexOf(id) > TANDA * 3, id + ' está lejos en la lista');
  const enlace = mesa(t).locator('[data-mesa="' + id + '"]');
  await enlace.press('Enter');
  await visible(t.ventana);
  await t.pagina.waitForTimeout(500);
  assert.equal(await t.fichas.count(), TANDA);
  await t.pagina.keyboard.press('Escape');
  await oculto(t.ventana);
  await enfocado(enlace);
});

// ------------------------------------------------------------------------------ Fotos de las categorías
prueba('cada categoría de la tienda lleva su producto recortado, en chico y en grande, y ninguno pesa de más', REALES, async (t) => {
  await t.abrir();
  await visible(t.fichas.first());
  for (const { id, imagen } of [{ id: 'todos', imagen: 'imagenes/categorias/todos.webp' }].concat(VISIBLES)) {
    await hasta(async () => assert.ok(await t.el('categoria-' + id).locator('img').evaluate((i) => Math.max(i.naturalWidth, i.naturalHeight) >= 160), 'abre la foto de ' + id));
    const peso = (ruta) => fs.statSync(path.join(RAIZ, ruta)).size;
    assert.ok(peso(imagen) < 16e3, imagen + ' pesa ' + peso(imagen) + ' bytes');
    if (id !== 'todos') assert.ok(peso(imagen.replace('.webp', '-g.webp')) < 60e3, 'la grande de ' + id);
  }
});

const CON_FOTO = CATEGORIAS.map((c) => Object.assign({}, c, { imagen: 'imagenes/categorias/' + c.id + '.webp' }));
prueba('una categoría sin foto, o con una que no abre, sale con su ícono', {
  catalogo: {
    categorias: CON_FOTO.map((c) => (c.id === 'oficina' ? { id: 'oficina', nombre: 'Oficina' }
      : c.id === 'hogar' ? Object.assign({}, c, { imagen: 'imagenes/categorias/no-existe.webp' }) : c)),
    productos: PRODUCTOS
  },
  tolerar: [/no-existe/]
}, async (t) => {
  await t.abrir();
  const conFoto = (id) => t.el('categoria-' + id).locator('.categorias__figura').evaluate((f) => [
    f.classList.contains('con-figura'), f.querySelectorAll('img').length, f.querySelector('svg').checkVisibility({ visibilityProperty: true, opacityProperty: true })]);
  await hasta(async () => assert.deepEqual(await conFoto('tecnologia'), [true, 1, false], 'con foto'));
  await hasta(async () => assert.deepEqual(await conFoto('hogar'), [false, 0, true], 'su foto no abre'));
  assert.deepEqual(await conFoto('oficina'), [false, 0, true], 'sin foto');
  // Y al abrirla, la cabecera de la categoría tampoco queda con una foto rota
  await t.ir('#/categoria/hogar');
  await textoEs(rotulo(t).locator('h1'), 'Decoración para el hogar');
  await hasta(async () => assert.equal(await rotulo(t).locator('img').count(), 0));
});

prueba('al abrir una categoría, su nombre, cuántos hay y su producto en grande toman el lugar de la portada', REALES, async (t) => {
  await t.abrir();
  await visible(t.pagina.locator('#presentacion'));
  await oculto(rotulo(t));
  for (const categoria of [VISIBLES[0], VISIBLES[VISIBLES.length - 1]]) {
    await t.el('categoria-' + categoria.id).click();
    await textoEs(rotulo(t).locator('h1'), categoria.nombre);
    const n = REAL.productos.filter((p) => p.categoria === categoria.id).length;
    await textoEs(t.pagina.locator('#rotulo-conteo'), n + (n === 1 ? ' producto' : ' productos'));
    await oculto(t.pagina.locator('#presentacion'));
    await oculto(t.el('estante'));
    await hasta(async () => {
      assert.equal(await rotulo(t).locator('img').count(), 1);
      assert.equal(await rotulo(t).locator('img').getAttribute('src'), categoria.imagen.replace('.webp', '-g.webp'));
      assert.ok(await cargada(rotulo(t).locator('img')), 'se ve la foto grande de ' + categoria.id);
    });
  }
  await t.el('categoria-todos').click();
  await visible(t.pagina.locator('#presentacion'));
  await oculto(rotulo(t));
});

prueba('mientras llega la foto grande de una categoría, su cabecera ya enseña la chica', REALES, async (t) => {
  let soltar;
  const retenida = new Promise((listo) => { soltar = listo; });
  await t.contexto.route((url) => url.pathname.endsWith('/hogar-g.webp'), async (r) => { await retenida; await r.fallback(); });
  await t.abrir('#/categoria/hogar');
  const foto = rotulo(t).locator('img');
  await hasta(async () => assert.ok(await cargada(foto)));
  assert.equal(await foto.getAttribute('src'), 'imagenes/categorias/hogar.webp');
  soltar();
  await hasta(async () => assert.equal(await foto.getAttribute('src'), 'imagenes/categorias/hogar-g.webp'));
  await hasta(async () => assert.ok(await cargada(foto)));
});

prueba('con algo en el buscador, la cabecera de la categoría aclara que solo cuenta lo buscado', async (t) => {
  await t.abrir();
  await t.buscar('lampara');
  await textoEs(t.el('contador-resultados'), '1 producto');
  await t.el('categoria-hogar').click();
  await textoEs(t.pagina.locator('#rotulo-conteo'), '1 producto con "lampara"');
  await t.el('categoria-oficina').click();
  await textoEs(t.pagina.locator('#rotulo-conteo'), '0 productos con "lampara"');
});

prueba('con el teclado, la categoría que tiene el foco se ve completa', REALES, async (t) => {
  await t.abrir();
  await visible(t.fichas.first());
  await t.el('categoria-todos').focus();
  for (const { id } of VISIBLES) {
    await t.pagina.keyboard.press('Tab');
    await enfocado(t.el('categoria-' + id));
    await hasta(async () => {
      const lugar = await t.el('categoria-' + id).boundingBox();
      assert.ok(lugar.x >= -1 && lugar.x + lugar.width <= 391, id + ' va de ' + lugar.x + ' a ' + (lugar.x + lugar.width));
    });
  }
});

prueba('si a una categoría le falta la foto grande, su cabecera usa la chica', {
  catalogo: { categorias: CON_FOTO, productos: PRODUCTOS }, tolerar: [/hogar-g/]
}, async (t) => {
  await t.contexto.route((url) => url.pathname.endsWith('/hogar-g.webp'), (r) => r.fulfill({ status: 404, body: '' }));
  await t.abrir('#/categoria/hogar');
  await hasta(async () => {
    assert.equal(await rotulo(t).locator('img').getAttribute('src'), 'imagenes/categorias/hogar.webp');
    assert.ok(await cargada(rotulo(t).locator('img')));
  });
});

// ------------------------------------------------------------------------------ Por menos de $15
prueba('«Por menos de $15» enseña doce productos baratos, disponibles y de varias categorías', REALES, async (t) => {
  await t.abrir();
  await visible(t.el('estante'));
  await textoEs(t.el('estante').locator('h2'), 'Por menos de $15');
  assert.equal(await enEstante(t).count(), 5, 'las demás, con sus fotos, esperan a que el estante se vea');
  await enEstante(t).first().evaluate((e) => e.scrollIntoView({ block: 'center' }));
  await t.pagina.waitForTimeout(300);
  assert.equal(await enEstante(t).count(), 5, 'quien pasa de largo no baja las que no ve');
  await enEstante(t).last().evaluate((e) => e.scrollIntoView({ block: 'center', inline: 'center' }));
  await hasta(async () => assert.equal(await enEstante(t).count(), 12));
  const ids = await enEstante(t).evaluateAll((lista) => lista.map((e) => e.getAttribute('data-id')));
  assert.equal(ids.length, 12);
  assert.equal(new Set(ids).size, 12, 'ninguno se repite');
  const productos = ids.map((id) => REAL.productos.find((p) => p.id === id));
  productos.forEach((p) => assert.ok(p.disponible && p.precio < 1500, p.id + ' cuesta ' + N.formatearPrecio(p.precio)));
  const primeras = new Set(productos.slice(0, 6).map((p) => p.categoria));
  assert.equal(primeras.size, 6, 'los primeros seis son de seis categorías');
  // Sus fotos esperan a que se deslice la fila, como las de la lista
  assert.ok((await enEstante(t).locator('img').evaluateAll((l) => l.map((i) => i.getAttribute('loading')))).every((c) => c === 'lazy'));
});

prueba('desde esa fila se agrega con un toque: el «+» lo confirma ahí mismo por un momento', REALES, async (t) => {
  await t.abrir();
  const sinOpciones = await enEstante(t).filter({ has: t.pagina.locator('use[href="#i-mas"]') }).first().getAttribute('data-prueba');
  const simple = t.el(sinOpciones);
  const icono = simple.locator('[data-prueba="agregar"] use');
  await t.el('agregar', simple).click();
  assert.equal(await icono.getAttribute('href'), '#i-check');
  await t.contadorEs(1);
  await visible(t.aviso('Agregado al carrito'));
  await hasta(async () => assert.equal(await icono.getAttribute('href'), '#i-mas', 'vuelve a ser «+»'));
  await t.el('enlace-producto', simple).click();
  await visible(t.ventana);
  await textoEs(t.enVentana('producto-nombre'), await texto(simple.locator('h3')));
});

prueba('«Ver más» baja a la lista completa, de menor a mayor precio, sin abrir ningún menú', REALES, async (t) => {
  await t.abrir();
  await t.pagina.locator('#estante-mas').click();
  await hasta(async () => assert.deepEqual((await t.idsVisibles()).slice(0, 5),
    N.filtrarProductos(REAL.productos, { orden: 'precio-asc' }).slice(0, 5).map((p) => p.id)));
  assert.equal(await t.control('orden').inputValue(), 'precio-asc');
  await enfocado(t.pagina.locator('#titulo-productos'));
  await listaALaVista(t);
});

prueba('en una computadora las flechas recorren la fila y se apagan en los extremos', Object.assign({ contexto: { reducedMotion: 'reduce' } }, EN_COMPUTADORA), async (t) => {
  await t.abrir();
  await enEstante(t).first().scrollIntoViewIfNeeded();
  await hasta(async () => assert.equal(await enEstante(t).count(), 12));
  const antes = t.pagina.locator('#estante-antes');
  const despues = t.pagina.locator('#estante-despues');
  const apagadas = async () => [await antes.getAttribute('aria-disabled'), await despues.getAttribute('aria-disabled')];
  const enElla = (n) => enEstante(t).nth(n).evaluate((ficha) => {
    const f = ficha.getBoundingClientRect();
    const c = document.getElementById('estante-fila').getBoundingClientRect();
    return f.left >= c.left - 1 && f.right <= c.right + 1;
  });
  await hasta(async () => assert.equal((await apagadas())[0], 'true', 'al principio no hay nada antes'));
  assert.ok(await enElla(0));
  for (let i = 0; i < 6 && (await apagadas())[1] !== 'true'; i++) {
    await despues.click();
    await t.pagina.waitForTimeout(150);
  }
  await hasta(async () => assert.deepEqual(await apagadas(), ['false', 'true'], 'al final no hay nada después'));
  assert.ok(await enElla(11), 'se llega al último');
  await despues.click({ force: true }); // apagada: no hace nada, y no pierde el foco
  assert.ok(await tieneFoco(despues));
  assert.deepEqual(await apagadas(), ['false', 'true']);
  await antes.click();
  await hasta(async () => assert.equal((await apagadas())[1], 'false'));
});

prueba('sin IntersectionObserver la fila de baratos sale completa desde el principio', REALES, async (t) => {
  await t.pagina.addInitScript(() => { delete window.IntersectionObserver; });
  await t.abrir();
  await hasta(async () => assert.equal(await enEstante(t).count(), 12));
  await t.pagina.locator('#estante-mas').click();
  await hasta(async () => assert.equal(await t.control('orden').inputValue(), 'precio-asc'));
});

prueba('con el teclado, el producto de la fila que tiene el foco se ve completo', EN_COMPUTADORA, async (t) => {
  await t.abrir();
  await visible(t.el('estante'));
  await t.el('enlace-producto', enEstante(t).nth(0)).focus();
  for (let i = 0; i < 15; i++) {
    await hasta(async () => {
      const ve = await t.pagina.evaluate(() => {
        const f = document.activeElement.getBoundingClientRect();
        const c = document.getElementById('estante-fila').getBoundingClientRect();
        return Boolean(document.activeElement.closest('#estante')) && f.left >= c.left - 1 && f.right <= c.right + 1;
      });
      assert.ok(ve, 'el control número ' + (i + 1) + ' queda dentro de la fila');
    });
    await t.pagina.keyboard.press('Tab');
  }
});

prueba('con pocos productos no sale esa fila: repetiría lo que está justo debajo', async (t) => {
  await t.abrir();
  await visible(t.fichas.first());
  await oculto(t.el('estante'));
});

// ------------------------------------------------------------------------------ Vacíos
prueba('el carrito vacío y la búsqueda sin resultados llevan su dibujo', async (t) => {
  await t.abrir();
  await t.buscar('no hay nada así');
  await hasta(async () => assert.ok(await cargada(t.el('sin-resultados').locator('img')), 'el astronauta'));
  await t.abrirCarrito();
  await hasta(async () => assert.ok(await cargada(t.panel.locator('.vacio img')), 'el capibara'));
  assert.equal(await t.panel.locator('.vacio img').getAttribute('alt'), '', 'es adorno: el lector de pantalla no lo lee');
});

// ------------------------------------------------------------------------------ Recién publicada
prueba('con el index.html de antes de la portada nueva guardado en el navegador, la tienda abre y vende', {
  catalogo: catalogoDe(250), config: { pedidos: WEB3FORMS }, respuestas: EXITO
}, async (t) => {
  await t.pagina.route(t.base, async (ruta) => {
    const respuesta = await ruta.fetch();
    let pagina = await respuesta.text();
    const quitar = (trozo, queda) => {
      assert.match(pagina, trozo);
      pagina = pagina.replace(trozo, queda || '');
    };
    quitar(/<ul class="mesa" id="mesa"[\s\S]*?<\/ul>/);
    quitar(/<button[^>]*id="ver-catalogo".*?<\/button>/);
    quitar(/<section class="rotulo"[\s\S]*?<\/section>/);
    quitar(/<section class="estante"[\s\S]*?<\/section>/);
    quitar(/<span class="categorias__figura">([\s\S]*?)<\/span>/, '$1');
    await ruta.fulfill({ response: respuesta, body: pagina });
  });
  await t.abrir();
  await hasta(async () => assert.equal(await t.fichas.count(), TANDA));
  await t.el('categoria-oficina').click();
  await t.categoriaActiva('oficina');
  await t.agregar('articulo-3');
  await t.contadorEs(1);
  await t.ir('#/pagar');
  await t.llenarFormulario();
  await t.confirmar();
  await t.muestraGracias();
});
