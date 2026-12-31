'use strict';
/* Carrito: agregar, cantidades, totales, guardado en el dispositivo y sincronización entre pestañas. */
const {
  N, assert, prueba, hasta, visible, oculto, textoEs, contiene, enfocado,
  PRUEBA, CARRITO, ESCRITORIO, WEB3FORMS, EXITO, producto,
  QUIETO, CELULARES, centro, dobleToque
} = require('./ayudantes.js');

const CLAVE_CAMISETA = 'camiseta|Color=Negro|Talla=M';

prueba('«Agregar» suma de inmediato, avisa, actualiza el contador y guarda el carrito', async (t) => {
  await t.abrir();
  await t.contadorEs(0);
  await t.agregar('mouse');
  await visible(t.aviso('Agregado al carrito'));
  await t.contadorEs(1);
  await t.rutaEs('#/');
  await t.agregar('mouse');
  await t.agregar('lampara');
  await t.contadorEs(3);
  assert.match(await t.el('boton-carrito').getAttribute('aria-label'), /Carrito: 3 productos/);
  assert.deepEqual(await t.carritoGuardado(), [
    { id: 'mouse', opciones: {}, cantidad: 2 }, { id: 'lampara', opciones: {}, cantidad: 1 }
  ]);
});

prueba('«Ver carrito» del aviso abre el panel del carrito', async (t) => {
  await t.abrir();
  await t.agregar('mouse');
  await t.aviso('Agregado al carrito').first().getByText('Ver carrito').click();
  await visible(t.panel);
  await t.rutaEs('#/carrito');
  assert.equal(await t.lineas.count(), 1);
});

prueba('el panel muestra cada línea con opciones, precios y subtotales, y el total con envío gratis', { carrito: CARRITO }, async (t) => {
  await t.abrir();
  await t.contadorEs(3);
  await t.abrirCarrito();
  await t.rutaEs('#/carrito');
  assert.ok(await t.panel.evaluate((d) => d.matches('dialog[open]') && d.matches(':modal')), 'es un <dialog> modal');
  assert.deepEqual(await t.lineas.evaluateAll((l) => l.map((e) => e.getAttribute('data-clave'))), [CLAVE_CAMISETA, 'mouse']);
  const camiseta = t.linea(CLAVE_CAMISETA);
  await contiene(camiseta, producto('camiseta').nombre);
  await contiene(camiseta, 'Talla: M · Color: Negro');
  await contiene(camiseta, '$9.99');
  await textoEs(t.el('linea-cantidad', camiseta), '2');
  await contiene(t.el('linea-subtotal', camiseta), '$19.98');
  await contiene(t.el('linea-subtotal', t.linea('mouse')), '$12.99');
  await contiene(t.panel, 'Tu carrito');
  await contiene(t.panel, /Envío:?\s*Gratis/);
  await contiene(t.enPanel('carrito-subtotal'), '$32.97');
  await contiene(t.enPanel('carrito-total'), '$32.97');
});

const apagado = async (boton, si) => assert.equal(await boton.getAttribute('aria-disabled'), String(si), 'aria-disabled de ' + boton);

prueba('cambiar la cantidad actualiza subtotal, total, contador y lo guardado, entre 1 y el máximo', {
  carrito: CARRITO, config: { maximoPorProducto: 3 }
}, async (t) => {
  await t.abrir('#/carrito');
  const mouse = t.linea('mouse');
  await apagado(t.el('linea-menos', mouse), true);
  await t.el('linea-menos', mouse).click({ force: true });
  await textoEs(t.el('linea-cantidad', mouse), '1', 'con 1 unidad «−» no resta ni quita el producto');
  await t.el('linea-mas', mouse).click();
  await textoEs(t.el('linea-cantidad', mouse), '2');
  await contiene(t.el('linea-subtotal', mouse), '$25.98');
  await contiene(t.enPanel('carrito-total'), '$45.96');
  await t.contadorEs(4);
  await t.el('linea-mas', mouse).click();
  await textoEs(t.el('linea-cantidad', mouse), '3');
  await apagado(t.el('linea-mas', mouse), true);
  await oculto(t.aviso('Solo se permiten'));
  await t.el('linea-mas', mouse).click({ force: true });
  await visible(t.aviso('Solo se permiten 3 unidades por producto'));
  await textoEs(t.el('linea-cantidad', mouse), '3', 'en el máximo «+» no suma');
  await t.el('linea-menos', mouse).click();
  await textoEs(t.el('linea-cantidad', mouse), '2');
  await apagado(t.el('linea-mas', mouse), false);
  assert.equal((await t.carritoGuardado()).find((l) => l.id === 'mouse').cantidad, 2);
});

