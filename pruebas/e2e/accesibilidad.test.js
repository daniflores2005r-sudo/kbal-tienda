'use strict';
/* Teclado, lectores de pantalla, contraste, tamaño de los botones, movimiento reducido y ajuste a cada pantalla. */
const {
  assert, prueba, hasta, visible, oculto, textoEs, contiene, enfocado,
  PRODUCTOS, CARRITO, CLIENTE, CAMPOS, WEB3FORMS, EXITO, ERROR_500, MOVIL, ESCRITORIO, QUIETO, centro, producto
} = require('./ayudantes.js');

prueba('se puede comprar usando solo el teclado', { config: { pedidos: WEB3FORMS }, respuestas: EXITO, pantalla: ESCRITORIO }, async (t) => {
  const teclado = t.pagina.keyboard;
  await t.abrir();
  await t.tabHasta(t.enFicha('mouse', 'agregar'));
  await teclado.press('Enter');
  await t.contadorEs(1);
  await t.tabHasta(t.enFicha('camiseta', 'enlace-producto').first());
  await teclado.press('Enter');
  await visible(t.ventana);
  await t.tabHasta(t.opcion('Talla', 'S'));
  await teclado.press('Space');
  await hasta(async () => assert.ok(await t.estaElegida('Talla', 'S')));
  await teclado.press('ArrowRight');
  await hasta(async () => assert.ok(await t.estaElegida('Talla', 'M'), 'las flechas cambian de talla'));
  await t.tabHasta(t.opcion('Color', 'Blanco'));
  await teclado.press('Space');
  await t.tabHasta(t.enVentana('producto-agregar'));
  await teclado.press('Enter');
  await oculto(t.ventana);
  await t.contadorEs(2);
  await t.tabHasta(t.el('boton-carrito'));
  await teclado.press('Enter');
  await visible(t.panel);
  await t.tabHasta(t.enPanel('carrito-finalizar'));
  await teclado.press('Enter');
  await visible(t.el('vista-pagar'));
  let recorrido = [];
  for (const id of CAMPOS) {
    recorrido = recorrido.concat(await t.tabHasta(t.campo(id), 25));
    if (id === 'departamento' || id === 'ciudad') {
      await teclado.press('ArrowDown');
      await hasta(async () => assert.notEqual(await t.campo(id).inputValue(), '', id));
    } else {
      await teclado.type(CLIENTE[id]);
    }
  }
  assert.deepEqual(recorrido.filter((id) => CAMPOS.includes(id)), CAMPOS, 'orden de los campos con Tab');
  await t.tabHasta(t.el('confirmar-pedido'), 10);
  await teclado.press('Enter');
  await t.muestraGracias();
  await enfocado(t.el('vista-gracias').locator('h1'));
  const cuerpo = (await t.servicio.llegaron(1)).cuerpo;
  assert.match(cuerpo.Productos, /1 × Mouse ergonómico[\s\S]*Talla: M · Color: Blanco/);
  assert.equal(cuerpo['Dirección'], CLIENTE.direccion);
});

prueba('«Saltar al contenido» es lo primero con Tab y no saca del formulario de pago', { carrito: CARRITO, pantalla: ESCRITORIO }, async (t) => {
  await t.abrir();
  await t.pagina.keyboard.press('Tab');
  const enfocadoAhora = () => t.pagina.evaluate(() => document.activeElement.textContent.trim());
  assert.equal(await enfocadoAhora(), 'Saltar al contenido');
  await t.pagina.keyboard.press('Enter');
  await visible(t.el('vista-catalogo'));
  await hasta(async () => assert.ok(await t.pagina.evaluate(() => !!document.activeElement.closest('main') || document.activeElement === document.body), 'el foco o la lectura pasa al contenido'));
  await t.abrir('#/pagar');
  await t.pagina.reload();
  await visible(t.el('vista-pagar'));
  const salto = t.pagina.getByRole('link', { name: 'Saltar al contenido' });
  await salto.focus();
  await t.pagina.keyboard.press('Enter');
  await hasta(async () => assert.ok(!(await salto.evaluate((e) => e === document.activeElement))));
  assert.ok(await t.el('vista-pagar').isVisible(), 'sigue en el formulario');
});

