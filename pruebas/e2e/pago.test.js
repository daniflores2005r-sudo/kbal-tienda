'use strict';
/* Formulario de pedido (#/pagar): estructura, validación, departamentos y ciudades, borrador y resumen. */
const {
  assert, prueba, hasta, limpio, visible, oculto, texto, textoEs, contiene, enfocado, tieneFoco,
  REAL, DEPARTAMENTOS, CLIENTE, CAMPOS, OBLIGATORIOS, CARRITO, FORMSUBMIT, EXITO, ESCRITORIO, producto
} = require('./ayudantes.js');

const CON_CARRITO = { carrito: CARRITO, config: { pedidos: FORMSUBMIT } };
const error = (t, campo) => t.pagina.locator('#error-' + campo);

async function sinError(t, campo) {
  await hasta(async () => {
    const e = error(t, campo);
    const mensaje = (await e.count()) && (await e.isVisible()) ? await texto(e) : '';
    assert.equal(mensaje, '', 'el campo ' + campo + ' no debería tener error');
    assert.notEqual(await t.campo(campo).getAttribute('aria-invalid'), 'true', campo);
  });
}
async function conError(t, campo) {
  await visible(error(t, campo));
  await hasta(async () => {
    assert.notEqual(await texto(error(t, campo)), '', 'mensaje de error de ' + campo);
    assert.equal(await t.campo(campo).getAttribute('aria-invalid'), 'true', campo);
    const descrito = String(await t.campo(campo).getAttribute('aria-describedby')).split(/\s+/);
    assert.ok(descrito.includes('error-' + campo), 'aria-describedby de ' + campo);
  });
}

prueba('con el carrito vacío no se entra al formulario: vuelve al catálogo con un aviso', async (t) => {
  await t.abrir('#/pagar');
  await visible(t.aviso('Tu carrito está vacío'));
  await t.rutaEs('#/');
  await visible(t.el('vista-catalogo'));
  await oculto(t.el('vista-pagar'));
});

prueba('la vista de pago muestra solo el pedido: encabezado con el foco, formulario y forma de pago', CON_CARRITO, async (t) => {
  await t.abrir();
  await t.pagina.evaluate(() => window.scrollTo(0, 600));
  await t.ir('#/pagar');
  const vista = t.el('vista-pagar');
  await visible(vista);
  await oculto(t.el('vista-catalogo'));
  await oculto(t.el('categorias'));
  const h1 = vista.locator('h1');
  await textoEs(h1, 'Finalizar pedido');
  await enfocado(h1);
  await hasta(async () => assert.equal(await t.pagina.evaluate(() => scrollY), 0, 'empieza arriba'));
  await t.tituloEs('Finalizar pedido — Kbal');
  for (const dato of ['Tus datos', 'Dirección de entrega', 'Forma de pago', 'Pago contra entrega', 'Pagas en efectivo cuando recibes tu pedido',
    'Al confirmar aceptas que usemos tus datos solo para preparar y entregar tu pedido.', '+503', '8 dígitos, por ejemplo 7123-4567']) {
    await contiene(vista, dato);
  }
  await textoEs(t.el('confirmar-pedido'), 'Confirmar pedido');
});

prueba('al volver del pago al catálogo se conserva el lugar donde iba', Object.assign({}, CON_CARRITO, { catalogo: 'real', carrito: undefined }), async (t) => {
  await t.abrir();
  const simple = REAL.productos.find((p) => p.disponible && !p.opciones.length);
  await t.agregar(simple.id);
  await t.contadorEs(1);
  await t.pagina.evaluate(() => window.scrollTo(0, 1800));
  await hasta(async () => assert.ok(await t.pagina.evaluate(() => scrollY > 1500)));
  await t.ir('#/pagar');
  await hasta(async () => assert.equal(await t.pagina.evaluate(() => scrollY), 0));
  await t.pagina.goBack();
  await visible(t.el('vista-catalogo'));
  await hasta(async () => {
    const lugar = await t.pagina.evaluate(() => scrollY);
    assert.ok(Math.abs(lugar - 1800) < 60, 'quedó en ' + lugar);
  });
});