prueba('los importes de mil dólares o más llevan coma de miles', { carrito: [{ id: 'mat', opciones: {}, cantidad: 2 }] }, async (t) => {
  await t.abrir('#/carrito');
  await contiene(t.enPanel('carrito-total'), '$2,035.98');
});

prueba('«Quitar» elimina la línea y avisa; al quitar todo, el carrito dice que está vacío', { carrito: CARRITO }, async (t) => {
  await t.abrir('#/carrito');
  await oculto(t.enPanel('carrito-vacio'));
  await t.el('linea-quitar', t.linea(CLAVE_CAMISETA)).click();
  await hasta(async () => assert.equal(await t.lineas.count(), 1));
  await t.aviso('Producto quitado').first().waitFor({ state: 'attached' });
  await contiene(t.enPanel('carrito-total'), '$12.99');
  await t.contadorEs(1);
  await t.el('linea-quitar', t.linea('mouse')).click();
  await visible(t.enPanel('carrito-vacio'));
  await contiene(t.enPanel('carrito-vacio'), 'Tu carrito está vacío');
  await t.contadorEs(0);
  assert.deepEqual(await t.carritoGuardado(), []);
  const finalizar = t.enPanel('carrito-finalizar');
  assert.ok(!(await finalizar.isVisible()) || await finalizar.isDisabled(), 'sin productos no se puede finalizar');
  await t.panel.getByText('Ver productos').click();
  await oculto(t.panel);
  await t.rutaEs('#/');
});

prueba('las mismas opciones se juntan en una línea; opciones distintas van aparte', async (t) => {
  await t.abrir();
  for (const color of ['Negro', 'Blanco', 'Negro']) {
    await t.agregar('audifonos');
    await visible(t.ventana);
    await t.elegir('Color', color);
    await t.enVentana('producto-agregar').click();
    await oculto(t.ventana);
  }
  await t.contadorEs(3);
  await t.abrirCarrito();
  assert.equal(await t.lineas.count(), 2);
  await textoEs(t.el('linea-cantidad', t.linea('audifonos|Color=Negro')), '2');
  await textoEs(t.el('linea-cantidad', t.linea('audifonos|Color=Blanco')), '1');
});

prueba('agregar por encima del máximo no suma y avisa el límite', {
  carrito: [{ id: 'mouse', opciones: {}, cantidad: 20 }]
}, async (t) => {
  await t.abrir();
  await t.agregar('mouse');
  await visible(t.aviso('Solo se permiten 20 unidades por producto'));
  await t.contadorEs(20);
});

prueba('el carrito sigue ahí al recargar y al abrir otra pestaña', async (t) => {
  await t.abrir();
  await t.agregar('mouse');
  await t.agregar('crema');
  await t.contadorEs(2);
  await t.pagina.reload();
  await t.contadorEs(2);
  await t.pagina.close();
  const otra = await t.otraPestana('#/carrito');
  await otra.contadorEs(2);
  assert.equal(await otra.lineas.count(), 2);
});

prueba('dos pestañas abiertas mantienen el mismo carrito', { carrito: CARRITO }, async (a) => {
  await a.abrir('#/carrito');
  await visible(a.panel);
  const b = await a.otraPestana('#/');
  await b.contadorEs(3);
  await b.agregar('cepillos');
  await b.contadorEs(4);
  await a.contadorEs(4);
  await hasta(async () => assert.equal(await a.lineas.count(), 3));
  await a.el('linea-quitar', a.linea('mouse')).click();
  await b.contadorEs(3);
  await b.agregar('cepillos');
  await a.contadorEs(4);
  assert.deepEqual((await a.carritoGuardado()).map((l) => [l.id, l.cantidad]), [['camiseta', 2], ['cepillos', 2]]);
});

