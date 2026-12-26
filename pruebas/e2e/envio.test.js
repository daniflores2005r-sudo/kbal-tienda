'use strict';
/* Envío del pedido: lo que recibe el dueño, confirmación, fallos, reintentos y modo demostración. */
const {
  N, assert, prueba, hasta, limpio, visible, oculto, texto, textoEs, contiene, PRUEBA,
  CORREO_TIENDA, URL_PROPIA, FORMSUBMIT, WEB3FORMS, PERSONALIZADO, CLIENTE, CLIENTE_NORMALIZADO, CAMPOS, CARRITO,
  EXITO, EXITO_WEB3, ACTIVACION, ERROR_500, NO_JSON, ABORTAR, RETENER, ESCRITORIO
} = require('./ayudantes.js');

const NUMERO = /^KB-\d{6}-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{4}$/;
const MENSAJE_FALLO = 'No pudimos enviar tu pedido. Revisa tu conexión e inténtalo de nuevo.';
const CON_WHATSAPP = { whatsapp: '50371234567', instagram: '', facebook: '', tiktok: '' };
const con = (pedidos, respuestas, otros) => Object.assign({ carrito: CARRITO, config: { pedidos: pedidos }, respuestas: respuestas }, otros || {});

/** El pedido completo tal como debió crearse, a partir de su número y su fecha. */
function pedidoEsperado(numero, fecha) {
  const pedido = N.crearPedido({ numero: numero, fecha: new Date(), cliente: CLIENTE_NORMALIZADO, carrito: CARRITO, productos: PRUEBA.productos, nombreTienda: 'Kbal' });
  return Object.assign(pedido, { fecha: fecha });
}
const fechaDe = (cuerpo) => cuerpo.Fecha.replace(' (hora de El Salvador)', '');

/** Los datos comunes que deben llegar al correo del dueño (escritos a mano a propósito, sin usar el núcleo). */
function comprobarCampos(cuerpo) {
  assert.match(cuerpo.Pedido, NUMERO);
  assert.match(cuerpo.Fecha, /^\d{2}\/\d{2}\/\d{4} \d{2}:\d{2} \(hora de El Salvador\)$/);
  const comunes = {
    'Nombre': 'Ana María',
    'Apellido': 'Pérez Núñez',
    'Teléfono': '+503 7123-4567',
    'Correo electrónico': 'ana.perez@correo.com',
    'Departamento': CLIENTE.departamento,
    'Ciudad': CLIENTE.ciudad,
    'Dirección': 'Col. Escalón, pasaje "Los Pinos" #5 & 7',
    'Punto de referencia': 'Frente a la farmacia, portón negro',
    'Indicaciones': 'Llamar al llegar; entregar después de las 2 p. m.',
    'Productos': '• 2 × Camiseta básica de algodón (Talla: M · Color: Negro) — $19.98\n• 1 × Mouse ergonómico — $12.99',
    'Unidades': '3',
    'Envío': 'Gratis',
    'Forma de pago': 'Pago contra entrega',
    'Total a cobrar': '$32.97'
  };
  Object.keys(comunes).forEach((clave) => assert.equal(cuerpo[clave], comunes[clave], clave));
}

prueba('FormSubmit: el dueño recibe los 9 datos del cliente, los productos, las opciones y el total', con(FORMSUBMIT, EXITO), async (t) => {
  await t.pedir();
  await t.muestraGracias();
  const p = await t.servicio.llegaron(1);
  assert.equal(p.metodo, 'POST');
  assert.equal(p.url, 'https://formsubmit.co/ajax/' + encodeURIComponent(CORREO_TIENDA));
  assert.match(p.cabeceras['content-type'], /^application\/json/);
  assert.equal(p.cabeceras.accept, 'application/json');
  comprobarCampos(p.cuerpo);
  assert.equal(p.cuerpo._subject, 'Nuevo pedido ' + p.cuerpo.Pedido + ' · Ana María Pérez Núñez · $32.97');
  assert.equal(p.cuerpo._replyto, 'ana.perez@correo.com');
  assert.equal(p.cuerpo._template, 'table');
  assert.equal(p.cuerpo._captcha, 'false');
  const datosEnConsola = t.consola.map((m) => m.texto).join('\n');
  assert.doesNotMatch(datosEnConsola, /ana\.perez|7123|Escalón/i, 'los datos del cliente no se escriben en la consola');
});