prueba('los campos tienen etiqueta, autocompletado, teclado adecuado y letra de 16 px o más', CON_CARRITO, async (t) => {
  await t.abrir('#/pagar');
  const campos = {};
  for (const id of CAMPOS) {
    campos[id] = await t.campo(id).evaluate((c) => ({
      etiqueta: Array.from(c.labels).map((l) => l.textContent).join(' '), auto: c.getAttribute('autocomplete'),
      requerido: c.getAttribute('aria-required') === 'true', letra: parseFloat(getComputedStyle(c).fontSize), modo: c.getAttribute('inputmode'), tipo: c.type
    }));
    assert.ok(campos[id].letra >= 16, id + ' con letra de ' + campos[id].letra + ' px');
    assert.equal(campos[id].requerido, id !== 'indicaciones', 'required de ' + id);
  }
  const etiquetas = { nombre: /Nombre/, apellido: /Apellido/, correo: /Correo electrónico/, telefono: /tel[eé]fono/i, departamento: /Departamento/, ciudad: /Ciudad/, direccion: /Dirección/, referencia: /Punto de referencia/, indicaciones: /Indicaciones.*opcional/i };
  Object.keys(etiquetas).forEach((id) => assert.match(limpio(campos[id].etiqueta), etiquetas[id]));
  const auto = { nombre: 'given-name', apellido: 'family-name', correo: 'email', telefono: 'tel-national', departamento: 'address-level1', ciudad: 'address-level2', direccion: 'street-address' };
  Object.keys(auto).forEach((id) => assert.equal(campos[id].auto, auto[id], 'autocomplete de ' + id));
  assert.equal(campos.telefono.modo, 'tel');
  assert.ok(await t.el('formulario-pedido').evaluate((f) => {
    const formulario = f.matches('form') ? f : f.querySelector('form');
    return formulario.noValidate;
  }), 'el formulario usa la validación propia (novalidate)');
});

prueba('cada uno de los 14 departamentos carga exactamente sus ciudades', CON_CARRITO, async (t) => {
  await t.abrir('#/pagar');
  const opciones = (id) => t.campo(id).evaluate((s) => Array.from(s.options).map((o) => [o.value, o.text.trim()]));
  assert.ok(await t.campo('ciudad').isDisabled(), 'la ciudad espera al departamento');
  await contiene(t.campo('ciudad').locator('option').first(), 'Elige primero el departamento');
  const lista = await opciones('departamento');
  assert.deepEqual(lista[0], ['', 'Selecciona tu departamento']);
  assert.deepEqual(lista.slice(1).map((o) => o[1]), DEPARTAMENTOS.map((d) => d.nombre));
  assert.equal(lista.length, 15);
  for (const d of DEPARTAMENTOS) {
    await t.campo('departamento').selectOption({ label: d.nombre });
    await hasta(async () => {
      const ciudades = await opciones('ciudad');
      assert.deepEqual(ciudades[0], ['', 'Selecciona tu ciudad']);
      assert.deepEqual(ciudades.slice(1).map((o) => o[1]), d.ciudades, d.nombre);
      assert.equal(await t.campo('ciudad').inputValue(), '', 'la ciudad se reinicia');
      assert.ok(await t.campo('ciudad').isEnabled());
    });
    await t.campo('ciudad').selectOption({ label: d.ciudades[0] });
  }
});