prueba('un carrito guardado viejo se ajusta al catálogo actual', {
  carrito: [
    { id: 'ya-no-existe', opciones: {}, cantidad: 1 },
    { id: 'gorra-agotada', opciones: {}, cantidad: 1 },
    { id: 'camiseta', opciones: { Talla: 'XXL', Color: 'Negro' }, cantidad: 1 },
    { id: 'mouse', opciones: {}, cantidad: 999 },
    { id: 'crema', opciones: { Sobra: 'x' }, cantidad: 1 },
    null, 7, { id: 'crema', cantidad: 'dos' },
    { id: 'crema', opciones: {}, cantidad: 2 }
  ]
}, async (t) => {
  await t.abrir('#/carrito');
  await visible(t.panel);
  await t.contadorEs(23);
  assert.deepEqual(await t.lineas.evaluateAll((l) => l.map((e) => e.getAttribute('data-clave'))), ['mouse', 'crema']);
  await textoEs(t.el('linea-cantidad', t.linea('mouse')), '20');
  await textoEs(t.el('linea-cantidad', t.linea('crema')), '3');
});

['{{{ no es json', 'null', '"hola"', '{"id":"mouse"}', ''].forEach((basura) => {
  prueba('un carrito guardado dañado (' + (basura || 'vacío') + ') no rompe la tienda', { carrito: basura }, async (t) => {
    await t.abrir();
    await t.contadorEs(0);
    await t.agregar('mouse');
    await t.contadorEs(1);
    assert.deepEqual(await t.carritoGuardado(), [{ id: 'mouse', opciones: {}, cantidad: 1 }]);
  });
});

const cierres = {
  'el botón ✕': (t) => t.enPanel('carrito-cerrar').click(),
  '«Seguir comprando»': (t) => t.enPanel('carrito-seguir').click(),
  'la tecla Escape': (t) => t.pagina.keyboard.press('Escape'),
  'un clic fuera': (t) => t.pagina.mouse.click(5, 450),
  '«atrás» del navegador': (t) => t.pagina.goBack()
};
Object.keys(cierres).forEach((como) => {
  prueba('el panel se cierra con ' + como + ' y devuelve el foco al botón del carrito', { carrito: CARRITO, pantalla: ESCRITORIO }, async (t) => {
    await t.abrir('#/categoria/hogar');
    await t.abrirCarrito();
    await enfocado(t.panel);
    await cierres[como](t);
    await oculto(t.panel);
    await t.rutaEs('#/categoria/hogar');
    await t.muestraProductos([producto('lampara')]);
    await enfocado(t.el('boton-carrito'));
    await t.contadorEs(3);
  });
});

const alSalir = {
  'el botón ✕': (t) => t.enPanel('carrito-cerrar').click(),
  '«atrás» del navegador': (t) => t.pagina.goBack()
};
Object.keys(alSalir).forEach((como) => {
  prueba('un enlace directo a #/carrito abre el panel y ' + como + ' deja en el catálogo, sin salir de la tienda', { carrito: CARRITO }, async (t) => {
    await t.pagina.goto(t.base + '404.html'); // hace de la página donde estaba el enlace
    await t.abrir('#/carrito');
    await visible(t.panel);
    await alSalir[como](t);
    await oculto(t.panel);
    await t.rutaEs('#/');
    await t.muestraProductos(N.filtrarProductos(PRUEBA.productos, {}));
    await t.pagina.goBack();
    assert.match(t.pagina.url(), /404\.html/, 'el siguiente «atrás» sí sale, sin volver a abrir el carrito');
  });
});

prueba('en celular el carrito ocupa toda la pantalla y en escritorio es un panel lateral', { carrito: CARRITO }, async (t) => {
  await t.abrir('#/carrito');
  await hasta(async () => {
    const caja = await t.panel.boundingBox();
    assert.ok(caja.width >= 385 && caja.height >= 830, 'celular: ' + JSON.stringify(caja));
  });
  await t.pagina.setViewportSize({ width: 1440, height: 900 });
  await hasta(async () => {
    const caja = await t.panel.boundingBox();
    assert.ok(caja.width < 720 && caja.x > 700 && caja.height >= 880, 'escritorio: ' + JSON.stringify(caja));
  });
});

