'use strict';
/* Carrito: agregar, cantidades, totales, guardado en el dispositivo y sincronización entre pestañas. */
const {
  N, assert, prueba, hasta, visible, oculto, textoEs, contiene, enfocado, PRUEBA, CARRITO, ESCRITORIO, producto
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

prueba('cambiar la cantidad actualiza subtotal, total, contador y lo guardado, entre 1 y el máximo', {
  carrito: CARRITO, config: { maximoPorProducto: 3 }
}, async (t) => {
  await t.abrir('#/carrito');
  const mouse = t.linea('mouse');
  assert.ok(await t.el('linea-menos', mouse).isDisabled(), 'con 1 unidad no se puede restar');
  await t.el('linea-mas', mouse).click();
  await textoEs(t.el('linea-cantidad', mouse), '2');
  await contiene(t.el('linea-subtotal', mouse), '$25.98');
  await contiene(t.enPanel('carrito-total'), '$45.96');
  await t.contadorEs(4);
  await t.el('linea-mas', mouse).click();
  await textoEs(t.el('linea-cantidad', mouse), '3');
  assert.ok(await t.el('linea-mas', mouse).isDisabled(), 'en el máximo no se puede sumar');
  await t.el('linea-menos', mouse).click();
  await textoEs(t.el('linea-cantidad', mouse), '2');
  assert.ok(await t.el('linea-mas', mouse).isEnabled());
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

prueba('un enlace directo a #/carrito abre el panel y cerrarlo deja en el catálogo', { carrito: CARRITO }, async (t) => {
  await t.abrir('#/carrito');
  await visible(t.panel);
  await t.enPanel('carrito-cerrar').click();
  await oculto(t.panel);
  await t.rutaEs('#/');
  await t.muestraProductos(N.filtrarProductos(PRUEBA.productos, {}));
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