[
  ['sin avisar a la página', null],
  ['avisando solo con «input»', 'input']
].forEach(([caso, evento]) => {
  prueba('si el navegador autocompleta otro departamento ' + caso + ', las ciudades son las de ese departamento', Object.assign({ respuestas: EXITO }, CON_CARRITO), async (t) => {
    const otro = DEPARTAMENTOS.find((d) => d.nombre !== CLIENTE.departamento);
    await t.abrir('#/pagar');
    await t.llenarFormulario();
    await t.campo('departamento').evaluate((lista, [nombre, tipo]) => {
      lista.value = nombre;
      if (tipo) lista.dispatchEvent(new Event(tipo, { bubbles: true }));
    }, [otro.nombre, evento]);
    await t.confirmar();
    await conError(t, 'ciudad');
    await enfocado(t.campo('ciudad'));
    assert.deepEqual(await t.campo('ciudad').evaluate((l) => Array.from(l.options).slice(1).map((o) => o.text)), otro.ciudades);
    await t.campo('ciudad').selectOption({ label: otro.ciudades[0] });
    await t.confirmar();
    await t.muestraGracias();
    const cuerpo = (await t.servicio.llegaron(1)).cuerpo;
    assert.deepEqual([cuerpo.Departamento, cuerpo.Ciudad], [otro.nombre, otro.ciudades[0]]);
  });
});

prueba('enviar vacío marca los 8 campos obligatorios, muestra el resumen y enfoca el primero', CON_CARRITO, async (t) => {
  await t.abrir('#/pagar');
  await oculto(t.el('resumen-errores'));
  await t.confirmar();
  await contiene(t.el('resumen-errores'), 'Revisa 8 campos');
  for (const id of OBLIGATORIOS) await conError(t, id);
  await sinError(t, 'indicaciones');
  await enfocado(t.campo('nombre'));
  await contiene(t.pagina.locator('#voz'), 'Revisa 8 campos');
  assert.equal(await t.el('resumen-errores').locator('a').count(), 8, 'un enlace por campo');
  await t.rutaEs('#/pagar');
  await oculto(t.el('error-envio'));
});

prueba('un solo campo malo: «Revisa 1 campo» y el foco va a ese campo', CON_CARRITO, async (t) => {
  await t.abrir('#/pagar');
  await t.llenarFormulario({ referencia: '' });
  await t.confirmar();
  await contiene(t.el('resumen-errores'), /Revisa 1 campo(?!s)/);
  await conError(t, 'referencia');
  await enfocado(t.campo('referencia'));
  for (const id of CAMPOS.filter((c) => c !== 'referencia')) await sinError(t, id);
});

prueba('los enlaces del resumen de errores llevan a su campo sin salir del formulario', CON_CARRITO, async (t) => {
  await t.abrir('#/pagar');
  await t.llenarFormulario({ correo: 'ana@correo', direccion: 'x' });
  await t.confirmar();
  await contiene(t.el('resumen-errores'), 'Revisa 2 campos');
  await t.el('resumen-errores').locator('a').nth(1).click();
  await enfocado(t.campo('direccion'));
  await t.el('resumen-errores').locator('a').nth(0).click();
  await enfocado(t.campo('correo'));
  await visible(t.el('vista-pagar'));
  assert.equal(await t.campo('nombre').inputValue(), CLIENTE.nombre);
});

prueba('al señalar un error se ven la etiqueta, el campo y su mensaje, arriba del teclado del celular', Object.assign({ pantalla: { width: 390, height: 664 } }, CON_CARRITO), async (t) => {
  const seVeEntero = async (id, caso) => hasta(async () => {
    const [arriba, abajo, mitad] = await t.campo(id).evaluate((campo) => {
      const etiqueta = document.querySelector('label[for="' + campo.id + '"]').getBoundingClientRect();
      const mensaje = document.getElementById('error-' + campo.id).getBoundingClientRect();
      return [etiqueta.top - document.getElementById('cabecera-barra').getBoundingClientRect().bottom, mensaje.bottom, window.innerHeight * 0.55];
    });
    assert.ok(arriba >= 0, caso + ': la etiqueta queda ' + Math.round(-arriba) + ' px bajo la cabecera');
    assert.ok(abajo <= mitad, caso + ': el mensaje termina a ' + Math.round(abajo) + ' px, donde está el teclado');
  });
  await t.abrir('#/pagar');
  for (const id of ['telefono', 'ciudad', 'referencia']) {
    await t.llenarFormulario({ [id]: '' });
    if (id === 'ciudad') await t.campo('departamento').selectOption({ label: 'Santa Ana' }); // al cambiarlo, la ciudad se vacía
    await t.pagina.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await t.confirmar();
    await conError(t, id);
    await enfocado(t.campo(id));
    await seVeEntero(id, id + ' al confirmar');
    await t.pagina.evaluate(() => window.scrollTo(0, 0));
    await t.el('resumen-errores').locator('a').click(); // el campo ya tenía el foco
    await seVeEntero(id, id + ' desde la lista de errores');
  }
});