prueba('«Finalizar pedido» lleva al formulario y «atrás» regresa sin perder nada', { carrito: CARRITO }, async (t) => {
  await t.abrir();
  await t.abrirCarrito();
  await textoEs(t.enPanel('carrito-finalizar'), 'Finalizar pedido');
  await t.enPanel('carrito-finalizar').click();
  await t.rutaEs('#/pagar');
  await visible(t.el('vista-pagar'));
  await oculto(t.panel);
  await t.pagina.goBack();
  await visible(t.el('vista-catalogo'));
  await oculto(t.el('vista-pagar'));
  await t.contadorEs(3);
});

prueba('los avisos se van solos y nunca hay más de dos a la vez', { reloj: true }, async (t) => {
  await t.abrir();
  for (const id of ['mouse', 'crema', 'cepillos', 'agenda']) {
    await t.agregar(id);
    await visible(t.el('aviso').first());
    assert.ok(await t.el('aviso').filter({ visible: true }).count() <= 2, 'máximo dos avisos');
  }
  await t.contadorEs(4);
  // Sin el cursor ni el foco encima, desaparecen a los ~4 segundos.
  await t.pagina.mouse.move(1, 300);
  await t.pagina.evaluate(() => document.activeElement.blur());
  await t.pagina.clock.runFor(8000);
  await hasta(async () => assert.equal(await t.el('aviso').filter({ visible: true }).count(), 0));
});

prueba('un aviso no estorba: no tapa «Agregar al carrito» del siguiente producto ni «Finalizar pedido»', async (t) => {
  const sePuedeTocar = async (boton) => {
    // Cuando la ventana ya terminó de entrar, y mientras el aviso sigue vivo (dura unos 4 segundos).
    await hasta(async () => assert.equal(await t.pagina.evaluate(() => document.getAnimations().filter(
      (a) => a.playState === 'running' && a.effect.target && a.effect.target.closest('dialog')).length), 0), 1500);
    const encima = await boton.evaluate((b) => {
      const c = b.getBoundingClientRect();
      const tocado = document.elementFromPoint(c.x + c.width / 2, c.y + c.height / 2);
      return b.contains(tocado) ? '' : (tocado ? tocado.textContent.trim().slice(0, 60) : 'nada');
    });
    assert.equal(encima, '', 'lo que tapa el botón ' + boton);
  };
  await t.abrir();
  await t.agregar('lampara');
  await visible(t.aviso('Agregado al carrito'));
  await t.abrirProducto('cargador');
  await sePuedeTocar(t.enVentana('producto-agregar'));
  await t.enVentana('producto-agregar').click();
  await oculto(t.ventana);
  await t.abrirCarrito();
  await sePuedeTocar(t.enPanel('carrito-finalizar'));
});

prueba('un aviso espera mientras el cursor está encima', { reloj: true, pantalla: ESCRITORIO }, async (t) => {
  await t.abrir();
  await t.agregar('mouse');
  const aviso = t.aviso('Agregado al carrito');
  await visible(aviso);
  await aviso.hover();
  await t.pagina.clock.runFor(9000);
  assert.ok(await aviso.isVisible(), 'sigue a la vista con el cursor encima');
  await t.pagina.mouse.move(2, 200);
  await t.pagina.clock.runFor(9000);
  await oculto(aviso);
});

prueba('los avisos se anuncian a los lectores de pantalla', async (t) => {
  await t.abrir();
  const region = t.pagina.locator('[role="status"]');
  assert.ok(await region.count() >= 1, 'la región existe antes del primer aviso');
  await t.agregar('mouse');
  const anunciado = await t.aviso('Agregado al carrito').first().evaluate((a) => !!a.closest('[role="status"], [aria-live="polite"]'));
  assert.ok(anunciado, 'el aviso va dentro de una región que se anuncia');
});