prueba('Web3Forms: manda la clave de acceso y todos los datos del pedido', con(WEB3FORMS, EXITO_WEB3), async (t) => {
  await t.pedir();
  await t.muestraGracias();
  const p = await t.servicio.llegaron(1);
  assert.equal(p.metodo, 'POST');
  assert.equal(p.url, 'https://api.web3forms.com/submit');
  assert.match(p.cabeceras['content-type'], /^application\/json/);
  assert.equal(p.cabeceras.accept, 'application/json');
  comprobarCampos(p.cuerpo);
  assert.equal(p.cuerpo.access_key, WEB3FORMS.web3formsClave);
  assert.equal(p.cuerpo.subject, 'Nuevo pedido ' + p.cuerpo.Pedido + ' · Ana María Pérez Núñez · $32.97');
  assert.equal(p.cuerpo.replyto, 'ana.perez@correo.com');
  assert.equal(p.cuerpo.from_name, 'Kbal · Pedidos');
});

prueba('servidor propio: manda el pedido completo como texto plano y acepta una respuesta que no es JSON', con(PERSONALIZADO, { estado: 200, cuerpo: 'ok' }), async (t) => {
  await t.pedir();
  await t.muestraGracias();
  const p = await t.servicio.llegaron(1);
  assert.equal(p.metodo, 'POST');
  assert.equal(p.url, URL_PROPIA);
  assert.match(p.cabeceras['content-type'], /^text\/plain;\s*charset=utf-8$/i);
  const pedido = p.cuerpo.pedido;
  assert.match(pedido.numero, NUMERO);
  assert.deepEqual(pedido.cliente, CLIENTE_NORMALIZADO);
  assert.deepEqual(Object.keys(pedido.cliente).sort(), CAMPOS.slice().sort());
  assert.deepEqual(pedido.lineas.map((l) => [l.id, l.opcionesTexto, l.cantidad, l.subtotal]),
    [['camiseta', 'Talla: M · Color: Negro', 2, 1998], ['mouse', '', 1, 1299]]);
  assert.equal(pedido.total, 3297);
  assert.equal(p.cuerpo.asunto, 'Nuevo pedido ' + pedido.numero + ' · Ana María Pérez Núñez · $32.97');
  assert.equal(p.cuerpo.texto, N.textoPedido(pedidoEsperado(pedido.numero, pedido.fecha)));
});

prueba('sin indicaciones y con un solo producto, el pedido llega bien igual', {
  carrito: [{ id: 'mouse', opciones: {}, cantidad: 1 }], config: { pedidos: FORMSUBMIT, prefijoPedido: 'tienda' }, respuestas: EXITO
}, async (t) => {
  await t.pedir({ indicaciones: '', nombre: '  Ana   María ' });
  await t.muestraGracias();
  const cuerpo = (await t.servicio.llegaron(1)).cuerpo;
  assert.equal(cuerpo.Indicaciones, '—');
  assert.equal(cuerpo.Nombre, 'Ana María');
  assert.equal(cuerpo.Productos, '1 × Mouse ergonómico — $12.99');
  assert.match(cuerpo.Pedido, /^TIENDA-\d{6}-.{4}$/);
});