prueba('al corregir los errores, el lector de pantalla oye cuántos faltan y no la lista entera otra vez', CON_CARRITO, async (t) => {
  const voz = t.pagina.locator('#voz');
  await t.abrir('#/pagar');
  await t.confirmar();
  await textoEs(voz, 'Revisa 8 campos');
  await t.campo('nombre').pressSequentially('Ana');
  await textoEs(voz, 'Revisa 7 campos');
  await t.campo('apellido').fill('Pérez');
  await textoEs(voz, 'Revisa 6 campos');
  assert.equal(await t.el('resumen-errores').locator('a').count(), 6);
  assert.ok(await t.el('resumen-errores').evaluate((r) => !r.closest('[role="alert"], [role="status"], [aria-live]') && !r.querySelector('[role="alert"], [aria-live]')),
    'una región viva volvería a leer la lista completa con cada letra');
  await t.llenarFormulario({ referencia: 'x' });
  await textoEs(voz, 'Revisa 1 campo');
  await t.campo('referencia').fill('Frente al parque');
  await textoEs(voz, '');
  await oculto(t.el('resumen-errores'));
});

prueba('ningún campo se anuncia como no válido antes de que el cliente intente confirmar', CON_CARRITO, async (t) => {
  await t.abrir('#/pagar');
  const invalidos = () => t.campo('nombre').evaluate((c) => Array.from(c.form.elements)
    .filter((e) => e.matches('input:invalid, select:invalid, textarea:invalid, [aria-invalid="true"]')).map((e) => e.id));
  assert.deepEqual(await invalidos(), []);
  await t.campo('departamento').selectOption({ label: DEPARTAMENTOS[0].nombre });
  assert.deepEqual(await invalidos(), [], 'al elegir el departamento, la ciudad tampoco');
});

prueba('«Siguiente» en el teclado (Enter) pasa al campo que sigue: no regaña ni envía el pedido', CON_CARRITO, async (t) => {
  await t.abrir('#/pagar');
  await t.campo('nombre').pressSequentially('Ana');
  await t.pagina.keyboard.press('Enter');
  await enfocado(t.campo('apellido'));
  await oculto(t.el('resumen-errores'));
  for (const id of CAMPOS) await sinError(t, id);
  await t.llenarFormulario({ indicaciones: '' });
  for (const [desde, hacia] of [['nombre', 'apellido'], ['apellido', 'correo'], ['correo', 'telefono'], ['telefono', 'departamento'],
    ['direccion', 'referencia'], ['referencia', 'indicaciones']]) {
    await t.campo(desde).press('Enter');
    await enfocado(t.campo(hacia), 'de ' + desde + ' pasa a ' + hacia);
  }
  await t.pagina.keyboard.type('Llamar\nal llegar');
  assert.equal(await t.campo('indicaciones').inputValue(), 'Llamar\nal llegar', 'en Indicaciones, Enter es otro renglón');
  await t.rutaEs('#/pagar');
  await textoEs(t.el('confirmar-pedido'), 'Confirmar pedido');
  assert.equal(t.servicio.peticiones.length, 0);
});