/** Problemas de marcado que se pueden detectar en la vista actual. */
const revisarMarcado = () => {
  const problemas = [];
  const seVe = (e) => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden' && !e.closest('[aria-hidden="true"]');
  const titulos = Array.from(document.querySelectorAll('h1')).filter(seVe);
  if (titulos.length !== 1) problemas.push('hay ' + titulos.length + ' <h1> visibles');
  const ids = Array.from(document.querySelectorAll('[id]')).map((e) => e.id);
  ids.filter((id, i) => ids.indexOf(id) !== i).forEach((id) => problemas.push('id repetido: ' + id));
  document.querySelectorAll('a[href], button').forEach((e) => {
    if (!seVe(e)) return;
    const referencia = (e.getAttribute('aria-labelledby') || '').split(/\s+/).map((id) => document.getElementById(id)).filter(Boolean);
    const nombre = (e.getAttribute('aria-label') || '') + e.textContent + referencia.map((r) => r.textContent).join('') +
      Array.from(e.querySelectorAll('img')).map((i) => i.alt).join('');
    if (!nombre.trim()) problemas.push('sin nombre accesible: ' + e.outerHTML.slice(0, 120));
  });
  document.querySelectorAll('input, select, textarea').forEach((e) => {
    if (seVe(e) && e.type !== 'hidden' && !e.labels.length && !e.getAttribute('aria-label') && !e.getAttribute('aria-labelledby')) problemas.push('campo sin etiqueta: ' + (e.id || e.name || e.type));
  });
  document.querySelectorAll('img:not([alt])').forEach((e) => problemas.push('imagen sin alt: ' + e.getAttribute('src').slice(0, 60)));
  document.querySelectorAll('[aria-describedby], [aria-labelledby], [aria-controls]').forEach((e) => {
    ['aria-describedby', 'aria-labelledby'].forEach((a) => (e.getAttribute(a) || '').split(/\s+/).filter(Boolean).forEach((id) => {
      if (!document.getElementById(id)) problemas.push(a + ' apunta a un id que no existe: ' + id);
    }));
  });
  let anterior = 0;
  Array.from(document.querySelectorAll('h1, h2, h3, h4, h5, h6')).filter(seVe).forEach((h) => {
    if (h.closest('dialog, footer, header')) return;
    const nivel = Number(h.tagName[1]);
    if (anterior && nivel > anterior + 1) problemas.push('salto de encabezado h' + anterior + ' → h' + nivel + ': ' + h.textContent.trim().slice(0, 40));
    anterior = nivel;
  });
  return problemas;
};

