'use strict';
/* Ventana del producto: contenido, opciones, cantidad y formas de cerrarla. */
const {
  N, assert, prueba, hasta, visible, oculto, texto, textoEs, contiene, enfocado, tieneFoco,
  REAL, PRUEBA, ESCRITORIO, producto
} = require('./ayudantes.js');

prueba('tocar la imagen o el nombre abre la ventana con todos los datos del producto', async (t) => {
  await t.abrir();
  await t.enFicha('audifonos', 'enlace-producto').locator('img').click();
  await visible(t.ventana);
  await t.rutaEs('#/producto/audifonos');
  assert.ok(await t.ventana.evaluate((d) => d.matches('dialog[open]') && d.matches(':modal')), 'es un <dialog> modal');
  const p = producto('audifonos');
  await textoEs(t.enVentana('producto-nombre'), p.nombre);
  await contiene(t.enVentana('producto-precio'), '$24.99');
  for (const dato of ['$29.99', /[-−–]\s?17\s?%/, p.categoriaNombre, p.descripcion, p.detalles[0], p.detalles[1], /Envío gratis/, /Pago contra entrega/]) {
    await contiene(t.ventana, dato);
  }
  await textoEs(t.enVentana('producto-agregar'), 'Agregar al carrito');
  await t.tituloEs(p.nombre + ' — Kbal');
});

prueba('«Elegir opciones» abre la ventana, ofrece cada talla y color, y agrega exactamente lo elegido', async (t) => {
  await t.abrir();
  await t.agregar('camiseta');
  await visible(t.ventana);
  await t.rutaEs('#/producto/camiseta');
  for (const grupo of producto('camiseta').opciones) {
    await contiene(t.ventana, grupo.nombre);
    for (const valor of grupo.valores) assert.equal(await t.opcion(grupo.nombre, valor).count(), 1, grupo.nombre + ' ' + valor);
  }
  await t.elegir('Talla', 'S');
  await t.elegir('Talla', 'L');
  assert.equal(await t.estaElegida('Talla', 'S'), false, 'solo una talla a la vez');
  await t.elegir('Color', 'Gris');
  assert.ok(await t.estaElegida('Talla', 'L'), 'elegir color no cambia la talla');
  await t.enVentana('cantidad-mas').click();
  await textoEs(t.enVentana('cantidad-valor'), '2');
  await t.enVentana('producto-agregar').click();
  await oculto(t.ventana);
  await t.rutaEs('#/');
  await visible(t.aviso('Agregado al carrito'));
  await t.contadorEs(2);
  assert.deepEqual(await t.carritoGuardado(), [{ id: 'camiseta', opciones: { Talla: 'L', Color: 'Gris' }, cantidad: 2 }]);
  await t.aviso('Agregado al carrito').getByText('Ver carrito').click();
  await visible(t.panel);
  await contiene(t.linea('camiseta|Color=Gris|Talla=L'), 'Talla: L · Color: Gris');
});

prueba('si falta elegir una opción lo indica, lleva el foco al grupo y no agrega nada', async (t) => {
  await t.abrir('#/producto/camiseta');
  await visible(t.ventana);
  await t.elegir('Talla', 'M');
  await t.enVentana('producto-agregar').click();
  const errores = t.enVentana('producto-error-opciones').filter({ visible: true });
  await hasta(async () => assert.match((await errores.allTextContents()).join(' '), /color/i));
  assert.doesNotMatch((await errores.allTextContents()).join(' '), /talla/i, 'la talla ya estaba elegida');
  await hasta(async () => {
    const enGrupo = await t.ventana.evaluate((v) => {
      const a = document.activeElement;
      const pildoras = Array.from(v.querySelectorAll('[data-prueba^="opcion-Color-"]'));
      return pildoras.some((p) => a.contains(p) || p.contains(a) || Array.from(a.labels || []).some((e) => e === p || e.contains(p))) && v.contains(a) && a !== v;
    });
    assert.ok(enGrupo, 'el foco debe ir al grupo Color');
  });
  assert.ok(await t.ventana.isVisible(), 'la ventana sigue abierta');
  assert.deepEqual(await t.carritoGuardado(), []);
  await t.elegir('Color', 'Negro');
  await t.enVentana('producto-agregar').click();
  await oculto(t.ventana);
  await t.contadorEs(1);
});