prueba('antes del primer intento no regaña; después, cada campo se revisa al salir de él', CON_CARRITO, async (t) => {
  await t.abrir('#/pagar');
  await t.campo('correo').fill('malo');
  await t.campo('correo').blur();
  await t.campo('nombre').focus();
  await t.campo('nombre').blur();
  await sinError(t, 'correo');
  await sinError(t, 'nombre');
  await t.confirmar();
  await conError(t, 'correo');
  await t.campo('correo').fill('ana@correo.com');
  await t.campo('correo').blur();
  await sinError(t, 'correo');
  await t.campo('correo').fill('ana@');
  await t.campo('correo').blur();
  await conError(t, 'correo');
  await t.campo('departamento').selectOption({ label: DEPARTAMENTOS[0].nombre });
  await sinError(t, 'departamento');
  await t.campo('ciudad').selectOption({ label: DEPARTAMENTOS[0].ciudades[0] });
  await sinError(t, 'ciudad');
});

prueba('correos: rechaza los que tienen un signo de más y a los que no se podría responder', CON_CARRITO, async (t) => {
  await t.abrir('#/pagar');
  await t.confirmar();
  for (const malo of ['ana@gmail.com.', 'ana.@gmail.com', '.ana@gmail.com', 'ana@gmail.com,', 'ana@gmail..com', 'ana..perez@gmail.com', 'ana@gmail', 'ana perez@gmail.com', 'ana@@gmail.com']) {
    await t.campo('correo').fill(malo);
    await t.campo('correo').blur();
    await textoEs(error(t, 'correo'), 'Revisa tu correo: debe ser como nombre@correo.com.', malo);
    await conError(t, 'correo');
  }
  for (const bueno of ['ana@gmail.com', ' Ana.Perez+kbal@correo.com.sv ', 'a_b-c@sub.dominio-x.org']) {
    await t.campo('correo').fill(bueno);
    await t.campo('correo').blur();
    await sinError(t, 'correo');
  }
});

prueba('teléfonos: acepta los formatos comunes y los ordena; rechaza los que no son de El Salvador', CON_CARRITO, async (t) => {
  await t.abrir('#/pagar');
  for (const [escrito, ordenado] of [['71234567', '7123-4567'], ['+503 6012 3456', '6012-3456'], ['(503) 2222-3333', '2222-3333'], ['7123-4567', '7123-4567'], [' 7123 4567 ', '7123-4567']]) {
    await t.campo('telefono').fill(escrito);
    await t.campo('telefono').blur();
    await hasta(async () => assert.equal(await t.campo('telefono').inputValue(), ordenado, escrito));
  }
  await t.confirmar();
  await sinError(t, 'telefono');
  for (const malo of ['1234-5678', '7123456', '712345678', 'abc', '']) {
    await t.campo('telefono').fill(malo);
    await t.campo('telefono').blur();
    await conError(t, 'telefono');
    assert.equal(await t.campo('telefono').inputValue(), malo, 'no cambia lo que escribió el cliente');
  }
});

prueba('si un texto pegado no cabe en su campo, la ayuda lo advierte y lo anuncia', CON_CARRITO, async (t) => {
  await t.abrir('#/pagar');
  for (const [id, tope] of [['direccion', 200], ['referencia', 200], ['indicaciones', 300]]) {
    const ayuda = t.pagina.locator('#ayuda-' + id);
    const normal = await texto(ayuda);
    const advertencia = 'Solo caben ' + tope + ' letras: revisa que esté completo.';
    await t.campo(id).focus();
    await t.pagina.keyboard.insertText('a'.repeat(tope - 1));
    await textoEs(ayuda, normal);
    await t.pagina.keyboard.insertText(' portón 23, casa azul');
    assert.equal((await t.campo(id).inputValue()).length, tope);
    await textoEs(ayuda, advertencia);
    await textoEs(t.pagina.locator('#voz'), advertencia);
    await t.campo(id).fill('Casa 23');
    await textoEs(ayuda, normal);
    await t.campo(id).fill('b'.repeat(tope));
  }
  await hasta(async () => assert.match(await t.pagina.evaluate(() => sessionStorage.getItem('kbal.datos.v1') || ''), /b{300}/));
  await t.pagina.reload();
  await contiene(t.pagina.locator('#ayuda-indicaciones'), 'Solo caben 300 letras');
});

