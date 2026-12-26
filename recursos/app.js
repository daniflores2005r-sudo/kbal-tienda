/*
 * Interfaz de la tienda Kbal.
 *
 * Une los datos (productos.js, configuracion.js) con la página (index.html). Las cuentas, la
 * validación y el armado del pedido están en nucleo.js; aquí solo se pinta y se responde al cliente.
 *
 * Secciones: configuración → almacenamiento → estado → utilidades de DOM → rutas → catálogo →
 * ventana de producto → carrito → pago → confirmación → avisos → arranque.
 *
 * Regla de seguridad: los textos de productos y clientes se ponen siempre con textContent.
 */
(function () {
  'use strict';

  const N = window.KbalNucleo;

  /* ==========================================================================
     Configuración: lo que escribió el dueño, con valores de respaldo dato por dato
     ========================================================================== */

  const config = leerConfiguracion(window.KBAL_CONFIG);

  function esObjeto(valor) {
    return valor !== null && typeof valor === 'object' && !Array.isArray(valor);
  }

  function leerConfiguracion(cruda) {
    const c = esObjeto(cruda) ? cruda : {};
    const pedidos = esObjeto(c.pedidos) ? c.pedidos : {};
    const contacto = esObjeto(c.contacto) ? c.contacto : {};
    const texto = function (valor, respaldo) {
      if (typeof valor !== 'string' && typeof valor !== 'number') return respaldo;
      return String(valor).trim() || respaldo;
    };
    const maximo = Math.floor(Number(c.maximoPorProducto));
    return {
      nombreTienda: texto(c.nombreTienda, 'Kbal'),
      lema: texto(c.lema, 'Todo lo que buscas, directo a tu puerta'),
      pedidos: {
        proveedor: texto(pedidos.proveedor, 'formsubmit'),
        correo: texto(pedidos.correo, ''),
        web3formsClave: texto(pedidos.web3formsClave, ''),
        urlPersonalizada: texto(pedidos.urlPersonalizada, '')
      },
      prefijoPedido: texto(c.prefijoPedido, 'KB'),
      maximoPorProducto: maximo >= 1 ? maximo : 20,
      contacto: {
        whatsapp: texto(contacto.whatsapp, ''),
        instagram: texto(contacto.instagram, ''),
        facebook: texto(contacto.facebook, ''),
        tiktok: texto(contacto.tiktok, '')
      }
    };
  }

  /* ==========================================================================
     Almacenamiento en el dispositivo (si el navegador no lo permite, la tienda sigue igual)
     ========================================================================== */

  const CLAVE_CARRITO = 'kbal.carrito.v1';
  const CLAVE_BORRADOR = 'kbal.datos.v1';
  const CLAVE_ULTIMO = 'kbal.ultimoPedido.v1';
  const CLAVE_PENDIENTE = 'kbal.pedidoPendiente.v1';
  const CLAVE_POSICION = 'kbal.posicion.v1';

  // tipo: 'localStorage' (dura entre visitas) o 'sessionStorage' (solo esta pestaña)
  function leerGuardado(tipo, clave) {
    try {
      return JSON.parse(window[tipo].getItem(clave));
    } catch (error) {
      return null;
    }
  }

  function guardar(tipo, clave, valor) {
    try {
      window[tipo].setItem(clave, JSON.stringify(valor));
      return true;
    } catch (error) {
      return false;
    }
  }

  function borrarGuardado(tipo, clave) {
    try {
      window[tipo].removeItem(clave);
    } catch (error) { /* sin almacenamiento no hay nada que borrar */ }
  }

  /* ==========================================================================
     Estado
     ========================================================================== */

  let productos = [];
  let categorias = [];
  let catalogoListo = false;

  let vista = '';                 // 'catalogo' | 'pagar' | 'gracias'
  let categoriaActiva = 'todos';
  let busqueda = '';
  let orden = 'destacados';

  let carrito = [];
  let carritoSinGuardar = false;  // el último cambio no se pudo guardar en el dispositivo

  let dialogoActivo = null;       // <dialog> que corresponde a la ruta actual
  let abridor = null;             // control que abrió la ventana (recupera el foco al cerrar)
  let seleccion = null;           // { producto, opciones, cantidad, intento } de la ventana del producto

  let intentoEnvio = false;       // ya se pulsó «Confirmar pedido»: los campos se revisan al salir de ellos
  let enviando = false;
  let pedidoPendiente = null;     // pedido armado que aún no se confirma; se reutiliza al reintentar
  let ultimoPedido = null;        // { pedido, demo } de la confirmación

  /* ==========================================================================
     Utilidades de DOM
     ========================================================================== */

  function $(id) {
    return document.getElementById(id);
  }

  function vaciar(elemento) {
    while (elemento.firstChild) elemento.removeChild(elemento.firstChild);
  }

  function clonar(idPlantilla) {
    return $(idPlantilla).content.firstElementChild.cloneNode(true);
  }

  function parte(elemento, nombre) {
    return elemento.querySelector('[data-parte="' + nombre + '"]');
  }

  function porPrueba(elemento, nombre) {
    return elemento.querySelector('[data-prueba="' + nombre + '"]');
  }

  // Escribe el texto y oculta el elemento si queda vacío
  function ponerTexto(elemento, texto) {
    elemento.textContent = texto;
    elemento.hidden = !texto;
  }

  function ponerIcono(svg, nombre) {
    svg.querySelector('use').setAttribute('href', '#i-' + nombre);
  }

  function plural(cantidad, singular, varios) {
    return cantidad + ' ' + (cantidad === 1 ? singular : varios);
  }

  function enfocar(elemento) {
    try {
      elemento.focus({ preventScroll: true });
    } catch (error) {
      elemento.focus();
    }
  }

  // Clic con Ctrl, Cmd, Mayús o rueda: el navegador abre otra pestaña y no hay que intervenir
  function esClicEspecial(evento) {
    return evento.ctrlKey || evento.metaKey || evento.shiftKey || evento.altKey || evento.button > 0;
  }

  // Dirección escrita por el dueño: solo se acepta si es un enlace https:// completo
  function enlaceSeguro(valor) {
    if (!/^https:\/\//i.test(valor)) return '';
    try {
      return new URL(valor).href;
    } catch (error) {
      return '';
    }
  }

  const ICONOS_CATEGORIA = ['tecnologia', 'hogar', 'ecologicos', 'cuidado-personal', 'ropa-accesorios',
    'oficina', 'deportes-gym'];

  // Una categoría nueva del dueño lleva el ícono genérico
  function iconoCategoria(id) {
    if (id === 'todos') return 'todos';
    return ICONOS_CATEGORIA.indexOf(id) !== -1 ? id : 'categoria';
  }

  function crearMarcador(producto) {
    const marcador = clonar('plantilla-marcador');
    ponerIcono(marcador, iconoCategoria(producto ? producto.categoria : ''));
    marcador.querySelector('.marcador__texto').textContent = producto ? producto.categoriaNombre : '';
    return marcador;
  }

  // Ilustraciones y recortes (.svg, .png) van contenidos; las fotos cubren todo el recuadro
  function esContenida(ruta) {
    return /\.(svg|png)$/i.test(ruta.split(/[?#]/)[0]) || /^data:image\/(svg\+xml|png)/i.test(ruta);
  }

  // Pone la imagen del producto dentro de `caja`, o el recuadro neutro si no hay o no carga
  function pintarImagen(caja, clase, producto, opciones) {
    const anterior = caja.querySelector('img, .marcador');
    if (anterior) caja.removeChild(anterior);
    const ruta = producto ? producto.imagen : '';
    caja.classList.toggle(clase + '--foto', Boolean(ruta) && !esContenida(ruta));
    if (!ruta) {
      caja.insertBefore(crearMarcador(producto), caja.firstChild);
      return;
    }
    const imagen = document.createElement('img');
    imagen.alt = opciones.alt || '';
    imagen.width = opciones.lado;
    imagen.height = opciones.lado;
    imagen.decoding = 'async';
    if (opciones.diferida) imagen.loading = 'lazy';
    imagen.addEventListener('error', function () {
      if (imagen.parentNode !== caja) return;
      caja.classList.remove(clase + '--foto');
      caja.replaceChild(crearMarcador(producto), imagen);
    });
    caja.insertBefore(imagen, caja.firstChild);
    imagen.src = ruta;
  }

  function buscarProducto(id) {
    return productos.find(function (p) { return p.id === id; }) || null;
  }

  /* ==========================================================================
     Rutas (#/…): el botón «atrás» funciona y los enlaces se pueden compartir
     ========================================================================== */

  // Cada entrada del historial lleva su número en history.state.kbal. Así se sabe si se llegó
  // navegando dentro de la tienda (se puede volver con history.back()) o directo por un enlace,
  // incluso después de recargar la página.
  let indice = 0;
  let vistaPrevia = '';           // vista desde la que se llegó a la entrada actual
  let irArriba = false;           // el logotipo pide volver al inicio de la página
  const posiciones = {};          // desplazamiento de cada entrada del historial
  let ultimaPosicion = 0;         // último desplazamiento del catálogo

  function analizarRuta(hash) {
    const limpio = String(hash || '').replace(/^#/, '').split('?')[0].replace(/^\/+|\/+$/g, '');
    if (!limpio) return { tipo: 'catalogo' };
    let partes;
    try {
      partes = limpio.split('/').map(decodeURIComponent);
    } catch (error) {
      return { tipo: 'desconocida' };
    }
    if (partes.length === 2 && partes[0] === 'categoria') return { tipo: 'categoria', id: partes[1] };
    if (partes.length === 2 && partes[0] === 'producto') return { tipo: 'producto', id: partes[1] };
    if (partes.length === 1 && ['carrito', 'pagar', 'gracias'].indexOf(partes[0]) !== -1) return { tipo: partes[0] };
    return { tipo: 'desconocida' };
  }

  function rutaProducto(id) {
    return '#/producto/' + encodeURIComponent(id);
  }

  function rutaCategoria(id) {
    return id === 'todos' ? '#/' : '#/categoria/' + encodeURIComponent(id);
  }

  function rutaDelCatalogo() {
    return rutaCategoria(categoriaActiva);
  }

  function navegar(ruta) {
    window.location.hash = ruta;
  }

  // Cambia la ruta sin agregar una entrada al historial
  function reemplazarRuta(ruta) {
    try {
      window.history.replaceState(window.history.state, '', ruta);
    } catch (error) {
      window.location.replace(ruta);
      return;
    }
    aplicarRuta('reemplazo');
  }

  function marcarEntrada() {
    try {
      window.history.replaceState({ kbal: indice, previa: vistaPrevia }, '');
    } catch (error) { /* sin historial, las ventanas se cierran hacia el catálogo */ }
  }

  function alCambiarHash() {
    posiciones[indice] = window.pageYOffset;
    if (vista === 'catalogo') ultimaPosicion = window.pageYOffset;
    const estado = window.history.state;
    if (estado && typeof estado.kbal === 'number') {
      indice = estado.kbal;
      vistaPrevia = estado.previa || '';
      aplicarRuta('historial');
      return;
    }
    indice += 1;
    vistaPrevia = vista;
    marcarEntrada();
    aplicarRuta('avance');
  }

  // Lleva la página al estado que pide la ruta. origen: 'inicio' | 'avance' | 'historial' | 'reemplazo'
  function aplicarRuta(origen) {
    const ruta = analizarRuta(window.location.hash);
    let producto = null;

    // Rutas que no se pueden mostrar → catálogo
    if (ruta.tipo === 'desconocida') return reemplazarRuta('#/');
    if (ruta.tipo === 'categoria' && !categorias.some(function (c) { return c.id === ruta.id; })) {
      return reemplazarRuta('#/');
    }
    if (ruta.tipo === 'producto') {
      producto = buscarProducto(ruta.id);
      if (!producto) {
        reemplazarRuta(rutaDelCatalogo());
        if (catalogoListo) avisar('Ese producto ya no está disponible', { icono: 'info' });
        return undefined;
      }
    }
    if (ruta.tipo === 'pagar' && !carrito.length && !enviando) {
      reemplazarRuta('#/');
      if (catalogoListo) avisar('Tu carrito está vacío', { icono: 'info' });
      return undefined;
    }
    if (ruta.tipo === 'gracias' && !ultimoPedido) return reemplazarRuta('#/');

    const nueva = ruta.tipo === 'pagar' || ruta.tipo === 'gracias' ? ruta.tipo : 'catalogo';
    const anterior = vista;
    const cambiaVista = nueva !== anterior;
    const categoriaAnterior = categoriaActiva;
    if (ruta.tipo === 'catalogo') categoriaActiva = 'todos';
    if (ruta.tipo === 'categoria') categoriaActiva = ruta.id;

    const deseado = producto ? $('ventana-producto') : (ruta.tipo === 'carrito' ? $('panel-carrito') : null);
    if (dialogoActivo && dialogoActivo !== deseado) cerrarPorRuta(!cambiaVista);

    if (cambiaVista) mostrarVista(nueva);
    if (nueva === 'catalogo') pintarCatalogo();
    if (nueva === 'pagar') pintarResumen();
    if (nueva === 'gracias') pintarGracias();

    // Desplazamiento y foco
    if (origen === 'inicio') {
      if (posiciones[indice]) window.scrollTo(0, posiciones[indice]);
      if (nueva !== 'catalogo') enfocar($('titulo-' + nueva));
    } else if (nueva !== 'catalogo') {
      if (cambiaVista) {
        window.scrollTo(0, 0);
        enfocar($('titulo-' + nueva));
        if (nueva === 'pagar' && errorSinVer) $('error-envio').focus();
        errorSinVer = false;
      }
    } else if (cambiaVista) {
      const y = origen === 'historial' && posiciones[indice] !== undefined ? posiciones[indice]
        : (anterior === 'gracias' || irArriba ? 0 : ultimaPosicion);
      window.scrollTo(0, y);
      if (!deseado) enfocar($('lema'));
    } else if (irArriba) {
      window.scrollTo(0, 0);
    } else if (categoriaAnterior !== categoriaActiva && !deseado) {
      if (origen === 'historial' && posiciones[indice] !== undefined) window.scrollTo(0, posiciones[indice]);
      else mostrarResultados(false);
    }
    irArriba = false;

    if (producto && (dialogoActivo !== deseado || seleccion.producto !== producto)) prepararProducto(producto);
    if (deseado && dialogoActivo !== deseado) abrirDialogo(deseado, origen);
    ponerTitulo(ruta.tipo, producto);
    return undefined;
  }

  function mostrarVista(nueva) {
    vista = nueva;
    ['catalogo', 'pagar', 'gracias'].forEach(function (nombre) {
      $('vista-' + nombre).hidden = nombre !== nueva;
    });
    // En pago y confirmación la cabecera no lleva buscador
    $('buscador').hidden = nueva !== 'catalogo' || !catalogoListo;
    $('cabecera-barra').classList.toggle('cabecera__barra--simple', $('buscador').hidden);
    $('pagar-volver').href = rutaDelCatalogo();
  }

  function ponerTitulo(tipo, producto) {
    const tienda = config.nombreTienda;
    let titulo = tienda + ' — Tienda en línea';
    if (producto) titulo = producto.nombre + ' — ' + tienda;
    else if (tipo === 'pagar') titulo = 'Finalizar pedido — ' + tienda;
    else if (tipo === 'gracias') titulo = 'Pedido recibido — ' + tienda;
    else if (categoriaActiva !== 'todos') titulo = nombreCategoria(categoriaActiva) + ' — ' + tienda;
    document.title = titulo;
  }

  /* ---------- Ventanas (<dialog>): producto y carrito ----------
     La ruta manda: abrir una ventana es ir a su ruta y cerrarla es salir de ella. El ✕, Escape, el toque
     fuera y los botones pasan todos por alCerrarDialogo, que sale de la ruta una única vez. */

  let ultimoActivador = null;     // último enlace o botón pulsado (Safari no les da el foco)
  let volverAlCatalogo = false;   // «Seguir comprando» desde un carrito abierto en la vista de pago
  let ventanaCerrada = 0;         // momento en que se cerró la última ventana

  function abrirDialogo(dialogo, origen) {
    abridor = null;
    if (origen === 'avance') {
      const activo = document.activeElement;
      abridor = ultimoActivador || (activo && activo !== document.body ? activo : null);
    }
    ultimoActivador = null;
    dialogoActivo = dialogo;
    limpiarAvisos(); // «Agregado al carrito» ya cumplió: no debe tapar los botones de la ventana
    dialogo.appendChild($('avisos')); // lo que queda fuera de la ventana no se puede tocar ni se anuncia
    // El fondo deja de desplazarse; el hueco de la barra de desplazamiento se rellena para que nada salte
    const barra = window.innerWidth - document.documentElement.clientWidth;
    document.body.style.setProperty('padding-right', barra > 0 ? barra + 'px' : '0');
    document.documentElement.classList.add('con-ventana');
    if (typeof dialogo.showModal === 'function') {
      if (!dialogo.open) dialogo.showModal();
    } else {
      dialogo.setAttribute('open', '');
      dialogo.classList.add('dialogo--manual');
    }
    enfocar(dialogo.querySelector('h2'));
  }

  function ocultarDialogo(dialogo) {
    if (typeof dialogo.close !== 'function') dialogo.removeAttribute('open');
    else if (dialogo.open) dialogo.close();
  }

  // Cierre pedido por el cliente con un botón o tocando fuera
  function cerrarVentana(dialogo) {
    ocultarDialogo(dialogo);
    alCerrarDialogo(dialogo); // el evento «close» que llega después ya no hace nada
  }

  // Cierre porque cambió la ruta (p. ej. botón «atrás»)
  function cerrarPorRuta(devolverFoco) {
    const dialogo = dialogoActivo;
    dialogoActivo = null; // así «close» no vuelve a navegar
    ocultarDialogo(dialogo);
    recogerVentana(dialogo, devolverFoco);
  }

  function recogerVentana(dialogo, devolverFoco) {
    document.documentElement.classList.remove('con-ventana');
    document.body.style.removeProperty('padding-right');
    document.body.appendChild($('avisos'));
    if (!devolverFoco) return;
    let destino = abridor;
    if (!destino || !document.body.contains(destino) || !destino.offsetParent) {
      destino = null;
      if (dialogo.id === 'panel-carrito') destino = $('boton-carrito');
      else if (seleccion) destino = document.querySelector('[data-prueba="ficha-' + seleccion.producto.id + '"] a');
    }
    if (destino) enfocar(destino);
  }

  function alCerrarDialogo(dialogo) {
    if (dialogoActivo !== dialogo) return; // ya lo cerró la ruta
    dialogoActivo = null;
    ventanaCerrada = Date.now();
    recogerVentana(dialogo, true);
    const alCatalogo = volverAlCatalogo && vistaPrevia !== 'catalogo';
    volverAlCatalogo = false;
    if (indice > 0 && !alCatalogo) window.history.back();
    else reemplazarRuta(rutaDelCatalogo());
  }

  function prepararDialogo(dialogo) {
    let pulsadoFuera = false;
    const estaFuera = function (evento) {
      if (evento.target !== dialogo) return false;
      const caja = dialogo.getBoundingClientRect();
      return evento.clientX < caja.left || evento.clientX > caja.right ||
        evento.clientY < caja.top || evento.clientY > caja.bottom;
    };
    dialogo.addEventListener('close', function () { alCerrarDialogo(dialogo); });
    // Solo cuenta si el toque empezó y terminó fuera (no al arrastrar para seleccionar texto)
    dialogo.addEventListener('mousedown', function (evento) { pulsadoFuera = estaFuera(evento); });
    dialogo.addEventListener('click', function (evento) {
      if (pulsadoFuera && estaFuera(evento)) cerrarVentana(dialogo);
      pulsadoFuera = false;
    });
    dialogo.querySelector('[data-cerrar]').addEventListener('click', function () { cerrarVentana(dialogo); });
  }

  /* ==========================================================================
     Catálogo
     ========================================================================== */

  let catalogoPintado = '';       // filtros con los que se pintó la cuadrícula por última vez

  function nombreCategoria(id) {
    const categoria = categorias.find(function (c) { return c.id === id; });
    return categoria ? categoria.nombre : 'Todos';
  }

  function pintarCategorias() {
    const lista = $('lista-categorias');
    vaciar(lista);
    [{ id: 'todos', nombre: 'Todos' }].concat(categorias).forEach(function (categoria) {
      const item = clonar('plantilla-categoria');
      const enlace = item.querySelector('a');
      enlace.href = rutaCategoria(categoria.id);
      enlace.setAttribute('data-prueba', 'categoria-' + categoria.id);
      enlace.setAttribute('data-categoria', categoria.id);
      ponerIcono(enlace.querySelector('svg'), iconoCategoria(categoria.id));
      enlace.querySelector('.categorias__nombre').textContent = categoria.nombre;
      lista.appendChild(item);
    });
  }

  function marcarCategoria() {
    const lista = $('lista-categorias');
    Array.prototype.forEach.call(lista.querySelectorAll('a'), function (enlace) {
      if (enlace.getAttribute('data-categoria') !== categoriaActiva) {
        enlace.removeAttribute('aria-current');
        return;
      }
      enlace.setAttribute('aria-current', 'page');
      // En celular, la ficha activa queda a la vista dentro de la fila que se desliza
      const item = enlace.parentNode.getBoundingClientRect();
      const caja = lista.getBoundingClientRect();
      if (item.left < caja.left + 16 || item.right > caja.right - 16) {
        lista.scrollLeft += item.left - caja.left - (caja.width - item.width) / 2;
      }
    });
  }

  function crearFicha(producto) {
    const item = clonar('plantilla-ficha');
    const ficha = item.querySelector('article');
    const enlace = item.querySelector('a');
    const boton = item.querySelector('button');
    const conOpciones = producto.opciones.length > 0;

    ficha.setAttribute('data-prueba', 'ficha-' + producto.id);
    ficha.setAttribute('data-id', producto.id);
    ficha.classList.toggle('ficha-producto--agotado', !producto.disponible);

    const etiqueta = producto.disponible ? producto.etiqueta : '';
    const descuento = producto.disponible && producto.descuento > 0 ? '-' + producto.descuento + '%' : '';
    ponerTexto(parte(item, 'etiqueta'), etiqueta);
    ponerTexto(parte(item, 'descuento'), descuento);
    parte(item, 'agotado').hidden = producto.disponible;

    enlace.href = rutaProducto(producto.id);
    enlace.setAttribute('aria-label', [producto.nombre, etiqueta, descuento && 'oferta ' + descuento,
      !producto.disponible && 'Agotado'].filter(Boolean).join(', '));
    pintarImagen(item.querySelector('.ficha-producto__imagen'), 'ficha-producto__imagen', producto,
      { alt: producto.nombre, lado: 400, diferida: true });
    item.querySelector('.ficha-producto__nombre').textContent = producto.nombre;

    porPrueba(item, 'precio').textContent = N.formatearPrecio(producto.precio);
    parte(item, 'oferta').hidden = !producto.precioAnterior;
    if (producto.precioAnterior) {
      item.querySelector('.precio-anterior').textContent = N.formatearPrecio(producto.precioAnterior);
    }

    const texto = !producto.disponible ? 'Agotado' : (conOpciones ? 'Elegir opciones' : 'Agregar');
    parte(item, 'accion').textContent = texto;
    boton.querySelector('svg').setAttribute('class', 'icono icono--s');
    if (!producto.disponible || conOpciones) boton.removeChild(boton.querySelector('svg'));
    boton.disabled = !producto.disponible;
    boton.classList.toggle('boton--primario', producto.disponible && !conOpciones);
    boton.classList.toggle('boton--secundario', producto.disponible && conOpciones);
    boton.setAttribute('aria-label', !producto.disponible ? 'Agotado: ' + producto.nombre
      : (conOpciones ? 'Elegir opciones de ' + producto.nombre : 'Agregar ' + producto.nombre + ' al carrito'));
    return item;
  }

  function pintarCatalogo() {
    if (!catalogoListo) return;
    const filtros = { categoria: categoriaActiva, busqueda: busqueda, orden: orden };
    const huella = JSON.stringify(filtros);
    if (huella === catalogoPintado) return; // abrir una ventana no vuelve a pintar lo de atrás
    catalogoPintado = huella;

    const lista = N.filtrarProductos(productos, filtros);
    const cuadricula = $('cuadricula');
    const fragmento = document.createDocumentFragment();
    lista.forEach(function (producto) { fragmento.appendChild(crearFicha(producto)); });
    vaciar(cuadricula);
    cuadricula.appendChild(fragmento);
    cuadricula.hidden = !lista.length;

    $('contador-resultados').textContent = plural(lista.length, 'producto', 'productos');
    $('titulo-productos').textContent = categoriaActiva === 'todos' ? 'Productos' : nombreCategoria(categoriaActiva);
    $('sin-resultados').hidden = lista.length > 0;
    if (!lista.length) {
      const termino = busqueda.trim();
      $('sin-resultados-titulo').textContent = termino
        ? 'No encontramos productos para "' + termino + '"'
        : 'Todavía no hay productos en esta sección';
      $('sin-resultados-texto').textContent = termino
        ? 'Prueba con otra palabra o mira todo el catálogo.'
        : 'Vuelve pronto: estamos preparando novedades.';
      $('ver-todos').hidden = !termino && categoriaActiva === 'todos';
    }
    $('catalogo').classList.remove('catalogo--cargando');
    marcarCategoria();
  }

  // Lleva a la barra de resultados si quedó tapada arriba (o siempre, con forzar)
  function mostrarResultados(forzar) {
    const arriba = $('resultados').getBoundingClientRect().top;
    const cabecera = $('cabecera-barra').getBoundingClientRect().height;
    if (forzar || arriba < cabecera) $('resultados').scrollIntoView({ block: 'start' });
  }

  function buscar(termino) {
    const cambio = termino !== busqueda;
    busqueda = termino;
    $('borrar-busqueda').hidden = !$('buscar').value;
    $('buscador').classList.toggle('buscador--lleno', Boolean($('buscar').value));
    if (!cambio || vista !== 'catalogo') return;
    // Se busca en toda la tienda: la categoría vuelve a «Todos»
    if (termino.trim() && categoriaActiva !== 'todos') reemplazarRuta('#/');
    else pintarCatalogo();
    // En pantallas pequeñas la presentación y el teclado taparían los resultados
    const lejos = window.innerWidth < 600 && $('resultados').getBoundingClientRect().top > window.innerHeight * 0.35;
    mostrarResultados(Boolean(termino.trim()) && lejos);
  }

  function borrarBusqueda() {
    $('buscar').value = '';
    buscar('');
  }

  function prepararCatalogo() {
    const entrada = $('buscar');
    let reloj = 0;
    entrada.value = '';
    entrada.addEventListener('input', function () {
      $('borrar-busqueda').hidden = !entrada.value;
      window.clearTimeout(reloj);
      reloj = window.setTimeout(function () { buscar(entrada.value); }, 150);
    });
    $('buscador').addEventListener('submit', function (evento) {
      evento.preventDefault();
      window.clearTimeout(reloj);
      buscar(entrada.value);
      entrada.blur(); // cierra el teclado del celular
    });
    $('borrar-busqueda').addEventListener('click', function () {
      window.clearTimeout(reloj);
      borrarBusqueda();
      entrada.focus();
    });

    orden = $('ordenar').value || 'destacados';
    $('ordenar').addEventListener('change', function (evento) {
      orden = evento.target.value;
      pintarCatalogo();
    });

    $('ver-todos').addEventListener('click', function () {
      window.clearTimeout(reloj);
      const habiaCategoria = categoriaActiva !== 'todos';
      borrarBusqueda();
      if (habiaCategoria) navegar('#/');
      enfocar($('lema'));
    });

    $('cuadricula').addEventListener('click', function (evento) {
      const boton = evento.target.closest('button');
      if (!boton) return;
      const producto = buscarProducto(boton.closest('article').getAttribute('data-id'));
      if (!producto) return;
      if (producto.opciones.length) navegar(rutaProducto(producto.id));
      else agregar(producto, {}, 1);
    });

    // El logotipo vuelve al inicio: toda la tienda, sin búsqueda y desde arriba
    $('marca').addEventListener('click', function (evento) {
      if (esClicEspecial(evento)) return;
      window.clearTimeout(reloj);
      const cambiaRuta = window.location.hash !== '#/';
      irArriba = cambiaRuta;
      if (vista === 'catalogo') window.scrollTo(0, 0);
      if (catalogoListo) borrarBusqueda();
    });
  }

  /* ==========================================================================
     Ventana de producto
     ========================================================================== */

  // «una talla», «un color»… para el mensaje cuando falta elegir
  function conArticulo(grupo) {
    const palabra = N.normalizarTexto(grupo).split(' ')[0];
    const nombre = grupo.toLowerCase();
    if (/s$/.test(palabra)) return nombre;
    const masculinas = ['aroma', 'idioma', 'tema', 'sistema', 'diagrama'];
    const femenina = /(a|cion|sion|dad)$/.test(palabra) && masculinas.indexOf(palabra) === -1;
    return (femenina ? 'una ' : 'un ') + nombre;
  }

  function prepararProducto(producto) {
    seleccion = { producto: producto, opciones: {}, cantidad: 1, intento: false };

    pintarImagen($('producto-imagen'), 'ventana-producto__imagen', producto, { alt: producto.nombre, lado: 400 });
    $('producto-categoria').textContent = producto.categoriaNombre;
    $('producto-titulo').textContent = producto.nombre;
    $('producto-precio').textContent = N.formatearPrecio(producto.precio);
    $('producto-oferta').hidden = !producto.precioAnterior;
    $('producto-precio-anterior').textContent = producto.precioAnterior ? N.formatearPrecio(producto.precioAnterior) : '';
    ponerTexto($('producto-descuento'), producto.descuento > 0 ? '-' + producto.descuento + '%' : '');
    ponerTexto($('producto-etiqueta'), producto.etiqueta);
    $('producto-agotado').hidden = producto.disponible;
    ponerTexto($('producto-descripcion'), producto.descripcion);

    const detalles = $('producto-detalles');
    vaciar(detalles);
    detalles.hidden = !producto.detalles.length;
    producto.detalles.forEach(function (detalle) {
      const item = document.createElement('li');
      item.textContent = detalle;
      detalles.appendChild(item);
    });

    pintarOpciones();
    pintarCantidad();
    $('producto-cantidad').hidden = !producto.disponible;
    $('producto-agregar').disabled = !producto.disponible;
    $('producto-agregar').textContent = producto.disponible ? 'Agregar al carrito' : 'Agotado';
    $('producto-agregar').classList.toggle('boton--ancho-total', !producto.disponible);
    $('producto-cuerpo').scrollTop = 0;
    $('producto-contenido').scrollTop = 0;
  }

  function pintarOpciones() {
    const producto = seleccion.producto;
    const caja = $('producto-opciones');
    const error = $('producto-error-opciones');
    error.hidden = true;
    $('producto-contenido').appendChild(error); // se guarda fuera antes de vaciar los grupos
    vaciar(caja);
    producto.opciones.forEach(function (grupo, i) {
      const conjunto = clonar('plantilla-opciones');
      conjunto.setAttribute('data-grupo', grupo.nombre);
      parte(conjunto, 'grupo').textContent = grupo.nombre;
      grupo.valores.forEach(function (valor) {
        const pildora = clonar('plantilla-pildora');
        const entrada = pildora.querySelector('input');
        entrada.name = 'opcion-' + i;
        entrada.value = valor;
        entrada.disabled = !producto.disponible;
        entrada.setAttribute('data-prueba', 'opcion-' + grupo.nombre + '-' + valor);
        pildora.querySelector('.pildora__texto').textContent = valor;
        entrada.addEventListener('change', function () {
          seleccion.opciones[grupo.nombre] = valor;
          conjunto.querySelector('.opciones__elegido').textContent = ': ' + valor;
          if (seleccion.intento) pintarFaltantes();
        });
        conjunto.querySelector('.opciones__lista').appendChild(pildora);
      });
      caja.appendChild(conjunto);
    });
  }

  // Marca los grupos sin elegir, con el mensaje junto al primero. Devuelve ese grupo (o null)
  function pintarFaltantes() {
    const faltantes = N.validarOpciones(seleccion.producto, seleccion.opciones).faltantes;
    const error = $('producto-error-opciones');
    let primero = null;
    Array.prototype.forEach.call($('producto-opciones').children, function (conjunto) {
      const falta = faltantes.indexOf(conjunto.getAttribute('data-grupo')) !== -1;
      conjunto.classList.toggle('opciones--error', falta);
      if (falta && !primero) primero = conjunto;
      Array.prototype.forEach.call(conjunto.querySelectorAll('input'), function (entrada) {
        if (falta) entrada.setAttribute('aria-describedby', error.id);
        else entrada.removeAttribute('aria-describedby');
      });
    });
    error.hidden = !primero;
    if (primero) {
      primero.appendChild(error);
      const nombres = faltantes.map(conArticulo);
      const ultimo = nombres.pop();
      $('producto-error-texto').textContent = 'Elige ' + (nombres.length ? nombres.join(', ') + ' y ' : '') + ultimo;
    }
    return primero;
  }

  function pintarCantidad() {
    const n = seleccion.cantidad;
    $('cantidad-valor').textContent = String(n);
    ponerLimites($('cantidad-menos'), $('cantidad-mas'), n);
  }

  // Deshabilita − en 1 y + en el máximo, sin que el teclado pierda el foco
  function ponerLimites(menos, mas, n) {
    const activo = document.activeElement;
    menos.disabled = n <= 1;
    mas.disabled = n >= config.maximoPorProducto;
    if (activo === menos && menos.disabled && !mas.disabled) enfocar(mas);
    if (activo === mas && mas.disabled && !menos.disabled) enfocar(menos);
  }

  function prepararVentanaProducto() {
    $('cantidad-menos').addEventListener('click', function () {
      seleccion.cantidad = Math.max(1, seleccion.cantidad - 1);
      pintarCantidad();
    });
    $('cantidad-mas').addEventListener('click', function () {
      seleccion.cantidad = Math.min(config.maximoPorProducto, seleccion.cantidad + 1);
      pintarCantidad();
    });
    $('producto-agregar').addEventListener('click', function () {
      if (dialogoActivo !== $('ventana-producto')) return; // segundo clic de un doble clic
      seleccion.intento = true;
      const grupo = pintarFaltantes();
      if (grupo) {
        grupo.querySelector('input').focus();
        grupo.scrollIntoView({ block: 'nearest' });
        return;
      }
      const elegido = seleccion;
      cerrarVentana($('ventana-producto'));
      agregar(elegido.producto, elegido.opciones, elegido.cantidad);
    });
  }

  /* ==========================================================================
     Carrito
     ========================================================================== */

  function leerCarrito() {
    return N.reconciliarCarrito(leerGuardado('localStorage', CLAVE_CARRITO), productos, config.maximoPorProducto);
  }

  function cambiarCarrito(nuevo) {
    carrito = nuevo;
    carritoSinGuardar = !guardar('localStorage', CLAVE_CARRITO, carrito);
    pintarCarrito();
    ocultarErrorSiCambio();
    $('voz').textContent = $('boton-carrito').getAttribute('aria-label');
  }

  function avisarMaximo() {
    const n = config.maximoPorProducto;
    avisar(n === 1 ? 'Solo se permite 1 unidad por producto' : 'Solo se permiten ' + n + ' unidades por producto',
      { icono: 'info', accion: 'Ver carrito', ruta: '#/carrito' });
  }

  function agregar(producto, opciones, cantidad) {
    const resultado = N.agregarAlCarrito(carrito, producto, opciones, cantidad, config.maximoPorProducto);
    if (resultado.ok) {
      cambiarCarrito(resultado.carrito);
      const contador = $('contador-carrito');
      contador.classList.remove('boton-carrito__contador--late');
      void contador.offsetWidth; // reinicia la animación
      contador.classList.add('boton-carrito__contador--late');
    }
    if (resultado.motivo === 'maximo') avisarMaximo();
    else if (resultado.ok) avisar('Agregado al carrito', { icono: 'exito', accion: 'Ver carrito', ruta: '#/carrito' });
    else if (resultado.motivo === 'no-disponible') avisar('Ese producto está agotado', { icono: 'info' });
  }

  function crearLineaCarrito(linea) {
    const item = clonar('plantilla-linea-carrito');
    item.setAttribute('data-clave', linea.clave);
    pintarImagen(item.querySelector('.carrito__miniatura'), 'carrito__miniatura', buscarProducto(linea.id), { lado: 144 });
    item.querySelector('.carrito__nombre').textContent = linea.nombre;
    ponerTexto(item.querySelector('.carrito__opciones'), linea.opcionesTexto);
    parte(item, 'unitario').textContent = N.formatearPrecio(linea.precioUnitario);
    const detalle = linea.nombre + (linea.opcionesTexto ? ' (' + linea.opcionesTexto + ')' : '');
    item.querySelector('[role="group"]').setAttribute('aria-label', 'Cantidad de ' + detalle);
    item.querySelector('[data-accion="quitar"]').setAttribute('aria-label', 'Quitar ' + detalle + ' del carrito');
    return item;
  }

  // Pinta el contador, el panel y el resumen del pago. Las líneas se actualizan en su sitio
  // (no se vuelven a crear), para que el foco del teclado no se pierda.
  function pintarCarrito() {
    const resumen = N.resumenCarrito(carrito, productos);
    const vacio = !resumen.lineas.length;

    const contador = $('contador-carrito');
    contador.textContent = String(resumen.unidades);
    contador.hidden = !resumen.unidades;
    $('boton-carrito').setAttribute('aria-label', 'Carrito: ' + plural(resumen.unidades, 'producto', 'productos'));
    ponerTexto($('carrito-conteo'), vacio ? '' : plural(resumen.unidades, 'unidad', 'unidades'));

    const lista = $('carrito-lineas');
    const existentes = {};
    Array.prototype.slice.call(lista.children).forEach(function (item) {
      const clave = item.getAttribute('data-clave');
      if (resumen.lineas.some(function (l) { return l.clave === clave; })) existentes[clave] = item;
      else lista.removeChild(item);
    });
    resumen.lineas.forEach(function (linea, i) {
      const item = existentes[linea.clave] || crearLineaCarrito(linea);
      if (lista.children[i] !== item) lista.insertBefore(item, lista.children[i] || null);
      porPrueba(item, 'linea-cantidad').textContent = String(linea.cantidad);
      porPrueba(item, 'linea-subtotal').textContent = N.formatearPrecio(linea.subtotal);
      ponerLimites(porPrueba(item, 'linea-menos'), porPrueba(item, 'linea-mas'), linea.cantidad);
    });

    lista.hidden = vacio;
    $('carrito-pie').hidden = vacio;
    $('carrito-vacio').hidden = !vacio;
    $('carrito-subtotal').textContent = N.formatearPrecio(resumen.subtotal);
    $('carrito-total').textContent = N.formatearPrecio(resumen.total);
    if (vista === 'pagar') pintarResumen();
  }

  // Otra pestaña cambió el carrito (o la página volvió de la memoria del navegador)
  function sincronizarCarrito() {
    if (!catalogoListo || carritoSinGuardar) return;
    carrito = leerCarrito();
    pintarCarrito();
    ocultarErrorSiCambio();
    if (vista === 'pagar' && !carrito.length && !enviando) {
      reemplazarRuta('#/');
      avisar('Tu carrito está vacío', { icono: 'info' });
    }
  }

  function quitarLinea(item) {
    const clave = item.getAttribute('data-clave');
    const vecina = item.nextElementSibling || item.previousElementSibling;
    cambiarCarrito(N.quitarDelCarrito(carrito, clave));
    enfocar(vecina ? porPrueba(vecina, 'linea-quitar') : $('carrito-titulo'));
    avisar('Producto quitado', { icono: 'info' });
  }

  function prepararCarrito() {
    const panel = $('panel-carrito');
    $('carrito-lineas').addEventListener('click', function (evento) {
      const boton = evento.target.closest('button');
      if (!boton) return;
      const item = boton.closest('[data-clave]');
      const clave = item.getAttribute('data-clave');
      const accion = boton.getAttribute('data-accion');
      if (accion === 'quitar') {
        quitarLinea(item);
        return;
      }
      const actual = Number(porPrueba(item, 'linea-cantidad').textContent);
      const nueva = Math.max(1, actual + (accion === 'mas' ? 1 : -1));
      cambiarCarrito(N.cambiarCantidad(carrito, clave, nueva, config.maximoPorProducto));
    });

    const seguir = function () {
      volverAlCatalogo = true;
      cerrarVentana(panel);
    };
    $('carrito-seguir').addEventListener('click', seguir);
    $('carrito-ver-productos').addEventListener('click', seguir);

    // Si el carrito se abrió desde el pago, «Finalizar pedido» regresa a él
    $('carrito-finalizar').addEventListener('click', function (evento) {
      if (esClicEspecial(evento) || vistaPrevia !== 'pagar' || indice < 1) return;
      evento.preventDefault();
      window.history.back();
    });

    window.addEventListener('storage', function (evento) {
      if (evento.key === null || evento.key === CLAVE_CARRITO) sincronizarCarrito();
    });
    window.addEventListener('pageshow', function (evento) {
      if (evento.persisted) sincronizarCarrito();
    });
  }

  function crearLineaResumen(linea) {
    const item = clonar('plantilla-linea-resumen');
    pintarImagen(item.querySelector('.resumen__miniatura'), 'resumen__miniatura', buscarProducto(linea.id), { lado: 112 });
    item.querySelector('.resumen__nombre').textContent = linea.nombre;
    ponerTexto(parte(item, 'opciones'), linea.opcionesTexto);
    parte(item, 'cantidad').textContent = linea.cantidad + ' × ' + N.formatearPrecio(linea.precioUnitario);
    item.querySelector('.resumen__importe').textContent = N.formatearPrecio(linea.subtotal);
    return item;
  }

  /* ==========================================================================
     Pago
     ========================================================================== */

  const CAMPOS = {
    nombre: 'Nombre',
    apellido: 'Apellido',
    correo: 'Correo electrónico',
    telefono: 'Número de teléfono',
    departamento: 'Departamento',
    ciudad: 'Ciudad',
    direccion: 'Dirección',
    referencia: 'Punto de referencia',
    indicaciones: 'Indicaciones para la entrega'
  };
  const NOMBRES_CAMPOS = Object.keys(CAMPOS);
  const ESPERA_MAXIMA = 20000;    // milisegundos antes de dar el envío por fallido
  const departamentos = Array.isArray(window.KBAL_DEPARTAMENTOS) ? window.KBAL_DEPARTAMENTOS : [];

  let erroresVisibles = {};       // { campo: mensaje } que se muestran ahora
  let relojBorrador = 0;
  let errorSinVer = false;        // el envío falló mientras el cliente estaba en otra vista

  function pintarResumen() {
    const resumen = N.resumenCarrito(carrito, productos);
    const lista = $('resumen-lineas');
    vaciar(lista);
    resumen.lineas.forEach(function (linea) { lista.appendChild(crearLineaResumen(linea)); });
    const total = N.formatearPrecio(resumen.total);
    $('resumen-subtotal').textContent = N.formatearPrecio(resumen.subtotal);
    $('resumen-total').textContent = total;
    $('resumen-alternar-total').textContent = total;
  }

  function leerFormulario() {
    const datos = {};
    NOMBRES_CAMPOS.forEach(function (campo) { datos[campo] = $(campo).value; });
    return datos;
  }

  function agregarOpcion(lista, texto, valor) {
    const opcion = document.createElement('option');
    opcion.textContent = texto;
    opcion.value = valor;
    lista.appendChild(opcion);
  }

  function llenarCiudades() {
    const elegido = departamentos.find(function (d) { return d.nombre === $('departamento').value; });
    const lista = $('ciudad');
    vaciar(lista);
    agregarOpcion(lista, elegido ? 'Selecciona tu ciudad' : 'Elige primero el departamento', '');
    if (elegido) elegido.ciudades.forEach(function (ciudad) { agregarOpcion(lista, ciudad, ciudad); });
    lista.value = '';
    lista.disabled = !elegido;
  }

  function guardarBorrador() {
    window.clearTimeout(relojBorrador);
    relojBorrador = 0;
    guardar('sessionStorage', CLAVE_BORRADOR, leerFormulario());
  }

  function restaurarBorrador() {
    const borrador = leerGuardado('sessionStorage', CLAVE_BORRADOR);
    $('formulario-pedido').reset();
    llenarCiudades();
    if (!esObjeto(borrador)) return;
    NOMBRES_CAMPOS.forEach(function (campo) {
      if (typeof borrador[campo] !== 'string') return;
      $(campo).value = borrador[campo];
      if (campo === 'departamento') {
        if ($(campo).selectedIndex < 0) $(campo).value = '';
        llenarCiudades(); // la ciudad viene después: su lista ya está lista
      }
    });
    if ($('ciudad').selectedIndex < 0) $('ciudad').value = '';
  }

  /* ---------- Errores del formulario ---------- */

  function pintarErrorCampo(campo, mensaje) {
    const entrada = $(campo);
    const caja = entrada.closest('.campo');
    const error = $('error-' + campo);
    const ayuda = $('ayuda-' + campo);
    if (mensaje) erroresVisibles[campo] = mensaje;
    else delete erroresVisibles[campo];
    caja.classList.toggle('campo--error', Boolean(mensaje));
    error.querySelector('.campo__error-texto').textContent = mensaje || '';
    error.hidden = !mensaje;
    const descripcion = [ayuda ? ayuda.id : '', mensaje ? error.id : ''].filter(Boolean).join(' ');
    if (descripcion) entrada.setAttribute('aria-describedby', descripcion);
    else entrada.removeAttribute('aria-describedby');
    if (mensaje) entrada.setAttribute('aria-invalid', 'true');
    else entrada.removeAttribute('aria-invalid');
  }

  function pintarResumenErrores() {
    const campos = NOMBRES_CAMPOS.filter(function (campo) { return erroresVisibles[campo]; });
    const lista = $('resumen-errores-lista');
    vaciar(lista);
    campos.forEach(function (campo) {
      const item = document.createElement('li');
      const enlace = document.createElement('a');
      enlace.className = 'enlace';
      enlace.href = '#' + campo;
      enlace.setAttribute('data-campo', campo);
      enlace.textContent = CAMPOS[campo];
      item.appendChild(enlace);
      item.appendChild(document.createTextNode(': ' + erroresVisibles[campo]));
      lista.appendChild(item);
    });
    $('resumen-errores-titulo').textContent = 'Revisa ' + plural(campos.length, 'campo', 'campos');
    $('resumen-errores').hidden = !campos.length;
  }

  function enfocarCampo(campo) {
    // La ciudad no se puede tocar hasta elegir el departamento
    const entrada = $(campo).disabled ? $('departamento') : $(campo);
    entrada.focus();
  }

  // Revisa un campo después del primer intento de envío; soloLimpiar no muestra errores nuevos
  function revisarCampo(campo, soloLimpiar) {
    if (!intentoEnvio || !CAMPOS[campo]) return;
    const mensaje = N.validarDatosCliente(leerFormulario(), departamentos).errores[campo] || '';
    if (mensaje === (erroresVisibles[campo] || '') || (soloLimpiar && mensaje)) return;
    // Quitar un renglón del resumen de arriba no debe mover el campo que se está llenando
    const antes = $(campo).getBoundingClientRect().top;
    pintarErrorCampo(campo, mensaje);
    pintarResumenErrores();
    const salto = $(campo).getBoundingClientRect().top - antes;
    if (salto) window.scrollBy(0, salto);
  }

  function limpiarErrores() {
    NOMBRES_CAMPOS.forEach(function (campo) { pintarErrorCampo(campo, ''); });
    pintarResumenErrores();
  }

  /* ---------- Envío del pedido ---------- */

  // Lo que identifica a un pedido: si esto no cambia, un reintento lleva el mismo número
  function huellaPedido(pedido) {
    return pedido ? JSON.stringify([pedido.cliente, pedido.lineas, pedido.total]) : '';
  }

  function armarPedido(cliente) {
    const fecha = new Date();
    return N.crearPedido({
      numero: N.generarNumeroPedido(config.prefijoPedido, fecha),
      fecha: fecha,
      cliente: cliente,
      carrito: carrito,
      productos: productos,
      nombreTienda: config.nombreTienda
    });
  }

  function esPedido(valor) {
    return esObjeto(valor) && typeof valor.numero === 'string' && esObjeto(valor.cliente) &&
      Array.isArray(valor.lineas) && valor.lineas.every(esObjeto);
  }

  // El aviso de error (y sus enlaces de WhatsApp y correo) solo vale para el pedido que falló:
  // si el cliente cambia el carrito o sus datos, se retira y vuelve a confirmar.
  function ocultarErrorSiCambio() {
    if ($('error-envio').hidden) return;
    const datos = N.validarDatosCliente(leerFormulario(), departamentos).datos;
    if (huellaPedido(armarPedido(datos)) !== huellaPedido(pedidoPendiente)) $('error-envio').hidden = true;
  }

  function pintarEnviando(activo) {
    enviando = activo;
    const boton = $('confirmar-pedido');
    boton.disabled = activo;
    if (activo) boton.setAttribute('aria-busy', 'true');
    else boton.removeAttribute('aria-busy');
    $('confirmar-giro').hidden = !activo;
    $('confirmar-texto').textContent = activo ? 'Enviando pedido…' : 'Confirmar pedido';
    const formulario = $('formulario-pedido');
    formulario.classList.toggle('formulario--enviando', activo);
    Array.prototype.forEach.call(formulario.querySelectorAll('.formulario__grupo'), function (grupo) {
      grupo.inert = activo; // los datos que ya van en camino no se pueden cambiar
    });
    if (activo) $('voz').textContent = 'Enviando pedido…';
  }

  function enviarPedido() {
    if (enviando) return;
    intentoEnvio = true;
    const revision = N.validarDatosCliente(leerFormulario(), departamentos);
    NOMBRES_CAMPOS.forEach(function (campo) { pintarErrorCampo(campo, revision.errores[campo] || ''); });
    pintarResumenErrores();
    $('error-envio').hidden = true;
    if (!revision.valido) {
      enfocarCampo(NOMBRES_CAMPOS.find(function (campo) { return revision.errores[campo]; }));
      return;
    }

    let pedido = armarPedido(revision.datos);
    if (!pedido) {
      reemplazarRuta('#/');
      avisar('Tu carrito está vacío', { icono: 'info' });
      return;
    }
    // Mismo carrito y mismos datos que el intento anterior → mismo pedido, con su mismo número
    if (huellaPedido(pedido) === huellaPedido(pedidoPendiente)) pedido = pedidoPendiente;
    pedidoPendiente = pedido;
    guardar('sessionStorage', CLAVE_PENDIENTE, pedido);
    guardarBorrador();

    const enviado = carrito;
    const envio = N.construirEnvio(pedido, config.pedidos);
    const esTrampa = $('sitio_web').value !== '';
    pintarEnviando(true);

    if (envio.modo === 'demo' || esTrampa) {
      window.setTimeout(function () {
        pintarEnviando(false);
        confirmarPedido(pedido, envio.modo === 'demo', enviado);
      }, 600);
      return;
    }
    pedirEnvio(envio).then(function (resultado) {
      pintarEnviando(false);
      if (resultado.ok) confirmarPedido(pedido, false, enviado);
      else mostrarErrorEnvio(resultado.motivo);
    });
  }

  // Hace la petición. Siempre termina, con éxito o con un motivo de fallo; nunca lanza un error
  function pedirEnvio(envio) {
    if (navigator.onLine === false) return Promise.resolve({ ok: false, motivo: 'sin-conexion' });
    return new Promise(function (terminar) {
      const control = typeof AbortController === 'function' ? new AbortController() : null;
      const reloj = window.setTimeout(function () {
        terminar({ ok: false, motivo: 'tiempo' });
        if (control) control.abort();
      }, ESPERA_MAXIMA);
      const opciones = Object.assign({}, envio.opciones, control ? { signal: control.signal } : {});
      window.fetch(envio.url, opciones).then(function (respuesta) {
        return respuesta.text().then(function (texto) {
          let cuerpo = null;
          try {
            cuerpo = JSON.parse(texto);
          } catch (error) { /* la respuesta no era JSON */ }
          return N.interpretarRespuesta(envio.proveedor, respuesta.status, cuerpo);
        });
      }).catch(function () {
        return { ok: false, motivo: 'servidor' };
      }).then(function (resultado) {
        window.clearTimeout(reloj);
        terminar(resultado); // si ya se agotó el tiempo, no hace nada
      });
    });
  }

  function confirmarPedido(pedido, demo, enviado) {
    ultimoPedido = { pedido: pedido, demo: demo };
    guardar('sessionStorage', CLAVE_ULTIMO, ultimoPedido);
    pedidoPendiente = null;
    borrarGuardado('sessionStorage', CLAVE_PENDIENTE);

    // Se quita del carrito lo que iba en el pedido; lo agregado mientras se enviaba se conserva
    const restante = enviado.reduce(function (actual, linea) {
      const clave = N.claveLinea(linea.id, linea.opciones);
      const enCarrito = actual.find(function (l) { return N.claveLinea(l.id, l.opciones) === clave; });
      return enCarrito
        ? N.cambiarCantidad(actual, clave, enCarrito.cantidad - linea.cantidad, config.maximoPorProducto)
        : actual;
    }, carrito);

    window.clearTimeout(relojBorrador);
    relojBorrador = 0;
    borrarGuardado('sessionStorage', CLAVE_BORRADOR);
    $('formulario-pedido').reset();
    llenarCiudades();
    intentoEnvio = false;
    limpiarErrores();
    $('error-envio').hidden = true;
    cambiarCarrito(restante);

    // Reemplaza la entrada del historial: «atrás» no regresa al formulario enviado
    if (vista === 'pagar') reemplazarRuta('#/gracias');
    else navegar('#/gracias');
  }

  function mostrarErrorEnvio(motivo) {
    const pedido = pedidoPendiente;
    const texto = N.textoPedido(pedido);
    const whatsapp = numeroWhatsApp() ? N.enlaceWhatsApp(numeroWhatsApp(), texto) : '';
    const correo = N.enlaceCorreo(config.pedidos.correo, N.asuntoPedido(pedido), texto);
    $('error-envio-conexion').hidden = motivo !== 'sin-conexion';
    $('error-envio-dueno').hidden = motivo !== 'activacion';
    ponerEnlace($('enviar-whatsapp'), whatsapp);
    ponerEnlace($('enviar-correo'), correo);
    $('error-envio').hidden = false;
    ocultarErrorSiCambio(); // el carrito pudo cambiar en otra pestaña mientras se enviaba
    if (vista === 'pagar' && !dialogoActivo) {
      if (!$('error-envio').hidden) $('error-envio').focus();
      else avisar('No pudimos enviar tu pedido. Revísalo y confírmalo de nuevo.', { icono: 'error', duracion: 10000 });
    } else {
      // El cliente se fue a otra parte de la tienda: que se entere allí
      errorSinVer = !$('error-envio').hidden;
      avisar('No pudimos enviar tu pedido', { icono: 'error', accion: 'Revisar pedido', ruta: '#/pagar', duracion: 12000 });
    }
  }

  function ponerEnlace(enlace, href) {
    enlace.hidden = !href;
    if (href) enlace.href = href;
    else enlace.removeAttribute('href');
  }

  function copiarTexto(texto) {
    const respaldo = function () {
      const area = document.createElement('textarea');
      area.value = texto;
      area.setAttribute('readonly', '');
      area.className = 'visualmente-oculto';
      document.body.appendChild(area);
      area.select();
      let copiado = false;
      try {
        copiado = document.execCommand('copy');
      } catch (error) { /* se avisa abajo */ }
      document.body.removeChild(area);
      return copiado;
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(texto).then(function () { return true; }, respaldo);
    }
    return Promise.resolve(respaldo());
  }

  function prepararPago() {
    const formulario = $('formulario-pedido');
    departamentos.forEach(function (d) { agregarOpcion($('departamento'), d.nombre, d.nombre); });
    restaurarBorrador();

    const guardado = leerGuardado('sessionStorage', CLAVE_PENDIENTE);
    if (esPedido(guardado)) pedidoPendiente = guardado;

    formulario.addEventListener('submit', function (evento) {
      evento.preventDefault();
      enviarPedido();
    });
    $('reintentar').addEventListener('click', enviarPedido);
    $('copiar-pedido').addEventListener('click', function () {
      copiarTexto(N.textoPedido(pedidoPendiente)).then(function (copiado) {
        enfocar($('copiar-pedido'));
        avisar(copiado ? 'Pedido copiado' : 'No se pudo copiar el pedido', { icono: copiado ? 'exito' : 'error' });
      });
    });

    const alEscribir = function (evento) {
      const campo = evento.target.id;
      if (!CAMPOS[campo]) return;
      if (campo === 'departamento' && evento.type === 'change') llenarCiudades();
      window.clearTimeout(relojBorrador);
      relojBorrador = window.setTimeout(guardarBorrador, 250);
      revisarCampo(campo, evento.type === 'input');
      if (campo === 'departamento' && erroresVisibles.ciudad) revisarCampo('ciudad', false);
      ocultarErrorSiCambio();
    };
    formulario.addEventListener('input', alEscribir);
    formulario.addEventListener('change', alEscribir);

    // Al salir de un campo se revisa. Si se salió por pulsar otra cosa, se espera a que termine el
    // toque: así el mensaje no mueve el botón justo debajo del dedo.
    let pulsando = false;
    let porRevisar = '';
    window.addEventListener('mousedown', function () { pulsando = true; }, true);
    window.addEventListener('keydown', function () { pulsando = false; }, true);
    window.addEventListener('mouseup', function () {
      pulsando = false;
      const campo = porRevisar;
      porRevisar = '';
      if (campo) window.setTimeout(function () { revisarCampo(campo, false); }, 0);
    }, true);
    formulario.addEventListener('focusout', function (evento) {
      const campo = evento.target.id;
      if (!CAMPOS[campo]) return;
      if (campo === 'telefono') {
        const telefono = N.normalizarTelefono(evento.target.value);
        if (telefono.valido && evento.target.value !== telefono.formato) {
          evento.target.value = telefono.formato;
          guardarBorrador();
        }
      }
      if (pulsando) porRevisar = campo;
      else revisarCampo(campo, false);
    });

    $('resumen-errores').addEventListener('click', function (evento) {
      const enlace = evento.target.closest('a');
      if (!enlace) return;
      evento.preventDefault(); // la dirección de la página no cambia
      enfocarCampo(enlace.getAttribute('data-campo'));
    });

    $('resumen-alternar').addEventListener('click', function () {
      const abierto = $('resumen').classList.toggle('resumen--abierto');
      $('resumen-alternar').setAttribute('aria-expanded', String(abierto));
      $('resumen-alternar-texto').textContent = abierto ? 'Ocultar resumen' : 'Ver resumen del pedido';
    });

    window.addEventListener('pagehide', function () {
      if (relojBorrador) guardarBorrador();
    });
  }

  /* ==========================================================================
     Confirmación
     ========================================================================== */

  function pintarGracias() {
    const pedido = ultimoPedido.pedido;
    const cliente = pedido.cliente;
    const total = N.formatearPrecio(pedido.total);
    $('titulo-gracias').textContent = '¡Gracias, ' + cliente.nombre + '! Recibimos tu pedido';
    $('gracias-demo').hidden = !ultimoPedido.demo;
    $('gracias-numero').textContent = pedido.numero;
    $('gracias-total').textContent = total;
    $('gracias-total-resumen').textContent = total;
    $('gracias-subtotal').textContent = N.formatearPrecio(pedido.subtotal);
    $('gracias-tienda').textContent = pedido.tienda || config.nombreTienda;

    const lineas = $('gracias-lineas');
    vaciar(lineas);
    pedido.lineas.forEach(function (linea) { lineas.appendChild(crearLineaResumen(linea)); });

    const datos = $('gracias-datos');
    vaciar(datos);
    [
      ['Recibe', cliente.nombre + ' ' + cliente.apellido],
      ['Teléfono', cliente.telefono],
      ['Correo electrónico', cliente.correo],
      ['Dirección', cliente.direccion, cliente.ciudad + ', ' + cliente.departamento],
      ['Punto de referencia', cliente.referencia],
      ['Indicaciones para la entrega', cliente.indicaciones]
    ].forEach(function (dato) {
      if (!dato[1]) return;
      const grupo = document.createElement('div');
      const termino = document.createElement('dt');
      const valor = document.createElement('dd');
      termino.textContent = dato[0];
      valor.textContent = dato[1];
      if (dato[2]) {
        valor.appendChild(document.createElement('br'));
        valor.appendChild(document.createTextNode(dato[2]));
      }
      grupo.appendChild(termino);
      grupo.appendChild(valor);
      datos.appendChild(grupo);
    });

    ponerEnlace($('gracias-whatsapp'), numeroWhatsApp()
      ? N.enlaceWhatsApp(numeroWhatsApp(), 'Hola, hice el pedido ' + pedido.numero + ' en ' + config.nombreTienda + '.')
      : '');
  }

  /* ==========================================================================
     Avisos breves
     ========================================================================== */

  // opciones: { icono, accion, ruta, duracion }. La acción es un enlace a una ruta de la tienda
  function avisar(texto, opciones) {
    const caja = $('avisos');
    const aviso = clonar('plantilla-aviso');
    const accion = aviso.querySelector('.aviso__accion');
    let reloj = 0;

    const quitar = function () {
      window.clearTimeout(reloj);
      if (aviso.parentNode) aviso.parentNode.removeChild(aviso);
    };
    const contar = function () {
      window.clearTimeout(reloj);
      reloj = window.setTimeout(quitar, opciones.duracion || 4000);
    };
    const pausar = function () { window.clearTimeout(reloj); };

    ponerIcono(aviso.querySelector('svg'), opciones.icono);
    aviso.classList.toggle('aviso--error', opciones.icono === 'error');
    aviso.querySelector('.aviso__texto').textContent = texto;
    if (opciones.accion) {
      accion.textContent = opciones.accion;
      accion.href = opciones.ruta;
      accion.hidden = false;
      accion.addEventListener('click', function () { window.setTimeout(quitar, 0); });
    }
    aviso.addEventListener('mouseenter', pausar);
    aviso.addEventListener('mouseleave', contar);
    aviso.addEventListener('focusin', pausar);
    aviso.addEventListener('focusout', contar);

    // El mismo aviso no se repite en pantalla, y nunca hay más de dos
    Array.prototype.slice.call(caja.children).forEach(function (otro) {
      if (otro.querySelector('.aviso__texto').textContent === texto) caja.removeChild(otro);
    });
    while (caja.children.length > 1) caja.removeChild(caja.firstChild);
    caja.appendChild(aviso);
    contar();
  }

  // Retira los avisos, menos los de error (p. ej. que el pedido no se pudo enviar)
  function limpiarAvisos() {
    Array.prototype.slice.call($('avisos').children).forEach(function (aviso) {
      if (!aviso.classList.contains('aviso--error')) $('avisos').removeChild(aviso);
    });
  }

  /* ==========================================================================
     Arranque
     ========================================================================== */

  // Solo dígitos y con largo de teléfono; si no, es como si no hubiera WhatsApp
  function numeroWhatsApp() {
    const digitos = config.contacto.whatsapp.replace(/\D/g, '');
    return digitos.length >= 8 && digitos.length <= 15 ? digitos : '';
  }

  function pintarTienda() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-nombre-tienda]'), function (elemento) {
      elemento.textContent = config.nombreTienda;
    });
    $('marca').setAttribute('aria-label', config.nombreTienda + ', ir al inicio');
    $('pie-anio').textContent = String(new Date().getFullYear());

    // La parte del lema que va después de la primera coma se pinta en maíz
    const corte = config.lema.indexOf(', ');
    const lema = $('lema');
    vaciar(lema);
    lema.appendChild(document.createTextNode(corte < 0 ? config.lema : config.lema.slice(0, corte + 2)));
    if (corte >= 0) {
      const realce = document.createElement('span');
      realce.className = 'presentacion__realce';
      realce.textContent = config.lema.slice(corte + 2);
      lema.appendChild(realce);
    }

    const contacto = config.contacto;
    const enlaces = [
      ['WhatsApp', numeroWhatsApp() && N
        ? N.enlaceWhatsApp(numeroWhatsApp(), 'Hola, tengo una consulta sobre ' + config.nombreTienda + '.') : ''],
      ['Instagram', enlaceSeguro(contacto.instagram)],
      ['Facebook', enlaceSeguro(contacto.facebook)],
      ['TikTok', enlaceSeguro(contacto.tiktok)]
    ].filter(function (par) { return par[1]; });
    enlaces.forEach(function (par) {
      const item = document.createElement('li');
      const enlace = document.createElement('a');
      enlace.className = 'pie__enlace';
      enlace.href = par[1];
      enlace.target = '_blank';
      enlace.rel = 'noopener noreferrer';
      enlace.textContent = par[0];
      item.appendChild(enlace);
      $('lista-contacto').appendChild(item);
    });
    $('pie-contacto').hidden = !enlaces.length;
    ['instagram', 'facebook', 'tiktok'].forEach(function (red) {
      if (contacto[red] && !enlaceSeguro(contacto[red])) {
        console.warn('[Kbal] El enlace de ' + red + ' en configuracion.js no se muestra: debe empezar con https://');
      }
    });
  }

  function mostrarErrorDeCarga() {
    $('catalogo').hidden = true;
    $('catalogo-error').hidden = false;
  }

  function cargarProductos() {
    if (!Array.isArray(window.KBAL_PRODUCTOS) || !Array.isArray(window.KBAL_CATEGORIAS)) {
      mostrarErrorDeCarga();
      return;
    }
    const catalogo = N.prepararCatalogo(window.KBAL_PRODUCTOS, window.KBAL_CATEGORIAS);
    catalogo.avisos.forEach(function (aviso) { console.warn('[Kbal] ' + aviso); });
    productos = catalogo.productos;
    categorias = catalogo.categorias;
    catalogoListo = true;
    pintarCategorias();
    carrito = leerCarrito();
  }

  function prepararPagina() {
    $('saltar').addEventListener('click', function (evento) {
      evento.preventDefault(); // la dirección de la página no cambia
      $('contenido').focus();
    });

    document.addEventListener('click', function (evento) {
      const objetivo = evento.target;
      // El segundo clic de un doble clic no debe caer en lo que había detrás de una ventana recién cerrada
      if (evento.detail > 1 && Date.now() - ventanaCerrada < 500) {
        evento.preventDefault();
        evento.stopPropagation();
        return;
      }
      ultimoActivador = objetivo.closest ? objetivo.closest('a, button') : null;
    }, true);

    // Escape para navegadores sin showModal(); en los demás lo resuelve el propio <dialog>
    document.addEventListener('keydown', function (evento) {
      if (evento.key === 'Escape' && dialogoActivo && dialogoActivo.classList.contains('dialogo--manual')) {
        cerrarVentana(dialogoActivo);
      }
    });

    // Se anota el desplazamiento para recuperarlo al recargar o al volver desde otra página
    window.addEventListener('pagehide', function () {
      guardar('sessionStorage', CLAVE_POSICION, { entrada: indice, y: window.pageYOffset });
    });
  }

  function arrancar() {
    pintarTienda();
    if (!N) {
      mostrarErrorDeCarga();
      return;
    }
    $('franja-demo').hidden = N.pedidosConfigurados(config.pedidos);

    const guardado = leerGuardado('sessionStorage', CLAVE_ULTIMO);
    if (esObjeto(guardado) && esPedido(guardado.pedido)) {
      ultimoPedido = { pedido: guardado.pedido, demo: guardado.demo === true };
    }

    cargarProductos();
    prepararPagina();
    prepararDialogo($('ventana-producto'));
    prepararDialogo($('panel-carrito'));
    prepararCatalogo();
    prepararVentanaProducto();
    prepararCarrito();
    prepararPago();
    pintarCarrito();

    // Las posiciones las maneja la tienda: el navegador no sabe qué vista estaba abierta
    if ('scrollRestoration' in window.history) window.history.scrollRestoration = 'manual';
    const estado = window.history.state;
    if (estado && typeof estado.kbal === 'number') {
      indice = estado.kbal;
      vistaPrevia = estado.previa || '';
      const posicion = leerGuardado('sessionStorage', CLAVE_POSICION);
      if (esObjeto(posicion) && posicion.entrada === indice) posiciones[indice] = Number(posicion.y) || 0;
    } else {
      marcarEntrada();
    }
    window.addEventListener('hashchange', alCambiarHash);
    aplicarRuta('inicio');
  }

  arrancar();
})();
