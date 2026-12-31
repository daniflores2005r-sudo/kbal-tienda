'use strict';
/* Cómo se ve la tienda en cada pantalla: nada cortado, tapado ni fuera de sitio. Se mide en la página, sin capturas. */
const { setTimeout: esperar } = require('node:timers/promises');
const {
  assert, prueba, hasta, texto, visible, oculto, textoEs, contiene, tieneFoco,
  PRODUCTOS, CATEGORIAS, REAL, SVG, CARRITO, WEB3FORMS, FORMSUBMIT, EXITO, ERROR_500, MOVIL, ESCRITORIO
} = require('./ayudantes.js');

const LAPTOP = { width: 1366, height: 768 };
const TIENDA_LISTA = { pedidos: FORMSUBMIT, contacto: { whatsapp: '50371234567' } };

/** Carrito con los primeros n productos reales, cada uno con su primera talla o color. */
const variosProductos = (n) => REAL.productos.filter((p) => p.disponible).slice(0, n).map((p) => ({
  id: p.id, opciones: Object.fromEntries(p.opciones.map((o) => [o.nombre, o.valores[0]])), cantidad: 1
}));
const tamano = (t, ancho, alto) => t.pagina.setViewportSize({ width: ancho, height: alto || 800 });
const caja = (localizador) => localizador.evaluate((e) => {
  const c = e.getBoundingClientRect();
  return { izquierda: c.left, derecha: c.right, arriba: c.top, abajo: c.bottom, ancho: c.width, alto: c.height };
});
/** Dónde queda el texto del elemento, sin contar el espacio que lo rodea. */
const cajaTexto = (localizador) => localizador.evaluate((e) => {
  const rango = document.createRange();
  rango.selectNodeContents(e);
  const c = rango.getClientRects();
  return { izquierda: c[0].left, derecha: c[c.length - 1].right, arriba: c[0].top, abajo: c[c.length - 1].bottom };
});
const noSeCorta = async (localizador, donde) => assert.deepEqual(await localizador.evaluate((e) => [
  e.scrollWidth <= e.clientWidth ? 'cabe a lo ancho' : 'le faltan ' + (e.scrollWidth - e.clientWidth) + ' px de ancho',
  e.scrollHeight <= e.clientHeight + 1 ? 'cabe a lo alto' : 'le faltan ' + (e.scrollHeight - e.clientHeight) + ' px de alto'
]), ['cabe a lo ancho', 'cabe a lo alto'], donde);
const cerca = (a, b, margen, mensaje) => assert.ok(Math.abs(a - b) <= margen, mensaje + ': ' + a.toFixed(1) + ' y ' + b.toFixed(1));
/** El centro del elemento está en la pantalla y nada lo tapa. */
const aLaVista = (localizador) => localizador.evaluate((e) => {
  const c = e.getBoundingClientRect();
  const encima = document.elementFromPoint(c.left + c.width / 2, c.top + c.height / 2);
  return c.top >= 0 && c.bottom <= window.innerHeight && Boolean(encima) && (e.contains(encima) || encima.contains(e));
});

// ------------------------------------------------------------------------------ Fotos y sellos
prueba('una foto cuadrada se ve completa y grande en la ventana del producto, con «Agregar al carrito» a la vista', {
  catalogo: [{ id: 'foto', nombre: 'Botella de acero', categoria: 'hogar', precio: 5, imagen: 'imagenes/productos/foto.jpg', descripcion: 'Conserva el frío.' }]
}, async (t) => {
  await t.contexto.route(/foto\.jpg/, (r) => r.fulfill({
    contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800"><circle cx="400" cy="400" r="400"/></svg>'
  }));
  await t.abrir('#/producto/foto');
  await visible(t.ventana);
  for (const [ancho, alto] of [[320, 568], [360, 740], [390, 844], [600, 900], [768, 1024], [1280, 800], [1440, 900]]) {
    await tamano(t, ancho, alto);
    const foto = await t.ventana.locator('img').evaluate(async (i) => {
      await i.decode();
      const c = i.getBoundingClientRect();
      const escalas = [c.width / i.naturalWidth, c.height / i.naturalHeight];
      const escala = getComputedStyle(i).objectFit === 'cover' ? Math.max(...escalas) : Math.min(...escalas);
      const lado = i.naturalWidth * escala;
      return { lado: lado, seVe: Math.round(100 * Math.min(1, c.width / lado) * Math.min(1, c.height / lado)) };
    });
    assert.equal(foto.seVe, 100, 'a ' + ancho + ' px se ve el ' + foto.seVe + ' % de la foto');
    assert.ok(foto.lado >= 240, 'a ' + ancho + ' px la foto mide ' + foto.lado + ' px');
    assert.ok(await aLaVista(t.enVentana('producto-agregar')), 'a ' + ancho + ' px se ve el botón');
  }
});