/** Textos con contraste menor que AA (4.5:1, o 3:1 si son grandes) sobre fondos lisos, en toda la vista o dentro de «raiz». */
const revisarContraste = (raiz) => {
  const lienzo = document.createElement('canvas');
  lienzo.width = lienzo.height = 1;
  const pincel = lienzo.getContext('2d', { willReadFrequently: true });
  const rgba = (color) => {
    pincel.clearRect(0, 0, 1, 1);
    pincel.fillStyle = color;
    pincel.fillRect(0, 0, 1, 1);
    const d = pincel.getImageData(0, 0, 1, 1).data;
    return [d[0], d[1], d[2], d[3] / 255];
  };
  const mezclar = (a, b) => [0, 1, 2].map((i) => a[i] * a[3] + b[i] * (1 - a[3])).concat(1);
  const luz = (c) => [0.2126, 0.7152, 0.0722].reduce((s, k, i) => {
    const v = c[i] / 255;
    return s + k * (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
  }, 0);
  const malos = new Set();
  const recorrido = document.createTreeWalker(raiz || document.body, NodeFilter.SHOW_TEXT);
  const modal = document.querySelector('dialog[open]');
  while (recorrido.nextNode()) {
    const nodo = recorrido.currentNode;
    const e = nodo.parentElement;
    if (!nodo.data.trim() || e.closest('script, style, noscript, template, option, [aria-hidden="true"], :disabled')) continue;
    if (modal && !modal.contains(e)) continue;
    const estilo = getComputedStyle(e);
    const caja = e.getBoundingClientRect();
    if (caja.width <= 1 || caja.height <= 1 || estilo.visibility === 'hidden') continue;
    const capas = [];
    let dudoso = false;
    for (let p = e; p; p = p.parentElement) {
      const s = getComputedStyle(p);
      if (Number(s.opacity) < 1 || s.backgroundImage !== 'none') { dudoso = true; break; }
      const fondo = rgba(s.backgroundColor);
      if (fondo[3] > 0) capas.push(fondo);
      if (fondo[3] === 1) break;
    }
    if (dudoso) continue;
    const fondo = capas.reverse().reduce((abajo, capa) => mezclar(capa, abajo), [255, 255, 255, 1]);
    const letra = mezclar(rgba(estilo.color), fondo);
    const [l1, l2] = [luz(letra), luz(fondo)].sort((a, b) => b - a);
    const razon = (l1 + 0.05) / (l2 + 0.05);
    const px = parseFloat(estilo.fontSize);
    const grande = px >= 24 || (px >= 18.66 && Number(estilo.fontWeight) >= 700);
    if (razon < (grande ? 3 : 4.5) - 0.01) malos.add(razon.toFixed(2) + ' «' + nodo.data.trim().slice(0, 30) + '» ' + estilo.color);
  }
  return Array.from(malos);
};

/** Recorre todas las pantallas de la tienda y llama a revisar(nombre) en cada una. */
async function recorrerVistas(t, revisar) {
  await t.abrir();
  await visible(t.fichas.first());
  await revisar('catálogo');
  await t.buscar('zzzz');
  await visible(t.el('sin-resultados'));
  await revisar('sin resultados');
  await t.el('ver-todos').click();
  await t.abrirProducto('camiseta');
  await t.enVentana('producto-agregar').click();
  await hasta(async () => assert.ok(await t.enVentana('producto-error-opciones').filter({ visible: true }).count() >= 1));
  await revisar('producto');
  await t.pagina.keyboard.press('Escape');
  await oculto(t.ventana);
  await t.abrirCarrito();
  await revisar('carrito');
  await t.enPanel('carrito-finalizar').click();
  await visible(t.el('vista-pagar'));
  await revisar('pago');
  await t.confirmar();
  await visible(t.el('resumen-errores'));
  await revisar('pago con errores');
  await t.llenarFormulario({ direccion: 'Colonia' + 'Larguisima'.repeat(15), correo: 'un.correo.electronico.bastante.largo.de.escribir@subdominio.correo.com' });
  await t.confirmar();
  await visible(t.el('error-envio'));
  await revisar('fallo del envío');
  await t.el('reintentar').click();
  await t.muestraGracias();
  await revisar('confirmación');
}
const LARGO = { id: 'largo', nombre: 'Electroencefalografistametropolitanoinalámbricoultraresistente de bolsillo con un nombre realmente largo', categoria: 'hogar', precio: 1234567.89,
  precioAnterior: 2234567.89, etiqueta: 'Edición especial de temporada', descripcion: 'x'.repeat(120), destacado: true };
const CONTACTO = { whatsapp: '71234567', instagram: 'https://www.instagram.com/kbal', facebook: 'https://www.facebook.com/kbal', tiktok: 'https://www.tiktok.com/@kbal' };
const recorridoCon = (pantalla) => ({
  catalogo: PRODUCTOS.concat(LARGO), carrito: CARRITO.concat({ id: 'largo', opciones: {}, cantidad: 20 }), pantalla: pantalla,
  config: { pedidos: WEB3FORMS, contacto: CONTACTO },
  respuestas: [ERROR_500, EXITO]
});

[320, 390, 768, 1024, 1440].forEach((ancho) => {
  prueba('a ' + ancho + ' px ninguna vista se desborda a lo ancho', recorridoCon(
    Object.assign({}, ancho < 1024 ? MOVIL : ESCRITORIO, { viewport: { width: ancho, height: ancho < 768 ? 700 : 900 } })
  ), async (t) => {
    await recorrerVistas(t, (vista) => hasta(async () => {
      const desbordes = await t.pagina.evaluate((ancho) => {
        const malos = [];
        const raiz = document.documentElement;
        if (raiz.scrollWidth > raiz.clientWidth) malos.push('la página mide ' + raiz.scrollWidth + ' px');
        if (window.innerWidth > ancho) malos.push('el celular alejó la página a ' + window.innerWidth + ' px');
        document.querySelectorAll('dialog[open]').forEach((d) => {
          if (d.scrollWidth > d.clientWidth) malos.push('la ventana mide ' + d.scrollWidth + ' px en ' + d.clientWidth);
        });
        const seDesliza = (e) => {
          for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) {
            if (/auto|scroll/.test(getComputedStyle(p).overflowX) && p.scrollWidth > p.clientWidth) return true;
          }
          return false;
        };
        document.querySelectorAll('button, input, select, textarea, h1, h2, h3, a, p, li, [data-prueba]').forEach((e) => {
          const c = e.getBoundingClientRect();
          if (c.width <= 1 || c.height <= 1 || e.closest('[aria-hidden="true"]') || getComputedStyle(e).visibility === 'hidden') return;
          if (c.right <= 0 || c.bottom <= 0) return; // fuera de la pantalla a propósito («Saltar al contenido») o ya desplazado
          if ((c.right > ancho + 1 || c.left < -1) && !seDesliza(e)) {
            malos.push((e.getAttribute('data-prueba') || e.id || e.tagName + '.' + e.className) + ' va de ' + Math.round(c.left) + ' a ' + Math.round(c.right));
          }
        });
        return malos.slice(0, 6);
      }, ancho);
      assert.deepEqual(desbordes, [], 'desbordes en ' + vista);
    }));
  });
});

