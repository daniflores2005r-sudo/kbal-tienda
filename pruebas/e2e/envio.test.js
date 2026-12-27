'use strict';
/* Envío del pedido: lo que recibe el dueño, confirmación, fallos, reintentos y modo demostración. */
const {
  N, assert, prueba, hasta, limpio, visible, oculto, texto, textoEs, contiene, enfocado, comoScript, PRUEBA, PRODUCTOS, CATEGORIAS, SVG,
  CORREO_TIENDA, URL_PROPIA, WEB3FORMS, FORMSUBMIT, PERSONALIZADO, CLIENTE, CLIENTE_NORMALIZADO, CAMPOS, CARRITO,
  EXITO, EXITO_FORMSUBMIT, ACTIVACION, ERROR_500, NO_JSON, ABORTAR, SIN_CONSULTA, RETENER, ESCRITORIO
} = require('./ayudantes.js');

const NUMERO = /^KB-\d{6}-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{4}$/;
const FALLO = 'No pudimos enviar tu pedido.';     // seguro que no llegó
const DUDA = 'No sabemos si tu pedido llegó.';    // quizá sí llegó
const CON_WHATSAPP = { whatsapp: '50371234567', instagram: '', facebook: '', tiktok: '' };
const con = (pedidos, respuestas, otros) => Object.assign({ carrito: CARRITO, config: { pedidos: pedidos }, respuestas: respuestas }, otros || {});