prueba('la advertencia de que no cabe se anuncia también al corregir un campo con error', CON_CARRITO, async (t) => {
  await t.abrir('#/pagar');
  await t.confirmar();
  await conError(t, 'direccion');
  await t.campo('direccion').focus();
  await t.pagina.keyboard.insertText('a'.repeat(250));
  await contiene(t.pagina.locator('#ayuda-direccion'), 'Solo caben 200 letras');
  await contiene(t.pagina.locator('#voz'), 'Solo caben 200 letras');
});

prueba('lo escrito se conserva al ir al catálogo y al recargar, pero no pasa a otra pestaña', CON_CARRITO, async (t) => {
  await t.abrir('#/pagar');
  await t.llenarFormulario();
  const comprobar = async () => {
    for (const id of CAMPOS) {
      await hasta(async () => {
        const valor = id === 'telefono' ? (await t.campo(id).inputValue()).replace(/\D/g, '') : await t.campo(id).inputValue();
        assert.equal(valor, CLIENTE[id], id);
      });
    }
  };
  await t.pagina.locator('[data-prueba="vista-pagar"]').getByRole('link', { name: /Seguir comprando/ }).click();
  await visible(t.el('vista-catalogo'));
  await t.ir('#/pagar');
  await visible(t.el('vista-pagar'));
  await comprobar();
  await hasta(async () => {
    const borrador = await t.pagina.evaluate(() => sessionStorage.getItem('kbal.datos.v1') || '');
    assert.ok(borrador.includes('2 p. m.'), 'borrador guardado');
  });
  await t.pagina.reload();
  await visible(t.el('vista-pagar'));
  await comprobar();
  const otra = await t.otraPestana('#/pagar');
  await visible(otra.el('vista-pagar'));
  assert.equal(await otra.campo('nombre').inputValue(), '');
});

prueba('un borrador dañado no rompe el formulario', CON_CARRITO, async (t) => {
  await t.abrir();
  await t.pagina.evaluate(() => sessionStorage.setItem('kbal.datos.v1', '{"nombre":["x"],"departamento":"Atlántida","ciudad":'));
  await t.pagina.reload();
  await t.ir('#/pagar');
  await visible(t.el('vista-pagar'));
  await t.pagina.evaluate(() => sessionStorage.setItem('kbal.datos.v1', '{"nombre":"Luis","departamento":"Atlántida","ciudad":"Nada"}'));
  await t.pagina.reload();
  await visible(t.el('vista-pagar'));
  assert.equal(await t.campo('nombre').inputValue(), 'Luis');
  assert.equal(await t.campo('departamento').inputValue(), '');
  assert.ok(await t.campo('ciudad').isDisabled());
});

prueba('el resumen lista los productos con cantidad, precio y total, y «Editar carrito» abre el carrito', { carrito: CARRITO, pantalla: ESCRITORIO }, async (t) => {
  await t.abrir('#/pagar');
  const resumen = t.el('resumen-pedido');
  await visible(resumen);
  for (const dato of [producto('camiseta').nombre, 'Talla: M · Color: Negro', producto('mouse').nombre, /2\s*[×x]\s*\$9\.99/, /1\s*[×x]\s*\$12\.99/, /Envío:?\s*Gratis/]) {
    await contiene(resumen, dato);
  }
  await contiene(t.el('resumen-total'), '$32.97');
  const formulario = await t.el('formulario-pedido').boundingBox();
  const cajaResumen = await resumen.boundingBox();
  assert.ok(cajaResumen.x >= formulario.x + formulario.width - 1, 'en escritorio el resumen va a la derecha del formulario');
  await resumen.getByText('Editar carrito').click();
  await visible(t.panel);
  await t.rutaEs('#/carrito');
});