prueba('compra completa desde el catálogo: elegir, carrito, formulario y confirmación', { config: { pedidos: FORMSUBMIT }, respuestas: EXITO }, async (t) => {
  await t.abrir();
  await t.agregar('mouse');
  await t.contadorEs(1);
  await t.agregar('camiseta');
  await visible(t.ventana);
  await t.elegir('Talla', 'M');
  await t.elegir('Color', 'Negro');
  await t.enVentana('producto-agregar').click();
  await t.contadorEs(2);
  await oculto(t.ventana);
  await t.abrirCarrito();
  await t.el('linea-mas', t.linea('camiseta|Color=Negro|Talla=M')).click();
  await contiene(t.enPanel('carrito-total'), '$32.97');
  await t.enPanel('carrito-finalizar').click();
  await visible(t.el('vista-pagar'));
  await t.llenarFormulario();
  await t.confirmar();
  await t.muestraGracias();
  const cuerpo = (await t.servicio.llegaron(1)).cuerpo;
  assert.equal(cuerpo['Total a cobrar'], '$32.97');
  assert.match(cuerpo.Productos, /2 × Camiseta básica de algodón \(Talla: M · Color: Negro\) — \$19\.98/);
});

prueba('la confirmación muestra el mismo número enviado, el total y los datos de entrega, y vacía el carrito', con(FORMSUBMIT, EXITO), async (t) => {
  await t.pedir();
  await t.muestraGracias();
  const numero = (await t.servicio.llegaron(1)).cuerpo.Pedido;
  const vista = t.el('vista-gracias');
  await contiene(t.el('gracias-numero'), numero);
  await contiene(t.el('gracias-total'), '$32.97');
  for (const dato of [/¡Gracias, Ana María! Recibimos tu pedido/, 'Te contactaremos por teléfono o WhatsApp para confirmar la entrega.',
    /Pagas \$32\.97 en efectivo al recibir/, 'Camiseta básica de algodón', 'Talla: M · Color: Negro', 'Mouse ergonómico',
    CLIENTE.departamento, CLIENTE.ciudad, CLIENTE.direccion, CLIENTE.referencia]) {
    await contiene(vista, dato);
  }
  await oculto(t.el('gracias-demo'));
  await oculto(t.el('vista-pagar'));
  await t.tituloEs('Pedido recibido — Kbal');
  await t.contadorEs(0);
  assert.deepEqual(await t.carritoGuardado(), []);
  const borrador = await t.pagina.evaluate(() => sessionStorage.getItem('kbal.datos.v1'));
  assert.doesNotMatch(String(borrador), /Ana|Escalón/, 'el borrador del formulario se borra');
  assert.equal(await vista.getByText(/Escribirnos por WhatsApp/).filter({ visible: true }).count(), 0, 'sin WhatsApp configurado no se ofrece');
  await t.el('seguir-comprando', vista).click();
  await t.rutaEs('#/');
  await visible(t.el('vista-catalogo'));
});

prueba('después de confirmar, «atrás» no regresa al formulario enviado', { config: { pedidos: FORMSUBMIT }, respuestas: EXITO }, async (t) => {
  await t.abrir();
  await t.agregar('mouse');
  await t.abrirCarrito();
  await t.enPanel('carrito-finalizar').click();
  await visible(t.el('vista-pagar'));
  await t.llenarFormulario();
  const entradas = await t.pagina.evaluate(() => history.length);
  await t.confirmar();
  await t.muestraGracias();
  assert.equal(await t.pagina.evaluate(() => history.length), entradas, 'la confirmación reemplaza al formulario en el historial');
  await t.pagina.goBack();
  await visible(t.el('vista-catalogo'));
  await oculto(t.el('vista-pagar'));
  assert.notEqual(await t.hash(), '#/pagar');
  await t.contadorEs(0);
  await t.servicio.llegaron(1);
});

prueba('recargar #/gracias conserva la confirmación; en otra pestaña lleva al catálogo', con(FORMSUBMIT, EXITO), async (t) => {
  await t.pedir();
  await t.muestraGracias();
  const numero = await texto(t.el('gracias-numero'));
  await t.pagina.reload();
  await visible(t.el('vista-gracias'));
  await textoEs(t.el('gracias-numero'), numero);
  await contiene(t.el('gracias-total'), '$32.97');
  await t.servicio.llegaron(1);
  const otra = await t.otraPestana('#/gracias');
  await otra.rutaEs('#/');
  await visible(otra.el('vista-catalogo'));
  await oculto(otra.el('vista-gracias'));
});