// ------------------------------------------------------------------------------------------------
//  Lo que el cliente dejó en su carrito y ya no se puede pedir
// ------------------------------------------------------------------------------------------------
const GUARDADO = [{ id: 'crema', opciones: {}, cantidad: 2 }, { id: 'mouse', opciones: {}, cantidad: 1 }];
[
  ['se agotó', [{ id: 'gorra-agotada', opciones: {}, cantidad: 1 }], 'Quitamos «Gorra de colección» de tu carrito: ya no está disponible'],
  ['perdió la talla elegida', [{ id: 'camiseta', opciones: { Talla: 'XXL', Color: 'Negro' }, cantidad: 1 }],
    'Quitamos «Camiseta básica de algodón» de tu carrito: ya no está disponible'],
  ['dejó de venderse', [{ id: 'ya-no-existe', opciones: {}, cantidad: 1 }], 'Quitamos 1 producto de tu carrito: ya no está disponible'],
  ['ya no está, y otro se agotó', [{ id: 'ya-no-existe', opciones: {}, cantidad: 1 }, { id: 'gorra-agotada', opciones: {}, cantidad: 3 }],
    'Quitamos 2 productos de tu carrito: ya no están disponibles']
].forEach(([que, perdidos, mensaje]) => {
  prueba('si un producto del carrito ' + que + ', al volver se avisa una sola vez', { carrito: perdidos.concat(GUARDADO) }, async (t) => {
    await t.abrir();
    await textoEs(t.el('aviso').locator('.aviso__texto'), mensaje);
    await t.contadorEs(3);
    assert.deepEqual(await t.carritoGuardado(), GUARDADO, 'el carrito guardado ya quedó corregido');
    await t.aviso('Quitamos').getByText('Ver carrito').click();
    await visible(t.panel);
    assert.equal(await t.lineas.count(), 2);
    await t.pagina.reload();
    await visible(t.panel);
    await t.contadorEs(3);
    assert.equal(await t.el('aviso').count(), 0, 'no se repite');
  });
});

prueba('si lo único que había en el carrito se agotó, al entrar al pago se explica por qué quedó vacío', {
  carrito: [{ id: 'gorra-agotada', opciones: {}, cantidad: 2 }]
}, async (t) => {
  await t.abrir('#/pagar');
  await visible(t.el('vista-catalogo'));
  await visible(t.aviso('Quitamos «Gorra de colección» de tu carrito'));
  await t.contadorEs(0);
  await oculto(t.aviso('Quitamos').getByText('Ver carrito'));
});

prueba('un carrito en el que todo sigue a la venta no muestra ningún aviso', { carrito: CARRITO }, async (t) => {
  await t.abrir();
  await t.contadorEs(3);
  assert.equal(await t.el('aviso').count(), 0);
});

prueba('después de comprar, «atrás» lleva al catálogo y no al carrito vacío', {
  config: { pedidos: WEB3FORMS }, respuestas: EXITO, carrito: CARRITO
}, async (t) => {
  await t.abrir('#/categoria/oficina');
  await t.abrirCarrito();
  await t.enPanel('carrito-finalizar').click();
  await visible(t.el('vista-pagar'));
  await t.llenarFormulario();
  await t.confirmar();
  await t.muestraGracias();
  await t.contadorEs(0);
  await t.pagina.goBack();
  await visible(t.el('vista-catalogo'));
  await t.rutaEs('#/categoria/oficina');
  await oculto(t.panel);
  await t.agregar('mouse');
  await t.contadorEs(1);
});

// ------------------------------------------------------------------------------------------------
//  Doble toque: el segundo no debe pulsar lo que acaba de aparecer bajo el dedo
// ------------------------------------------------------------------------------------------------
async function abierto(t) {
  await visible(t.panel);
  await t.panel.evaluate((p) => Promise.all(p.getAnimations({ subtree: true }).map((a) => a.finished)).then(() => true));
}
// La página bajada, con el botón del carrito arriba del todo, justo donde sale la ✕ del panel
async function bajar(t) {
  await visible(t.fichas.first());
  await t.pagina.evaluate(() => window.scrollTo(0, 400));
}

// iPhone avisa de cada movimiento del dedo, aunque sea un temblor; al deslizar sí es otro toque
[['tiembla', 2, 2], ['desliza la lista', 80, 1]].forEach(([caso, distancia, quedan]) => {
  prueba('entre dos toques en «Quitar» el dedo ' + caso + ': quedan ' + quedan + ' de 3', { carrito: GUARDADO.concat({ id: 'agenda', opciones: {}, cantidad: 1 }), contexto: QUIETO }, async (t) => {
    await t.abrir('#/carrito');
    await abierto(t);
    await t.pagina.evaluate(() => new Promise((r) => setTimeout(r, 600 - performance.now()))); // la página ya no está recién abierta
    const [x, y] = await centro(t.el('linea-quitar', t.linea('crema')));
    await dobleToque(t, [x, y], async () => {
      await hasta(async () => assert.equal(await t.lineas.count(), 2));
      await t.lineas.first().evaluate((en, [px, py]) => {
        const dedo = new Touch({ identifier: 1, target: en, clientX: px, clientY: py });
        en.dispatchEvent(new TouchEvent('touchmove', { bubbles: true, touches: [dedo], changedTouches: [dedo] }));
      }, [x, y + distancia]);
    });
    await t.pagina.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    await hasta(async () => assert.equal(await t.lineas.count(), quedan));
  });
});