[['a 360 px y más', [360, 375, 390, 768]], ['en los celulares más angostos, de 320 px', [320, 340]]].forEach(([caso, anchos]) => {
  const descuentos = [5, 17, 20, 25, 30, 33, 40, 50, 75];
  prueba('el sello «Más vendido» sale completo con cualquier descuento ' + caso, {
    catalogo: descuentos.map((d) => ({
      id: 'menos-' + d, nombre: 'Con descuento', categoria: 'hogar', precio: 100 - d, precioAnterior: 100, etiqueta: 'Más vendido', imagen: SVG
    }))
  }, async (t) => {
    await t.abrir();
    for (const ancho of anchos) {
      await tamano(t, ancho);
      for (const d of descuentos) await noSeCorta(t.ficha('menos-' + d).getByText('Más vendido'), 'con -' + d + ' % a ' + ancho + ' px');
    }
  });
});

prueba('el «+» nunca tapa el precio: ni en 320 px, ni con la letra del teléfono más grande', {
  catalogo: [9.99, 24.99, 159.99, 1017.99].map((precio, i) => ({
    id: 'precio-' + i, nombre: 'Producto de ' + precio, categoria: 'hogar', precio: precio, precioAnterior: precio * 1.5, imagen: SVG
  }))
}, async (t) => {
  await t.abrir();
  await visible(t.fichas.first());
  for (const [ancho, letra] of [[320, 100], [360, 100], [360, 130], [390, 150], [390, 200]]) {
    await tamano(t, ancho);
    await t.pagina.evaluate((l) => { document.documentElement.style.fontSize = l + '%'; }, letra);
    for (let i = 0; i < 4; i++) {
      const donde = 'el precio ' + i + ' a ' + ancho + ' px con la letra al ' + letra + ' %';
      const precio = await cajaTexto(t.enFicha('precio-' + i, 'precio'));
      const boton = await caja(t.enFicha('precio-' + i, 'agregar'));
      const ficha = await caja(t.ficha('precio-' + i));
      assert.ok(precio.derecha <= boton.izquierda || precio.arriba >= boton.abajo || boton.arriba >= precio.abajo - 4, donde + ' queda libre del botón');
      assert.ok(precio.derecha <= ficha.derecha && boton.derecha <= ficha.derecha + 0.5, donde + ' cabe en su ficha');
    }
  }
});

prueba('un producto agotado solo se anuncia como «Agotado», sin la oferta que no se puede comprar', {
  catalogo: [{ id: 'terminado', nombre: 'Terminado', categoria: 'hogar', precio: 10, precioAnterior: 15, etiqueta: 'Más vendido', disponible: false, imagen: SVG }]
}, async (t) => {
  const soloAgotado = async (lugar) => {
    await visible(lugar.getByText('Agotado', { exact: true }).first());
    assert.doesNotMatch(await texto(lugar), /-\d+ ?%|Más vendido/);
  };
  await t.abrir();
  await soloAgotado(t.ficha('terminado'));
  await t.abrirProducto('terminado');
  await soloAgotado(t.ventana);
});

// ------------------------------------------------------------------------------ Textos completos
prueba('ninguna opción elegida se parte a media palabra, ni en el carrito ni en el resumen', {
  catalogo: [{ id: 'cubo', nombre: 'Lámpara cubo de tulipanes', categoria: 'hogar', precio: 15, imagen: SVG,
    opciones: [{ nombre: 'Color', valores: ['Multicolor'] }, { nombre: 'Forma', valores: ['Triángulo'] }, { nombre: 'Talla', valores: ['XXL'] }] }],
  carrito: [{ id: 'cubo', opciones: { Color: 'Multicolor', Forma: 'Triángulo', Talla: 'XXL' }, cantidad: 1 }], pedidos: WEB3FORMS
}, async (t) => {
  /** Las palabras que empiezan en un renglón y terminan en otro. */
  const partidas = (opciones) => opciones.evaluate((e) => {
    const malas = [];
    const hojas = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
    for (let nodo = hojas.nextNode(); nodo; nodo = hojas.nextNode()) {
      for (const palabra of nodo.data.matchAll(/\S+/g)) {
        const rango = document.createRange();
        rango.setStart(nodo, palabra.index);
        rango.setEnd(nodo, palabra.index + palabra[0].length);
        if (new Set(Array.from(rango.getClientRects(), (c) => Math.round(c.top))).size > 1) malas.push(palabra[0]);
      }
    }
    return malas;
  });
  for (const [ruta, lugar] of [['#/carrito', '.carrito__opciones'], ['#/pagar', '[data-parte="opciones"]']]) {
    await t.abrir(ruta);
    if (ruta === '#/pagar') await t.pagina.getByText('Ver resumen del pedido').click();
    const opciones = t.pagina.locator(lugar + ':visible').first();
    await textoEs(opciones, 'Color: Multicolor · Forma: Triángulo · Talla: XXL');
    for (const ancho of [277, 300, 320, 360, 390]) { // 277 y 300: teléfonos de 360 y 390 con la página ampliada al 130 %
      await tamano(t, ancho);
      assert.deepEqual(await partidas(opciones), [], ruta + ' a ' + ancho + ' px');
    }
  }
});