prueba('mientras se envía, el botón queda ocupado y un doble clic o Enter no duplican el pedido', con(FORMSUBMIT, RETENER), async (t) => {
  await t.abrir('#/pagar');
  await t.llenarFormulario();
  await t.el('confirmar-pedido').dblclick();
  await t.servicio.llegaron(1);
  const boton = t.el('confirmar-pedido');
  await contiene(boton, 'Enviando pedido…');
  assert.ok(await boton.isDisabled());
  assert.ok(await boton.evaluate((b) => !!(b.closest('[aria-busy="true"]') || b.querySelector('[aria-busy="true"]'))), 'aria-busy');
  await t.pagina.evaluate(() => {
    const formulario = document.getElementById('nombre').form;
    formulario.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    formulario.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  });
  t.servicio.liberar(EXITO);
  await t.muestraGracias();
  await t.servicio.llegaron(1);
});

// ---------------------------------------------------------------------------------------------- Fallos
[
  ['un error 500', FORMSUBMIT, ERROR_500],
  ['una respuesta 200 que no es JSON', FORMSUBMIT, NO_JSON],
  ['la conexión cortada', FORMSUBMIT, ABORTAR],
  ['un rechazo de Web3Forms', WEB3FORMS, { estado: 400, cuerpo: { success: false, message: 'Invalid access key' } }],
  ['un servidor propio que contesta ok: false', PERSONALIZADO, { estado: 200, cuerpo: { ok: false } }]
].forEach(([caso, pedidos, respuesta]) => {
  prueba('con ' + caso + ' lo dice y no se pierde ni el carrito ni lo escrito', con(pedidos, respuesta), async (t) => {
    await t.pedir();
    await visible(t.el('error-envio'));
    await contiene(t.el('error-envio'), MENSAJE_FALLO);
    assert.doesNotMatch(await texto(t.el('error-envio')), /activa el formulario/i);
    await visible(t.el('reintentar'));
    await visible(t.el('copiar-pedido'));
    await t.servicio.llegaron(1);
    await t.rutaEs('#/pagar');
    await t.contadorEs(3);
    assert.deepEqual(await t.carritoGuardado(), CARRITO);
    assert.equal(await t.campo('direccion').inputValue(), CLIENTE.direccion);
    assert.equal(await t.campo('ciudad').inputValue(), CLIENTE.ciudad);
    await textoEs(t.el('confirmar-pedido'), 'Confirmar pedido');
    assert.ok(await t.el('confirmar-pedido').isEnabled(), 'el botón vuelve a estar disponible');
    assert.ok(await t.el('error-envio').evaluate((e) => !!(e.closest('[role="alert"]') || e.querySelector('[role="alert"]'))));
  });
});

prueba('si el envío falla mientras el cliente mira otra cosa, se entera sin que el aviso tape los botones', con(FORMSUBMIT, RETENER), async (t) => {
  await t.pedir();
  await t.servicio.llegaron(1);
  await t.ir('#/producto/mouse');
  await visible(t.ventana);
  t.servicio.liberar(ERROR_500);
  const aviso = t.aviso('No pudimos enviar tu pedido');
  await visible(aviso);
  const boton = t.enVentana('producto-agregar');
  const cerrar = t.enVentana('producto-cerrar');
  const libre = (control) => hasta(async () => assert.ok(await control.evaluate((b) => {
    const c = b.getBoundingClientRect();
    return b.contains(document.elementFromPoint(c.x + c.width / 2, c.y + c.height / 2));
  }), 'el aviso no tapa ' + control));
  await libre(boton);
  await libre(cerrar);
  // Abrir otra ventana retira los avisos de rutina, pero no este
  await t.ir('#/carrito');
  await visible(t.panel);
  await visible(aviso);
  await libre(t.enPanel('carrito-finalizar'));
  await aviso.locator('a').click();
  await visible(t.el('vista-pagar'));
  await visible(t.el('error-envio'));
});