prueba('la cantidad va de 1 al máximo y los botones se deshabilitan en los extremos', { config: { maximoPorProducto: 3 } }, async (t) => {
  await t.abrir('#/producto/mouse');
  const menos = t.enVentana('cantidad-menos');
  const mas = t.enVentana('cantidad-mas');
  await textoEs(t.enVentana('cantidad-valor'), '1');
  assert.ok(await menos.isDisabled());
  await mas.click();
  await mas.click();
  await textoEs(t.enVentana('cantidad-valor'), '3');
  assert.ok(await mas.isDisabled(), 'en el máximo no se puede sumar más');
  await menos.click();
  await textoEs(t.enVentana('cantidad-valor'), '2');
  assert.ok(await mas.isEnabled());
  await t.enVentana('producto-agregar').click();
  await t.contadorEs(2);
});

prueba('si con lo que ya hay en el carrito se pasa del máximo, lo recorta y avisa', {
  config: { maximoPorProducto: 3 }, carrito: [{ id: 'mouse', opciones: {}, cantidad: 2 }]
}, async (t) => {
  await t.abrir('#/producto/mouse');
  await t.enVentana('cantidad-mas').click();
  await t.enVentana('producto-agregar').click();
  await visible(t.aviso('Solo se permiten 3 unidades por producto'));
  await t.contadorEs(3);
});

const cierres = {
  'el botón ✕': (t) => t.enVentana('producto-cerrar').click(),
  'la tecla Escape': (t) => t.pagina.keyboard.press('Escape'),
  'un clic fuera': (t) => t.pagina.mouse.click(4, 450),
  '«atrás» del navegador': (t) => t.pagina.goBack()
};
Object.keys(cierres).forEach((como) => {
  prueba('se cierra con ' + como + ', vuelve a la categoría y devuelve el foco al producto', { pantalla: ESCRITORIO }, async (t) => {
    await t.abrir('#/categoria/oficina');
    await t.abrirProducto('mouse');
    await t.rutaEs('#/producto/mouse');
    await cierres[como](t);
    await oculto(t.ventana);
    await t.rutaEs('#/categoria/oficina');
    await t.muestraProductos(N.filtrarProductos(PRUEBA.productos, { categoria: 'oficina' }));
    await enfocado(t.enFicha('mouse', 'enlace-producto').first());
    // Y se puede volver a abrir con normalidad.
    await t.abrirProducto('agenda');
    await textoEs(t.enVentana('producto-nombre'), producto('agenda').nombre);
  });
});

prueba('un clic dentro de la ventana no la cierra', { pantalla: ESCRITORIO }, async (t) => {
  await t.abrir('#/producto/audifonos');
  await visible(t.ventana);
  await t.enVentana('producto-nombre').click();
  await t.enVentana('producto-precio').click();
  await t.rutaEs('#/producto/audifonos');
  assert.ok(await t.ventana.isVisible());
});

prueba('un enlace compartido abre el producto y cerrarlo deja en el catálogo, sin salir de la tienda', async (t) => {
  await t.abrir('#/producto/lampara');
  await visible(t.ventana);
  await textoEs(t.enVentana('producto-nombre'), producto('lampara').nombre);
  const entradas = await t.pagina.evaluate(() => history.length);
  await t.enVentana('producto-cerrar').click();
  await oculto(t.ventana);
  await t.rutaEs('#/');
  assert.equal(await t.pagina.evaluate(() => history.length), entradas, 'cerrar reemplaza el enlace del producto en el historial');
  await t.muestraProductos(N.filtrarProductos(PRUEBA.productos, {}));
  await t.tituloEs('Kbal — Tienda en línea');
});