['La Moda', 'KbalShop', 'Tienda Kbal', 'Kbal El Salvador', 'Variedades Kbal'].forEach((nombre) => {
  prueba('el nombre de tienda «' + nombre + '» sale completo en la cabecera', { config: { nombreTienda: nombre } }, async (t) => {
    await t.abrir();
    const marca = t.pagina.locator('#marca [data-nombre-tienda]');
    await textoEs(marca, nombre);
    for (const ancho of [320, 360, 390, 430, 768, 1024, 1440]) {
      await tamano(t, ancho);
      await noSeCorta(marca, 'a ' + ancho + ' px');
      assert.ok((await caja(t.control('buscador'))).ancho >= 110, 'a ' + ancho + ' px queda sitio para buscar');
      assert.ok(await aLaVista(t.el('boton-carrito')), 'a ' + ancho + ' px se ve el carrito');
    }
  });
});

prueba('las listas de Departamento y Ciudad muestran su texto completo', { carrito: CARRITO }, async (t) => {
  await t.abrir('#/pagar');
  await visible(t.el('vista-pagar'));
  for (const ancho of [320, 360, 480, 560, 640, 768, 1000, 1024, 1060, 1088, 1280]) {
    await tamano(t, ancho);
    for (const id of ['departamento', 'ciudad']) {
      const falta = await t.campo(id).evaluate((lista) => {
        const estilo = getComputedStyle(lista);
        const pincel = document.createElement('canvas').getContext('2d');
        pincel.font = estilo.fontStyle + ' ' + estilo.fontWeight + ' ' + estilo.fontSize + ' ' + estilo.fontFamily;
        return pincel.measureText(lista.selectedOptions[0].text).width - (lista.clientWidth - parseFloat(estilo.paddingLeft) - parseFloat(estilo.paddingRight));
      });
      assert.ok(falta <= 0, 'a ' + ancho + ' px a «' + id + '» le faltan ' + Math.ceil(falta) + ' px');
    }
  }
});

prueba('en el celular el teléfono de ejemplo no se parte y ningún texto deja una palabra sola en el último renglón', { carrito: CARRITO }, async (t) => {
  const renglones = (localizador) => localizador.evaluate((e) => {
    const lineas = [];
    const recorrido = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
    while (recorrido.nextNode()) {
      const nodo = recorrido.currentNode;
      if (nodo.parentElement.closest('.visualmente-oculto')) continue;
      for (const palabra of nodo.data.matchAll(/[^ \n]+/g)) {
        const rango = document.createRange();
        rango.setStart(nodo, palabra.index);
        rango.setEnd(nodo, palabra.index + palabra[0].length);
        const cajas = Array.from(rango.getClientRects());
        cajas.forEach((c, i) => {
          const y = Math.round(c.top);
          if (!lineas.length || Math.abs(lineas[lineas.length - 1].y - y) > 6) lineas.push({ y: y, palabras: 0, partida: '' });
          lineas[lineas.length - 1].palabras += 1;
          if (i > 0) lineas[lineas.length - 1].partida = palabra[0];
        });
      }
    }
    return lineas;
  });
  const anchos = [360, 375, 390, 412, 430];
  const revisar = async (selector) => {
    for (const ancho of anchos) {
      await tamano(t, ancho);
      for (const elemento of await t.pagina.locator(selector).filter({ visible: true }).all()) {
        const lineas = await renglones(elemento);
        const donde = ' a ' + ancho + ' px en «' + (await texto(elemento)) + '»';
        assert.deepEqual(lineas.map((l) => l.partida).filter(Boolean), [], 'palabra partida' + donde);
        assert.ok(lineas.length === 1 || lineas[lineas.length - 1].palabras > 1, 'una palabra sola al final' + donde);
      }
    }
  };
  await t.abrir();
  await visible(t.el('vista-catalogo'));
  await revisar('.presentacion__texto, .pasos__texto');
  await t.ir('#/pagar');
  await visible(t.el('vista-pagar'));
  await revisar('.campo__ayuda, .opcion-pago__detalle');
  await t.confirmar();
  await visible(t.el('resumen-errores'));
  await revisar('#error-telefono, #resumen-errores li:has([href="#telefono"], [data-campo="telefono"])');
});