prueba('en celular el resumen está plegado arriba con el total a la vista', { carrito: CARRITO }, async (t) => {
  await t.abrir('#/pagar');
  const boton = t.el('vista-pagar').getByText(/Ver resumen del pedido/).first();
  await visible(boton);
  await contiene(t.el('vista-pagar'), /Ver resumen del pedido\s*·?\s*\$32\.97/);
  assert.ok((await boton.boundingBox()).y < (await t.campo('nombre').boundingBox()).y, 'el resumen va antes del formulario');
  const linea = t.el('resumen-pedido').getByText(producto('mouse').nombre).first();
  await oculto(linea);
  await boton.click();
  await visible(linea);
});

prueba('si otra pestaña cambia el carrito, el resumen se actualiza; si lo vacía, vuelve al catálogo', { carrito: CARRITO, pantalla: ESCRITORIO }, async (t) => {
  await t.abrir('#/pagar');
  await contiene(t.el('resumen-total'), '$32.97');
  const otra = await t.otraPestana('#/carrito');
  await otra.el('linea-quitar', otra.linea('mouse')).click();
  await contiene(t.el('resumen-total'), '$19.98');
  await otra.lineas.first().locator('[data-prueba="linea-quitar"]').click();
  await t.rutaEs('#/');
  await visible(t.el('vista-catalogo'));
  await t.aviso('Tu carrito está vacío').first().waitFor({ state: 'attached' });
});

[
  ['con ✕', (t) => t.enPanel('carrito-cerrar').click()],
  ['con «atrás»', (t) => t.pagina.goBack()]
].forEach(([como, cerrar]) => {
  prueba('mirar el carrito a medio formulario y cerrarlo ' + como + ' deja al cliente donde iba', CON_CARRITO, async (t) => {
    await t.abrir('#/pagar');
    await t.llenarFormulario({ referencia: '', indicaciones: '' });
    await t.campo('direccion').evaluate((c) => c.scrollIntoView({ block: 'center' }));
    const lugar = await t.pagina.evaluate(() => scrollY);
    assert.ok(lugar > 200, 'bajó a ' + lugar);
    const icono = await t.el('boton-carrito').boundingBox(); // se toca donde se ve: click() desplazaría la página
    await t.pagina.touchscreen.tap(icono.x + icono.width / 2, icono.y + icono.height / 2);
    await visible(t.panel);
    await cerrar(t);
    await oculto(t.panel);
    await visible(t.el('vista-pagar'));
    await t.rutaEs('#/pagar');
    await hasta(async () => {
      const ahora = await t.pagina.evaluate(() => scrollY);
      assert.ok(Math.abs(ahora - lugar) < 5, 'iba en ' + lugar + ' y quedó en ' + ahora);
    });
    await enfocado(t.el('boton-carrito'));
    assert.equal(await t.campo('direccion').inputValue(), CLIENTE.direccion);
  });
});

// Un campo oculto lo puede llenar el autocompletado sin que nadie lo note: no debe existir ninguno
prueba('el formulario solo pide lo que se ve: no hay campos escondidos', CON_CARRITO, async (t) => {
  await t.abrir('#/pagar');
  const campos = await t.campo('nombre').evaluate((c) => Array.from(c.form.elements)
    .filter((e) => /^(INPUT|SELECT|TEXTAREA)$/.test(e.tagName) && e.type !== 'radio')
    .map((e) => ({ id: e.id, visible: e.getClientRects().length > 0 && !e.closest('[aria-hidden="true"]') })));
  assert.deepEqual(campos, CAMPOS.map((id) => ({ id, visible: true })));
});