[['celular', MOVIL], ['escritorio', ESCRITORIO]].forEach(([nombre, pantalla]) => {
  prueba('todas las vistas tienen marcado accesible y contraste suficiente en ' + nombre, recorridoCon(pantalla), async (t) => {
    const problemas = [];
    await recorrerVistas(t, async (vista) => {
      // Espera a que terminen las animaciones de entrada para medir los colores finales.
      await hasta(async () => assert.equal(await t.pagina.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running' && isFinite(a.effect.getComputedTiming().endTime)).length), 0)).catch(() => {});
      (await t.pagina.evaluate(revisarMarcado)).forEach((p) => problemas.push(vista + ': ' + p));
      (await t.pagina.evaluate(revisarContraste)).forEach((p) => problemas.push(vista + ': contraste ' + p));
    });
    assert.deepEqual(problemas, []);
  });
});

prueba('con el ratón encima, lo que se puede pulsar se sigue leyendo, también lo que ya está elegido', {
  config: { contacto: CONTACTO }, carrito: CARRITO, pantalla: ESCRITORIO, contexto: QUIETO
}, async (t) => {
  const problemas = [];
  const revisar = async (lugar, zona) => {
    const pulsables = await zona.locator('a[href], button, label').filter({ visible: true }).all();
    assert.ok(pulsables.length, lugar + ': no hay nada que revisar');
    for (const e of pulsables) {
      await e.scrollIntoViewIfNeeded();
      await t.pagina.mouse.move(...await centro(e));
      (await e.evaluate(revisarContraste)).forEach((p) => problemas.push(lugar + ': ' + p));
    }
  };
  await t.abrir();
  await t.el('categoria-tecnologia').click();
  await t.categoriaActiva('tecnologia');
  await revisar('catálogo', t.el('vista-catalogo'));
  await revisar('pie', t.pagina.locator('footer'));
  await t.el('categoria-todos').click();
  await t.abrirProducto('camiseta');
  await t.elegir('Talla', 'M');
  await revisar('producto', t.ventana);
  await t.enVentana('producto-cerrar').click();
  await oculto(t.ventana);
  await t.abrirCarrito();
  await revisar('carrito', t.panel);
  assert.deepEqual(problemas, []);
});

prueba('en celular los botones principales se pueden tocar cómodamente (44 px)', { carrito: CARRITO }, async (t) => {
  /* Se toca a 21 px del centro en cada dirección: así también valen las zonas ampliadas con CSS. */
  const comodo = async (localizador, nombre) => {
    await localizador.scrollIntoViewIfNeeded();
    await hasta(async () => {
      const fallas = await localizador.evaluate((e) => {
        const c = e.getBoundingClientRect();
        const x = c.left + c.width / 2;
        const y = c.top + c.height / 2;
        return [[-21, 0], [21, 0], [0, -21], [0, 21]].filter(([dx, dy]) => {
          const tocado = document.elementFromPoint(x + dx, y + dy);
          return !(tocado && (e.contains(tocado) || tocado.contains(e) && tocado.matches('a, button, label') ||
            Array.from(e.labels || []).some((l) => l.contains(tocado))));
        }).map((d) => d.join(',') + ' de ' + Math.round(c.width) + '×' + Math.round(c.height));
      });
      assert.deepEqual(fallas, [], nombre);
    });
  };
  await t.abrir();
  await comodo(t.el('boton-carrito'), 'botón del carrito');
  await comodo(t.control('buscador'), 'buscador');
  await comodo(t.control('orden'), 'orden');
  await comodo(t.el('categoria-tecnologia'), 'categoría');
  await comodo(t.enFicha('mouse', 'agregar'), 'Agregar');
  await t.abrirProducto('camiseta');
  for (const n of ['producto-cerrar', 'opcion-Talla-M', 'cantidad-mas', 'cantidad-menos', 'producto-agregar']) await comodo(t.enVentana(n), n);
  await t.enVentana('producto-cerrar').click();
  await oculto(t.ventana);
  await t.abrirCarrito();
  for (const n of ['carrito-cerrar', 'linea-mas', 'linea-menos', 'linea-quitar', 'carrito-finalizar', 'carrito-seguir']) await comodo(t.enPanel(n).first(), n);
  await t.enPanel('carrito-finalizar').click();
  await visible(t.el('vista-pagar'));
  for (const id of CAMPOS) await comodo(t.campo(id), id);
  await comodo(t.el('confirmar-pedido'), 'confirmar');
});

prueba('el foco del teclado siempre se ve', { pantalla: ESCRITORIO }, async (t) => {
  await t.abrir();
  await visible(t.fichas.first());
  for (let i = 0; i < 30; i++) {
    await t.pagina.keyboard.press('Tab');
    const estado = await t.pagina.evaluate(() => {
      const a = document.activeElement;
      if (a === document.body) return null;
      const candidatos = [a, a.parentElement, a.nextElementSibling, a.firstElementChild].filter(Boolean);
      const marcado = candidatos.some((e) => {
        const s = getComputedStyle(e);
        return (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 1) || /(\d*\.?\d+)px\s+\1?px|inset|0px 0px 0px [1-9]/.test(s.boxShadow);
      });
      return marcado ? null : a.outerHTML.slice(0, 120);
    });
    assert.equal(estado, null, 'elemento sin foco visible');
  }
});

prueba('con «reducir movimiento» no hay animaciones ni desplazamientos suaves', { contexto: { reducedMotion: 'reduce' } }, async (t) => {
  await t.abrir();
  await visible(t.fichas.first());
  const animaciones = (accion, dato) => t.pagina.evaluate(async ([hook, a]) => {
    if (a === 'clic') document.querySelector(hook).click();
    const vistas = [];
    for (let i = 0; i < 4; i++) {
      await new Promise((r) => requestAnimationFrame(r));
      document.getAnimations().forEach((x) => {
        const d = x.effect.getComputedTiming();
        if (d.duration > 20) vistas.push((x.animationName || x.transitionProperty) + ' ' + d.duration + ' ms');
      });
    }
    return Array.from(new Set(vistas));
  }, [accion, dato]);
  assert.deepEqual(await animaciones('[data-prueba="ficha-mouse"] [data-prueba="agregar"]', 'clic'), [], 'al agregar');
  await t.contadorEs(1);
  assert.deepEqual(await animaciones('[data-prueba="boton-carrito"]', 'clic'), [], 'al abrir el carrito');
  await visible(t.panel);
  assert.deepEqual(await animaciones('[data-prueba="carrito-cerrar"]', 'clic'), [], 'al cerrar el carrito');
  assert.equal(await t.pagina.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior), 'auto');
});

prueba('los cambios de cantidad de productos y del carrito se anuncian', async (t) => {
  await t.abrir();
  const anunciado = (localizador) => localizador.evaluate((e) => !!(e.closest('[aria-live="polite"], [role="status"]') || e.querySelector('[aria-live="polite"], [role="status"]')));
  assert.ok(await anunciado(t.el('contador-resultados')), 'contador de resultados');
  await t.agregar('mouse');
  await t.contadorEs(1);
  assert.match(await t.el('boton-carrito').getAttribute('aria-label'), /Carrito: 1 producto(?!s)/);
  await t.abrirProducto('crema');
  assert.ok(await t.enVentana('cantidad-valor').evaluate((e) => e.matches('output') || !!e.closest('[aria-live]')), 'cantidad');
  await contiene(t.enVentana('producto-nombre'), producto('crema').nombre);
  assert.ok(await t.ventana.evaluate((d) => !!(d.getAttribute('aria-label') || d.getAttribute('aria-labelledby'))), 'la ventana tiene nombre');
  assert.ok(await t.panel.evaluate((d) => !!(d.getAttribute('aria-label') || d.getAttribute('aria-labelledby'))), 'el panel tiene nombre');
});

// Lo mismo en el carrito que en la ventana del producto
const CANTIDADES = {
  'el carrito': { ruta: '#/carrito', menos: (t) => t.enPanel('linea-menos'), mas: (t) => t.enPanel('linea-mas'), valor: (t) => t.enPanel('linea-cantidad') },
  'la ventana del producto': { ruta: '#/producto/mouse', menos: (t) => t.enVentana('cantidad-menos'), mas: (t) => t.enVentana('cantidad-mas'), valor: (t) => t.enVentana('cantidad-valor') }
};
Object.keys(CANTIDADES).forEach((donde) => {
  const { ruta, menos, mas, valor } = CANTIDADES[donde];
  prueba('en ' + donde + ', insistir con Enter en «−» o en «+» se queda en el tope sin perder el foco ni cambiar de botón', {
    carrito: [{ id: 'mouse', opciones: {}, cantidad: 2 }], config: { maximoPorProducto: 4 }, pantalla: ESCRITORIO
  }, async (t) => {
    const insistir = async (boton, veces) => {
      await boton.focus();
      for (let i = 0; i < veces; i++) await t.pagina.keyboard.press('Enter');
      await enfocado(boton);
    };
    await t.abrir(ruta);
    await visible(valor(t));
    await insistir(menos(t), 5);
    await textoEs(valor(t), '1');
    assert.equal(await menos(t).getAttribute('aria-disabled'), 'true', 'el lector dice que «−» no está disponible');
    await insistir(mas(t), 7);
    await textoEs(valor(t), '4');
    assert.equal(await mas(t).getAttribute('aria-disabled'), 'true', 'el lector dice que «+» no está disponible');
    assert.equal(await menos(t).getAttribute('aria-disabled'), 'false');
    await contiene(t.pagina.locator('dialog[open] [role="status"]'), 'Solo se permiten 4 unidades por producto');
  });
});

/** Junta lo que se va escribiendo en una región que el lector de pantalla lee sola. */
const escuchar = (region) => region.evaluate((e) => {
  window.oido = [];
  new MutationObserver(() => window.oido.push(e.textContent.trim())).observe(e, { childList: true, characterData: true, subtree: true });
});
const oido = (t) => t.pagina.evaluate(() => window.oido);

prueba('al cambiar de categoría se anuncia cuál es, aunque tenga los mismos productos que la anterior', { pantalla: ESCRITORIO }, async (t) => {
  await t.abrir();
  await visible(t.fichas.first());
  const voz = t.pagina.locator('#voz');
  assert.ok(await voz.evaluate((e) => e.matches('[aria-live="polite"][role="status"]')));
  await escuchar(voz);
  // Hogar y Cuidado personal tienen un producto cada una: el contador no cambia
  for (const id of ['hogar', 'cuidado-personal', 'todos']) {
    await t.el('categoria-' + id).focus();
    await t.pagina.keyboard.press('Enter');
    await t.categoriaActiva(id);
  }
  await hasta(async () => assert.deepEqual(await oido(t), ['Decoración para el hogar', 'Cuidado personal', 'Productos']));
  await t.pagina.goBack();
  await hasta(async () => assert.equal((await oido(t)).pop(), 'Cuidado personal', 'también con «atrás»'));
});

prueba('en el carrito solo se anuncia la cantidad que cambió', { carrito: CARRITO.concat({ id: 'crema', opciones: {}, cantidad: 5 }) }, async (t) => {
  // Los <output> se leen solos al cambiar, salvo que lleven aria-live="off"
  const seAnuncian = () => t.enPanel('linea-cantidad').evaluateAll((lista) => lista
    .filter((e) => e.getAttribute('aria-live') !== 'off').map((e) => e.closest('[data-clave]').getAttribute('data-clave') + ': ' + e.textContent));
  await t.abrir('#/carrito');
  await visible(t.panel);
  assert.deepEqual(await seAnuncian(), [], 'al abrirlo no se recitan los números');
  await t.el('linea-mas', t.linea('mouse')).click();
  await hasta(async () => assert.deepEqual(await seAnuncian(), ['mouse: 2']));
  await t.el('linea-menos', t.linea('crema')).click();
  await hasta(async () => assert.deepEqual(await seAnuncian(), ['crema: 4']));
});

prueba('al agregar desde la ventana el contador cambia al instante y el aviso se anuncia cuando ya se cerró', {
  reloj: true, config: { maximoPorProducto: 2 }
}, async (t) => {
  await t.abrir('#/producto/mouse');
  await visible(t.ventana);
  await t.pagina.clock.pauseAt(Date.now() + 60000);
  await t.enVentana('producto-agregar').click();
  await oculto(t.ventana);
  await t.contadorEs(1);
  // Si llega en el mismo instante en que se cierra la ventana, en Firefox el lector no lo dice
  const region = t.pagina.locator('body > [role="status"]').filter({ has: t.el('aviso') });
  assert.equal(await t.el('aviso').count(), 0, 'el aviso espera a que termine de cerrarse');
  await t.pagina.clock.runFor(200);
  await visible(t.aviso('Agregado al carrito'));
  await contiene(region, 'Agregado al carrito');
  // Igual cuando no se pudo agregar todo
  await t.abrirProducto('mouse');
  await t.enVentana('cantidad-mas').click();
  await t.enVentana('producto-agregar').click();
  await oculto(t.ventana);
  await t.contadorEs(2);
  await t.pagina.clock.runFor(200);
  await contiene(region, 'Solo se permiten 2 unidades por producto');
});