prueba('una categoría sin productos lo dice sin prometer novedades', { catalogo: PRODUCTOS.filter((p) => p.categoria !== 'oficina') }, async (t) => {
  await t.abrir('#/categoria/oficina');
  await contiene(t.el('sin-resultados'), 'Todavía no hay productos en esta categoría');
  assert.doesNotMatch(await texto(t.el('sin-resultados')), /sección|novedades|pronto/i);
  await visible(t.el('ver-todos'));
});

prueba('una tienda todavía sin productos lo dice y no ofrece ver los demás', { catalogo: [] }, async (t) => {
  await t.abrir();
  await contiene(t.el('sin-resultados'), /^Todavía no hay productos$/);
  await oculto(t.el('ver-todos'));
});

// ------------------------------------------------------------------------------ Pago y confirmación
[[LAPTOP, 8], [{ width: 1024, height: 768 }, 6], [{ width: 1366, height: 650 }, 12]].forEach(([pantalla, n]) => {
  prueba('en computadora (' + pantalla.width + ' × ' + pantalla.height + ') con ' + n + ' productos el total se ve al llenar la dirección y al confirmar', {
    catalogo: 'real', carrito: variosProductos(n), pantalla: pantalla
  }, async (t) => {
    await t.abrir('#/pagar');
    const total = t.el('resumen-total');
    await textoEs(total, '$' + (REAL.productos.filter((p) => p.disponible).slice(0, n).reduce((s, p) => s + p.precio, 0) / 100).toFixed(2)); // precios en centavos
    for (const id of ['referencia', 'indicaciones', 'confirmar-pedido']) {
      await t.campo(id).evaluate((e) => e.scrollIntoView({ block: 'end' }));
      await hasta(async () => assert.ok(await aLaVista(total), 'el total no se ve al llegar a «' + id + '»'));
    }
    // El resto del resumen se alcanza deslizando dentro de él
    const editar = t.el('resumen-pedido').getByRole('link', { name: 'Editar carrito' });
    await editar.scrollIntoViewIfNeeded();
    assert.ok(await aLaVista(editar), '«Editar carrito» queda al alcance');
    assert.ok(await aLaVista(total));
  });
});

prueba('una sombra sobre el total dice que el resumen tiene más productos, solo si no caben todos', {
  catalogo: 'real', carrito: variosProductos(4), pantalla: LAPTOP
}, async (t) => {
  const sombraEs = (hay, mensaje) => hasta(async () => assert.equal(
    await t.el('resumen-pedido').locator('.totales').evaluate((e) => getComputedStyle(e).boxShadow !== 'none'), hay, mensaje));
  await t.abrir('#/pagar');
  await visible(t.el('resumen-total'));
  await sombraEs(false, 'caben los cuatro');
  await tamano(t, 1366, 560);
  await sombraEs(true, 'en una pantalla baja no caben');
});

prueba('la confirmación de un pedido grande no deja un hueco antes de «Datos de entrega»', {
  config: TIENDA_LISTA, catalogo: 'real', carrito: variosProductos(12), pantalla: ESCRITORIO, respuestas: EXITO
}, async (t) => {
  await t.pedir();
  await t.muestraGracias();
  // De la tarjeta de «¡Gracias!», que termina en su cenefa, a la de los datos
  const tarjeta = t.pagina.locator('.gracias__mensaje');
  const hueco = async () => (await caja(t.pagina.getByRole('heading', { name: 'Datos de entrega' }))).arriba - (await caja(tarjeta)).abajo;
  const conDoce = await hueco();
  // El mismo recibo con 7 y con 2 productos
  for (const n of [7, 2]) {
    await t.pagina.locator('#gracias-lineas > li').evaluateAll((lineas, quedan) => lineas.slice(quedan).forEach((l) => l.remove()), n);
    cerca(await hueco(), conDoce, 1, 'el hueco no depende de cuántos productos lleva');
  }
  assert.ok(conDoce < 80, 'el hueco mide ' + conDoce + ' px');
});

// ------------------------------------------------------------------------------ Alineación
prueba('«Quitar» termina donde termina el precio, sin salirse del panel', { config: TIENDA_LISTA, carrito: CARRITO }, async (t) => {
  await t.abrir('#/carrito');
  await visible(t.panel);
  for (const ancho of [320, 390, 768, 1280]) {
    await tamano(t, ancho);
    for (const linea of await t.lineas.all()) {
      await hasta(async () => cerca((await cajaTexto(t.el('linea-quitar', linea))).derecha, (await cajaTexto(t.el('linea-subtotal', linea))).derecha, 1.5, 'a ' + ancho + ' px, «Quitar» y el precio'));
    }
    assert.equal(await t.panel.evaluate((p) => p.scrollWidth - p.clientWidth), 0, 'a ' + ancho + ' px el panel no se desliza de lado');
  }
});