prueba('las alternativas llevan el texto completo del pedido: WhatsApp, correo y copiar', con(FORMSUBMIT, ERROR_500, {
  config: { pedidos: FORMSUBMIT, contacto: CON_WHATSAPP }, contexto: { permissions: ['clipboard-read', 'clipboard-write'] }
}), async (t) => {
  await t.pedir();
  await visible(t.el('error-envio'));
  const cuerpo = (await t.servicio.llegaron(1)).cuerpo;
  const pedido = pedidoEsperado(cuerpo.Pedido, fechaDe(cuerpo));
  const completo = N.textoPedido(pedido);
  const whatsapp = t.el('enviar-whatsapp');
  await contiene(whatsapp, 'Enviar por WhatsApp');
  const enlace = new URL(await whatsapp.getAttribute('href'));
  assert.equal(enlace.origin + enlace.pathname, 'https://wa.me/50371234567');
  assert.equal(enlace.searchParams.get('text'), completo);
  assert.equal(await whatsapp.getAttribute('target'), '_blank');
  assert.match(await whatsapp.getAttribute('rel'), /noopener/);
  const correo = t.el('enviar-correo');
  await contiene(correo, 'Enviar por correo');
  assert.equal(await correo.getAttribute('href'), N.enlaceCorreo(CORREO_TIENDA, N.asuntoPedido(pedido), completo));
  await textoEs(t.el('copiar-pedido'), 'Copiar pedido');
  await t.el('copiar-pedido').click();
  await visible(t.aviso('Pedido copiado').first());
  const copiado = await t.pagina.evaluate(() => navigator.clipboard.readText());
  assert.equal(copiado.replace(/\r\n/g, '\n'), completo);
});

prueba('sin WhatsApp ni correo de destino solo se ofrece reintentar y copiar, aunque el portapapeles moderno falle', con(PERSONALIZADO, ERROR_500), async (t) => {
  await t.contexto.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: () => Promise.reject(new Error('sin permiso')) } });
    window.copiado = '';
    document.addEventListener('copy', () => {
      const a = document.activeElement;
      window.copiado = (a && typeof a.value === 'string') ? a.value.slice(a.selectionStart, a.selectionEnd) : String(getSelection());
    });
  });
  await t.pedir();
  await visible(t.el('error-envio'));
  await oculto(t.el('enviar-whatsapp'));
  await oculto(t.el('enviar-correo'));
  const enviado = (await t.servicio.llegaron(1)).cuerpo.texto;
  await t.el('copiar-pedido').click();
  await visible(t.aviso('Pedido copiado').first());
  assert.equal(await t.pagina.evaluate(() => window.copiado), enviado);
});

prueba('si el destino es el código de FormSubmit y no un correo, no se ofrece «Enviar por correo»', con(
  Object.assign({}, FORMSUBMIT, { correo: 'a1b2c3d4e5' }), ERROR_500
), async (t) => {
  await t.pedir();
  await visible(t.el('error-envio'));
  assert.equal((await t.servicio.llegaron(1)).url, 'https://formsubmit.co/ajax/a1b2c3d4e5');
  await oculto(t.el('enviar-correo'));
});

prueba('«Reintentar» vuelve a mandar el mismo pedido con el mismo número y termina bien', con(FORMSUBMIT, [ERROR_500, ABORTAR, EXITO]), async (t) => {
  await t.pedir();
  await visible(t.el('error-envio'));
  await t.servicio.llegaron(1);
  await t.el('reintentar').click();
  await t.servicio.llegaron(2);
  await visible(t.el('error-envio'));
  await hasta(async () => assert.ok(await t.el('confirmar-pedido').isEnabled()));
  // El botón principal también reintenta el mismo pedido.
  await t.confirmar();
  await t.muestraGracias();
  await t.servicio.llegaron(3);
  const [a, b, c] = t.servicio.peticiones.map((p) => p.cuerpo);
  assert.equal(b.Pedido, a.Pedido, 'mismo número al reintentar');
  assert.equal(c.Pedido, a.Pedido, 'mismo número al confirmar otra vez');
  assert.deepEqual(b, a, 'mismo contenido');
  await contiene(t.el('gracias-numero'), a.Pedido);
  await t.contadorEs(0);
});