Object.keys(CELULARES).forEach((celular) => {
  prueba('en ' + celular + ', un doble toque en el botón del carrito lo deja abierto', { carrito: CARRITO, contexto: QUIETO }, async (t) => {
    await CELULARES[celular](t);
    await t.abrir();
    await bajar(t);
    assert.equal(await dobleToque(t, await centro(t.el('boton-carrito')), () => abierto(t)), 'carrito-cerrar');
    await t.el('linea-mas', t.linea('mouse')).click(); // el panel sigue ahí y se puede usar
    await t.contadorEs(4);
    await t.rutaEs('#/carrito');
  });

  prueba('en ' + celular + ', un doble toque en la ✕ cierra el carrito y no lo vuelve a abrir', { carrito: CARRITO, contexto: QUIETO }, async (t) => {
    await CELULARES[celular](t);
    await t.abrir();
    await bajar(t);
    await t.el('boton-carrito').evaluate((e) => e.click());
    await abierto(t);
    assert.equal(await dobleToque(t, await centro(t.enPanel('carrito-cerrar')), () => oculto(t.panel)), 'boton-carrito');
    await t.rutaEs('#/');
    await t.agregar('crema');
    await t.contadorEs(4);
    assert.equal(await t.panel.isVisible(), false);
  });

  prueba('en ' + celular + ', un doble toque en «Seguir comprando» no agrega ni abre lo que hay detrás', { carrito: CARRITO, contexto: QUIETO }, async (t) => {
    await CELULARES[celular](t);
    const otra = await t.otraPestana('#/carrito'); // se mide aparte dónde queda el botón
    await abierto(otra);
    const caja = await otra.enPanel('carrito-seguir').boundingBox();
    const punto = [caja.x + caja.width / 4, caja.y + caja.height / 2]; // hacia la izquierda: en el centro solo hay un hueco detrás
    await otra.pagina.close();
    await t.abrir();
    await visible(t.fichas.first());
    await t.enFicha('cargador', 'enlace-producto').evaluate((e, y) => {
      const c = e.getBoundingClientRect();
      window.scrollBy(0, c.top + c.height / 2 - y);
    }, punto[1]);
    await t.el('boton-carrito').evaluate((e) => e.click());
    await abierto(t);
    assert.equal(await dobleToque(t, punto, () => oculto(t.panel)), 'enlace-producto');
    await t.rutaEs('#/');
    await t.agregar('crema');
    await t.contadorEs(4);
    assert.equal(await t.ventana.isVisible(), false, 'no se abre el producto');
  });

  prueba('en ' + celular + ', un doble toque en «Quitar» quita solo ese producto', { carrito: GUARDADO.concat({ id: 'agenda', opciones: {}, cantidad: 1 }), contexto: QUIETO }, async (t) => {
    await CELULARES[celular](t);
    await t.abrir('#/carrito');
    await abierto(t);
    const punto = await centro(t.el('linea-quitar', t.linea('crema')));
    const debajo = await dobleToque(t, punto, () => hasta(async () => assert.equal(await t.lineas.count(), 2)));
    assert.equal(debajo, 'linea-quitar', 'la línea siguiente subió al mismo sitio');
    await t.contadorEs(2);
    assert.deepEqual((await t.carritoGuardado()).map((l) => l.id), ['mouse', 'agenda']);
    await t.pagina.waitForTimeout(600); // un toque aparte, medio segundo después, sí cuenta
    await t.pagina.touchscreen.tap(...punto);
    await t.contadorEs(1);
  });

  prueba('en ' + celular + ', los toques rápidos en «+» y «−» del carrito cuentan todos', { carrito: GUARDADO, contexto: QUIETO }, async (t) => {
    await CELULARES[celular](t);
    await t.abrir('#/carrito');
    await abierto(t);
    const mas = await centro(t.el('linea-mas', t.linea('crema')));
    const menos = await centro(t.el('linea-menos', t.linea('crema')));
    for (const punto of [mas, mas, mas, mas, mas, mas, menos, mas, menos, menos]) await t.pagina.touchscreen.tap(...punto);
    await textoEs(t.el('linea-cantidad', t.linea('crema')), '6');
    await t.contadorEs(7);
  });

  prueba('en ' + celular + ', el aviso no tapa el «+» recién tocado: un segundo toque suma otro', { contexto: QUIETO }, async (t) => {
    await CELULARES[celular](t);
    await t.abrir();
    await t.agregar('agenda');
    const enlace = await t.aviso('Agregado al carrito').getByText('Ver carrito').boundingBox();
    await t.pagina.reload();
    await visible(t.fichas.first());
    const boton = t.enFicha('cepillos', 'agregar');
    const redondo = await boton.boundingBox();
    // El dedo va donde el botón de la ficha y el enlace del aviso se enciman
    const izquierda = Math.max(enlace.x, redondo.x);
    const derecha = Math.min(enlace.x + enlace.width, redondo.x + redondo.width);
    assert.ok(derecha - izquierda > 2, 'se enciman ' + (derecha - izquierda) + ' px a lo ancho');
    const punto = [(izquierda + derecha) / 2, enlace.y + enlace.height / 2];
    await boton.evaluate((e, y) => {
      const c = e.getBoundingClientRect();
      window.scrollBy(0, c.top + c.height / 2 - y);
    }, punto[1]);
    assert.equal(await dobleToque(t, punto, () => visible(t.aviso('Agregado al carrito'))), 'agregar');
    await t.contadorEs(3);
    await t.agregar('crema');
    await t.contadorEs(4);
    assert.equal(await t.panel.isVisible(), false);
    // Un doble toque en «Ver carrito» sí lo abre, y lo deja abierto
    await dobleToque(t, await centro(t.aviso('Agregado al carrito').getByText('Ver carrito')), () => abierto(t));
    await t.el('linea-mas', t.linea('crema')).click();
    await t.contadorEs(5);
  });
});