prueba('en la pantalla más angosta (un teléfono con la letra muy grande) «Quitar» se ve completo', { config: TIENDA_LISTA, carrito: CARRITO }, async (t) => {
  await t.abrir('#/carrito');
  await visible(t.panel);
  for (const ancho of [240, 260, 280, 300]) {
    await tamano(t, ancho, 600);
    for (const linea of await t.lineas.all()) {
      const { derecha } = await cajaTexto(t.el('linea-quitar', linea));
      assert.ok(derecha <= ancho, 'a ' + ancho + ' px, «Quitar» termina en ' + Math.round(derecha));
    }
    assert.equal(await t.panel.evaluate((p) => p.scrollWidth - p.clientWidth), 0, 'a ' + ancho + ' px el panel no se desliza de lado');
  }
});

prueba('el recuadro del carrito vacío empieza donde empieza el título', async (t) => {
  await t.abrir('#/carrito');
  await visible(t.panel);
  for (const ancho of [390, 768, 1280]) {
    await tamano(t, ancho);
    await hasta(async () => cerca((await caja(t.pagina.locator('#carrito-vacio'))).izquierda, (await cajaTexto(t.pagina.locator('#carrito-titulo'))).izquierda, 1.5, 'a ' + ancho + ' px, recuadro y título'));
  }
});

prueba('en el pie, el primer contacto queda a la altura de «Envío gratis a los 14 departamentos»', { config: TIENDA_LISTA }, async (t) => {
  await t.abrir();
  const pie = t.pagina.locator('.pie');
  for (const ancho of [768, 1024, 1440]) {
    await tamano(t, ancho);
    const envio = await pie.getByRole('listitem').filter({ hasText: 'Envío gratis' }).evaluate((li) => {
      const rango = document.createRange();
      rango.selectNodeContents(li.lastChild);
      return rango.getClientRects()[0].top;
    });
    cerca((await cajaTexto(pie.getByRole('link', { name: 'WhatsApp' }))).arriba, envio, 2, 'a ' + ancho + ' px');
  }
});

prueba('los tres pasos de «Cómo comprar» empiezan a la misma altura en tabletas y computadoras', async (t) => {
  await t.abrir();
  for (const ancho of [792, 820, 996, 1024, 1147, 1440]) {
    await tamano(t, ancho);
    const alturas = await t.pagina.locator('.pasos__texto').evaluateAll((p) => p.map((e) => Math.round(e.getBoundingClientRect().top)));
    assert.equal(alturas.length, 3);
    assert.equal(new Set(alturas).size, 1, 'a ' + ancho + ' px empiezan en ' + alturas);
  }
});

prueba('la ventana del producto se abre centrada y cabe en la pantalla, con el botón y la ✕ a la vista', { catalogo: 'real', pantalla: ESCRITORIO }, async (t) => {
  // Con el producto que tiene más texto y con el que tiene menos
  const largo = (p) => p.descripcion.length + p.detalles.join('').length + p.opciones.length * 200;
  const porLargo = REAL.productos.filter((p) => p.disponible).sort((a, b) => largo(a) - largo(b));
  for (const p of [porLargo[0], porLargo[porLargo.length - 1]]) {
    for (const [ancho, alto] of [[1024, 600], [1440, 900], [820, 1180]]) {
      await tamano(t, ancho, alto);
      await t.abrir('#/');
      await t.pagina.evaluate(() => document.fonts.ready);
      await t.ir('#/producto/' + p.id);
      await visible(t.ventana);
      await t.ventana.evaluate((e) => e.getAnimations().forEach((a) => a.finish()));
      const v = await caja(t.ventana);
      const donde = p.id + ' a ' + ancho + ' × ' + alto;
      cerca(v.izquierda, ancho - v.derecha, 1, donde + ', márgenes a los lados');
      cerca(v.arriba, alto - v.abajo, 2, donde + ', márgenes de arriba y de abajo');
      assert.ok(v.arriba >= 20, donde + ': queda a ' + v.arriba + ' px del borde');
      assert.ok(await aLaVista(t.enVentana('producto-agregar')), donde + ': se ve el botón');
      assert.ok(await aLaVista(t.enVentana('producto-cerrar')), donde + ': se ve ✕');
    }
  }
});