prueba('agregar desde un enlace compartido también cierra la ventana y deja en el catálogo', async (t) => {
  await t.abrir('#/producto/lampara');
  await t.enVentana('producto-agregar').click();
  await oculto(t.ventana);
  await t.rutaEs('#/');
  await t.contadorEs(1);
});

prueba('un producto que ya no existe lleva al catálogo con un aviso', async (t) => {
  await t.abrir('#/producto/no-existe');
  await visible(t.aviso('Ese producto ya no está disponible'));
  await oculto(t.ventana);
  await t.muestraProductos(N.filtrarProductos(PRUEBA.productos, {}));
});

prueba('un producto agotado se puede ver pero no agregar', async (t) => {
  await t.abrir();
  await t.abrirProducto('gorra-agotada');
  await textoEs(t.enVentana('producto-agregar'), 'Agotado');
  assert.ok(await t.enVentana('producto-agregar').isDisabled());
});

prueba('al cerrar se conserva la posición de la página y la búsqueda', { catalogo: 'real' }, async (t) => {
  await t.abrir();
  const lista = N.filtrarProductos(REAL.productos, {});
  const lejano = lista[Math.floor(lista.length * 0.7)].id;
  await t.ficha(lejano).scrollIntoViewIfNeeded();
  const antes = await t.pagina.evaluate(() => scrollY);
  assert.ok(antes > 300, 'la página debe estar desplazada');
  await t.abrirProducto(lejano);
  await t.pagina.goBack();
  await oculto(t.ventana);
  await hasta(async () => {
    const ahora = await t.pagina.evaluate(() => scrollY);
    assert.ok(Math.abs(ahora - antes) < 200, 'posición antes ' + antes + ', después ' + ahora);
    assert.ok(await t.ficha(lejano).isVisible());
  });
  const palabra = N.normalizarTexto(lista[0].nombre).split(' ')[0];
  await t.buscar(palabra);
  const hallados = N.filtrarProductos(REAL.productos, { busqueda: palabra });
  await t.muestraProductos(hallados);
  await t.abrirProducto(hallados[0].id);
  await t.pagina.goBack();
  await t.muestraProductos(hallados, 'la búsqueda sigue aplicada');
  assert.equal(await t.control('buscador').inputValue(), palabra);
});

prueba('al abrir, el foco queda en la ventana sin abrir el teclado, no se escapa con Tab y el fondo no se desplaza', async (t) => {
  await t.abrir();
  await t.abrirProducto('camiseta');
  await enfocado(t.ventana);
  assert.equal(await t.pagina.evaluate(() => document.activeElement.matches('input, select, textarea')), false, 'el primer foco no va a un campo');
  assert.ok(await t.pagina.evaluate(() => [document.documentElement, document.body].some((e) => {
    const s = getComputedStyle(e);
    return /hidden|clip/.test(s.overflowY) || s.position === 'fixed';
  })), 'el fondo debe quedar bloqueado');
  for (let i = 0; i < 25; i++) {
    await t.pagina.keyboard.press('Tab');
    const fuera = await t.pagina.evaluate(() => document.activeElement !== document.body && !document.activeElement.closest('dialog'));
    assert.equal(fuera, false, 'el foco salió de la ventana');
  }
});

prueba('en celular la ventana ocupa el ancho completo y en escritorio queda centrada', async (t) => {
  await t.abrir('#/producto/camiseta');
  await visible(t.ventana);
  await hasta(async () => {
    const caja = await t.ventana.boundingBox();
    assert.ok(caja.width >= 385, 'ancho en celular: ' + caja.width);
    assert.ok(Math.abs(caja.y + caja.height - 844) <= 2, 'hoja pegada abajo');
  });
  await t.pagina.setViewportSize({ width: 1440, height: 900 });
  await hasta(async () => {
    const caja = await t.ventana.boundingBox();
    assert.ok(caja.width < 1300, 'ancho en escritorio: ' + caja.width);
    assert.ok(Math.abs((caja.x + caja.width / 2) - 720) < 12, 'centrada');
  });
});