/** El pedido completo tal como debió crearse, a partir de su número y su fecha. */
function pedidoEsperado(numero, fecha) {
  const pedido = N.crearPedido({ numero: numero, fecha: new Date(), cliente: CLIENTE_NORMALIZADO, carrito: CARRITO, productos: PRUEBA.productos, nombreTienda: 'Kbal' });
  return Object.assign(pedido, { fecha: fecha });
}
const mensajeDe = (enlace) => new URL(enlace).searchParams.get('text');
/** El aviso de que el envío falló está a la vista, con ese título, y es lo que tiene el foco. */
async function muestraFallo(t, titulo) {
  await t.rutaEs('#/pagar');
  await contiene(t.el('error-envio'), titulo);
  await visible(t.el('error-envio'));
  await enfocado(t.el('error-envio'));
}
/** Los pedidos que no terminaron: ERR_ABORTED si los canceló la tienda, ERR_CONNECTION_RESET si se cortó la conexión. */
function anotarCortes(t) {
  const cortes = [];
  t.pagina.on('requestfailed', (p) => cortes.push(p.failure().errorText));
  return cortes;
}
/** Sale del formulario, cambia el carrito (un mouse más, $45.96) y vuelve a pagar. */
async function sumarUnMouse(t) {
  await t.ir('#/carrito');
  await t.el('linea-mas', t.linea('mouse')).click();
  await contiene(t.enPanel('carrito-total'), '$45.96');
  await t.enPanel('carrito-finalizar').click();
  await visible(t.el('vista-pagar'));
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

prueba('Web3Forms: el dueño recibe los 9 datos del cliente, los productos, las opciones y el total', con(WEB3FORMS, EXITO), async (t) => {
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
  const datosEnConsola = t.consola.map((m) => m.texto).join('\n');
  assert.doesNotMatch(datosEnConsola, /ana\.perez|7123|Escalón/i, 'los datos del cliente no se escriben en la consola');
});

// FormSubmit rechaza la consulta que hace el navegador antes de mandar JSON a otra página: el pedido va como un formulario
prueba('FormSubmit: el pedido llega completo y sale sin consulta previa', con(FORMSUBMIT, EXITO_FORMSUBMIT), async (t) => {
  await t.pedir();
  await t.muestraGracias();
  const p = await t.servicio.llegaron(1);
  assert.equal(p.metodo, 'POST');
  assert.equal(p.url, 'https://formsubmit.co/ajax/' + encodeURIComponent(CORREO_TIENDA));
  assert.equal(p.cabeceras['content-type'], 'application/x-www-form-urlencoded;charset=UTF-8');
  assert.equal(p.cabeceras.accept, 'application/json');
  comprobarCampos(p.cuerpo);
  assert.equal(p.cuerpo._subject, 'Nuevo pedido ' + p.cuerpo.Pedido + ' · Ana María Pérez Núñez · $32.97');
  assert.equal(p.cuerpo._replyto, 'ana.perez@correo.com');
  assert.equal(p.cuerpo._template, 'table');
  assert.equal(p.cuerpo._captcha, 'false');
});

prueba('servidor propio: manda el pedido completo como texto plano', con(PERSONALIZADO, { estado: 200, cuerpo: { ok: true } }), async (t) => {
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

// Un servidor que falla puede contestar 200 con una página de error: sin un «sí» claro, el pedido no se da por recibido
prueba('servidor propio: solo una confirmación clara cuenta como pedido recibido', con(PERSONALIZADO, [
  { estado: 200, cuerpo: 'ok' },
  { estado: 200, cuerpo: '<html>Exception: Service invoked too many times for one day: email</html>' },
  { estado: 200, cuerpo: '' },
  { estado: 200, cuerpo: { error: 'Cuota de correos agotada' } },
  { estado: 200, cuerpo: { ok: 'false' } },
  { estado: 200, cuerpo: { ok: true, success: false } },
  { estado: 200, cuerpo: { success: 'true' } }
]), async (t) => {
  await t.pedir();
  for (let n = 1; n <= 6; n++) {
    await t.servicio.llegaron(n);
    await muestraFallo(t, FALLO);
    await t.contadorEs(3);
    await t.el('reintentar').click();
  }
  await t.muestraGracias();
  await t.servicio.llegaron(7);
});

prueba('sin indicaciones y con un solo producto, el pedido llega bien igual', {
  carrito: [{ id: 'mouse', opciones: {}, cantidad: 1 }], config: { pedidos: WEB3FORMS, prefijoPedido: 'tienda' }, respuestas: EXITO
}, async (t) => {
  await t.pedir({ indicaciones: '', nombre: '  Ana   María ' });
  await t.muestraGracias();
  const cuerpo = (await t.servicio.llegaron(1)).cuerpo;
  assert.equal(cuerpo.Indicaciones, '—');
  assert.equal(cuerpo.Nombre, 'Ana María');
  assert.equal(cuerpo.Productos, '1 × Mouse ergonómico — $12.99');
  assert.match(cuerpo.Pedido, /^TIENDA-\d{6}-.{4}$/);
});

prueba('el código del proveedor le llega al dueño con cada producto y el cliente no lo ve en la tienda', {
  config: { pedidos: WEB3FORMS }, respuestas: EXITO,
  catalogo: PRODUCTOS.map((p) => (p.id === 'camiseta' ? Object.assign({}, p, { codigo: 'ID-7K2QX' }) : p)), carrito: CARRITO
}, async (t) => {
  const noSeVe = async (donde) => assert.doesNotMatch(await t.pagina.locator('body').evaluate((e) => e.innerText), /7K2QX/, donde);
  await t.abrir();
  await noSeVe('catálogo');
  await t.abrirProducto('camiseta');
  await noSeVe('ventana del producto');
  await t.ir('#/carrito');
  await visible(t.enPanel('carrito-total'));
  await noSeVe('carrito');
  await t.pedir();
  await t.muestraGracias();
  await noSeVe('confirmación');
  const cuerpo = (await t.servicio.llegaron(1)).cuerpo;
  assert.equal(cuerpo.Productos, '• 2 × Camiseta básica de algodón (Talla: M · Color: Negro) [ID-7K2QX] — $19.98\n• 1 × Mouse ergonómico — $12.99');
});

prueba('compra completa desde el catálogo: elegir, carrito, formulario y confirmación', { config: { pedidos: WEB3FORMS }, respuestas: EXITO }, async (t) => {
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

prueba('la confirmación muestra el mismo número enviado, el total y los datos de entrega, y vacía el carrito', con(WEB3FORMS, EXITO), async (t) => {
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

prueba('después de confirmar, «atrás» no regresa al formulario enviado', { config: { pedidos: WEB3FORMS }, respuestas: EXITO }, async (t) => {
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

prueba('recargar #/gracias conserva la confirmación; en otra pestaña lleva al catálogo', con(WEB3FORMS, EXITO), async (t) => {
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

prueba('mientras se envía, el botón queda ocupado y un doble clic o Enter no duplican el pedido', con(WEB3FORMS, RETENER), async (t) => {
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
  ['un error 500', WEB3FORMS, ERROR_500, FALLO],
  ['una respuesta 200 que no es JSON', WEB3FORMS, NO_JSON, FALLO],
  ['un rechazo sin explicación', WEB3FORMS, { estado: 400, cuerpo: { success: false } }, FALLO],
  ['un servidor propio que contesta ok: false', PERSONALIZADO, { estado: 200, cuerpo: { ok: false } }, FALLO],
  ['la conexión cortada', WEB3FORMS, ABORTAR, DUDA]
].forEach(([caso, pedidos, respuesta, titulo]) => {
  prueba('con ' + caso + ' dice la verdad y no se pierde ni el carrito ni lo escrito', con(pedidos, respuesta), async (t) => {
    await t.pedir();
    await muestraFallo(t, titulo);
    const { cuerpo } = await t.servicio.llegaron(1);
    const aviso = await texto(t.el('error-envio'));
    if (titulo === DUDA) {
      assert.match(aviso, /mismo número/, 'reintentar no duplica el pedido');
      assert.ok(aviso.includes('Número de pedido: ' + cuerpo.Pedido), aviso);
      assert.ok(!aviso.includes(FALLO), 'no asegura que no llegó');
    } else {
      assert.doesNotMatch(aviso, /No sabemos|Número de pedido|mismo número/);
    }
    assert.match(aviso, /Tu carrito y tus datos siguen aquí/);
    assert.doesNotMatch(aviso, /dueño/i);
    await visible(t.el('reintentar'));
    await visible(t.el('copiar-pedido'));
    await t.contadorEs(3);
    assert.deepEqual(await t.carritoGuardado(), CARRITO);
    assert.equal(await t.campo('direccion').inputValue(), CLIENTE.direccion);
    assert.equal(await t.campo('ciudad').inputValue(), CLIENTE.ciudad);
    await textoEs(t.el('confirmar-pedido'), 'Confirmar pedido');
    assert.ok(await t.el('confirmar-pedido').isEnabled(), 'el botón vuelve a estar disponible');
    assert.ok(await t.el('error-envio').evaluate((e) => !!(e.closest('[role="alert"]') || e.querySelector('[role="alert"]'))));
  });
});

[
  ['en el catálogo', async (t) => {
    await t.el('vista-pagar').getByRole('link', { name: 'Seguir comprando' }).click();
    await visible(t.el('vista-catalogo'));
  }],
  ['en la ventana de un producto', async (t) => { await t.ir('#/producto/mouse'); await visible(t.ventana); }],
  ['con el carrito abierto', (t) => t.abrirCarrito()]
].forEach(([donde, irse]) => {
  prueba('si el envío falla cuando el cliente ya está ' + donde + ', la tienda lo lleva a su pedido', con(WEB3FORMS, [RETENER, EXITO]), async (t) => {
    await t.pedir();
    await t.servicio.llegaron(1);
    await irse(t);
    t.servicio.liberar(ERROR_500);
    await muestraFallo(t, FALLO);
    await oculto(t.ventana);
    await oculto(t.panel);
    await oculto(t.el('vista-catalogo'));
    assert.equal(await t.campo('direccion').inputValue(), CLIENTE.direccion);
    await t.el('reintentar').click();
    await t.muestraGracias();
    await t.servicio.llegaron(2);
  });
});

[
  ['el cliente agregó otro producto', async (t) => { await t.ir('#/'); await t.agregar('crema'); }],
  ['otra pestaña cambió el carrito', async (t) => {
    await t.ir('#/producto/mouse');
    await visible(t.ventana);
    await (await t.otraPestana('#/')).agregar('crema');
    await t.pagina.bringToFront();
  }]
].forEach(([caso, cambiar]) => {
  prueba('si el envío falla y ' + caso + ', la tienda lo lleva a su pedido y un aviso pide confirmarlo de nuevo', con(WEB3FORMS, RETENER), async (t) => {
    await t.pedir();
    await t.servicio.llegaron(1);
    await cambiar(t);
    await t.contadorEs(4);
    t.servicio.liberar(ERROR_500);
    await visible(t.el('vista-pagar'));
    const aviso = t.aviso(FALLO + ' Revísalo y confírmalo de nuevo.');
    await visible(aviso);
    await oculto(t.el('error-envio')); // sus enlaces llevarían el pedido viejo
    // Abrir una ventana retira los avisos de rutina, pero no este; y no tapa el botón
    await t.ir('#/carrito');
    await visible(t.panel);
    await visible(aviso);
    await hasta(async () => assert.ok(await t.enPanel('carrito-finalizar').evaluate((b) => {
      const c = b.getBoundingClientRect();
      return b.contains(document.elementFromPoint(c.x + c.width / 2, c.y + c.height / 2));
    }), 'el aviso no tapa «Finalizar pedido»'));
  });
});

prueba('si el envío falla y otra pestaña vació el carrito, vuelve al catálogo y lo dice', con(WEB3FORMS, RETENER), async (t) => {
  await t.pedir();
  await t.servicio.llegaron(1);
  const otra = await t.otraPestana('#/carrito');
  while (await otra.lineas.count()) await otra.lineas.first().locator('[data-prueba="linea-quitar"]').click();
  await t.contadorEs(0);
  t.servicio.liberar(ERROR_500);
  await visible(t.el('vista-catalogo'));
  await contiene(t.aviso(FALLO), FALLO);
  await oculto(t.aviso('confírmalo de nuevo'));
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

prueba('sin WhatsApp ni correo a la vista, el aviso dice por qué redes mandar el pedido copiado', {
  carrito: CARRITO, respuestas: ERROR_500, config: {
    pedidos: WEB3FORMS,
    contacto: { whatsapp: '', instagram: '@kbal.sv', facebook: 'https://www.facebook.com/kbalsv', tiktok: '' }
  }
}, async (t) => {
  await t.pedir();
  await muestraFallo(t, FALLO);
  const redes = t.el('error-envio-redes');
  await contiene(redes, 'También puedes copiarlo y mandárnoslo por:');
  assert.deepEqual(await redes.locator('a').evaluateAll((enlaces) => enlaces.map((a) => [a.textContent, a.href])),
    [['Instagram', 'https://www.instagram.com/kbal.sv'], ['Facebook', 'https://www.facebook.com/kbalsv']]);
});

prueba('con WhatsApp configurado, el aviso de fallo no manda a las redes', con(PERSONALIZADO, ERROR_500, {
  config: { pedidos: PERSONALIZADO, contacto: Object.assign({}, CON_WHATSAPP, { instagram: '@kbal.sv' }) }
}), async (t) => {
  await t.pedir();
  await visible(t.el('enviar-whatsapp'));
  await oculto(t.el('error-envio-redes'));
});

prueba('«Reintentar» vuelve a mandar el mismo pedido con el mismo número y termina bien', con(WEB3FORMS, [ERROR_500, ABORTAR, EXITO]), async (t) => {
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

prueba('si el cliente corrige un dato después de un fallo, se envía el dato corregido', con(WEB3FORMS, [ERROR_500, EXITO]), async (t) => {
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

prueba('si después de un fallo cambia el carrito, se envía el carrito nuevo', con(WEB3FORMS, [ERROR_500, EXITO]), async (t) => {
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

prueba('un segundo pedido en la misma pestaña empieza limpio y lleva otro número', con(WEB3FORMS, [ERROR_500, EXITO]), async (t) => {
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
  await contiene(t.el('error-envio'), 'Si eres el dueño de la tienda, revisa tu correo y activa el formulario de FormSubmit.');
  await muestraFallo(t, FALLO);
  await visible(t.el('reintentar'));
  await t.contadorEs(3);
});

prueba('si Web3Forms no reconoce la clave, lo explica al dueño y el cliente puede mandar su pedido por otro lado', con(WEB3FORMS, {
  estado: 400, cuerpo: { success: false, message: 'Invalid Form ID/Access Key! Please double check for extra space!' }
}, { config: { pedidos: WEB3FORMS, contacto: CON_WHATSAPP } }), async (t) => {
  await t.pedir();
  await muestraFallo(t, FALLO);
  await contiene(t.el('error-envio'), 'La tienda tiene un problema para recibir pedidos en este momento.');
  await textoEs(t.el('error-envio-dueno'), 'Si eres el dueño de la tienda, revisa la clave que pusiste en configuracion.js: Web3Forms no la reconoce.');
  await oculto(t.el('reintentar'));   // daría lo mismo
  await visible(t.el('enviar-whatsapp'));
  await visible(t.el('copiar-pedido'));
  await t.contadorEs(3);
});

prueba('si al reintentar un pedido en duda resulta que la clave no sirve, no invita a reintentar; y otro fallo no arrastra ese aviso', con(WEB3FORMS, [
  ABORTAR, { estado: 400, cuerpo: { success: false, message: 'Invalid Form ID/Access Key! Please double check for extra space!' } }, ERROR_500
]), async (t) => {
  await t.pedir();
  await muestraFallo(t, DUDA);
  await contiene(t.el('error-envio'), 'Puedes reintentar');
  await t.el('reintentar').click();
  await contiene(t.el('error-envio'), 'La tienda tiene un problema para recibir pedidos en este momento.');
  await muestraFallo(t, DUDA);   // el primero quizá sí llegó
  await oculto(t.el('reintentar'));
  assert.doesNotMatch(await texto(t.el('error-envio')), /Puedes reintentar/);
  await t.confirmar();
  await contiene(t.el('error-envio'), 'Puedes reintentar');
  await visible(t.el('reintentar'));
  await oculto(t.el('error-envio-dueno'));
});

prueba('si el servicio rechaza el pedido por otra razón, el dueño ve lo que respondió', con(WEB3FORMS, [
  { estado: 403, cuerpo: { success: false, message: 'This domain is\n not allowed ' + 'x'.repeat(500) } }, EXITO
]), async (t) => {
  await t.pedir();
  await muestraFallo(t, FALLO);
  const aviso = await texto(t.el('error-envio-dueno'));
  assert.ok(aviso.startsWith('Si eres el dueño de la tienda, esto respondió el servicio de correo: «This domain is not allowed xxx'), aviso);
  assert.ok(aviso.length < 250, 'mide ' + aviso.length);
  const sobra = await t.el('error-envio').evaluate((e) => e.scrollWidth - e.clientWidth);
  assert.equal(sobra, 0, 'el texto largo no se sale del aviso');
  await t.el('reintentar').click();
  await t.muestraGracias();
});

prueba('si el servicio no contesta, a los 20 segundos dice que no sabe si llegó y permite reintentar', con(WEB3FORMS, [RETENER, EXITO], { reloj: true }), async (t) => {
  const cortes = anotarCortes(t);
  await t.pedir();
  await t.servicio.llegaron(1);
  await contiene(t.el('confirmar-pedido'), 'Enviando pedido…');
  await t.pagina.clock.runFor(18000);
  await contiene(t.el('confirmar-pedido'), 'Enviando pedido…');
  await oculto(t.el('error-envio'));
  await t.pagina.clock.runFor(2500);
  await muestraFallo(t, DUDA);
  await hasta(() => assert.deepEqual(cortes, ['net::ERR_ABORTED'])); // lo cancela, para que no llegue tarde
  assert.equal(t.servicio.segundos.length, 0);
  await contiene(t.el('error-envio'), 'Número de pedido: ' + t.servicio.peticiones[0].cuerpo.Pedido);
  await t.contadorEs(3);
  await t.el('reintentar').click();
  await t.muestraGracias();
  const ultima = await t.servicio.llegaron(2);
  assert.equal(ultima.cuerpo.Pedido, t.servicio.peticiones[0].cuerpo.Pedido);
});

prueba('sin internet lo dice y ofrece alternativas; al volver la conexión se puede reintentar', con(WEB3FORMS, [ABORTAR, EXITO]), async (t) => {
  await t.abrir('#/pagar');
  await t.llenarFormulario();
  await t.contexto.setOffline(true);
  await t.confirmar();
  await muestraFallo(t, FALLO + ' Parece que no tienes conexión a internet.');
  await visible(t.el('copiar-pedido'));
  await t.contadorEs(3);
  await t.contexto.setOffline(false);
  await t.el('reintentar').click();
  await t.muestraGracias();
  const ultima = await t.servicio.llegaron(2);
  assert.equal(ultima.cuerpo.Pedido, t.servicio.peticiones[0].cuerpo.Pedido);
});

prueba('si no había internet al empezar pero volvió mientras se enviaba, no asegura que el pedido no salió', con(WEB3FORMS, ABORTAR), async (t) => {
  await t.abrir('#/pagar');
  await t.llenarFormulario();
  await t.pagina.evaluate(() => {
    let consultas = 0;
    Object.defineProperty(navigator, 'onLine', { get: () => consultas++ > 0 });
  });
  await t.confirmar();
  await muestraFallo(t, DUDA);
});

// ---------------------------------------------------------------------------- Segundo intento automático
// Si el envío normal se queda sin respuesta, va otra vez como formulario, que no necesita la consulta previa del navegador
prueba('si algo bloquea el envío normal, el pedido sale solo como formulario y el cliente no nota nada', con(WEB3FORMS, [SIN_CONSULTA, EXITO]), async (t) => {
  await t.pedir();
  await t.muestraGracias();
  const primero = await t.servicio.llegaron(1);
  assert.equal(t.servicio.segundos.length, 1);
  const segundo = t.servicio.segundos[0];
  assert.equal(segundo.url, primero.url);
  assert.equal(segundo.metodo, 'POST');
  assert.match(segundo.cabeceras['content-type'], /^multipart\/form-data; boundary=/);
  assert.equal(segundo.cabeceras.accept, 'application/json');
  // Con una cabecera más, el navegador haría la consulta previa (que este servicio simulado siempre aprueba)
  assert.deepEqual(Object.keys(segundo.cabeceras).sort(), Object.keys(primero.cabeceras).sort());
  // Los nombres van sin tildes, que Web3Forms estropea; los valores van iguales (el formulario cambia los saltos de línea)
  const { 'Teléfono': telefono, 'Correo electrónico': correo, 'Dirección': direccion, 'Envío': envio, ...iguales } = primero.cuerpo;
  assert.deepEqual(segundo.cuerpo, Object.assign(iguales, {
    'Telefono': telefono, 'Correo electronico': correo, 'Direccion': direccion, 'Envio': envio, 'Productos': iguales.Productos.replace('\n', '\r\n')
  }));
  await contiene(t.el('gracias-numero'), segundo.cuerpo.Pedido);
  await t.contadorEs(0);
  assert.equal(await t.pagina.evaluate(() => localStorage.getItem('kbal.pedidoEnDuda.v1')), null, 'no queda en duda');
});

prueba('si el segundo intento tampoco sale, el pedido queda en duda y «Reintentar» empieza de nuevo', con(WEB3FORMS, [ABORTAR, SIN_CONSULTA, EXITO]), async (t) => {
  await t.pedir();
  await muestraFallo(t, DUDA);
  assert.deepEqual([t.servicio.peticiones.length, t.servicio.segundos.length], [1, 1]);
  await t.el('reintentar').click();
  await t.muestraGracias();
  assert.deepEqual([t.servicio.peticiones.length, t.servicio.segundos.length], [2, 2]);
  assert.equal(new Set(t.servicio.peticiones.concat(t.servicio.segundos).map((p) => p.cuerpo.Pedido)).size, 1, 'un solo número');
});

prueba('si el segundo intento lo rechazan, el pedido sigue en duda y el dueño ve por qué', con(WEB3FORMS, [
  SIN_CONSULTA, { estado: 403, cuerpo: { success: false, message: 'This domain is not approved' } }, EXITO
]), async (t) => {
  await t.pedir();
  await muestraFallo(t, DUDA);
  await textoEs(t.el('error-envio-dueno'), 'Si eres el dueño de la tienda, esto respondió el servicio de correo: «This domain is not approved».');
  const numero = (await t.servicio.llegaron(1)).cuerpo.Pedido;
  await contiene(t.el('error-envio'), 'Número de pedido: ' + numero);
  await sumarUnMouse(t);
  await t.confirmar();
  await t.muestraGracias();
  assert.equal((await t.servicio.llegaron(2)).cuerpo['Reemplaza al pedido'], numero);
  assert.equal(t.servicio.segundos.length, 1);
});

prueba('la espera máxima es una sola para los dos intentos', con(WEB3FORMS, RETENER, { reloj: true }), async (t) => {
  const cortes = anotarCortes(t);
  await t.pedir();
  await t.servicio.llegaron(1);
  await t.pagina.clock.runFor(10000);
  t.servicio.liberar(SIN_CONSULTA);
  await hasta(() => assert.equal(t.servicio.segundos.length, 1));
  await t.pagina.clock.runFor(8000);
  await textoEs(t.el('confirmar-pedido'), 'Enviando pedido…');
  await t.pagina.clock.runFor(2000);
  await muestraFallo(t, DUDA);
  await hasta(() => assert.deepEqual(cortes, ['net::ERR_CONNECTION_RESET', 'net::ERR_ABORTED']));
  t.servicio.liberar(EXITO);
  await t.pagina.clock.runFor(5000);
  await muestraFallo(t, DUDA);
});

// Al cambiar de app el celular detiene la página y corta la conexión
prueba('si el cliente vuelve de otra app a los pocos segundos y se cortó la conexión, el pedido sale en el segundo intento', con(WEB3FORMS, [RETENER, EXITO], { reloj: true }), async (t) => {
  await t.pedir();
  await t.servicio.llegaron(1);
  await t.pagina.clock.fastForward(15000);
  t.servicio.liberar(SIN_CONSULTA);
  await t.muestraGracias();
  assert.equal(t.servicio.segundos.length, 1);
});

prueba('si el cliente vuelve después de un buen rato, la tienda no manda nada sin preguntarle', con(WEB3FORMS, [RETENER, EXITO], { reloj: true }), async (t) => {
  await volverDeOtraApp(t, 19000);
  t.servicio.liberar(SIN_CONSULTA);
  await muestraFallo(t, DUDA);
  assert.equal(t.servicio.segundos.length, 0);
  await t.el('reintentar').click();
  await t.muestraGracias();
});

// ---------------------------------------------------------------------------- Pedidos que quizá sí llegaron
prueba('un pedido que quizá llegó sigue en duda aunque el reintento falle con una respuesta clara', con(WEB3FORMS, [ABORTAR, ERROR_500, EXITO]), async (t) => {
  await t.pedir();
  await muestraFallo(t, DUDA);
  const numero = (await t.servicio.llegaron(1)).cuerpo.Pedido;
  await t.el('reintentar').click();
  await t.servicio.llegaron(2);
  await muestraFallo(t, DUDA);
  await contiene(t.el('error-envio'), 'Número de pedido: ' + numero);
  await t.pagina.reload();
  await muestraFallo(t, DUDA);
  await t.el('reintentar').click();
  await t.muestraGracias();
  assert.equal((await t.servicio.llegaron(3)).cuerpo.Pedido, numero);
});

[
  ['recarga la página', (t) => t.pagina.reload()],
  ['se va a otra página y vuelve', async (t) => {
    await t.pagina.goto('about:blank');
    await t.pagina.goBack({ waitUntil: 'domcontentloaded' });
  }]
].forEach(([caso, salir]) => {
  prueba('si el cliente ' + caso + ' mientras se envía, la tienda le dice que no sabe si el pedido llegó', con(WEB3FORMS, [RETENER, EXITO]), async (t) => {
    await t.pedir();
    const numero = (await t.servicio.llegaron(1)).cuerpo.Pedido;
    await salir(t);
    await muestraFallo(t, DUDA);
    await contiene(t.el('error-envio'), 'Número de pedido: ' + numero);
    await t.contadorEs(3);
    assert.equal(await t.campo('direccion').inputValue(), CLIENTE.direccion);
    await t.el('reintentar').click();
    await t.muestraGracias();
    assert.equal((await t.servicio.llegaron(2)).cuerpo.Pedido, numero, 'el mismo pedido, con su mismo número');
    await t.pagina.reload();
    await t.muestraGracias();
    await oculto(t.aviso('No sabemos si tu último pedido llegó'));
  });
});

prueba('si el dueño le pone el código a un producto mientras hay un pedido en duda, el pedido sigue siendo el mismo', con(WEB3FORMS, [ABORTAR, EXITO]), async (t) => {
  await t.pedir();
  await muestraFallo(t, DUDA);
  const numero = (await t.servicio.llegaron(1)).cuerpo.Pedido;
  await t.contexto.route((url) => url.pathname.endsWith('/productos.js'), (r) => r.fulfill({ contentType: 'text/javascript', body: comoScript({
    KBAL_CATEGORIAS: CATEGORIAS, KBAL_PRODUCTOS: PRODUCTOS.map((p) => Object.assign({}, p, { codigo: 'ID-7K2QX' }))
  }) }));
  await t.pagina.reload();
  await muestraFallo(t, DUDA);
  await t.el('reintentar').click();
  await t.muestraGracias();
  const { cuerpo } = await t.servicio.llegaron(2);
  assert.equal(cuerpo.Pedido, numero);
  assert.equal(cuerpo['Reemplaza al pedido'], undefined);
});

prueba('si cierra la pestaña mientras se envía y abre la tienda en otra, se lo dice y el pedido nuevo reemplaza al anterior', con(WEB3FORMS, [RETENER, EXITO], { reloj: true }), async (t) => {
  await t.pedir();
  const numero = (await t.servicio.llegaron(1)).cuerpo.Pedido;
  await t.pagina.close();
  const otra = await t.otraPestana('#/');
  const anotado = await otra.pagina.evaluate(() => localStorage.getItem('kbal.pedidoEnDuda.v1'));
  assert.deepEqual(Object.keys(JSON.parse(anotado)).sort(), ['enCamino', 'hora', 'numeros'], 'en el dispositivo no queda ningún dato personal');
  const aviso = otra.aviso('No sabemos si tu último pedido llegó a la tienda');
  await otra.contadorEs(3);
  await otra.pagina.clock.runFor(10000);
  await oculto(aviso); // otra pestaña podría estar enviándolo todavía
  await otra.pagina.clock.runFor(10000);
  await visible(aviso);
  await aviso.getByText('Revisar pedido').click();
  await otra.llenarFormulario();
  await otra.confirmar();
  await otra.muestraGracias();
  const { cuerpo } = await t.servicio.llegaron(2);
  assert.notEqual(cuerpo.Pedido, numero);
  assert.equal(cuerpo['Reemplaza al pedido'], numero);
  assert.equal(await otra.pagina.evaluate(() => localStorage.getItem('kbal.pedidoEnDuda.v1')), null, 'ya no hay dudas');
});

prueba('la duda sobre un pedido dura un día en el dispositivo', con(WEB3FORMS, EXITO), async (t) => {
  const anotar = (horas) => t.pagina.evaluate((h) => localStorage.setItem('kbal.pedidoEnDuda.v1',
    JSON.stringify({ numeros: ['KB-261225-ABCD'], hora: Date.now() - h * 3600 * 1000 })), horas);
  const aviso = t.aviso('No sabemos si tu último pedido llegó a la tienda');
  await t.abrir();
  await anotar(23);
  await t.pagina.reload();
  await visible(aviso);
  await anotar(25);
  await t.pagina.reload();
  await t.contadorEs(3);
  await oculto(aviso);
  await t.pedir();
  await t.muestraGracias();
  assert.equal('Reemplaza al pedido' in (await t.servicio.llegaron(1)).cuerpo, false);
});

[['quedó en duda', ABORTAR, DUDA], ['no llegó', ERROR_500, FALLO]].forEach(([caso, respuesta, titulo]) => {
  prueba('un pedido que ' + caso + ' se olvida al día siguiente: el mismo carrito ya es otro pedido, con su número y su fecha', con(WEB3FORMS, [respuesta, EXITO], { reloj: true }), async (t) => {
    await t.pedir();
    await muestraFallo(t, titulo);
    const ayer = (await t.servicio.llegaron(1)).cuerpo;
    await t.pagina.clock.fastForward(25 * 3600 * 1000); // la pestaña se quedó abierta
    await oculto(t.el('error-envio')); // «va con el mismo número» ya no es cierto
    await t.confirmar();
    await t.muestraGracias();
    const hoy = (await t.servicio.llegaron(2)).cuerpo;
    assert.notEqual(hoy.Pedido, ayer.Pedido);
    assert.notEqual(hoy.Fecha.slice(0, 10), ayer.Fecha.slice(0, 10));
    assert.ok(!('Reemplaza al pedido' in hoy));
  });
});

prueba('«Reintentar» nunca manda otro número: si justo pasó un día, pide confirmar de nuevo', con(WEB3FORMS, [ABORTAR, EXITO], { reloj: true }), async (t) => {
  await t.pedir();
  await muestraFallo(t, DUDA);
  const ayer = (await t.servicio.llegaron(1)).cuerpo;
  // El teléfono estuvo dormido: la hora cambió y la página todavía no se ha dado cuenta
  await t.pagina.clock.setSystemTime(await t.pagina.evaluate((dia) => Date.now() + dia, 25 * 3600 * 1000));
  await t.el('reintentar').click();
  await visible(t.aviso('No sabemos si tu pedido llegó. Revísalo y confírmalo de nuevo.'));
  await oculto(t.el('error-envio'));
  assert.equal(t.servicio.peticiones.length, 1, 'no lo mandó');
  await t.confirmar();
  await t.muestraGracias();
  assert.notEqual((await t.servicio.llegaron(2)).cuerpo.Pedido, ayer.Pedido);
});

prueba('la nota del reemplazo se va cuando el pedido anterior ya no cuenta, aunque la pestaña siga abierta', con(WEB3FORMS, [ABORTAR, EXITO], { reloj: true }), async (t) => {
  await t.pedir();
  await muestraFallo(t, DUDA);
  await t.campo('direccion').fill('Colonia Médica, casa 9');
  await visible(t.el('aviso-reemplazo'));
  const numero = t.el('aviso-reemplazo').locator('strong');
  await numero.selectText();
  await t.pagina.clock.runFor(60000);
  assert.equal(await t.pagina.evaluate(() => String(window.getSelection())), await numero.innerText(), 'se puede copiar con calma');
  await t.pagina.clock.fastForward(25 * 3600 * 1000);
  await oculto(t.el('aviso-reemplazo'));
  await t.confirmar();
  await t.muestraGracias();
  assert.ok(!('Reemplaza al pedido' in (await t.servicio.llegaron(2)).cuerpo), 'lo que recibe el dueño es lo que decía la pantalla');
  await oculto(t.el('gracias-reemplazo'));
});

prueba('si cambia algo y lo deja como estaba, el pedido va con su mismo número y no dice que se reemplaza a sí mismo', con(WEB3FORMS, [ABORTAR, EXITO]), async (t) => {
  await t.pedir();
  await muestraFallo(t, DUDA);
  const primero = (await t.servicio.llegaron(1)).cuerpo;
  await t.campo('indicaciones').press('End');
  await t.campo('indicaciones').pressSequentially('x');
  await contiene(t.el('aviso-reemplazo'), primero.Pedido);
  await visible(t.el('aviso-reemplazo'));
  await t.campo('indicaciones').press('Backspace');
  await oculto(t.el('aviso-reemplazo'));
  await t.confirmar();
  await t.muestraGracias();
  assert.deepEqual((await t.servicio.llegaron(2)).cuerpo, primero);
  await oculto(t.el('gracias-reemplazo'));
});

prueba('con el almacenamiento del navegador lleno, recargar tampoco olvida el pedido en duda', con(WEB3FORMS, [ABORTAR, ABORTAR, EXITO]), async (t) => {
  await t.abrir('#/pagar');
  await t.pagina.evaluate(() => {
    for (let largo = 1 << 20, i = 0; largo >= 1; i += 1) {
      try { localStorage.setItem('relleno' + i, 'x'.repeat(largo)); } catch (error) { largo = Math.floor(largo / 2); }
    }
  });
  await t.llenarFormulario();
  await t.confirmar();
  await muestraFallo(t, DUDA);
  assert.equal(await t.pagina.evaluate(() => localStorage.getItem('kbal.pedidoEnDuda.v1')), null, 'de verdad no cabía');
  await t.pagina.reload();
  await muestraFallo(t, DUDA);
  await t.el('reintentar').click();
  const [primero, segundo] = [(await t.servicio.llegaron(2), t.servicio.peticiones[0].cuerpo), t.servicio.peticiones[1].cuerpo];
  assert.deepEqual(segundo, primero);
  await muestraFallo(t, DUDA);
  await t.campo('direccion').fill('Colonia Médica, casa 9');
  await t.pagina.reload();
  await contiene(t.el('aviso-reemplazo'), primero.Pedido);
  await t.confirmar();
  await t.muestraGracias();
  assert.equal((await t.servicio.llegaron(3)).cuerpo['Reemplaza al pedido'], primero.Pedido);
});

prueba('el cliente sabe que el pedido nuevo reemplaza al que quizá llegó, antes de confirmarlo y al final', con(WEB3FORMS, [ABORTAR, RETENER]), async (t) => {
  const aviso = t.el('aviso-reemplazo');
  await t.pedir();
  await muestraFallo(t, DUDA);
  const primero = (await t.servicio.llegaron(1)).cuerpo.Pedido;
  await oculto(aviso); // el bloque de error ya lo explica
  await sumarUnMouse(t);
  await textoEs(aviso, 'Este pedido reemplaza al ' + primero + ', que quizá ya nos llegó. Te entregaremos solo el nuevo.');
  const boton = t.el('confirmar-pedido');
  assert.equal(await boton.getAttribute('aria-describedby'), await aviso.locator('p').getAttribute('id'), 'el lector de pantalla lo dice con el botón');
  await t.confirmar();
  await t.servicio.llegaron(2);
  await oculto(aviso);
  t.servicio.liberar(EXITO);
  await t.muestraGracias();
  await contiene(t.el('gracias-reemplazo'), 'Este pedido reemplaza al ' + primero + ': te entregaremos solo este.');
  await t.el('seguir-comprando', t.el('vista-gracias')).click();
  await t.agregar('crema');
  await t.ir('#/pagar');
  await t.llenarFormulario();
  await oculto(aviso);
  await t.confirmar();
  await t.servicio.llegaron(3);
  t.servicio.liberar(EXITO);
  await t.muestraGracias();
  await oculto(t.el('gracias-reemplazo'));
});

prueba('un pedido en duda y el carrito ya es otro: al recargar en el pago, un aviso lo recuerda', con(WEB3FORMS, ABORTAR), async (t) => {
  await t.pedir();
  await muestraFallo(t, DUDA);
  await sumarUnMouse(t);
  await t.pagina.reload();
  await visible(t.el('vista-pagar'));
  await oculto(t.el('error-envio'));
  const aviso = t.aviso('No sabemos si tu último pedido llegó a la tienda');
  await visible(aviso);
  await oculto(aviso.getByText('Revisar pedido')); // ya está ahí
});

prueba('al confirmarse el pedido se va el aviso del anterior: no debe contradecir a «Recibimos tu pedido»', con(WEB3FORMS, [ABORTAR, EXITO]), async (t) => {
  await t.pedir();
  await muestraFallo(t, DUDA);
  await sumarUnMouse(t);
  await t.pagina.reload();
  await visible(t.aviso('No sabemos si tu último pedido llegó a la tienda'));
  await t.confirmar();
  await t.muestraGracias();
  assert.equal(await t.el('aviso').count(), 0, 'no quedan avisos en la confirmación');
});

['#/', '#/producto/mouse', '#/carrito'].forEach((ruta) => {
  prueba('si recarga en ' + ruta + ' con un pedido en camino, un aviso lo lleva a revisarlo', con(WEB3FORMS, RETENER), async (t) => {
    await t.pedir();
    await t.servicio.llegaron(1);
    await t.ir(ruta);
    await visible(t.el('vista-catalogo'));
    await t.pagina.reload();
    const aviso = t.aviso('No sabemos si tu último pedido llegó a la tienda');
    await visible(aviso);
    await aviso.getByText('Revisar pedido').click();
    await muestraFallo(t, DUDA);
  });
});

prueba('tras un fallo claro, recargar no siembra dudas y el pedido corregido no reemplaza a ninguno', con(WEB3FORMS, [ERROR_500, EXITO], {
  config: { pedidos: WEB3FORMS, contacto: CON_WHATSAPP }
}), async (t) => {
  await t.pedir();
  await muestraFallo(t, FALLO);
  await t.pagina.reload();
  await visible(t.el('vista-pagar'));
  await oculto(t.el('error-envio'));
  await oculto(t.aviso('No sabemos si tu último pedido llegó'));
  await sumarUnMouse(t);
  await t.confirmar();
  await t.muestraGracias();
  await t.servicio.llegaron(2);
  t.servicio.peticiones.forEach((p) => assert.doesNotMatch(p.texto, /Reemplaza/i));
});

[
  ['el carrito', sumarUnMouse],
  ['un dato', (t) => t.campo('direccion').fill('Colonia Médica, casa 9')]
].forEach(([caso, cambiar]) => {
  prueba('si cambia ' + caso + ' después de un pedido en duda, el dueño sabe cuál reemplaza', con(FORMSUBMIT, [ABORTAR, ERROR_500, EXITO], {
    config: { pedidos: FORMSUBMIT, contacto: CON_WHATSAPP }, contexto: { permissions: ['clipboard-read', 'clipboard-write'] }
  }), async (t) => {
    await t.pedir();
    await muestraFallo(t, DUDA);
    const primero = (await t.servicio.llegaron(1)).cuerpo;
    assert.ok(!('Reemplaza al pedido' in primero));
    assert.doesNotMatch(mensajeDe(await t.el('enviar-whatsapp').getAttribute('href')), /Reemplaza/);
    await cambiar(t);
    await oculto(t.el('error-envio')); // sus enlaces llevan el pedido anterior
    await t.confirmar();
    const segundo = (await t.servicio.llegaron(2)).cuerpo;
    assert.match(segundo.Pedido, NUMERO);
    assert.notEqual(segundo.Pedido, primero.Pedido);
    assert.equal(segundo['Reemplaza al pedido'], primero.Pedido);
    const claves = Object.keys(segundo);
    assert.equal(claves.indexOf('Reemplaza al pedido'), claves.indexOf('Pedido') + 1, 'se ve junto al número');
    // Lo mismo si lo manda por WhatsApp, por correo o copiado
    await muestraFallo(t, FALLO);
    const renglones = ['NUEVO PEDIDO ' + segundo.Pedido, 'Reemplaza al pedido: ' + primero.Pedido];
    assert.deepEqual(mensajeDe(await t.el('enviar-whatsapp').getAttribute('href')).split('\n').slice(0, 2), renglones);
    const correo = new URL(await t.el('enviar-correo').getAttribute('href'));
    assert.deepEqual(correo.searchParams.get('body').split(/\r?\n/).slice(0, 2), renglones);
    await t.el('copiar-pedido').click();
    await visible(t.aviso('Pedido copiado').first());
    const copiado = await t.pagina.evaluate(() => navigator.clipboard.readText());
    assert.deepEqual(copiado.split(/\r?\n/).slice(0, 2), renglones);
    await t.el('reintentar').click();
    await t.muestraGracias();
    assert.deepEqual((await t.servicio.llegaron(3)).cuerpo, segundo);
    await contiene(t.el('gracias-numero'), segundo.Pedido);
  });
});

prueba('con dos pedidos en duda seguidos, el tercero reemplaza a los dos y la siguiente compra a ninguno', con(WEB3FORMS, [ABORTAR, ABORTAR, ERROR_500, EXITO]), async (t) => {
  await t.pedir();
  await muestraFallo(t, DUDA);
  for (const casa of ['1', '2', '3']) { // el segundo de estos falla con respuesta clara: ese no llegó
    await t.campo('direccion').fill('Colonia Médica, casa ' + casa);
    await t.confirmar();
    if (casa !== '3') await visible(t.el('error-envio'));
  }
  await t.muestraGracias();
  await t.servicio.llegaron(4);
  const [a, b, c, d] = t.servicio.peticiones.map((p) => p.cuerpo);
  await contiene(t.el('gracias-reemplazo'), 'Este pedido reemplaza al ' + a.Pedido + ' y al ' + b.Pedido + ':');
  assert.equal(b['Reemplaza al pedido'], a.Pedido);
  assert.equal(c['Reemplaza al pedido'], a.Pedido + ', ' + b.Pedido);
  assert.equal(d['Reemplaza al pedido'], a.Pedido + ', ' + b.Pedido);
  assert.equal(new Set([a, b, c, d].map((p) => p.Pedido)).size, 4);
  await t.el('seguir-comprando', t.el('vista-gracias')).click();
  await t.agregar('crema');
  await t.ir('#/pagar');
  await t.llenarFormulario();
  await t.confirmar();
  await t.muestraGracias();
  assert.ok(!('Reemplaza al pedido' in (await t.servicio.llegaron(5)).cuerpo));
});

// ------------------------------------------------------------------------------------ Varias pestañas a la vez
/** Compra una crema y devuelve lo que recibe el dueño, que ya tenía n pedidos. */
async function comprarCrema(t, n) {
  await t.agregar('crema');
  await t.ir('#/pagar');
  await t.llenarFormulario();
  await t.confirmar();
  await t.muestraGracias();
  return (await t.servicio.llegaron(n + 1)).cuerpo;
}
/** Como «Duplicar pestaña»: la copia empieza con lo que tenía guardado la original. */
async function duplicar(t) {
  const guardado = await t.pagina.evaluate(() => Object.assign({}, sessionStorage));
  const copia = await t.otraPestana('configuracion.js');
  await copia.pagina.evaluate((datos) => { Object.assign(sessionStorage, datos); }, guardado);
  await copia.abrir(await t.hash());
  return copia;
}

// Dos envíos a la vez confundirían al dueño: la segunda pestaña espera a saber qué pasó con el primero
[
  ['se recibe, la otra ya no tiene nada que pedir', EXITO, async (t, otra) => {
    await visible(otra.el('vista-catalogo'));
    await otra.contadorEs(0);
    t.servicio.responder(EXITO);
    assert.ok(!('Reemplaza al pedido' in await comprarCrema(otra, 1)));
  }],
  ['falla, la otra lo puede mandar y no reemplaza a ninguno', ERROR_500, async (t, otra) => {
    await visible(t.el('error-envio'));
    t.servicio.responder(EXITO);
    await otra.confirmar();
    await otra.muestraGracias();
    assert.ok(!('Reemplaza al pedido' in (await t.servicio.llegaron(2)).cuerpo));
  }],
  ['queda en duda, la otra lo puede mandar y dice que lo reemplaza', ABORTAR, async (t, otra, primero) => {
    await visible(t.el('error-envio'));
    t.servicio.responder(EXITO);
    await otra.confirmar();
    await otra.muestraGracias();
    assert.equal((await t.servicio.llegaron(2)).cuerpo['Reemplaza al pedido'], primero);
  }]
].forEach(([caso, respuesta, despues]) => {
  prueba('mientras una pestaña envía el pedido, otra espera; si ' + caso, con(WEB3FORMS, RETENER), async (t) => {
    const otra = await t.otraPestana('#/pagar');
    await otra.llenarFormulario();
    await t.pedir();
    const primero = (await t.servicio.llegaron(1)).cuerpo.Pedido;
    await otra.confirmar();
    await visible(otra.aviso('Otra pestaña está enviando tu pedido. Espera unos segundos.'));
    await textoEs(otra.el('confirmar-pedido'), 'Confirmar pedido');
    assert.equal(t.servicio.peticiones.length, 1);
    t.servicio.liberar(respuesta);
    await despues(t, otra, primero);
  });
});

prueba('si la pestaña que enviaba el pedido se cerró, la otra puede mandarlo a los 20 segundos', con(WEB3FORMS, [RETENER, EXITO], { reloj: true }), async (t) => {
  const otra = await t.otraPestana('#/pagar');
  await otra.llenarFormulario();
  await t.pedir();
  const primero = (await t.servicio.llegaron(1)).cuerpo.Pedido;
  await t.pagina.close();
  await otra.confirmar();
  await visible(otra.aviso('Otra pestaña está enviando tu pedido'));
  await otra.pagina.clock.runFor(20000);
  await otra.confirmar();
  await otra.muestraGracias();
  assert.equal((await t.servicio.llegaron(2)).cuerpo['Reemplaza al pedido'], primero);
});

// El cliente confirma y se va a otra app: el celular detiene la página y, al volver, los relojes vencidos suenan antes de
// que se atienda la respuesta que llegó entretanto
async function volverDeOtraApp(t, milisegundos = 25000) {
  await t.pedir();
  await t.servicio.llegaron(1);
  await t.pagina.clock.fastForward(milisegundos);
  await textoEs(t.el('confirmar-pedido'), 'Enviando pedido…');
}

prueba('si el celular detuvo la página mientras enviaba, al volver atiende la respuesta que ya había llegado', con(WEB3FORMS, RETENER, { reloj: true }), async (t) => {
  await volverDeOtraApp(t);
  t.servicio.liberar(EXITO);
  await t.muestraGracias();
});

prueba('si el celular detuvo la página y no había llegado ninguna respuesta, al volver dice que no sabe si llegó', con(WEB3FORMS, [RETENER, EXITO], { reloj: true }), async (t) => {
  await volverDeOtraApp(t);
  await t.pagina.clock.runFor(2000);
  await muestraFallo(t, DUDA);
  await t.el('reintentar').click();
  await t.muestraGracias();
});

prueba('lo que el cliente agregó en otra pestaña mientras el celular tenía esta detenida no se pierde', con(WEB3FORMS, RETENER), async (t) => {
  await t.pedir();
  await t.servicio.llegaron(1);
  // La tienda no se entera de lo que se guarda desde su misma pestaña: queda como si hubiera estado detenida
  await t.pagina.evaluate((clave) => {
    const carrito = JSON.parse(localStorage.getItem(clave));
    localStorage.setItem(clave, JSON.stringify(carrito.concat({ id: 'crema', cantidad: 1, opciones: {} })));
  }, 'kbal.carrito.v1');
  await t.contadorEs(3);
  t.servicio.liberar(EXITO);
  await t.muestraGracias();
  await t.contadorEs(1);
});

// El celular puede detener una pestaña mientras envía. Aquí ya pasaron los 20 segundos y ella todavía no lo sabe
async function seguirEnOtraPestana(t) {
  const otra = await t.otraPestana('#/pagar');
  await otra.llenarFormulario();
  await t.pedir();
  const primero = (await t.servicio.llegaron(1)).cuerpo.Pedido;
  await otra.pagina.evaluate((clave) => {
    const nota = JSON.parse(localStorage.getItem(clave));
    localStorage.setItem(clave, JSON.stringify(Object.assign(nota, { hora: nota.hora - 20000 })));
  }, 'kbal.pedidoEnDuda.v1');
  await otra.confirmar();
  assert.equal((await t.servicio.llegaron(2)).cuerpo['Reemplaza al pedido'], primero);
  return { otra, primero, segundo: t.servicio.peticiones[1].cuerpo.Pedido };
}

prueba('una pestaña detenida mientras enviaba no vuelve a poner en duda lo que otra ya confirmó', con(WEB3FORMS, [RETENER, EXITO, EXITO]), async (t) => {
  const { otra } = await seguirEnOtraPestana(t);
  await otra.muestraGracias();
  t.servicio.liberar(SIN_CONSULTA);
  await t.rutaEs('#/');
  await visible(t.aviso('Tu carrito está vacío'));
  assert.equal(t.servicio.segundos.length, 0, 'no manda otra vez un pedido que ya fue reemplazado');
  await oculto(t.aviso('No sabemos si'));
  assert.equal(await t.pagina.evaluate(() => localStorage.getItem('kbal.pedidoEnDuda.v1')), null);
  // La siguiente compra no reemplaza a ninguna
  await t.ficha('mouse').locator('[data-prueba="agregar"]').click();
  await t.ir('#/pagar');
  await oculto(t.el('aviso-reemplazo'));
  await t.llenarFormulario();
  await t.confirmar();
  await t.muestraGracias();
  assert.equal((await t.servicio.llegaron(3)).cuerpo['Reemplaza al pedido'], undefined);
});

prueba('una pestaña detenida mientras enviaba respeta lo que otra dejó en duda', con(WEB3FORMS, [RETENER, ABORTAR, EXITO]), async (t) => {
  const { otra, primero, segundo } = await seguirEnOtraPestana(t);
  await muestraFallo(otra, DUDA);
  t.servicio.liberar(SIN_CONSULTA);
  await visible(t.aviso('No sabemos si tu último pedido llegó a la tienda'));
  assert.deepEqual(t.servicio.segundos.map((p) => p.cuerpo.Pedido), [segundo], 'no manda otra vez el que ya fue reemplazado');
  await contiene(t.el('aviso-reemplazo'), segundo);
  await t.confirmar();
  await t.muestraGracias();
  assert.equal((await t.servicio.llegaron(3)).cuerpo['Reemplaza al pedido'], primero + ', ' + segundo);
});

// En Chrome, la pestaña que despierta atiende primero la conexión cortada, y un instante después lo que otra guardó
prueba('una pestaña detenida respeta lo que otra dejó en duda aunque lo vea un instante después de despertar', con(WEB3FORMS, [ABORTAR, EXITO]), async (t) => {
  await t.abrir('#/pagar');
  await t.llenarFormulario();
  await t.pagina.evaluate((clave) => {
    const pedir = window.fetch;
    window.fetch = (...datos) => {
      const respuesta = pedir(...datos);
      respuesta.catch(() => setTimeout(() => {
        const nota = JSON.parse(localStorage.getItem(clave));
        localStorage.setItem(clave, JSON.stringify({ numeros: nota.numeros.concat('KB-261226-YYYY'), hora: nota.hora + 1, enCamino: '' }));
      }));
      return respuesta;
    };
  }, 'kbal.pedidoEnDuda.v1');
  await t.confirmar();
  await visible(t.aviso('No sabemos si tu último pedido llegó a la tienda'));
  assert.equal(t.servicio.segundos.length, 0);
  await contiene(t.el('aviso-reemplazo'), 'KB-261226-YYYY');
  await t.confirmar();
  await t.muestraGracias();
  const [primero, ultimo] = t.servicio.peticiones.map((p) => p.cuerpo);
  assert.equal(ultimo['Reemplaza al pedido'], primero.Pedido + ', KB-261226-YYYY');
});

prueba('si la compra se confirmó en otra pestaña, la detenida no le quita al carrito lo que el cliente agregó después', con(WEB3FORMS, [RETENER, EXITO, EXITO]), async (t) => {
  const { otra } = await seguirEnOtraPestana(t);
  await otra.muestraGracias();
  await otra.ir('#/');
  await otra.agregar('mouse'); // también iba en el pedido anterior
  t.servicio.liberar(EXITO);
  await textoEs(t.el('confirmar-pedido'), 'Confirmar pedido');
  await t.contadorEs(1);
  await oculto(t.el('aviso-reemplazo'));
  await t.confirmar();
  await t.muestraGracias();
  assert.equal((await t.servicio.llegaron(3)).cuerpo['Reemplaza al pedido'], undefined);
});

prueba('si una pestaña detenida sabe que su pedido llegó cuando otra ya envía el que lo reemplaza, manda la otra', con(WEB3FORMS, [RETENER, RETENER, EXITO]), async (t) => {
  const { otra, primero, segundo } = await seguirEnOtraPestana(t);
  t.servicio.liberar(EXITO);
  await textoEs(t.el('confirmar-pedido'), 'Confirmar pedido');
  await contiene(t.el('aviso-reemplazo'), primero);
  await oculto(t.aviso('No sabemos si')); // la otra todavía no termina
  t.servicio.liberar(ERROR_500);
  await muestraFallo(otra, FALLO);
  await otra.el('reintentar').click();
  await otra.muestraGracias();
  const ultimo = (await t.servicio.llegaron(3)).cuerpo;
  assert.deepEqual([ultimo.Pedido, ultimo['Reemplaza al pedido']], [segundo, primero]);
  await t.rutaEs('#/');
});

prueba('si el mismo pedido va en camino desde dos pestañas, que falle una no oculta el fallo de la otra', con(WEB3FORMS, [RETENER, RETENER, EXITO]), async (t) => {
  await t.pedir();
  const primero = (await t.servicio.llegaron(1)).cuerpo;
  const copia = await duplicar(t);
  await copia.el('reintentar').click();
  await t.servicio.llegaron(2);
  t.servicio.liberar(ERROR_500);
  await textoEs(t.el('confirmar-pedido'), 'Confirmar pedido');
  t.servicio.liberar(ABORTAR);
  await muestraFallo(copia, DUDA);
  await copia.el('reintentar').click();
  await copia.muestraGracias();
  assert.deepEqual((await t.servicio.llegaron(3)).cuerpo, primero);
});

prueba('si el mismo pedido va en camino desde dos pestañas y una falla, sigue en duda por lo que pase con la otra', con(WEB3FORMS, [ERROR_500, RETENER, ERROR_500, EXITO]), async (t) => {
  await t.pedir();
  await muestraFallo(t, FALLO);
  const copia = await duplicar(t);
  await t.el('reintentar').click();
  const primero = (await t.servicio.llegaron(2)).cuerpo.Pedido;
  await copia.confirmar();
  await muestraFallo(copia, DUDA);
  t.servicio.liberar(EXITO);
  await visible(t.aviso('No sabemos si tu último pedido llegó a la tienda'));
  await t.confirmar();
  await t.muestraGracias();
  assert.equal((await t.servicio.llegaron(4)).cuerpo['Reemplaza al pedido'], primero);
});

prueba('una pestaña espera a la que está enviando aunque la hora anotada vaya un poco adelantada', con(WEB3FORMS, [RETENER, EXITO]), async (t) => {
  const otra = await t.otraPestana('#/pagar');
  await otra.llenarFormulario();
  await t.pedir();
  await t.servicio.llegaron(1);
  await t.pagina.evaluate((clave) => { // el reloj del teléfono se ajustó solo mientras tanto
    const nota = JSON.parse(localStorage.getItem(clave));
    localStorage.setItem(clave, JSON.stringify(Object.assign(nota, { hora: Date.now() + 2000 })));
  }, 'kbal.pedidoEnDuda.v1');
  await otra.confirmar();
  await visible(otra.aviso('Otra pestaña está enviando tu pedido'));
  assert.equal(t.servicio.peticiones.length, 1);
});

prueba('si otra pestaña ya confirmó la compra, esta deja de decir que no sabe si llegó', con(WEB3FORMS, [ABORTAR, EXITO]), async (t) => {
  await t.pedir();
  await muestraFallo(t, DUDA);
  await t.ir('#/');
  await visible(t.el('vista-catalogo'));
  await t.pagina.reload();
  const aviso = t.aviso('No sabemos si tu');
  await visible(aviso);
  const otra = await t.otraPestana('#/pagar');
  await otra.llenarFormulario();
  await otra.confirmar();
  await otra.muestraGracias();
  await t.contadorEs(0);
  await oculto(aviso);
  await t.agregar('crema');
  await t.contadorEs(1);
  await t.ir('#/pagar');
  await visible(t.el('vista-pagar'));
  await visible(t.aviso('Agregado al carrito')); // los avisos que ya había siguen ahí, y ninguno más
  assert.equal(await t.el('aviso').count(), 1);
  await oculto(t.el('aviso-reemplazo'));
});

[
  ['lo reintenta en una copia de la pestaña', async (t) => {
    const copia = await duplicar(t);
    await muestraFallo(copia, DUDA);
    await copia.el('reintentar').click();
    return copia;
  }],
  ['repite el pedido en otra pestaña', async (t) => {
    const otra = await t.otraPestana('#/pagar');
    await otra.llenarFormulario();
    await otra.confirmar();
    return otra;
  }]
].forEach(([caso, repetir]) => {
  prueba('si un pedido queda en duda y el cliente ' + caso + ', al recibirse ya no hay dudas en ninguna', con(WEB3FORMS, [ABORTAR, EXITO]), async (t) => {
    await t.pedir();
    await muestraFallo(t, DUDA);
    await (await repetir(t)).muestraGracias();
    await visible(t.el('vista-catalogo'));
    await t.agregar('mouse');
    await t.contadorEs(1);
    await t.pagina.reload();
    await t.contadorEs(1);
    await oculto(t.aviso('No sabemos si tu último pedido llegó'));
    assert.ok(!('Reemplaza al pedido' in await comprarCrema(t, 2)));
  });
});

prueba('si una pestaña falló y otra quedó en duda, el pedido de la primera reemplaza al de la segunda y el cliente lo sabe', con(WEB3FORMS, [ERROR_500, ABORTAR, EXITO]), async (t) => {
  await t.pedir();
  await muestraFallo(t, FALLO);
  const otra = await t.otraPestana('#/pagar');
  await otra.llenarFormulario();
  await otra.confirmar();
  await muestraFallo(otra, DUDA);
  await oculto(t.el('error-envio')); // sus enlaces llevan un pedido que no menciona al otro
  await contiene(t.el('aviso-reemplazo'), 'Este pedido reemplaza al KB-');
  await t.confirmar();
  await t.muestraGracias();
  await t.servicio.llegaron(3);
  const [primero, enDuda, ultimo] = t.servicio.peticiones.map((p) => p.cuerpo);
  assert.equal(ultimo['Reemplaza al pedido'], enDuda.Pedido);
  assert.notEqual(ultimo.Pedido, primero.Pedido, 'dice otra cosa: lleva otro número');
  await contiene(t.el('gracias-reemplazo'), enDuda.Pedido);
  await oculto(otra.el('aviso-reemplazo'));
});

prueba('lo que el cliente agrega mientras se envía el pedido se queda en el carrito', con(WEB3FORMS, RETENER), async (t) => {
  await t.pedir();
  await t.servicio.llegaron(1);
  await t.ir('#/');
  await t.agregar('crema');
  await t.agregar('mouse');
  await t.contadorEs(5);
  t.servicio.liberar(EXITO);
  await t.muestraGracias();
  await contiene(t.el('gracias-total'), '$32.97');
  await t.contadorEs(2);
  assert.deepEqual((await t.carritoGuardado()).map((l) => [l.id, l.cantidad]), [['mouse', 1], ['crema', 1]]);
});

prueba('si el segundo pedido termina mientras el cliente mira la confirmación del primero, ve la del segundo', { config: { pedidos: WEB3FORMS }, respuestas: [EXITO, RETENER] }, async (t) => {
  await t.abrir();
  await t.agregar('mouse');
  await t.contadorEs(1);
  await t.ir('#/pagar');
  await t.llenarFormulario();
  await t.confirmar();
  await t.muestraGracias();
  await t.el('seguir-comprando', t.el('vista-gracias')).click();
  await t.agregar('crema');
  await t.contadorEs(1);
  await t.ir('#/pagar');
  await t.llenarFormulario({ nombre: 'Luis' });
  await t.confirmar();
  const segundo = (await t.servicio.llegaron(2)).cuerpo;
  await t.pagina.goBack();
  await visible(t.el('vista-catalogo'));
  await t.pagina.goBack();
  await contiene(t.el('vista-gracias'), '¡Gracias, Ana María!');
  t.servicio.liberar(EXITO);
  await contiene(t.el('vista-gracias'), '¡Gracias, Luis!');
  await textoEs(t.el('gracias-numero'), segundo.Pedido);
  await contiene(t.el('gracias-total'), '$13.50');
  await t.contadorEs(0);
});

prueba('quien usa lector de pantalla oye cada intento de envío y que el pedido se recibió', con(WEB3FORMS, RETENER), async (t) => {
  const voz = t.pagina.locator('#voz');
  await t.pedir();
  await t.servicio.llegaron(1);
  await textoEs(voz, 'Enviando pedido…');
  t.servicio.liberar(ERROR_500);
  await muestraFallo(t, FALLO);
  await textoEs(voz, '', 'si el texto no cambia, al reintentar no se volvería a oír');
  await t.el('reintentar').click();
  await t.servicio.llegaron(2);
  await textoEs(voz, 'Enviando pedido…');
  t.servicio.liberar(EXITO);
  await t.muestraGracias();
  await textoEs(voz, 'Recibimos tu pedido');
});

// «keepalive» hace que el pedido salga aunque se cierre la página; el navegador lo rechaza si pesa más de 64 KB
prueba('el pedido sigue su camino aunque se cierre la página, salvo que sea demasiado grande para eso', {
  carrito: [{ id: 'p0', opciones: {}, cantidad: 1 }], config: { pedidos: WEB3FORMS }, respuestas: EXITO,
  catalogo: Array.from({ length: 200 }, (_, i) => ({
    id: 'p' + i, nombre: 'Producto ' + i + ' ' + 'con un nombre muy largo '.repeat(5), categoria: 'hogar', precio: 5, imagen: SVG
  }))
}, async (t) => {
  await t.contexto.addInitScript(() => {
    const enviar = window.fetch;
    window.fetch = (url, opciones) => {
      window.sigueAlCerrar = new Request(url, opciones).keepalive;
      return enviar.call(window, url, opciones);
    };
  });
  await t.pedir();
  await t.muestraGracias();
  assert.ok((await t.servicio.llegaron(1)).texto.length < 20000);
  assert.equal(await t.pagina.evaluate(() => window.sigueAlCerrar), true);
  await t.pagina.evaluate(() => localStorage.setItem('kbal.carrito.v1', JSON.stringify(
    Array.from({ length: 200 }, (_, i) => ({ id: 'p' + i, opciones: {}, cantidad: 1 })))));
  await t.pagina.reload();
  await t.contadorEs(200);
  await t.ir('#/pagar');
  await t.llenarFormulario();
  await t.confirmar();
  assert.ok((await t.servicio.llegaron(2)).texto.length > 20000);
  await contiene(t.el('gracias-total'), '$1,000.00');
  assert.equal(await t.pagina.evaluate(() => window.sigueAlCerrar), false);
});

// ------------------------------------------------------------------------------------ Demostración y otros
[
  ['FormSubmit sin correo', { proveedor: 'formsubmit', correo: '   ' }],
  ['Web3Forms sin clave', { proveedor: 'web3forms', web3formsClave: '' }]
].forEach(([caso, pedidos]) => {
  prueba('modo demostración con ' + caso + ': no envía nada y nunca dice que recibió el pedido', con(pedidos), async (t) => {
    await t.pedir();
    await t.muestraGracias();
    const comprobar = async () => {
      await visible(t.el('franja-demo'));
      await oculto(t.el('franja-error'));
      await textoEs(t.el('vista-gracias').locator('h1'), 'Pedido de prueba: no se envió');
      await t.tituloEs('Pedido de prueba — Kbal');
      await visible(t.el('gracias-demo'));
      assert.doesNotMatch(await texto(t.el('vista-gracias')), /Recibimos tu pedido|¡Gracias/);
      assert.match(await texto(t.el('gracias-numero')), /KB-\d{6}-.{4}/);
      await t.contadorEs(0);
    };
    await comprobar();
    await textoEs(t.pagina.locator('#voz'), 'Pedido de prueba listo');
    await t.pagina.reload();
    await comprobar();
    assert.equal(t.servicio.peticiones.length, 0);
  });
});

// Hay algo escrito, pero así no llegaría ningún pedido: el cliente no debe creer que compró
[
  ['el proveedor desconocido', { proveedor: 'fromsubmit', correo: CORREO_TIENDA }, 'el proveedor "fromsubmit" no existe'],
  ['el correo sin arroba', { proveedor: 'formsubmit', correo: 'pedidos.tienda-kbal.com' }, 'le falta la @'],
  ['un punto de más en el correo', { proveedor: 'formsubmit', correo: 'pedidos@tienda-kbal.com.' }, 'está mal escrito'],
  ['el correo escrito y la clave sin poner', { proveedor: 'web3forms', correo: CORREO_TIENDA, web3formsClave: '' }, 'falta tu clave de Web3Forms en "web3formsClave"'],
  ['la clave incompleta', { proveedor: 'web3forms', web3formsClave: '4c1f2a6e-1b2c-4d5e-8f90-a1b2c3d4e5f' }, 'está mal copiada'],
  ['la clave de ejemplo de Web3Forms', { proveedor: 'web3forms', web3formsClave: 'YOUR_ACCESS_KEY_HERE' }, 'está mal copiada'],
  ['un servidor propio con http://', { proveedor: 'personalizado', urlPersonalizada: 'http://pedidos.servidor-propio.com/' }, 'debe empezar con https://']
].forEach(([caso, pedidos, consejo]) => {
  prueba('con ' + caso + ' no se confirma una compra que no se envió y el dueño ve qué corregir', con(pedidos), async (t) => {
    await t.abrir('#/pagar');
    await visible(t.el('franja-error'));
    await contiene(t.el('franja-error'), 'Esta tienda no puede recibir pedidos. Corrige configuracion.js:');
    await contiene(t.el('franja-error'), consejo);
    await oculto(t.el('franja-demo'));
    await t.llenarFormulario();
    await t.confirmar();
    await muestraFallo(t, FALLO);
    await contiene(t.el('error-envio-dueno'), 'Si eres el dueño de la tienda, corrige configuracion.js:');
    await contiene(t.el('error-envio-dueno'), consejo);
    await oculto(t.el('reintentar'));
    await visible(t.el('copiar-pedido'));
    await oculto(t.el('vista-gracias'));
    assert.deepEqual(await t.carritoGuardado(), CARRITO);
    assert.equal(await t.campo('direccion').inputValue(), CLIENTE.direccion);
    assert.equal(t.servicio.peticiones.length, 0);
  });
});

prueba('si el navegador dice por error que no hay conexión, el pedido se envía igual', con(WEB3FORMS, EXITO), async (t) => {
  await t.contexto.addInitScript(() => {
    Object.defineProperty(Navigator.prototype, 'onLine', { configurable: true, get: () => false });
  });
  await t.pedir();
  await t.muestraGracias();
  await t.servicio.llegaron(1);
});

prueba('con WhatsApp configurado, la confirmación ofrece escribir mencionando el número de pedido', con(WEB3FORMS, EXITO, {
  config: { pedidos: WEB3FORMS, contacto: CON_WHATSAPP }, pantalla: ESCRITORIO
}), async (t) => {
  await t.pedir();
  await t.muestraGracias();
  const enlace = t.el('vista-gracias').getByRole('link', { name: /Escribirnos por WhatsApp/ });
  await visible(enlace);
  const url = new URL(await enlace.getAttribute('href'));
  assert.equal(url.origin + url.pathname, 'https://wa.me/50371234567');
  assert.ok(url.searchParams.get('text').includes((await t.servicio.llegaron(1)).cuerpo.Pedido));
});

prueba('lo que escribe el cliente se muestra como texto, nunca como código', con(WEB3FORMS, EXITO), async (t) => {
  const malicioso = '<img src=x onerror="window.intruso=1">';
  await t.pedir({ nombre: malicioso, direccion: malicioso + ' casa 5', referencia: '<script>window.intruso=1</script>' });
  await t.muestraGracias();
  await contiene(t.el('vista-gracias'), limpio(malicioso));
  await contiene(t.el('vista-gracias'), '<script>window.intruso=1</script>');
  assert.equal(await t.pagina.locator('img[src="x"]').count(), 0);
  assert.equal(await t.pagina.evaluate(() => window.intruso), undefined);
  assert.equal((await t.servicio.llegaron(1)).cuerpo.Nombre, malicioso);
});