prueba('en una tableta de pie la foto del producto va arriba y el texto debajo; acostada, uno al lado del otro', { catalogo: 'real' }, async (t) => {
  await t.abrir('#/producto/' + REAL.productos.find((p) => p.disponible && p.detalles.length > 2).id);
  await visible(t.ventana);
  for (const [ancho, alto, apilada] of [[768, 1024, true], [820, 1180, true], [1024, 768, false], [1180, 820, false]]) {
    await tamano(t, ancho, alto);
    const pantalla = ancho + ' × ' + alto;
    await hasta(async () => {
      const foto = await caja(t.ventana.locator('.ventana-producto__imagen'));
      const contenido = await caja(t.ventana.locator('.ventana-producto__contenido'));
      const hoja = await caja(t.ventana);
      assert.ok(apilada ? foto.abajo <= contenido.arriba + 1 : foto.derecha <= contenido.izquierda + 1, 'la foto y el texto no se enciman a ' + pantalla);
      cerca(hoja.izquierda, ancho - hoja.derecha, 2, 'centrada a ' + pantalla);
      assert.ok(await aLaVista(t.enVentana('producto-agregar')), 'se ve el botón a ' + pantalla);
    });
  }
});

prueba('al entrar por el enlace de un producto la ventana queda centrada aunque las letras lleguen después', { catalogo: 'real', pantalla: ESCRITORIO }, async (t) => {
  await t.contexto.route(/\.woff2/, async (r) => { await esperar(400); await r.fallback(); });
  const p = REAL.productos.filter((x) => x.disponible).reduce((a, x) => (x.opciones.length > a.opciones.length ? x : a));
  await t.abrir('#/producto/' + p.id);
  await visible(t.ventana);
  await t.pagina.evaluate(() => document.fonts.ready);
  await hasta(async () => {
    const v = await caja(t.ventana);
    cerca(v.arriba, ESCRITORIO.viewport.height - v.abajo, 2, 'márgenes de arriba y de abajo');
  });
});

// Con menos movimiento ninguna transición debe retrasar la medida
prueba('al pasar de un producto a otro sin cerrar la ventana sigue centrada, y no cambia de tamaño cuando llega una foto vertical', {
  catalogo: [
    { id: 'foto', nombre: 'Cuadro alto', categoria: 'hogar', precio: 5, imagen: 'imagenes/productos/foto.jpg' },
    { id: 'completo', nombre: 'Camiseta con todos sus datos', categoria: 'ropa-accesorios', precio: 9.99, imagen: SVG,
      descripcion: 'Suave y fresca para todos los días. '.repeat(4), detalles: ['100 % algodón', 'Cuello redondo', 'Se lava en frío'],
      opciones: [{ nombre: 'Talla', valores: ['S', 'M', 'L', 'XL'] }, { nombre: 'Color', valores: ['Blanco', 'Negro', 'Gris'] }] }
  ],
  pantalla: ESCRITORIO, contexto: { reducedMotion: 'reduce' }
}, async (t) => {
  let llegar;
  const espera = new Promise((r) => { llegar = r; });
  await t.contexto.route(/foto\.jpg/, async (r) => {
    await espera;
    await r.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="1200"><rect width="800" height="1200"/></svg>' });
  });
  const centrada = async (donde) => {
    const v = await caja(t.ventana);
    cerca(v.arriba, ESCRITORIO.viewport.height - v.abajo, 2, donde);
    return v;
  };
  await t.abrir('#/producto/foto');
  await visible(t.ventana);
  await t.pagina.evaluate(() => document.fonts.ready);
  const antes = await centrada('sin la foto');
  llegar();
  await hasta(async () => assert.equal(await t.ventana.locator('img').evaluate((i) => i.naturalHeight), 1200));
  assert.deepEqual(await centrada('con la foto'), antes);
  await t.ir('#/producto/completo');
  await textoEs(t.enVentana('producto-nombre'), 'Camiseta con todos sus datos');
  assert.ok((await centrada('completo')).alto > antes.alto + 40, 'la segunda ventana es más alta');
});

// ------------------------------------------------------------------------------ Sin desplazamiento lateral
const ENORME = 'Superlámpara'.repeat(8);
prueba('ninguna vista se desliza de lado, de 320 a 1440 px', {
  config: Object.assign({ nombreTienda: 'Variedades y Novedades Doña Tita' }, TIENDA_LISTA), respuestas: EXITO,
  catalogo: PRODUCTOS.concat({ id: 'enorme', nombre: ENORME, categoria: 'hogar', precio: 9999.99, precioAnterior: 12000, etiqueta: 'Más vendido de la semana',
    descripcion: ENORME, detalles: [ENORME], imagen: SVG, opciones: [{ nombre: 'Color', valores: [ENORME, 'Rojo'] }] }),
  carrito: CARRITO.concat({ id: 'enorme', opciones: { Color: ENORME }, cantidad: 20 })
}, async (t) => {
  const todosLosAnchos = async (vista) => {
    for (const ancho of [320, 360, 390, 768, 1024, 1440]) {
      await tamano(t, ancho);
      const sobra = await t.pagina.evaluate(() => [document.documentElement].concat(Array.from(document.querySelectorAll('dialog[open]')))
        .map((e) => e.scrollWidth - e.clientWidth));
      assert.deepEqual(sobra.filter((s) => s > 0), [], vista + ' a ' + ancho + ' px');
    }
  };
  await t.abrir('?revisar');
  await visible(t.el('revision'));
  await todosLosAnchos('catálogo con la revisión del dueño');
  await t.buscar('no hay nada así');
  await visible(t.el('sin-resultados'));
  await todosLosAnchos('búsqueda sin resultados');
  for (const ruta of ['#/producto/enorme', '#/carrito', '#/pagar']) {
    await t.abrir(ruta);
    await visible(ruta === '#/pagar' ? t.el('vista-pagar') : t.pagina.locator('dialog[open]'));
    await todosLosAnchos(ruta);
  }
  await t.confirmar();
  await visible(t.el('resumen-errores'));
  await todosLosAnchos('pago con errores');
  await t.llenarFormulario({ direccion: ENORME, referencia: ENORME });
  await t.confirmar();
  await t.muestraGracias();
  await todosLosAnchos('confirmación');
});

