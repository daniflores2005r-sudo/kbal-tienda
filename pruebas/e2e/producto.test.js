'use strict';
/* Ventana del producto: contenido, opciones, cantidad y formas de cerrarla. */
const {
  N, assert, prueba, hasta, visible, oculto, texto, textoEs, contiene, enfocado, tieneFoco,
  REAL, PRUEBA, PRODUCTOS, ESCRITORIO, producto,
  QUIETO, CELULARES, centro, dobleToque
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

prueba('la cantidad va de 1 al máximo: en 1 «−» no resta y en el máximo «+» no suma y avisa', { config: { maximoPorProducto: 3 } }, async (t) => {
  await t.abrir('#/producto/mouse');
  const menos = t.enVentana('cantidad-menos');
  const mas = t.enVentana('cantidad-mas');
  const apagado = async (boton, si) => assert.equal(await boton.getAttribute('aria-disabled'), String(si), 'aria-disabled de ' + boton);
  await textoEs(t.enVentana('cantidad-valor'), '1');
  await apagado(menos, true);
  await apagado(mas, false);
  await menos.click({ force: true });
  await mas.click();
  await mas.click();
  await textoEs(t.enVentana('cantidad-valor'), '3');
  await apagado(mas, true);
  await oculto(t.aviso('Solo se permiten'));
  await mas.click({ force: true });
  await visible(t.aviso('Solo se permiten 3 unidades por producto'));
  await textoEs(t.enVentana('cantidad-valor'), '3');
  await menos.click();
  await textoEs(t.enVentana('cantidad-valor'), '2');
  await apagado(mas, false);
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

const alSalir = {
  'el botón ✕': (t) => t.enVentana('producto-cerrar').click(),
  '«atrás» del navegador': (t) => t.pagina.goBack()
};
Object.keys(alSalir).forEach((como) => {
  prueba('un enlace compartido abre el producto y ' + como + ' deja en el catálogo, sin salir de la tienda', async (t) => {
    await t.pagina.goto(t.base + '404.html'); // hace de la página donde estaba el enlace
    await t.abrir('#/producto/lampara');
    await visible(t.ventana);
    await textoEs(t.enVentana('producto-nombre'), producto('lampara').nombre);
    await alSalir[como](t);
    await oculto(t.ventana);
    await t.rutaEs('#/');
    await t.muestraProductos(N.filtrarProductos(PRUEBA.productos, {}));
    await t.tituloEs('Kbal — Tienda en línea en El Salvador');
    await t.pagina.goBack();
    assert.match(t.pagina.url(), /404\.html/, 'el siguiente «atrás» sí sale, sin volver a abrir el producto');
  });
});

prueba('un enlace a un producto que ya no existe avisa y no gasta un «atrás» de más', async (t) => {
  await t.pagina.goto(t.base + '404.html');
  await t.abrir('#/producto/no-existe');
  await visible(t.aviso('Ese producto ya no está disponible'));
  await t.rutaEs('#/');
  await t.pagina.goBack();
  assert.match(t.pagina.url(), /404\.html/);
});

prueba('recargar con un producto abierto por un enlace no agrega más pasos a «atrás»', async (t) => {
  await t.abrir('#/producto/lampara');
  await visible(t.ventana);
  await t.pagina.reload();
  await visible(t.ventana);
  await t.pagina.goBack();
  await oculto(t.ventana);
  await t.rutaEs('#/');
  await t.pagina.goForward();
  await visible(t.ventana);
  await textoEs(t.enVentana('producto-nombre'), producto('lampara').nombre);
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

prueba('un producto agotado se puede ver pero no agregar, y no se anuncia como oferta', {
  catalogo: PRODUCTOS.concat({ id: 'termo', nombre: 'Termo agotado', categoria: 'hogar', precio: 10, precioAnterior: 15, etiqueta: 'Más vendido',
    disponible: false, opciones: [{ nombre: 'Color', valores: ['Azul'] }] })
}, async (t) => {
  await t.abrir();
  await t.abrirProducto('termo');
  await textoEs(t.enVentana('producto-agregar'), 'Agotado');
  assert.ok(await t.enVentana('producto-agregar').isDisabled());
  await oculto(t.enVentana('cantidad-mas'));
  await contiene(t.ventana, '$10.00');
  assert.doesNotMatch(await texto(t.ventana), /Más vendido|\d\s?%/, 'ni etiqueta ni porcentaje de descuento');
  await t.enVentana('producto-cerrar').click();
  await t.abrirProducto('audifonos');
  await contiene(t.ventana, /Más vendido/);
  await contiene(t.ventana, /17\s?%/);
});

prueba('al cerrar se conserva la posición de la página y la búsqueda', { catalogo: 'real' }, async (t) => {
  await t.abrir();
  const lista = N.filtrarProductos(REAL.productos, {});
  const puesto = Math.floor(lista.length * 0.7);
  const lejano = lista[puesto].id;
  await t.deslizarHasta(puesto + 1);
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

// ------------------------------------------------------------------------------------------------
//  Doble toque y toques rápidos: el segundo no debe pulsar lo que acaba de aparecer bajo el dedo
// ------------------------------------------------------------------------------------------------
/** La ventana del producto está abierta y ya terminó de entrar. */
async function abierta(t) {
  await visible(t.ventana);
  await t.ventana.evaluate((v) => Promise.all(v.getAnimations({ subtree: true }).map((a) => a.finished)).then(() => document.fonts.ready).then(() => true));
}
/**
 * Desplaza el catálogo hasta que el producto quede justo donde su ventana pone ese botón, y devuelve el punto.
 * Es lo que pasa en cualquier celular según dónde vaya la página cuando el cliente toca.
 */
async function alinear(t, id, boton) {
  const otra = await t.otraPestana('#/producto/' + id); // se mide aparte para no cerrar ninguna ventana antes de la prueba
  await abierta(otra);
  const caja = await otra.enVentana(boton).boundingBox();
  const punto = [caja.x + caja.width / 2, caja.y + 14]; // por arriba: el aviso «Agregado al carrito» tapa la parte de abajo
  await otra.pagina.close();
  const coincide = await t.enFicha(id, 'enlace-producto').evaluate((e, [x, y]) => {
    const c = e.getBoundingClientRect();
    window.scrollBy(0, c.top + c.height / 2 - y);
    return x > c.left && x < c.right;
  }, punto);
  assert.ok(coincide, 'el botón de la ventana sale encima de la ficha de ' + id);
  return punto;
}
// Sin tocar la pantalla, para que solo cuenten los dos toques de la prueba
const abrirMouse = async (t) => {
  await t.enFicha('mouse', 'enlace-producto').evaluate((e) => e.click());
  await abierta(t);
};

Object.keys(CELULARES).forEach((celular) => {
  prueba('en ' + celular + ', un doble toque sobre un producto lo abre y no lo agrega al carrito', { contexto: QUIETO }, async (t) => {
    await CELULARES[celular](t);
    await t.abrir();
    const punto = await alinear(t, 'mouse', 'producto-agregar');
    assert.equal(await dobleToque(t, punto, () => abierta(t)), 'producto-agregar');
    await t.enVentana('cantidad-mas').click(); // la ventana sigue ahí y se puede usar
    await textoEs(t.enVentana('cantidad-valor'), '2');
    await t.contadorEs(0);
  });

  [['«Agregar al carrito»', 'producto-agregar', 1], ['la ✕', 'producto-cerrar', 0]].forEach(([nombre, boton, unidades]) => {
    prueba('en ' + celular + ', un doble toque en ' + nombre + ' de la ventana no toca el producto que hay detrás', { contexto: QUIETO }, async (t) => {
      await CELULARES[celular](t);
      await t.abrir();
      const punto = await alinear(t, 'mouse', boton);
      await abrirMouse(t);
      assert.equal(await dobleToque(t, punto, () => oculto(t.ventana)), 'enlace-producto');
      await t.rutaEs('#/');
      await t.contadorEs(unidades);
      await t.agregar('crema'); // la tienda sigue respondiendo
      await t.contadorEs(unidades + 1);
      assert.equal(await t.ventana.isVisible(), false, 'no se abre otro producto');
    });
  });

  prueba('en ' + celular + ', los toques rápidos válidos cuentan todos: dos tallas, seis veces «+», «+» y «−»', { contexto: QUIETO }, async (t) => {
    await CELULARES[celular](t);
    await t.abrir('#/producto/camiseta');
    await abierta(t);
    const tocar = async (localizador, veces) => {
      const [x, y] = await centro(localizador);
      for (let i = 0; i < (veces || 1); i++) await t.pagina.touchscreen.tap(x, y);
    };
    const pildora = (grupo, valor) => t.ventana.locator('label').filter({ has: t.pagina.locator('[data-prueba="opcion-' + grupo + '-' + valor + '"]') });
    await tocar(pildora('Talla', 'S'));
    await tocar(pildora('Talla', 'M'));
    assert.ok(await t.estaElegida('Talla', 'M'), 'vale la segunda talla');
    await tocar(pildora('Color', 'Blanco'));
    await tocar(pildora('Color', 'Negro'));
    assert.ok(await t.estaElegida('Color', 'Negro'), 'vale el segundo color');
    await tocar(t.enVentana('cantidad-mas'), 6);
    await textoEs(t.enVentana('cantidad-valor'), '7');
    await tocar(t.enVentana('cantidad-mas'));
    await tocar(t.enVentana('cantidad-menos'));
    await tocar(t.enVentana('cantidad-menos'));
    await textoEs(t.enVentana('cantidad-valor'), '6');
    await tocar(t.enVentana('producto-agregar'));
    await t.contadorEs(6);
  });
});

prueba('un doble clic con el ratón sobre un producto tampoco lo agrega', { pantalla: ESCRITORIO, contexto: QUIETO }, async (t) => {
  await t.abrir();
  const [x, y] = await alinear(t, 'mouse', 'producto-agregar');
  await t.pagina.mouse.click(x, y);
  await abierta(t);
  await t.pagina.mouse.down({ clickCount: 2 });
  await t.pagina.mouse.up({ clickCount: 2 });
  await t.enVentana('cantidad-mas').click();
  await textoEs(t.enVentana('cantidad-valor'), '2');
  await textoEs(t.enVentana('producto-nombre'), producto('mouse').nombre);
  await t.contadorEs(0);
});

prueba('Enter mantenido abre el producto una sola vez y, al agregarlo, no lo vuelve a abrir', { pantalla: ESCRITORIO }, async (t) => {
  const teclado = t.pagina.keyboard;
  const mantenerEnter = async (cambia) => {
    await teclado.down('Enter');
    await cambia();
    for (let i = 0; i < 5; i++) await teclado.down('Enter'); // sin soltarla, el teclado la repite
    await teclado.up('Enter');
  };
  await t.abrir();
  await t.enFicha('audifonos', 'agregar').focus();
  await mantenerEnter(() => visible(t.ventana));
  await t.elegir('Color', 'Negro');
  await t.enVentana('producto-agregar').focus();
  await t.contadorEs(0);
  await mantenerEnter(async () => {
    await oculto(t.ventana);
    await t.rutaEs('#/');
    await enfocado(t.enFicha('audifonos', 'agregar'));
  });
  await t.contadorEs(1);
  await t.agregar('mouse');
  await t.contadorEs(2);
  assert.equal(await t.ventana.isVisible(), false, 'no se vuelve a abrir');
});