prueba('con la página arriba del todo, el aviso que se aparta del «+» queda debajo de la cabecera', async (t) => {
  await t.abrir('#/categoria/oficina');
  const boton = t.enFicha('agenda', 'agregar');
  const { x, y, height } = await boton.boundingBox();
  await t.pagina.setViewportSize({ width: 390, height: Math.ceil(y + height + 20) }); // el «+», donde sale el aviso
  assert.equal(await t.pagina.evaluate(() => window.scrollY), 0);
  await boton.click();
  const aviso = t.aviso('Agregado al carrito');
  await visible(aviso);
  assert.ok((await boton.boundingBox()).x === x && await t.pagina.evaluate(() => window.scrollY) === 0, 'la página no se movió');
  await hasta(async () => {
    const [arriba, cabecera] = [await aviso.boundingBox(), await t.pagina.locator('#cabecera-barra').boundingBox()];
    assert.ok(arriba.y >= cabecera.y + cabecera.height && arriba.y < cabecera.y + cabecera.height + 30, 'el aviso empieza en ' + arriba.y);
  });
});

prueba('Enter mantenido en «Quitar» quita un producto y en «Agregar» agrega uno; en «+» sí suma', { carrito: GUARDADO, pantalla: ESCRITORIO }, async (t) => {
  const teclado = t.pagina.keyboard;
  const mantenerEnter = async (localizador, veces) => {
    await localizador.focus();
    for (let i = 0; i < veces; i++) await teclado.down('Enter'); // sin soltarla, el teclado la repite
    await teclado.up('Enter');
  };
  await t.abrir();
  await mantenerEnter(t.enFicha('agenda', 'agregar'), 5);
  await t.contadorEs(4);
  await t.abrirCarrito();
  await mantenerEnter(t.el('linea-quitar', t.linea('mouse')), 5);
  await t.contadorEs(3);
  assert.equal(await t.lineas.count(), 2);
  await mantenerEnter(t.el('linea-mas', t.linea('crema')), 5);
  await textoEs(t.el('linea-cantidad', t.linea('crema')), '7');
});