prueba('los avisos de tienda dañada y de pedido no enviado tampoco se deslizan de lado', {
  config: { pedidos: Object.assign({}, FORMSUBMIT, { correo: 'pedidos-de-la-tienda-variedades-y-novedades@gmail' }), contacto: TIENDA_LISTA.contacto }, carrito: CARRITO, pantalla: { width: 320, height: 568 }
}, async (t) => {
  const sobra = () => t.pagina.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  await t.pedir();
  await visible(t.el('error-envio'));
  await visible(t.el('franja-error'));
  assert.equal(await sobra(), 0, 'pedido no enviado');
  await t.contexto.route((url) => url.pathname.endsWith('/productos.js'), (r) => r.fulfill({ contentType: 'text/javascript', body: '' }));
  await t.abrir('?a=1');
  await visible(t.el('catalogo-error'));
  assert.equal(await sobra(), 0, 'tienda dañada');
});

prueba('en un celular angosto el texto de un aviso largo no queda en una columna, y su enlace va debajo', { carrito: CARRITO }, async (t) => {
  await t.contexto.addInitScript(() => localStorage.setItem('kbal.pedidoEnDuda.v1', JSON.stringify({ numeros: ['KB-261226-ABCD'], hora: Date.now() - 60000 })));
  await tamano(t, 320, 568);
  await t.abrir();
  const aviso = t.aviso('No sabemos si tu último pedido llegó a la tienda');
  await visible(aviso);
  const texto = await caja(aviso.locator('.aviso__texto'));
  const enlace = await caja(aviso.getByText('Revisar pedido'));
  assert.ok(texto.ancho >= 200, 'el texto mide ' + texto.ancho + ' px');
  assert.ok(enlace.arriba >= texto.abajo - 1, 'el enlace queda debajo');
});

prueba('los enlaces de los avisos se pueden tocar con el dedo sin tocar el de al lado', {
  config: { pedidos: WEB3FORMS, contacto: { instagram: '@kbal', facebook: 'kbal', tiktok: '@kbal' } },
  carrito: CARRITO, respuestas: ERROR_500
}, async (t) => {
  /** Altura en la que un toque en el centro del enlace cae en ese enlace. */
  const seTocan = async (enlaces, cuantos, donde) => {
    const altos = await enlaces.evaluateAll((lista) => lista.map((e) => {
      e.scrollIntoView({ block: 'center', behavior: 'instant' });
      const c = e.getClientRects()[0];
      const x = c.left + c.width / 2;
      const es = (y) => { const tocado = document.elementFromPoint(x, y); return Boolean(tocado) && e.contains(tocado); };
      let arriba = c.top + c.height / 2;
      let abajo = arriba;
      while (es(arriba - 1)) arriba -= 1;
      while (es(abajo + 1)) abajo += 1;
      return Math.round(abajo - arriba);
    }));
    assert.equal(altos.length, cuantos, donde);
    altos.forEach((alto) => assert.ok(alto >= 28, donde + ': se tocan ' + altos + ' px de alto'));
  };
  await t.abrir('#/pagar');
  await t.confirmar();
  await seTocan(t.el('resumen-errores').locator('a'), 8, 'lista de errores');
  await t.llenarFormulario();
  await t.confirmar();
  await visible(t.el('error-envio'));
  await seTocan(t.el('error-envio-redes').locator('a'), 3, 'redes');
  await t.contexto.route((url) => url.pathname.endsWith('/productos.js'), (r) => r.fulfill({ contentType: 'text/javascript', body: '' }));
  await t.abrir('?a=1');
  await visible(t.el('catalogo-error'));
  await seTocan(t.el('catalogo-error').locator('a'), 1, 'tienda dañada');
});