prueba('si el cliente corrige un dato después de un fallo, se envía el dato corregido', con(FORMSUBMIT, [ERROR_500, EXITO]), async (t) => {
  await t.pedir();
  await visible(t.el('error-envio'));
  await t.campo('direccion').fill('Colonia Médica, casa 9');
  await t.campo('indicaciones').fill('');
  await t.confirmar();
  await t.muestraGracias();
  const cuerpo = (await t.servicio.llegaron(2)).cuerpo;
  assert.equal(cuerpo['Dirección'], 'Colonia Médica, casa 9');
  assert.equal(cuerpo.Indicaciones, '—');
  await contiene(t.el('vista-gracias'), 'Colonia Médica, casa 9');
});

prueba('si después de un fallo cambia el carrito, se envía el carrito nuevo', con(FORMSUBMIT, [ERROR_500, EXITO]), async (t) => {
  await t.pedir();
  await visible(t.el('error-envio'));
  await t.ir('#/carrito');
  await t.el('linea-mas', t.linea('mouse')).click();
  await contiene(t.enPanel('carrito-total'), '$45.96');
  await t.enPanel('carrito-finalizar').click();
  await visible(t.el('vista-pagar'));
  await t.confirmar();
  await t.muestraGracias();
  const cuerpo = (await t.servicio.llegaron(2)).cuerpo;
  assert.equal(cuerpo['Total a cobrar'], '$45.96');
  assert.equal(cuerpo.Unidades, '4');
  await contiene(t.el('gracias-total'), '$45.96');
});

prueba('un segundo pedido en la misma pestaña empieza limpio y lleva otro número', con(FORMSUBMIT, [ERROR_500, EXITO]), async (t) => {
  await t.pedir();
  await visible(t.el('error-envio'));
  await t.el('reintentar').click();
  await t.muestraGracias();
  await t.el('seguir-comprando', t.el('vista-gracias')).click();
  await t.agregar('crema');
  await t.contadorEs(1);
  await t.ir('#/pagar');
  await visible(t.el('vista-pagar'));
  for (const id of CAMPOS) assert.equal(await t.campo(id).inputValue(), '', id + ' vacío');
  await oculto(t.el('error-envio'));
  await oculto(t.el('resumen-errores'));
  await t.llenarFormulario({ nombre: 'Luis' });
  await t.confirmar();
  const ultimo = (await t.servicio.llegaron(3)).cuerpo;
  await contiene(t.el('vista-gracias'), '¡Gracias, Luis!');
  assert.equal(ultimo['Total a cobrar'], '$13.50');
  assert.notEqual(ultimo.Pedido, t.servicio.peticiones[0].cuerpo.Pedido);
});

prueba('si FormSubmit no está activado, lo explica al dueño y conserva el pedido', con(FORMSUBMIT, ACTIVACION), async (t) => {
  await t.pedir();
  await contiene(t.el('error-envio'), 'Si eres el dueño de la tienda: revisa tu correo y activa el formulario de FormSubmit.');
  await contiene(t.el('error-envio'), 'No pudimos enviar tu pedido');
  await t.contadorEs(3);
  await t.rutaEs('#/pagar');
});

prueba('si el servicio no contesta, a los 20 segundos se rinde y permite reintentar', con(FORMSUBMIT, [RETENER, EXITO], { reloj: true }), async (t) => {
  await t.pedir();
  await t.servicio.llegaron(1);
  await contiene(t.el('confirmar-pedido'), 'Enviando pedido…');
  await t.pagina.clock.runFor(18000);
  await contiene(t.el('confirmar-pedido'), 'Enviando pedido…');
  await oculto(t.el('error-envio'));
  await t.pagina.clock.runFor(2500);
  await visible(t.el('error-envio'));
  await contiene(t.el('error-envio'), MENSAJE_FALLO);
  await t.contadorEs(3);
  await t.el('reintentar').click();
  await t.muestraGracias();
  const ultima = await t.servicio.llegaron(2);
  assert.equal(ultima.cuerpo.Pedido, t.servicio.peticiones[0].cuerpo.Pedido);
});