// ------------------------------------------------------------------------------ Foco y contraste alto
prueba('en un campo con error se nota dónde está el foco: el borde contrasta con el fondo', { carrito: CARRITO, pantalla: ESCRITORIO }, async (t) => {
  await t.abrir('#/pagar');
  await t.confirmar();
  await visible(t.el('resumen-errores'));
  for (const id of ['nombre', 'departamento', 'direccion']) {
    await t.campo(id).focus();
    const contraste = await t.campo(id).evaluate((campo) => {
      campo.getAnimations().forEach((a) => a.finish());
      const luz = (color) => {
        const [r, v, a] = color.match(/[\d.]+/g).slice(0, 3).map((n) => n / 255).map((n) => (n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4));
        return 0.2126 * r + 0.7152 * v + 0.0722 * a;
      };
      // El anillo de fuera («rgb(…) 0px 0px 0px 4px») contra el fondo que rodea al campo
      const fuera = getComputedStyle(campo).boxShadow.split(/, (?=rgb)/).sort((a, b) => parseFloat(b.split(' ').pop()) - parseFloat(a.split(' ').pop()))[0];
      if (!(parseFloat(fuera.split(' ').pop()) >= 2)) return 0;
      let fondo = campo.parentElement;
      while (/, 0\)$/.test(getComputedStyle(fondo).backgroundColor) && fondo.parentElement) fondo = fondo.parentElement;
      const luces = [luz(fuera), luz(getComputedStyle(fondo).backgroundColor)].sort((a, b) => b - a);
      return (luces[0] + 0.05) / (luces[1] + 0.05);
    });
    assert.ok(contraste >= 3, '«' + id + '»: contraste ' + contraste.toFixed(2));
  }
});

prueba('con zoom al 200 %, al regresar con Mayús+Tab por el carrito la cabecera no tapa el control donde vas', {
  carrito: CARRITO.concat({ id: 'crema', opciones: {}, cantidad: 2 }, { id: 'lampara', opciones: {}, cantidad: 3 })
}, async (t) => {
  for (const [ancho, alto] of [[640, 400], [320, 256]]) {
    await tamano(t, ancho, alto);
    await t.abrir('#/');
    await t.abrirCarrito();
    await t.tabHasta(t.enPanel('carrito-finalizar'), 30);
    let revisados = 0;
    while (await t.pagina.keyboard.press('Shift+Tab').then(() => t.pagina.evaluate(() => Boolean(document.activeElement.closest('[data-prueba="carrito-linea"]'))))) {
      const activo = t.pagina.locator(':focus');
      assert.ok(await aLaVista(activo), 'a ' + ancho + ' × ' + alto + ' no se ve «' + (await activo.getAttribute('aria-label') || await texto(activo)) + '»');
      revisados += 1;
    }
    assert.ok(revisados >= 12, 'pasó por ' + revisados + ' controles');
  }
});

['light', 'dark'].forEach((tema) => {
  prueba('con el contraste alto de Windows (' + tema + ') se distinguen el campo activo, la forma de pago elegida y la categoría activa', {
    carrito: CARRITO, pantalla: ESCRITORIO
  }, async (t) => {
    await t.pagina.emulateMedia({ forcedColors: 'active', colorScheme: tema });
    const contorno = (l) => l.evaluate((e) => { const s = getComputedStyle(e); return s.outlineStyle === 'none' ? 0 : parseFloat(s.outlineWidth); });
    await t.abrir('#/categoria/hogar');
    await t.categoriaActiva('hogar');
    assert.ok(await contorno(t.el('categoria-hogar')) >= 2, 'la categoría activa lleva contorno');
    assert.equal(await contorno(t.el('categoria-oficina')), 0, 'las demás no');
    assert.ok(await t.control('buscador').evaluate((e) => getComputedStyle(e).borderTopStyle === 'solid' && parseFloat(getComputedStyle(e).borderTopWidth) >= 1), 'el buscador tiene borde');
    await t.abrirProducto('lampara');
    assert.ok(await t.ventana.evaluate((e) => parseFloat(getComputedStyle(e).borderLeftWidth) >= 1), 'la ventana tiene borde');
    await t.abrir('#/pagar');
    for (const id of ['nombre', 'departamento']) {
      assert.equal(await contorno(t.campo(id)), 0);
      await t.campo(id).focus();
      assert.ok(await contorno(t.campo(id)) >= 2, 'el campo activo «' + id + '» lleva contorno');
    }
    const [punto, fondo] = await t.pagina.locator('.opcion-pago__marca').evaluate((m) => [getComputedStyle(m, '::after').backgroundColor, getComputedStyle(m).backgroundColor]);
    assert.notEqual(punto, fondo, 'el punto de «Pago contra entrega» se ve');
  });
});