prueba('sin internet no intenta enviar; al volver la conexión se puede reintentar', con(FORMSUBMIT, EXITO), async (t) => {
  await t.abrir('#/pagar');
  await t.llenarFormulario();
  await t.contexto.setOffline(true);
  await t.confirmar();
  await contiene(t.el('error-envio'), 'Parece que no tienes conexión a internet.');
  await visible(t.el('copiar-pedido'));
  assert.equal(t.servicio.peticiones.length, 0);
  await t.contadorEs(3);
  await t.contexto.setOffline(false);
  await t.el('reintentar').click();
  await t.muestraGracias();
  await t.servicio.llegaron(1);
});

// ------------------------------------------------------------------------------------ Demostración y otros
[
  ['FormSubmit sin correo', { proveedor: 'formsubmit', correo: '   ' }],
  ['Web3Forms sin clave', { proveedor: 'web3forms', web3formsClave: '' }],
  ['un servidor propio sin https', { proveedor: 'personalizado', urlPersonalizada: 'http://pedidos.servidor-propio.com/' }],
  ['un proveedor mal escrito', { proveedor: 'fromsubmit', correo: CORREO_TIENDA }]
].forEach(([caso, pedidos]) => {
  prueba('modo demostración con ' + caso + ': no envía nada y advierte que es una prueba', con(pedidos), async (t) => {
    await t.pedir();
    await t.muestraGracias();
    await visible(t.el('franja-demo'));
    await contiene(t.el('gracias-demo'), 'Pedido de prueba: no se envió a la tienda');
    await visible(t.el('gracias-demo'));
    assert.match(await texto(t.el('gracias-numero')), /KB-\d{6}-.{4}/);
    await t.contadorEs(0);
    await t.pagina.reload();
    await visible(t.el('gracias-demo'));
    assert.equal(t.servicio.peticiones.length, 0);
  });
});

prueba('el campo trampa lleno (robot) no envía nada y finge éxito', con(FORMSUBMIT), async (t) => {
  await t.abrir('#/pagar');
  await t.llenarFormulario();
  await t.campo('sitio_web').evaluate((c) => {
    c.value = 'http://spam.example';
    c.dispatchEvent(new Event('input', { bubbles: true }));
    c.dispatchEvent(new Event('change', { bubbles: true }));
  });
  await t.confirmar();
  await t.muestraGracias();
  await contiene(t.el('vista-gracias'), '¡Gracias, Ana María!');
  await oculto(t.el('gracias-demo'));
  assert.equal(t.servicio.peticiones.length, 0);
});

prueba('con WhatsApp configurado, la confirmación ofrece escribir mencionando el número de pedido', con(FORMSUBMIT, EXITO, {
  config: { pedidos: FORMSUBMIT, contacto: CON_WHATSAPP }, pantalla: ESCRITORIO
}), async (t) => {
  await t.pedir();
  await t.muestraGracias();
  const enlace = t.el('vista-gracias').getByRole('link', { name: /Escribirnos por WhatsApp/ });
  await visible(enlace);
  const url = new URL(await enlace.getAttribute('href'));
  assert.equal(url.origin + url.pathname, 'https://wa.me/50371234567');
  assert.ok(url.searchParams.get('text').includes((await t.servicio.llegaron(1)).cuerpo.Pedido));
});

prueba('lo que escribe el cliente se muestra como texto, nunca como código', con(FORMSUBMIT, EXITO), async (t) => {
  const malicioso = '<img src=x onerror="window.intruso=1">';
  await t.pedir({ nombre: malicioso, direccion: malicioso + ' casa 5', referencia: '<script>window.intruso=1</script>' });
  await t.muestraGracias();
  await contiene(t.el('vista-gracias'), limpio(malicioso));
  await contiene(t.el('vista-gracias'), '<script>window.intruso=1</script>');
  assert.equal(await t.pagina.locator('img[src="x"]').count(), 0);
  assert.equal(await t.pagina.evaluate(() => window.intruso), undefined);
  assert.equal((await t.servicio.llegaron(1)).cuerpo.Nombre, malicioso);
});
