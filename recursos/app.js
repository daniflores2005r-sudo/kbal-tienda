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
        proveedor: texto(pedidos.proveedor, 'web3forms'),
        web3formsClave: texto(pedidos.web3formsClave, ''),
        correo: texto(pedidos.correo, ''),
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
  const CLAVE_EN_DUDA = 'kbal.pedidoEnDuda.v1';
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

  let contacto = {};              // WhatsApp y redes de la tienda, ya revisados

  let intentoEnvio = false;       // ya se pulsó «Confirmar pedido»: los campos se revisan al salir de ellos
  let enviando = false;
  let pendiente = null;           // { pedido, dudoso, hora, dudas }: el que aún no se confirma. dudoso = quizá sí llegó
  let dudasSinGuardar = null;     // los pedidos en duda, si no caben en localStorage
  let ultimoPedido = null;        // { pedido, demo } de la confirmación

  /* ==========================================================================
     Utilidades de DOM
     ========================================================================== */

  function $(id) {
    return document.getElementById(id);
  }

  function menosMovimiento() {
    return Boolean(window.matchMedia) && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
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

  // «Talla: XXL» no se parte entre dos renglones, salvo que ni sola quepa en uno
  function ponerOpciones(elemento, texto) {
    vaciar(elemento);
    elemento.hidden = !texto;
    texto.split(' · ').forEach(function (par, i) {
      const trozo = document.createElement('span');
      trozo.className = 'pareja';
      trozo.textContent = par;
      if (i) elemento.appendChild(document.createTextNode(' · '));
      elemento.appendChild(trozo);
    });
  }

  // Lo que no se parte entre dos renglones en un nombre: «3 en 1», una cifra con su unidad («40 W», «3 × 3 m») y un
  // modelo con guion («TK-662Pro»)
  const JUNTOS = /(\d+ en \d+|\d[\d.,]*(?: [x×] \d[\d.,]*)* (?:W|V|L|g|kg|ml|mAh|kVA|cm|m)(?![\wÀ-ÿ])|[^\s-]+(?:-[^\s-]+)+)/;

  function ponerNombre(elemento, nombre) {
    vaciar(elemento);
    nombre.split(JUNTOS).forEach(function (texto, i) {
      let trozo = document.createTextNode(texto);
      if (i % 2 && texto.length <= 14) { // en las posiciones impares va lo que hay que dejar junto
        trozo = document.createElement('span');
        trozo.className = 'junto';
        trozo.textContent = texto;
      }
      elemento.appendChild(trozo);
    });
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

  const ICONOS_CATEGORIA = ['tecnologia', 'hogar', 'cocina', 'ecologicos', 'cuidado-personal', 'ropa-accesorios',
    'oficina', 'deportes-gym', 'auto', 'mascotas', 'juguetes', 'salud', 'herramientas', 'viaje'];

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
    if (opciones.primero) imagen.setAttribute('fetchpriority', 'high');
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
  const fichasDe = {};            // y cuántas fichas había pintadas: sin ellas la página no alcanza para volver ahí
  let ultimaPosicion = 0;         // último desplazamiento del catálogo
  let ultimasFichas = 0;          // y las fichas que había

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

  // deBusqueda: la entrada nació al empezar una búsqueda
  function marcarEntrada(deBusqueda) {
    try {
      window.history.replaceState({ kbal: indice, previa: vistaPrevia, buscar: busqueda, deBusqueda: Boolean(deBusqueda) }, '');
    } catch (error) { /* sin historial, las ventanas se cierran hacia el catálogo */ }
  }

  // Una entrada nueva sin cambiar de página: «atrás» vuelve a lo que el cliente veía
  function abrirEntrada(deBusqueda) {
    anotarPosicion();
    indice += 1;
    vistaPrevia = vista;
    try {
      window.history.pushState(null, '', '#/');
      marcarEntrada(deBusqueda);
    } catch (error) { indice -= 1; }
  }

  // Antes de salir de una entrada se anota hasta dónde iba el cliente
  function anotarPosicion() {
    posiciones[indice] = window.pageYOffset;
    fichasDe[indice] = pintadas;
    if (vista !== 'catalogo') return;
    ultimaPosicion = window.pageYOffset;
    ultimasFichas = pintadas;
  }

  // «Atrás» o «adelante»: la entrada a la que se llega ya tiene su número, su búsqueda y su posición
  function alVolver() {
    const estado = window.history.state;
    if (!estado || typeof estado.kbal !== 'number' || estado.kbal === indice) return;
    anotarPosicion();
    indice = estado.kbal;
    vistaPrevia = estado.previa || '';
    ponerBusqueda(typeof estado.buscar === 'string' ? estado.buscar : '');
    aplicarRuta('historial');
    if (vista === 'catalogo' && !dialogoActivo && posiciones[indice] !== undefined) window.scrollTo(0, posiciones[indice]);
  }

  // Un enlace a otra ruta es una entrada nueva
  function alCambiarHash() {
    const estado = window.history.state;
    if (estado && typeof estado.kbal === 'number') { // la abrió «atrás» o «adelante»
      alVolver();
      return;
    }
    if (!REVISAR && pideRevisar()) { // el dueño lo escribió con la tienda ya abierta
      window.location.reload();
      return;
    }
    anotarPosicion();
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
    // «Atrás» después de comprar: no se detiene en el carrito, que ya quedó vacío
    if (ruta.tipo === 'carrito' && vista === 'gracias' && origen === 'historial' && !carrito.length) {
      if (indice > 0) window.history.back();
      else reemplazarRuta('#/');
      return undefined;
    }

    const nueva = ruta.tipo === 'pagar' || ruta.tipo === 'gracias' ? ruta.tipo : 'catalogo';
    const anterior = vista;
    const cambiaVista = nueva !== anterior;
    const categoriaAnterior = categoriaActiva;
    if (ruta.tipo === 'catalogo') categoriaActiva = 'todos';
    if (ruta.tipo === 'categoria') categoriaActiva = ruta.id;

    const deseado = producto ? $('ventana-producto') : (ruta.tipo === 'carrito' ? $('panel-carrito') : null);
    if (dialogoActivo && dialogoActivo !== deseado) cerrarPorRuta(!cambiaVista);

    if (cambiaVista) mostrarVista(nueva);
    if (nueva === 'catalogo') { // con las fichas que hagan falta para el desplazamiento de más abajo
      const anotadas = origen === 'historial' || origen === 'inicio' ? fichasDe[indice] : 0;
      const deAntes = cambiaVista && anterior !== 'gracias' && !irArriba ? ultimasFichas : 0;
      pintarCatalogo(anotadas || deAntes);
    }
    if (nueva === 'pagar') pintarResumen();
    if (nueva === 'gracias') pintarGracias();

    // Desplazamiento y foco
    if (origen === 'inicio') {
      if (posiciones[indice]) window.scrollTo(0, posiciones[indice]);
      if (nueva !== 'catalogo') enfocar($('titulo-' + nueva));
    } else if (nueva !== 'catalogo') {
      if (cambiaVista) {
        // Al regresar al pago («Editar carrito» y volver), el cliente sigue donde iba
        const regresa = nueva === 'pagar' && origen === 'historial' && posiciones[indice] !== undefined;
        window.scrollTo(0, regresa ? posiciones[indice] : 0);
        enfocar(regresa ? $('boton-carrito') : $('titulo-' + nueva));
      }
    } else if (cambiaVista) {
      const y = origen === 'historial' && posiciones[indice] !== undefined ? posiciones[indice]
        : (anterior === 'gracias' || irArriba ? 0 : ultimaPosicion);
      window.scrollTo(0, y);
      if (!deseado) enfocar((categoriaActiva !== 'todos' && $('rotulo-titulo')) || $('lema'));
    } else if (irArriba) {
      window.scrollTo(0, 0);
    } else if (categoriaAnterior !== categoriaActiva && !deseado) {
      if (origen === 'historial' && posiciones[indice] !== undefined) window.scrollTo(0, posiciones[indice]);
      else if (categoriaActiva === 'todos') { // «Todos» enseña la lista: la portada queda arriba
        mostrarResultados(true);
        if (origen === 'avance') enfocar($('titulo-productos')); // con el teclado se sigue desde la lista
      } else window.scrollTo(0, 0); // la categoría se abre desde su cabecera
    }
    irArriba = false;

    if (producto && (dialogoActivo !== deseado || seleccion.producto !== producto)) prepararProducto(producto);
    if (deseado && dialogoActivo !== deseado) abrirDialogo(deseado, origen);
    if (producto) window.setTimeout(acercarFicha, 100);
    medir();
    ponerTitulo(ruta.tipo, producto);
    if (nueva === 'pagar' && errorSinVer) {
      errorSinVer = false;
      // Otra pestaña pudo confirmar la compra mientras tanto: entonces ya no hay duda
      if (!pendiente || !pendiente.dudoso || pedidosEnDuda().length) senalarErrorEnvio();
    }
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
    let titulo = tienda + ' — Tienda en línea en El Salvador';
    if (producto) titulo = producto.nombre + ' — ' + tienda;
    else if (tipo === 'pagar') titulo = 'Finalizar pedido — ' + tienda;
    else if (tipo === 'gracias') titulo = (ultimoPedido.demo ? 'Pedido de prueba — ' : 'Pedido recibido — ') + tienda;
    else if (categoriaActiva !== 'todos') titulo = nombreCategoria(categoriaActiva) + ' — ' + tienda;
    document.title = titulo;
  }

  /* ---------- Ventanas (<dialog>): producto y carrito ----------
     La ruta manda: abrir una ventana es ir a su ruta y cerrarla es salir de ella. El ✕, Escape, el toque
     fuera y los botones pasan todos por alCerrarDialogo, que sale de la ruta una única vez. */

  let ultimoActivador = null;     // último enlace o botón pulsado (Safari no les da el foco)
  let volverAlCatalogo = false;   // «Seguir comprando» desde un carrito abierto en la vista de pago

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

  // Lo que la hoja de estilos no puede saber: si el resumen del pedido tiene más productos de los que se ven (lo dice
  // una sombra) y el alto de la ventana abierta (con él la centra en pantallas grandes)
  function medir() {
    const resumen = $('resumen');
    resumen.classList.toggle('resumen--largo', resumen.scrollHeight > resumen.clientHeight + 1);
    if (!dialogoActivo) return;
    dialogoActivo.style.removeProperty('--alto');
    dialogoActivo.style.setProperty('--alto', dialogoActivo.offsetHeight + 'px');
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
      else if (seleccion) {
        completarFichas(resultados.indexOf(seleccion.producto) + 1);
        destino = document.querySelector('[data-prueba="ficha-' + seleccion.producto.id + '"] a');
      }
    }
    if (destino) enfocar(destino);
  }

  function alCerrarDialogo(dialogo) {
    if (dialogoActivo !== dialogo) return; // ya lo cerró la ruta
    dialogoActivo = null;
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

  // Con cientos de productos, pintarlos todos de una vez hace esperar en un teléfono sencillo: se pinta la primera
  // tanda y las demás se agregan al acercarse al final. Tras unas cuantas seguidas hace falta tocar «Ver más
  // productos»; si no, nunca se alcanzaría el pie de la página
  const FICHAS_POR_TANDA = 48;    // llena las filas de 2, 3 y 4 columnas
  const TANDAS_SEGUIDAS = 3;

  let catalogoPintado = '';       // filtros con los que se pintó la cuadrícula por última vez
  let resultados = [];            // los productos que cumplen esos filtros
  let pintadas = 0;               // cuántos de ellos ya tienen su ficha en la cuadrícula
  let vigia = null;               // avisa que el final de la cuadrícula está cerca de la pantalla
  let tituloDicho = 'Productos';  // lo último que se anunció al cambiar de categoría

  function nombreCategoria(id) {
    const categoria = categorias.find(function (c) { return c.id === id; });
    return categoria ? categoria.nombre : 'Todos';
  }

  function tieneProductos(categoria) {
    return productos.some(function (producto) { return producto.categoria === categoria.id; });
  }

  // El producto recortado que representa a la categoría, delante de su ícono. Si no abre (o la categoría no tiene
  // imagen), queda el ícono
  function ponerFigura(caja, ruta, lado) {
    const imagen = document.createElement('img');
    if (!caja) return imagen; // un index.html anterior no la trae
    imagen.alt = '';
    imagen.width = lado;
    imagen.height = lado;
    imagen.decoding = 'async';
    imagen.loading = 'lazy'; // así el navegador da por cargada la página antes, sin esperar a las de más abajo
    imagen.addEventListener('load', function () { caja.classList.add('con-figura'); });
    imagen.addEventListener('error', function () { if (imagen.parentNode === caja) caja.removeChild(imagen); });
    caja.appendChild(imagen);
    imagen.src = ruta;
    return imagen;
  }

  // Una categoría sin productos no sale en la lista: el cliente entraría para no encontrar nada
  function pintarCategorias() {
    const lista = $('lista-categorias');
    vaciar(lista);
    const todos = { id: 'todos', nombre: 'Todos', imagen: 'imagenes/categorias/todos.webp' };
    [todos].concat(categorias.filter(tieneProductos)).forEach(function (categoria) {
      const item = clonar('plantilla-categoria');
      const enlace = item.querySelector('a');
      enlace.href = rutaCategoria(categoria.id);
      enlace.setAttribute('data-prueba', 'categoria-' + categoria.id);
      enlace.setAttribute('data-categoria', categoria.id);
      ponerIcono(enlace.querySelector('svg'), iconoCategoria(categoria.id));
      enlace.querySelector('.categorias__nombre').textContent = categoria.nombre;
      if (categoria.imagen) ponerFigura(enlace.querySelector('.categorias__figura'), categoria.imagen, 96);
      lista.appendChild(item);
    });
  }

  // Recién publicada, el navegador puede tener guardado un index.html anterior: sin la mesa, el rótulo ni el estante,
  // la tienda abre y vende igual

  // En la portada, los productos de la mesa que ya no se venden dejan su lugar
  function pintarMesa() {
    if (!$('mesa')) return;
    const quitar = function (enlace) {
      enlace.parentNode.hidden = true;
      $('mesa').hidden = !$('mesa').querySelector('li:not([hidden])');
    };
    Array.prototype.forEach.call(document.querySelectorAll('[data-mesa]'), function (enlace) {
      const producto = buscarProducto(enlace.getAttribute('data-mesa'));
      const foto = enlace.querySelector('img');
      if (producto) foto.alt = producto.nombre;
      // Si su foto no abre, mejor un hueco que su nombre encima de los demás
      foto.addEventListener('error', function () { quitar(enlace); });
      if (!producto || !producto.disponible || (foto.complete && !foto.naturalWidth)) quitar(enlace);
    });
    $('ver-catalogo').hidden = !productos.length;
    $('ver-catalogo').textContent = 'Ver los ' + plural(productos.length, 'producto', 'productos');
  }

  // Una categoría abre con su propia cabecera (tinte, producto, nombre y cuántos hay) en lugar de la portada
  function pintarRotulo() {
    if (!$('rotulo')) return;
    const enCategoria = categoriaActiva !== 'todos';
    $('presentacion').hidden = enCategoria;
    $('rotulo').hidden = !enCategoria;
    $('catalogo').classList.toggle('catalogo--categoria', enCategoria);
    if (!enCategoria) return;
    $('rotulo-titulo').textContent = nombreCategoria(categoriaActiva);
    $('rotulo-conteo').textContent = plural(resultados.length, 'producto', 'productos') +
      (busqueda.trim() ? ' con "' + busqueda.trim() + '"' : '');
    if ($('rotulo').getAttribute('data-categoria') === categoriaActiva) return;
    $('rotulo').setAttribute('data-categoria', categoriaActiva);
    const caja = $('rotulo-producto');
    const imagen = categorias.find(function (c) { return c.id === categoriaActiva; }).imagen;
    vaciar(caja);
    caja.classList.remove('con-figura');
    if (!imagen) return;
    // Primero la chica, que ya se bajó para la lista. La misma en grande termina en «-g»: al llegar toma su lugar, y si
    // no está, se queda la chica
    const figura = ponerFigura(caja, imagen, 220);
    const rutaGrande = imagen.replace(/(\.\w+)$/, '-g$1');
    const grande = new Image();
    grande.setAttribute('fetchpriority', 'high'); // antes que las fotos de los productos
    grande.addEventListener('load', function () {
      figura.decoding = 'sync'; // el cambio no parpadea
      figura.src = rutaGrande;
    });
    grande.src = rutaGrande;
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
    ponerNombre(item.querySelector('.ficha-producto__nombre'), producto.nombre);

    porPrueba(item, 'precio').textContent = N.formatearPrecio(producto.precio);
    parte(item, 'oferta').hidden = !producto.precioAnterior;
    if (producto.precioAnterior) {
      item.querySelector('.precio-anterior').textContent = N.formatearPrecio(producto.precioAnterior);
    }

    // Agregar es un «+»; si antes hay que elegir talla, color…, el botón lo dice con letras
    const elegir = producto.disponible && conOpciones;
    parte(item, 'accion').textContent = !producto.disponible ? 'Agotado' : (elegir ? 'Elegir' : 'Agregar');
    parte(item, 'accion').classList.toggle('visualmente-oculto', !elegir);
    boton.classList.toggle('boton-redondo--elegir', elegir);
    ponerIcono(boton, !producto.disponible ? 'menos' : (elegir ? 'opciones' : 'mas'));
    boton.disabled = !producto.disponible;
    boton.setAttribute('aria-label', !producto.disponible ? 'Agotado: ' + producto.nombre
      : (conOpciones ? 'Elegir opciones de ' + producto.nombre : 'Agregar ' + producto.nombre + ' al carrito'));
    return item;
  }

  // El estante de la portada: productos baratos en una fila que se desliza de lado
  const TOPE_ESTANTE = 1500;      // centavos
  const FICHAS_DEL_ESTANTE = 12;
  const ESTANTE_A_LA_VISTA = 5;   // las que caben en una computadora
  const ESTANTE_DESDE = 100;      // con un catálogo más corto, el estante repetiría lo que se ve justo debajo

  // Uno de cada categoría por vuelta, para que la fila muestre de todo; dentro de cada una, en el orden del catálogo
  function escogerParaEstante() {
    const baratos = N.filtrarProductos(productos, {}).filter(function (p) { return p.disponible && p.precio < TOPE_ESTANTE; });
    const grupos = categorias.map(function (categoria) {
      return baratos.filter(function (producto) { return producto.categoria === categoria.id; });
    });
    const escogidos = [];
    for (let vuelta = 0; vuelta < FICHAS_DEL_ESTANTE; vuelta += 1) {
      grupos.forEach(function (grupo) { if (grupo[vuelta]) escogidos.push(grupo[vuelta]); });
    }
    return escogidos.slice(0, FICHAS_DEL_ESTANTE);
  }

  function pintarEstante() {
    const estante = $('estante');
    const escogidos = estante && productos.length >= ESTANTE_DESDE ? escogerParaEstante() : [];
    if (escogidos.length < FICHAS_DEL_ESTANTE) return;
    $('estante-tope').textContent = N.formatearPrecio(TOPE_ESTANTE).replace(/\.00$/, '');
    const fila = $('estante-fila');
    const agregarFichas = function (cuales) {
      cuales.forEach(function (producto) {
        const item = crearFicha(producto);
        item.querySelector('article').setAttribute('data-prueba', 'estante-' + producto.id);
        fila.appendChild(item);
      });
    };
    agregarFichas(escogidos.slice(0, ESTANTE_A_LA_VISTA));
    estante.hidden = false;
    fila.addEventListener('click', alTocarFicha);

    // Flechas para el ratón: pasan casi una pantalla de fichas y se apagan en los extremos
    const antes = $('estante-antes');
    const despues = $('estante-despues');
    const revisar = function () {
      antes.setAttribute('aria-disabled', String(fila.scrollLeft < 8));
      despues.setAttribute('aria-disabled', String(fila.scrollLeft + fila.clientWidth > fila.scrollWidth - 8));
    };
    const pasar = function (sentido) {
      fila.scrollBy({ left: sentido * fila.clientWidth * 0.8, behavior: menosMovimiento() ? 'auto' : 'smooth' });
    };
    antes.addEventListener('click', function () { pasar(-1); });
    despues.addEventListener('click', function () { pasar(1); });
    fila.addEventListener('scroll', revisar, { passive: true });
    antes.setAttribute('aria-disabled', 'true');

    // «Ver más» baja a la lista completa, del más barato al más caro
    $('estante-mas').addEventListener('click', function () {
      orden = 'precio-asc';
      $('ordenar').value = orden;
      if (busqueda) verTodo(); // lo buscado taparía lo que promete el botón
      else {
        abrirEntrada(); // «atrás» vuelve al estante, no sale de la tienda
        pintarCatalogo();
      }
      mostrarResultados(true);
      enfocar($('titulo-productos')); // no la lista de orden: en iPhone se abriría su menú
    });

    // Las demás llegan al asomarse la cuarta. En el teléfono, eso es al empezar a deslizar la fila: quien pasa de largo
    // no gasta datos en fotos que no ve
    const completar = function () {
      const lugar = fila.scrollLeft;
      agregarFichas(escogidos.slice(ESTANTE_A_LA_VISTA));
      // Safari la corría sola unas fichas. Si no se movió no se toca: en Android daría un tirón a media deslizada
      if (fila.scrollLeft !== lugar) fila.scrollLeft = lugar;
    };
    if (!('IntersectionObserver' in window)) {
      completar();
      return;
    }
    const mirador = new window.IntersectionObserver(function (avisos) {
      if (!avisos.some(function (aviso) { return aviso.isIntersecting; })) return;
      mirador.disconnect();
      completar();
    }, { rootMargin: '-80px 0px' });
    mirador.observe(fila.children[3]);
  }

  // Para ?revisar: con pocos productos por debajo del tope, la franja no sale y el dueño debe saber por qué
  function avisoDelEstante() {
    if (!$('estante') || !$('estante').hidden || productos.length < ESTANTE_DESDE) return [];
    return ['La franja «Por menos de ' + N.formatearPrecio(TOPE_ESTANTE).replace(/\.00$/, '') + '» no sale en la portada: ' +
      'hacen falta ' + FICHAS_DEL_ESTANTE + ' productos disponibles por debajo de ese precio. Sube TOPE_ESTANTE en recursos/app.js.'];
  }

  // Agrega fichas al final, por tandas completas, hasta tener al menos esas. Las que ya están no se tocan
  function completarFichas(minimo) {
    const hasta = Math.min(Math.ceil(minimo / FICHAS_POR_TANDA) * FICHAS_POR_TANDA, resultados.length);
    if (hasta > pintadas) {
      const fragmento = document.createDocumentFragment();
      resultados.slice(pintadas, hasta).forEach(function (producto) { fragmento.appendChild(crearFicha(producto)); });
      $('cuadricula').appendChild(fragmento);
      pintadas = hasta;
    }
    vigilarFinal();
  }

  // Lo que falta llega solo o con el botón. Cuál de los dos toca depende únicamente de las tandas que hay: así, al
  // volver a una entrada del historial, la página queda igual que estaba
  function vigilarFinal() {
    const faltan = pintadas < resultados.length;
    const tandas = pintadas / FICHAS_POR_TANDA;
    const boton = $('ver-mas'); // recién publicada, el navegador puede tener guardado un index.html que no lo trae
    const solas = Boolean(vigia) && (!boton || tandas % (TANDAS_SEGUIDAS + 1) !== 0);
    if (boton) boton.hidden = !faltan || solas;
    if (!vigia) return;
    vigia.disconnect(); // y al vigilar de nuevo avisa enseguida si el final sigue cerca
    if (faltan && solas) vigia.observe($('cuadricula').lastElementChild);
  }

  // Al cerrar la ventana de un producto el foco pasa a su ficha. Quien entró por un enlace quizá aún no la tiene: se
  // llega a ella por tandas mientras mira la ventana, para que no espere al cerrarla
  function acercarFicha() {
    if (dialogoActivo !== $('ventana-producto') || resultados.indexOf(seleccion.producto) < pintadas) return;
    if (abridor && abridor.offsetParent) return; // se abrió desde la mesa o el estante: el foco vuelve ahí
    completarFichas(pintadas + FICHAS_POR_TANDA);
    window.setTimeout(acercarFicha, 100);
  }

  // minimo: las fichas que había en el lugar al que se vuelve
  function pintarCatalogo(minimo) {
    if (!catalogoListo) return;
    const filtros = { categoria: categoriaActiva, busqueda: busqueda, orden: orden };
    const huella = JSON.stringify(filtros);
    if (huella === catalogoPintado) { // abrir una ventana no vuelve a pintar lo de atrás
      if (minimo > pintadas) completarFichas(minimo);
      return;
    }
    catalogoPintado = huella;

    resultados = N.filtrarProductos(productos, filtros);
    vaciar($('cuadricula'));
    pintadas = 0;
    completarFichas(minimo > FICHAS_POR_TANDA ? minimo : FICHAS_POR_TANDA);
    $('cuadricula').hidden = !resultados.length;

    $('contador-resultados').textContent = plural(resultados.length, 'producto', 'productos');
    const titulo = categoriaActiva === 'todos' ? 'Productos' : nombreCategoria(categoriaActiva);
    if (tituloDicho !== titulo) $('voz').textContent = titulo; // el de la lista no cambia: el nombre ya va en la cabecera
    tituloDicho = titulo;
    $('sin-resultados').hidden = resultados.length > 0;
    if (!resultados.length) {
      const termino = busqueda.trim();
      $('sin-resultados-titulo').textContent = termino
        ? 'No encontramos productos para "' + termino + '"'
        : 'Todavía no hay productos' + (categoriaActiva === 'todos' ? '' : ' en esta categoría');
      ponerTexto($('sin-resultados-texto'), termino ? 'Prueba con otra palabra o mira todo el catálogo.'
        : (categoriaActiva === 'todos' ? '' : 'Mientras tanto, mira los demás productos.'));
      $('ver-todos').hidden = !termino && categoriaActiva === 'todos';
    }
    $('catalogo').classList.remove('catalogo--cargando');
    pintarRotulo();
    marcarCategoria();
  }

  // Lleva a la barra de resultados si quedó tapada arriba (o siempre, con forzar)
  function mostrarResultados(forzar) {
    const arriba = $('resultados').getBoundingClientRect().top;
    const cabecera = $('cabecera-barra').getBoundingClientRect().height;
    if (forzar || arriba < cabecera) window.scrollTo(0, window.pageYOffset + arriba - cabecera - 16);
  }

  function ponerBusqueda(termino) {
    busqueda = termino;
    if ($('buscar').value !== termino) $('buscar').value = termino;
    $('borrar-busqueda').hidden = !termino;
    $('buscador').classList.toggle('buscador--lleno', Boolean(termino));
  }

  // enOtraEntrada: «atrás» vuelve a lo que se buscaba antes
  function buscar(termino, enOtraEntrada) {
    const cambio = termino !== busqueda;
    // Quien borra y busca otra cosa sigue en la misma entrada: si no, «atrás» no haría nada una vez por cada búsqueda
    const deBusqueda = Boolean(window.history.state && window.history.state.deBusqueda);
    const empieza = Boolean(termino.trim()) && !busqueda.trim() && !deBusqueda;
    ponerBusqueda(termino);
    if (!cambio || vista !== 'catalogo') return;
    // Se busca en toda la tienda: la categoría vuelve a «Todos». Es una entrada nueva: «atrás» quita la búsqueda
    if (empieza || enOtraEntrada) {
      abrirEntrada(empieza);
      aplicarRuta('reemplazo');
    } else {
      marcarEntrada(deBusqueda);
      if (termino.trim() && categoriaActiva !== 'todos') reemplazarRuta('#/');
      else pintarCatalogo();
    }
    // La portada (y en el teléfono también el teclado) taparía los resultados
    const lejos = $('resultados').getBoundingClientRect().top > window.innerHeight * 0.35;
    mostrarResultados(Boolean(termino.trim()) && lejos);
  }

  // Toda la tienda, sin búsqueda ni categoría. Es una entrada nueva: «atrás» vuelve a lo que el cliente veía
  function verTodo() {
    if (window.location.hash === '#/') {
      buscar('', true);
      return;
    }
    ponerBusqueda('');
    navegar('#/');
  }

  // El botón de una ficha, esté en el estante o en la cuadrícula
  function alTocarFicha(evento) {
    const boton = evento.target.closest('button');
    if (!boton) return;
    const producto = buscarProducto(boton.closest('article').getAttribute('data-id'));
    if (!producto) return;
    if (producto.opciones.length) {
      navegar(rutaProducto(producto.id));
      return;
    }
    if (agregar(producto, {}, 1)) marcarAgregado(boton);
    apartarAvisos(boton);
  }

  // El «+» se vuelve un visto por un momento: el toque se nota ahí mismo, donde está el dedo
  function marcarAgregado(boton) {
    boton.classList.add('boton-redondo--hecho');
    ponerIcono(boton, 'check');
    window.clearTimeout(Number(boton.getAttribute('data-reloj')));
    boton.setAttribute('data-reloj', String(window.setTimeout(function () {
      boton.classList.remove('boton-redondo--hecho');
      ponerIcono(boton, 'mas');
    }, 1200)));
  }

  function prepararCatalogo() {
    const entrada = $('buscar');
    let reloj = 0;
    const buscarYa = function () {
      window.clearTimeout(reloj);
      reloj = 0;
      buscar(entrada.value);
    };
    entrada.addEventListener('input', function () {
      $('borrar-busqueda').hidden = !entrada.value;
      window.clearTimeout(reloj);
      reloj = window.setTimeout(buscarYa, 150);
    });
    // Si toca otra cosa antes de esos 150 ms, primero se busca: así «atrás» vuelve a los resultados
    document.addEventListener('click', function (evento) {
      if (reloj && !$('buscador').contains(evento.target)) buscarYa();
    }, true);
    // El margen que deja a la vista lo enfocado bajo la cabecera haría subir la página con cada letra del buscador
    entrada.addEventListener('focus', function () { document.documentElement.style.scrollPaddingTop = '0px'; });
    entrada.addEventListener('blur', function () { document.documentElement.style.scrollPaddingTop = ''; });
    $('buscador').addEventListener('submit', function (evento) {
      evento.preventDefault();
      buscarYa();
      entrada.blur(); // cierra el teclado del celular
      enfocar($('titulo-productos')); // y la siguiente tecla Tab cae en los resultados, no en la portada
    });
    $('borrar-busqueda').addEventListener('click', function () {
      window.clearTimeout(reloj);
      buscar('');
      enfocar(entrada);
    });

    orden = $('ordenar').value || 'destacados';
    $('ordenar').addEventListener('change', function (evento) {
      orden = evento.target.value;
      pintarCatalogo();
    });

    $('ver-todos').addEventListener('click', function () {
      window.clearTimeout(reloj);
      verTodo();
      enfocar($('titulo-productos'));
    });

    $('cuadricula').addEventListener('click', alTocarFicha);

    // En las filas que se deslizan, el teclado puede enfocar algo que casi no se ve: se lleva al principio de la fila
    [$('lista-categorias'), $('estante-fila')].forEach(function (fila) {
      if (!fila) return;
      fila.addEventListener('keyup', function (evento) {
        const item = evento.key === 'Tab' ? evento.target.closest('li') : null;
        if (!item) return;
        const lugar = item.getBoundingClientRect();
        const caja = fila.getBoundingClientRect();
        if (lugar.left < caja.left || lugar.right > caja.right) item.scrollIntoView({ block: 'nearest', inline: 'start' });
      });
    });

    // «Ver los 581 productos», y también «Todos» en la portada: ahí ya está elegido y su enlace no lleva a otra parte
    const bajarATodos = function () {
      if (busqueda) verTodo(); // lo buscado se quita; «atrás» lo devuelve
      else abrirEntrada(); // «atrás» vuelve a la portada, no sale de la tienda
      mostrarResultados(true);
      enfocar($('titulo-productos')); // con el teclado se sigue desde la lista
    };
    if ($('ver-catalogo')) $('ver-catalogo').addEventListener('click', bajarATodos);
    $('lista-categorias').addEventListener('click', function (evento) {
      const enlace = evento.target.closest('[data-categoria="todos"]');
      if (enlace && window.location.hash === '#/' && !esClicEspecial(evento)) bajarATodos();
    });

    // Sin IntersectionObserver las tandas llegan solo con el botón
    if ('IntersectionObserver' in window) {
      vigia = new window.IntersectionObserver(function (avisos) {
        const ultima = $('cuadricula').lastElementChild;
        const cerca = avisos.some(function (aviso) { return aviso.isIntersecting && aviso.target === ultima; });
        if (cerca) completarFichas(pintadas + FICHAS_POR_TANDA);
      }, { rootMargin: '300% 0px' }); // tres pantallas antes: al deslizar nadie llega a ver el hueco
    }
    if ($('ver-mas')) $('ver-mas').addEventListener('click', function () {
      const primera = pintadas;
      completarFichas(pintadas + FICHAS_POR_TANDA);
      enfocar($('cuadricula').children[primera].querySelector('a'));
      ultimoActivador = null; // este botón no abre ventanas: al cerrar la próxima, el foco no vuelve a él
    });

    // El logotipo vuelve al inicio: toda la tienda, sin búsqueda y desde arriba
    $('marca').addEventListener('click', function (evento) {
      if (esClicEspecial(evento)) return;
      evento.preventDefault();
      window.clearTimeout(reloj);
      irArriba = window.location.hash !== '#/' || Boolean(busqueda);
      if (irArriba) verTodo();
      else window.scrollTo(0, 0);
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

    pintarImagen($('producto-imagen'), 'ventana-producto__imagen', producto, { alt: producto.nombre, lado: 400, primero: true });
    $('producto-categoria').textContent = producto.categoriaNombre;
    ponerNombre($('producto-titulo'), producto.nombre);
    $('producto-precio').textContent = N.formatearPrecio(producto.precio);
    $('producto-oferta').hidden = !producto.precioAnterior;
    $('producto-precio-anterior').textContent = producto.precioAnterior ? N.formatearPrecio(producto.precioAnterior) : '';
    ponerTexto($('producto-descuento'), producto.disponible && producto.descuento > 0 ? '-' + producto.descuento + '%' : '');
    ponerTexto($('producto-etiqueta'), producto.disponible ? producto.etiqueta : '');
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

  // Apaga − en 1 y + en el máximo. Con aria-disabled el botón no pierde el foco del teclado
  function ponerLimites(menos, mas, n) {
    menos.setAttribute('aria-disabled', String(n <= 1));
    mas.setAttribute('aria-disabled', String(n >= config.maximoPorProducto));
  }

  function prepararVentanaProducto() {
    $('cantidad-menos').addEventListener('click', function () {
      seleccion.cantidad = Math.max(1, seleccion.cantidad - 1);
      pintarCantidad();
    });
    $('cantidad-mas').addEventListener('click', function () {
      if (seleccion.cantidad >= config.maximoPorProducto) {
        avisarMaximo();
        return;
      }
      seleccion.cantidad += 1;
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
      agregar(elegido.producto, elegido.opciones, elegido.cantidad, 100);
    });
  }

  /* ==========================================================================
     Carrito
     ========================================================================== */

  function leerCarrito() {
    return N.reconciliarCarrito(leerGuardado('localStorage', CLAVE_CARRITO), productos, config.maximoPorProducto);
  }

  // Lo que el cliente había dejado en su carrito y ya no se puede pedir. Se avisa una sola vez
  function avisarPerdidos(guardado) {
    const perdidos = N.productosPerdidos(guardado, productos);
    if (!perdidos.length) return;
    guardar('localStorage', CLAVE_CARRITO, carrito);
    const cuales = perdidos.length === 1 && perdidos[0] ? '«' + perdidos[0] + '»' : plural(perdidos.length, 'producto', 'productos');
    avisar('Quitamos ' + cuales + ' de tu carrito: ' + (perdidos.length === 1 ? 'ya no está disponible' : 'ya no están disponibles'),
      { icono: 'info', accion: carrito.length && !dialogoActivo ? 'Ver carrito' : '', ruta: '#/carrito', duracion: 10000 });
  }

  function cambiarCarrito(nuevo) {
    carrito = nuevo;
    carritoSinGuardar = !guardar('localStorage', CLAVE_CARRITO, carrito);
    pintarCarrito();
    revisarPendiente();
    $('voz').textContent = $('boton-carrito').getAttribute('aria-label');
  }

  function avisarMaximo() {
    const n = config.maximoPorProducto;
    avisar(n === 1 ? 'Solo se permite 1 unidad por producto' : 'Solo se permiten ' + n + ' unidades por producto',
      { icono: 'info', accion: dialogoActivo ? '' : 'Ver carrito', ruta: '#/carrito' });
  }

  // Devuelve si se agregó todo lo pedido. demora: al cerrarse una ventana, los lectores de pantalla necesitan un momento
  // para oír el aviso
  function agregar(producto, opciones, cantidad, demora) {
    const resultado = N.agregarAlCarrito(carrito, producto, opciones, cantidad, config.maximoPorProducto);
    if (resultado.ok) {
      cambiarCarrito(resultado.carrito);
      const contador = $('contador-carrito');
      contador.classList.remove('boton-carrito__contador--late');
      void contador.offsetWidth; // reinicia la animación
      contador.classList.add('boton-carrito__contador--late');
    }
    const decir = function () {
      if (resultado.motivo === 'maximo') avisarMaximo();
      else if (resultado.ok) avisar('Agregado al carrito', { icono: 'exito', accion: 'Ver carrito', ruta: '#/carrito' });
      else if (resultado.motivo === 'no-disponible') avisar('Ese producto está agotado', { icono: 'info' });
    };
    if (demora) window.setTimeout(decir, demora);
    else decir();
    return Boolean(resultado.ok) && resultado.motivo !== 'maximo';
  }

  function crearLineaCarrito(linea) {
    const item = clonar('plantilla-linea-carrito');
    item.setAttribute('data-clave', linea.clave);
    pintarImagen(item.querySelector('.carrito__miniatura'), 'carrito__miniatura', buscarProducto(linea.id), { lado: 144 });
    ponerNombre(item.querySelector('.carrito__nombre'), linea.nombre);
    ponerOpciones(item.querySelector('.carrito__opciones'), linea.opcionesTexto);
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
    const existentes = Object.create(null); // sin nombres propios: un id puede ser «constructor»
    Array.prototype.slice.call(lista.children).forEach(function (item) {
      const clave = item.getAttribute('data-clave');
      if (resumen.lineas.some(function (l) { return l.clave === clave; })) existentes[clave] = item;
      else lista.removeChild(item);
    });
    resumen.lineas.forEach(function (linea, i) {
      const item = existentes[linea.clave] || crearLineaCarrito(linea);
      if (lista.children[i] !== item) lista.insertBefore(item, lista.children[i] || null);
      const cantidad = porPrueba(item, 'linea-cantidad');
      const cambio = cantidad.textContent && cantidad.textContent !== String(linea.cantidad);
      cantidad.setAttribute('aria-live', cambio ? 'polite' : 'off'); // el lector dice solo la cantidad que cambió
      if (cantidad.textContent !== String(linea.cantidad)) cantidad.textContent = String(linea.cantidad);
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
    revisarPendiente();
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
      const nueva = actual + (accion === 'mas' ? 1 : -1);
      if (nueva > config.maximoPorProducto) avisarMaximo();
      else if (nueva > 0) cambiarCarrito(N.cambiarCantidad(carrito, clave, nueva, config.maximoPorProducto));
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
      if (evento.key === null || evento.key === CLAVE_EN_DUDA) {
        if (!pedidosEnDuda().length) vaciar($('avisos')); // otra pestaña confirmó la compra: ya no hay duda que recordar
        revisarPendiente();
      }
    });
  }

  function crearLineaResumen(linea) {
    const item = clonar('plantilla-linea-resumen');
    pintarImagen(item.querySelector('.resumen__miniatura'), 'resumen__miniatura', buscarProducto(linea.id), { lado: 112 });
    ponerNombre(item.querySelector('.resumen__nombre'), linea.nombre);
    ponerOpciones(parte(item, 'opciones'), linea.opcionesTexto);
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
  const UN_DIA = 24 * 3600 * 1000; // después, un pedido que no se confirmó se olvida
  const departamentos = Array.isArray(window.KBAL_DEPARTAMENTOS) ? window.KBAL_DEPARTAMENTOS : [];

  let erroresVisibles = {};       // { campo: mensaje } que se muestran ahora
  let relojBorrador = 0;
  let errorSinVer = false;        // hay un error de envío que el cliente todavía no ha visto
  let ciudadesDe = '';            // departamento de la lista de ciudades que está puesta
  const ayudas = {};              // texto original de la ayuda de cada campo

  function pintarResumen() {
    const resumen = N.resumenCarrito(carrito, productos);
    const lista = $('resumen-lineas');
    vaciar(lista);
    resumen.lineas.forEach(function (linea) { lista.appendChild(crearLineaResumen(linea)); });
    const total = N.formatearPrecio(resumen.total);
    $('resumen-subtotal').textContent = N.formatearPrecio(resumen.subtotal);
    $('resumen-total').textContent = total;
    $('resumen-alternar-total').textContent = total;
    medir();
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
    ciudadesDe = $('departamento').value;
    const elegido = departamentos.find(function (d) { return d.nombre === ciudadesDe; });
    const lista = $('ciudad');
    vaciar(lista);
    agregarOpcion(lista, elegido ? 'Selecciona tu ciudad' : 'Elige primero el departamento', '');
    if (elegido) elegido.ciudades.forEach(function (ciudad) { agregarOpcion(lista, ciudad, ciudad); });
    lista.value = '';
    lista.disabled = !elegido;
  }

  // Al autocompletar, algunos navegadores cambian el departamento sin avisar
  function revisarCiudades() {
    if ($('departamento').value !== ciudadesDe) llenarCiudades();
  }

  // Lo que no cabe en un campo (una dirección pegada, por ejemplo) se corta sin más: la ayuda lo advierte
  function pintarAyuda(campo) {
    const ayuda = $('ayuda-' + campo);
    const tope = $(campo).maxLength;
    if (!ayuda || tope < 200) return;
    if (!ayudas[campo]) ayudas[campo] = ayuda.textContent;
    const lleno = $(campo).value.length >= tope;
    const texto = lleno ? 'Solo caben ' + tope + ' letras: revisa que esté completo.' : ayudas[campo];
    if (ayuda.textContent === texto) return;
    ayuda.textContent = texto;
    ayuda.classList.toggle('campo__ayuda--tope', lleno);
    if (lleno) $('voz').textContent = texto;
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
    NOMBRES_CAMPOS.forEach(pintarAyuda);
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
    $('voz').textContent = campos.length ? $('resumen-errores-titulo').textContent : '';
  }

  function enfocarCampo(campo) {
    // La ciudad no se puede tocar hasta elegir el departamento
    const entrada = $(campo).disabled ? $('departamento') : $(campo);
    const grupo = entrada.closest('.campo');
    const caja = grupo.getBoundingClientRect();
    const aLaVista = caja.top >= $('cabecera-barra').getBoundingClientRect().height && caja.bottom <= window.innerHeight;
    entrada.focus();
    // Arriba y con su etiqueta: el teclado del celular tapa la parte de abajo y Safari dejaba la etiqueta bajo la cabecera
    if (!aLaVista) grupo.scrollIntoView({ block: 'start' });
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
    // Sin el código del proveedor: si el dueño lo corrige, el cliente sigue pidiendo lo mismo
    return pedido ? JSON.stringify([pedido.cliente, pedido.lineas, pedido.total],
      function (dato, valor) { return dato === 'codigo' ? undefined : valor; }) : '';
  }

  function armarPedido(cliente) {
    const fecha = new Date();
    return N.crearPedido({
      numero: N.generarNumeroPedido(config.prefijoPedido, fecha),
      fecha: fecha,
      cliente: cliente,
      carrito: carrito,
      productos: productos,
      nombreTienda: config.nombreTienda,
      reemplaza: pedidosEnDuda().join(', ')
    });
  }

  // Números de los pedidos que quizá sí llegaron, del más viejo al más nuevo: la tienda sabrá que el siguiente los
  // reemplaza. Quedan un día en el dispositivo (solo los números, ningún dato personal) y los comparten todas las
  // pestañas: cuando una confirma la compra, ya no hay dudas en ninguna. enCamino es el que se está enviando
  function pedidosEnDuda() {
    const nota = leerDudas();
    const vale = Array.isArray(nota.numeros) && Date.now() - nota.hora < UN_DIA;
    return vale ? nota.numeros : [];
  }

  function leerDudas() {
    const nota = dudasSinGuardar || leerGuardado('localStorage', CLAVE_EN_DUDA);
    return esObjeto(nota) ? nota : {};
  }

  function otrosEnDuda(numero) {
    return pedidosEnDuda().filter(function (otro) { return otro !== numero; });
  }

  function anotarDudas(numeros, enCamino) {
    const nota = { numeros: numeros, hora: Date.now(), enCamino: enCamino || '' };
    if (!numeros.length) borrarGuardado('localStorage', CLAVE_EN_DUDA);
    dudasSinGuardar = !numeros.length || guardar('localStorage', CLAVE_EN_DUDA, nota) ? null : nota;
  }

  // Milisegundos que faltan para saber si llegó el pedido que otra pestaña está enviando (0 = ninguna envía). Dos a la
  // vez confundirían a la tienda: si el primero llega, lo de este carrito ya está pedido
  function esperaPorOtraPestana() {
    const nota = leerGuardado('localStorage', CLAVE_EN_DUDA);
    if (!esObjeto(nota) || !nota.enCamino || (pendiente && pendiente.pedido.numero === nota.enCamino)) return 0;
    const pasaron = Date.now() - nota.hora;
    return Math.abs(pasaron) < ESPERA_MAXIMA ? ESPERA_MAXIMA - pasaron : 0;
  }

  // La tienda solo entregará el pedido nuevo: el cliente debe saberlo antes de confirmarlo y al final
  function escribirReemplazo(id, numeros, resto) {
    const nuevo = document.createDocumentFragment();
    numeros.forEach(function (numero, i) {
      const reemplazado = document.createElement('strong');
      reemplazado.className = 'numero-pedido';
      reemplazado.textContent = numero;
      nuevo.appendChild(document.createTextNode(i ? ' y al ' : 'Este pedido reemplaza al '));
      nuevo.appendChild(reemplazado);
    });
    if (numeros.length) nuevo.appendChild(document.createTextNode(resto));
    const texto = $(id + '-texto');
    if (texto.textContent !== nuevo.textContent) { // si dice lo mismo no se toca: el cliente podría estar copiando un número
      vaciar(texto);
      texto.appendChild(nuevo);
    }
    $(id).hidden = !numeros.length;
  }

  // El bloque de error habla del pedido en duda; si no está a la vista, el que se va a confirmar es otro. Salvo que todo
  // vuelva a estar como en el intento anterior: va con su mismo número y no se reemplaza a sí mismo
  function pintarReemplazo() {
    let numeros = enviando || !$('error-envio').hidden ? [] : pedidosEnDuda();
    if (numeros.length && esElPendiente(pedidoActual())) numeros = otrosEnDuda(pendiente.pedido.numero);
    escribirReemplazo('aviso-reemplazo', numeros,
      ', que quizá ya nos ' + (numeros.length > 1 ? 'llegaron' : 'llegó') + '. Te entregaremos solo el nuevo.');
  }

  // Al abrir la tienda con un pedido en duda, un aviso lo dice si no está a la vista el bloque que lo explica. Si otra
  // pestaña lo está enviando, se le da tiempo de terminar
  function recordarDuda() {
    const falta = esperaPorOtraPestana();
    if (falta) {
      window.setTimeout(recordarDuda, falta);
      return;
    }
    if (enviando || !carrito.length || !pedidosEnDuda().length || (vista === 'pagar' && !$('error-envio').hidden)) return;
    avisar('No sabemos si tu último pedido llegó a la tienda',
      { icono: 'error', accion: vista === 'pagar' ? '' : 'Revisar pedido', ruta: '#/pagar', duracion: 12000 });
  }

  function anotarPendiente(pedido, dudoso, enCamino) {
    anotarDudas(otrosEnDuda(pedido.numero).concat(dudoso ? pedido.numero : []), enCamino ? pedido.numero : '');
    pendiente = { pedido: pedido, dudoso: dudoso, hora: Date.now(), dudas: dudasSinGuardar };
    guardar('sessionStorage', CLAVE_PENDIENTE, pendiente);
  }

  function olvidarPendiente() {
    pendiente = null;
    borrarGuardado('sessionStorage', CLAVE_PENDIENTE);
  }

  // ¿Es el pedido que aún no se confirma, con el mismo carrito y los mismos datos? Entonces conserva su número. Ya no
  // lo es si otra pestaña confirmó la compra o mandó otro pedido, ni si pasó un día
  function esElPendiente(pedido) {
    if (!pendiente || !(Date.now() - pendiente.hora < UN_DIA) || huellaPedido(pedido) !== huellaPedido(pendiente.pedido)) {
      return false;
    }
    const numero = pendiente.pedido.numero;
    return otrosEnDuda(numero).join(', ') === (pendiente.pedido.reemplaza || '') &&
      (!pendiente.dudoso || pedidosEnDuda().indexOf(numero) !== -1);
  }

  function esPedido(valor) {
    return esObjeto(valor) && typeof valor.numero === 'string' && esObjeto(valor.cliente) &&
      Array.isArray(valor.lineas) && valor.lineas.every(esObjeto);
  }

  // El pedido con lo que hay ahora en el carrito y en el formulario
  function pedidoActual() {
    return armarPedido(N.validarDatosCliente(leerFormulario(), departamentos).datos);
  }

  // El bloque de error (con sus enlaces de WhatsApp y correo) solo vale para el pedido que falló: si el cliente cambia
  // el carrito o sus datos, o si pasó un día, se retira y vuelve a confirmar. La nota del reemplazo depende de lo mismo
  function revisarPendiente() {
    if (!$('error-envio').hidden && !esElPendiente(pedidoActual())) $('error-envio').hidden = true;
    pintarReemplazo();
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
    $('voz').textContent = activo ? 'Enviando pedido…' : '';
    pintarReemplazo();
  }

  function enviarPedido() {
    if (enviando) return;
    intentoEnvio = true;
    revisarCiudades();
    const revision = N.validarDatosCliente(leerFormulario(), departamentos);
    NOMBRES_CAMPOS.forEach(function (campo) { pintarErrorCampo(campo, revision.errores[campo] || ''); });
    pintarResumenErrores();
    $('error-envio').hidden = true;
    pintarReemplazo();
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
    if (esperaPorOtraPestana()) {
      avisar('Otra pestaña está enviando tu pedido. Espera unos segundos.', { icono: 'info' });
      return;
    }
    if (esElPendiente(pedido)) pedido = pendiente.pedido;
    const dudoso = pedidosEnDuda().indexOf(pedido.numero) !== -1; // va otra vez: el envío anterior quizá sí llegó
    const enviado = carrito;
    const envio = N.construirEnvio(pedido, config.pedidos);
    guardarBorrador();
    // Mientras va en camino queda como dudoso: si se cierra la página, nadie sabrá si llegó
    anotarPendiente(pedido, dudoso || envio.modo === 'real', envio.modo === 'real');
    const anotado = leerDudas().hora; // si al terminar es otra, el cliente siguió en otra pestaña

    if (envio.modo === 'error') {
      mostrarErrorEnvio('configuracion', envio.mensaje);
      return;
    }
    pintarEnviando(true);
    if (envio.modo === 'demo') {
      window.setTimeout(function () {
        pintarEnviando(false);
        confirmarPedido(pedido, true, enviado);
      }, 600);
      return;
    }
    pedirEnvio(envio, anotado).then(function (resultado) {
      sincronizarCarrito(); // el celular pudo detener esta pestaña mientras el carrito cambiaba en otra
      pintarEnviando(false);
      if (leerDudas().hora !== anotado) { // manda la última que envió; esta solo muestra cómo quedó todo
        olvidarPendiente();
        sincronizarCarrito();
        recordarDuda();
      } else if (resultado.ok) {
        confirmarPedido(pedido, false, enviado);
      } else {
        // Con una respuesta clara al primer intento es seguro que no llegó
        anotarPendiente(pedido, dudoso || resultado.segundoIntento || resultado.motivo === 'sin-respuesta');
        mostrarErrorEnvio(resultado.motivo, resultado.mensaje);
      }
    });
  }

  // Hace la petición. Siempre termina, con éxito o con un motivo de fallo; nunca lanza un error.
  // Siempre lo intenta: "onLine" se equivoca a veces y solo sirve para explicar el fallo.
  function pedirEnvio(envio, anotado) {
    return new Promise(function (terminar) {
      const control = typeof AbortController === 'function' ? new AbortController() : null;
      const sinRed = navigator.onLine === false;
      const intentar = function (opciones) {
        if (control) opciones.signal = control.signal;
        return window.fetch(envio.url, opciones).then(function (respuesta) {
          return respuesta.text().then(function (texto) {
            let cuerpo = null;
            try {
              cuerpo = JSON.parse(texto);
            } catch (error) { /* la respuesta no era JSON */ }
            return N.interpretarRespuesta(envio.proveedor, respuesta.status, cuerpo);
          });
        }).catch(function (error) {
          // Si el celular había detenido esta pestaña, al despertar tarda un instante en ver lo que otra guardó entretanto
          return new Promise(function (seguir, fallar) { window.setTimeout(fallar, 300, error); });
        });
      };
      // El celular detiene la página si el cliente se va a otra app. Al volver, el reloj suena antes de que se atienda la
      // respuesta que llegó entretanto; por eso la espera tiene dos partes, y la segunda da tiempo de atenderla
      let reloj = window.setTimeout(function () {
        reloj = window.setTimeout(function () {
          terminar({ ok: false, motivo: 'sin-respuesta' });
          if (control) control.abort();
        }, 2000);
      }, ESPERA_MAXIMA - 2000);
      const opciones = Object.assign({}, envio.opciones);
      // Con keepalive el pedido sigue su camino aunque se cierre la página. Tiene un límite de 64 KB, y los
      // navegadores anteriores a 2020 (sin replaceChildren) lo rechazan en este tipo de envío
      if (document.body.replaceChildren && opciones.body.length < 20000) opciones.keepalive = true;
      intentar(opciones).catch(function (error) {
        // No hubo respuesta: se cortó la conexión o algo bloqueó la consulta previa. Va otra vez, con el mismo número y como
        // formulario, que no hace esa consulta. Pero no si el celular detuvo la página un buen rato o si el cliente ya
        // siguió en otra pestaña
        if (!envio.respaldo || Date.now() - anotado > ESPERA_MAXIMA - 2000 || leerDudas().hora !== anotado) throw error;
        const formulario = new FormData();
        Object.keys(envio.respaldo).forEach(function (campo) { formulario.append(campo, envio.respaldo[campo]); });
        return intentar({
          method: 'POST', headers: { 'Accept': 'application/json' }, body: formulario
        }).then(function (resultado) {
          resultado.segundoIntento = true; // aunque lo rechacen, el primero quizá sí llegó
          return resultado;
        });
      }).catch(function () {
        // Si la conexión volvió mientras tanto, quizá sí salió
        return { ok: false, motivo: sinRed && navigator.onLine === false ? 'sin-conexion' : 'sin-respuesta' };
      }).then(function (resultado) {
        window.clearTimeout(reloj);
        terminar(resultado); // si ya se agotó el tiempo, no hace nada
      });
    });
  }

  function confirmarPedido(pedido, demo, enviado) {
    ultimoPedido = { pedido: pedido, demo: demo };
    guardar('sessionStorage', CLAVE_ULTIMO, ultimoPedido);
    olvidarPendiente();
    anotarDudas([]);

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
    NOMBRES_CAMPOS.forEach(pintarAyuda);
    intentoEnvio = false;
    limpiarErrores();
    $('error-envio').hidden = true;
    cambiarCarrito(restante);
    vaciar($('avisos')); // «No sabemos si tu último pedido llegó» o «Agregado al carrito» ya no valen
    $('voz').textContent = demo ? 'Pedido de prueba listo' : 'Recibimos tu pedido';

    // Reemplaza la entrada del historial: «atrás» no regresa al formulario enviado
    if (vista === 'catalogo') navegar('#/gracias');
    else reemplazarRuta('#/gracias');
  }

  // Lo que tiene que arreglar el dueño, según el motivo
  function avisoAlDueno(motivo, detalle) {
    if (motivo === 'configuracion') return 'corrige configuracion.js: ' + detalle;
    if (motivo === 'clave') return 'revisa la clave que pusiste en configuracion.js: Web3Forms no la reconoce.';
    if (motivo === 'activacion') return 'revisa tu correo y activa el formulario de FormSubmit.';
    if (motivo === 'rechazado' && detalle) return 'esto respondió el servicio de correo: «' + N.limpiarTexto(detalle, 160) + '».';
    return '';
  }

  // Llena el bloque de error con lo que pasó y con las otras formas de mandar el pedido. motivo: 'sin-respuesta',
  // 'sin-conexion', 'configuracion' o los de interpretarRespuesta ('servidor', 'rechazado', 'clave'…)
  function pintarErrorEnvio(motivo, detalle) {
    const pedido = pendiente.pedido;
    const texto = N.textoPedido(pedido);
    const sinRemedio = motivo === 'configuracion' || motivo === 'clave'; // reintentar daría lo mismo
    let explicacion = 'Inténtalo de nuevo en un momento.';
    if (motivo === 'sin-conexion') explicacion = 'Parece que no tienes conexión a internet. Revísala e inténtalo de nuevo.';
    if (sinRemedio) {
      explicacion = 'La tienda tiene un problema para recibir pedidos en este momento.';
    } else if (pendiente.dudoso) {
      explicacion = 'Se cortó la conexión antes de que la tienda lo confirmara. Puedes reintentar: va con el mismo número y ' +
        'la tienda sabrá que es un solo pedido.';
    }
    $('error-envio-titulo').textContent = pendiente.dudoso ? 'No sabemos si tu pedido llegó.' : 'No pudimos enviar tu pedido.';
    $('error-envio-texto').textContent = explicacion;
    $('error-envio-numero').hidden = !pendiente.dudoso;
    $('error-envio-numero').querySelector('strong').textContent = pedido.numero;

    const aviso = avisoAlDueno(motivo, detalle);
    ponerTexto($('error-envio-dueno'), aviso && 'Si eres el dueño de la tienda, ' + aviso);

    const whatsapp = contacto.whatsapp ? N.enlaceWhatsApp(contacto.whatsapp, texto) : '';
    const correo = N.enlaceCorreo(config.pedidos.correo, N.asuntoPedido(pedido), texto);
    $('reintentar').hidden = sinRemedio;
    ponerEnlace($('enviar-whatsapp'), whatsapp);
    ponerEnlace($('enviar-correo'), correo);
    $('error-envio-redes').hidden = Boolean(whatsapp || correo) || !$('error-envio-lista').children.length;
    $('error-envio').hidden = false;
    pintarReemplazo();
  }

  function mostrarErrorEnvio(motivo, detalle) {
    pintarErrorEnvio(motivo, detalle);
    revisarPendiente(); // el carrito pudo cambiar mientras se enviaba
    if (!carrito.length) { // el cliente lo vació: ya no hay nada que confirmar
      if (vista === 'pagar') reemplazarRuta('#/');
      avisar($('error-envio-titulo').textContent, { icono: 'error', duracion: 10000 });
    } else if (vista === 'pagar') {
      senalarErrorEnvio();
    } else { // el cliente se fue a otra parte de la tienda: vuelve a su pedido
      errorSinVer = true;
      navegar('#/pagar');
    }
  }

  // Lleva la atención al bloque de error. Si el carrito ya es otro, el bloque no vale y basta un aviso
  function senalarErrorEnvio() {
    if (!$('error-envio').hidden) $('error-envio').focus();
    else avisar($('error-envio-titulo').textContent + ' Revísalo y confírmalo de nuevo.', { icono: 'error', duracion: 10000 });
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

    // La página se cerró o se recargó antes de saber si el pedido llegó
    const guardado = leerGuardado('sessionStorage', CLAVE_PENDIENTE);
    if (esObjeto(guardado) && esPedido(guardado.pedido)) {
      pendiente = { pedido: guardado.pedido, dudoso: guardado.dudoso === true, hora: guardado.hora };
      dudasSinGuardar = guardado.dudas || null;
      if (pendiente.dudoso) pintarErrorEnvio('sin-respuesta');
    }
    revisarPendiente();
    errorSinVer = !$('error-envio').hidden;
    // Un pedido en duda se olvida en un día, también si la tienda sigue abierta
    document.addEventListener('visibilitychange', revisarPendiente);
    window.setInterval(revisarPendiente, 60000);

    formulario.addEventListener('submit', function (evento) {
      evento.preventDefault();
      enviarPedido();
    });
    // «Siguiente» en el teclado del celular (o Enter) pasa al campo que sigue; no envía el pedido a medias
    formulario.addEventListener('keydown', function (evento) {
      if (evento.key !== 'Enter' || evento.isComposing || evento.target.getAttribute('enterkeyhint') !== 'next') return;
      evento.preventDefault();
      enfocarCampo(NOMBRES_CAMPOS[NOMBRES_CAMPOS.indexOf(evento.target.id) + 1]);
    });
    $('reintentar').addEventListener('click', function () {
      revisarPendiente();
      if ($('error-envio').hidden) senalarErrorEnvio(); // ya no iría con el mismo número: que lo confirme de nuevo
      else enviarPedido();
    });
    $('copiar-pedido').addEventListener('click', function () {
      copiarTexto(N.textoPedido(pendiente.pedido)).then(function (copiado) {
        enfocar($('copiar-pedido'));
        avisar(copiado ? 'Pedido copiado' : 'No se pudo copiar el pedido', { icono: copiado ? 'exito' : 'error' });
      });
    });

    const alEscribir = function (evento) {
      const campo = evento.target.id;
      if (!CAMPOS[campo]) return;
      revisarCiudades();
      window.clearTimeout(relojBorrador);
      relojBorrador = window.setTimeout(guardarBorrador, 250);
      revisarCampo(campo, evento.type === 'input');
      if (campo === 'departamento' && erroresVisibles.ciudad) revisarCampo('ciudad', false);
      pintarAyuda(campo); // al final: su anuncio importa más que la cuenta de errores
      revisarPendiente();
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
    $('titulo-gracias').textContent = ultimoPedido.demo ? 'Pedido de prueba: no se envió'
      : '¡Gracias, ' + cliente.nombre + '! Recibimos tu pedido';
    $('gracias-demo').hidden = !ultimoPedido.demo;
    $('gracias-numero').textContent = pedido.numero;
    escribirReemplazo('gracias-reemplazo', pedido.reemplaza ? pedido.reemplaza.split(', ') : [],
      ': te entregaremos solo este. Si también querías lo anterior, dínoslo cuando te contactemos.');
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

    ponerEnlace($('gracias-whatsapp'), contacto.whatsapp
      ? N.enlaceWhatsApp(contacto.whatsapp, 'Hola, hice el pedido ' + pedido.numero + ' en ' + config.nombreTienda + '.')
      : '');
  }

  /* ==========================================================================
     Avisos breves
     ========================================================================== */

  // opciones: { icono, accion, ruta, duracion }. La acción es un enlace a una ruta de la tienda
  function avisar(texto, opciones) {
    const caja = $('avisos');
    caja.classList.remove('avisos--arriba');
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
    aviso.classList.toggle('aviso--largo', texto.length > 40);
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

  // Los avisos salen abajo. Si ahí taparían el «+» recién tocado, salen bajo la cabecera: quien lo toca dos veces
  // quiere dos, no abrir el carrito
  function apartarAvisos(boton) {
    const caja = $('avisos');
    if (!caja.lastElementChild) return;
    const aviso = caja.lastElementChild.getBoundingClientRect();
    const toque = boton.getBoundingClientRect();
    // Con la página arriba del todo, la cabecera va debajo de la barra del anuncio
    caja.style.setProperty('--bajo-cabecera', $('cabecera-barra').getBoundingClientRect().bottom + 'px');
    caja.classList.toggle('avisos--arriba', toque.bottom > caja.getBoundingClientRect().top &&
      toque.right > aviso.left && toque.left < aviso.right);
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

  function pintarTienda() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-nombre-tienda]'), function (elemento) {
      elemento.textContent = config.nombreTienda;
    });
    $('marca').setAttribute('aria-label', config.nombreTienda + ', ir al inicio');
    $('marca').querySelector('.marca__nombre').classList.toggle('marca__nombre--larga', config.nombreTienda.length > 6);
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

    const whatsapp = contacto.whatsapp &&
      N.enlaceWhatsApp(contacto.whatsapp, 'Hola, tengo una consulta sobre ' + config.nombreTienda + '.');
    llenarContacto($('lista-contacto'), 'pie__enlace', [['WhatsApp', whatsapp]].concat(redes()));
    $('pie-contacto').hidden = !$('lista-contacto').children.length;
    llenarContacto($('error-envio-lista'), 'enlace', redes());
  }

  function redes() {
    return [['Instagram', contacto.instagram], ['Facebook', contacto.facebook], ['TikTok', contacto.tiktok]];
  }

  // enlaces: [[nombre, dirección]…]; los que no tienen dirección no salen
  function llenarContacto(lista, clase, enlaces) {
    enlaces.forEach(function (par) {
      if (!par[1]) return;
      const item = document.createElement('li');
      const enlace = document.createElement('a');
      enlace.className = clase;
      enlace.href = par[1];
      enlace.target = '_blank';
      enlace.rel = 'noopener noreferrer';
      enlace.textContent = par[0];
      item.appendChild(enlace);
      lista.appendChild(item);
    });
  }

  /* ---------- Ayudas para el dueño: salen en la propia página, sin abrir la consola del navegador ---------- */

  // ¿La dirección termina en ?revisar?
  function pideRevisar() {
    return /[?&]revisar\b/.test(window.location.search + window.location.hash);
  }
  const REVISAR = pideRevisar();

  // Muestra el error en lugar del catálogo. El archivo dañado se carga otra vez para saber en qué línea falla
  function mostrarErrorDeCarga(archivo) {
    const decir = function (problema) {
      $('catalogo-error-dueno').textContent = 'Si eres el dueño de la tienda, ' + problema;
    };
    const consejo = ' Casi siempre es una coma o una comilla que falta, o comillas curvas (“ ”) en lugar de rectas (").';
    let linea = 0;
    const alFallar = function (evento) {
      if (String(evento.filename).indexOf(archivo) !== -1) linea = evento.lineno;
    };
    $('catalogo').hidden = true;
    $('catalogo-error').hidden = false;
    decir('revisa el archivo ' + archivo + '.' + consejo);

    const guion = document.createElement('script');
    window.addEventListener('error', alFallar);
    guion.addEventListener('load', function () {
      window.removeEventListener('error', alFallar);
      if (!linea) return;
      const senalar = function (lineas) { decir('hay un error en ' + archivo + ', en la línea ' + lineas + '.' + consejo); };
      senalar(linea + ' o en la anterior');
      // Si falta una coma, el navegador señala el dato que sigue. Cuando entre los dos hay notas o líneas vacías, «la
      // anterior» no sirve: se nombra la última línea con datos
      window.fetch(guion.src).then(function (respuesta) { return respuesta.text(); }).then(function (texto) {
        const lineas = texto.split('\n');
        let previa = linea - 1;
        while (previa > 1 && /^\s*(\/\/.*)?$/.test(lineas[previa - 1])) previa -= 1;
        if (previa < linea - 1) senalar(previa + ' o en la ' + linea);
      }).catch(function () { /* sin servidor (doble clic en index.html) no se puede leer */ });
    });
    guion.addEventListener('error', function () {
      window.removeEventListener('error', alFallar);
      decir('no se pudo abrir el archivo ' + archivo + ': revisa que siga en su lugar y con ese nombre.');
    });
    guion.src = archivo + '?revisar=' + Date.now();
    document.head.appendChild(guion);
  }

  // Lista lo que el dueño escribió mal en productos.js y configuracion.js. Sale mientras la tienda está en
  // demostración (todavía no hay clientes) y siempre que se abre con ?revisar, que además prueba las fotos.
  function revisarTienda(avisos, pedidos) {
    const pintar = function (todos, probando) {
      const lista = $('revision-lista');
      vaciar(lista);
      todos.forEach(function (aviso) {
        const item = document.createElement('li');
        item.textContent = aviso;
        lista.appendChild(item);
      });
      let titulo = todos.length ? 'Revisa ' + plural(todos.length, 'detalle', 'detalles') + ' de tu tienda' : 'Todo en orden';
      if (probando) titulo = 'Revisando tus fotos…';
      $('revision-titulo').textContent = titulo;
      const vacias = categorias.filter(function (categoria) { return !tieneProductos(categoria); })
        .map(function (categoria) { return '«' + categoria.nombre + '»'; });
      $('revision-resumen').textContent = plural(productos.length, 'producto', 'productos') + ' en ' +
        plural(categorias.length - vacias.length, 'categoría', 'categorías') + '. ' +
        (vacias.length ? 'Categorías ocultas hasta que tengan productos: ' + vacias.join(', ') + '. ' : '') +
        (pedidos.estado === 'lista'
          ? 'Los pedidos se envían de verdad: haz uno de prueba para confirmar que te llegan.' : 'Los pedidos todavía no se envían.') +
        (REVISAR ? ' Este recuadro es solo para ti: a tus clientes mándales la dirección sin «?revisar».' : '');
      $('revision').hidden = false;
    };
    if (pedidos.estado === 'error') avisos.unshift('Los pedidos no se pueden enviar: ' + pedidos.mensaje);
    avisos.forEach(function (aviso) { console.warn('[Kbal] ' + aviso); });
    if (REVISAR) {
      pintar(avisos, true); // las fotos tardan; lo demás ya se sabe
      probarFotos(function (fallidas) { pintar(avisos.concat(fallidas)); });
    } else if (pedidos.estado === 'demo' && avisos.length) {
      pintar(avisos);
    }
  }

  function probarFotos(terminar) {
    const conFoto = productos.concat(categorias).filter(function (dato) { return dato.imagen; });
    const fallidas = [];
    let faltan = conFoto.length;
    conFoto.forEach(function (dato) {
      const imagen = new Image();
      const lista = function () {
        faltan -= 1;
        if (!faltan) terminar(fallidas);
      };
      imagen.addEventListener('load', lista);
      imagen.addEventListener('error', function () {
        fallidas.push('No se pudo abrir la foto de «' + dato.nombre + '»: ' + dato.imagen + '. Revisa que esté en ' +
          'esa carpeta, con ese mismo nombre (las mayúsculas cuentan), y que sea .jpg o .webp.');
        lista();
      });
      imagen.src = dato.imagen;
    });
    if (!faltan) terminar(fallidas);
  }

  // Devuelve los avisos de lo que está mal escrito en productos.js
  function cargarProductos() {
    const catalogo = N.prepararCatalogo(window.KBAL_PRODUCTOS, window.KBAL_CATEGORIAS);
    productos = catalogo.productos;
    categorias = catalogo.categorias;
    catalogoListo = true;
    pintarCategorias();
    pintarMesa();
    pintarEstante();
    carrito = leerCarrito();
    return catalogo.avisos.concat(avisoDelEstante());
  }

  function prepararPagina() {
    $('saltar').addEventListener('click', function (evento) {
      evento.preventDefault(); // la dirección de la página no cambia
      $('contenido').focus();
    });

    // Un doble toque solo vale si cae dos veces en el mismo control: el segundo no debe pulsar lo que acaba de
    // aparecer bajo el dedo (una ventana, un aviso, la línea siguiente del carrito). Se permite pasar rápido entre
    // controles vecinos, como dos tallas o − y +.
    let ultimo = { control: null, momento: -Infinity, x: 0, y: 0 };
    const cerca = function (punto) {
      return Math.abs(punto.clientX - ultimo.x) < 30 && Math.abs(punto.clientY - ultimo.y) < 30;
    };
    document.addEventListener('click', function (evento) {
      const control = evento.target.closest('a, button, label, input, select, textarea');
      if (control && ultimo.control && ultimo.control.control === control) return; // al tocar una etiqueta llega otro clic
      // detail cuenta los clics seguidos del ratón; con el dedo siempre es 1, y con el teclado, 0
      const seguido = evento.detail > (evento.pointerType === 'mouse' ? 1 : 0);
      const repetido = seguido && control !== ultimo.control &&
        !(control && ultimo.control && control.parentNode === ultimo.control.parentNode) &&
        evento.timeStamp - ultimo.momento < 500 && cerca(evento);
      if (repetido) {
        evento.preventDefault();
        evento.stopPropagation();
        return;
      }
      if (evento.detail > 0) ultimo = { control: control, momento: evento.timeStamp, x: evento.clientX, y: evento.clientY };
      // Un enlace a la ruta actual no lleva a ninguna parte, y Firefox borraría lo anotado en esa entrada del historial
      if (control && control.hash && control.hash === window.location.hash && !esClicEspecial(evento)) evento.preventDefault();
      ultimoActivador = control && /^(A|BUTTON)$/.test(control.tagName) ? control : null;
    }, true);
    // Si el cliente desplazó la página, ya es otro toque (que el dedo tiemble un poco no la desplaza)
    window.addEventListener('wheel', function () { ultimo.momento = -Infinity; }, { capture: true, passive: true });
    window.addEventListener('touchmove', function (evento) {
      if (!cerca(evento.touches[0])) ultimo.momento = -Infinity;
    }, { capture: true, passive: true });

    // Enter mantenido no repite la acción de un enlace o un botón (salvo − y +)
    document.addEventListener('keydown', function (evento) {
      const control = evento.key === 'Enter' && evento.repeat ? evento.target.closest('a, button') : null;
      if (control && !control.closest('.cantidad')) evento.preventDefault();
    });

    // Escape para navegadores sin showModal(); en los demás lo resuelve el propio <dialog>
    document.addEventListener('keydown', function (evento) {
      if (evento.key === 'Escape' && dialogoActivo && dialogoActivo.classList.contains('dialogo--manual')) {
        cerrarVentana(dialogoActivo);
      }
    });

    window.addEventListener('resize', medir);
    if (document.fonts) document.fonts.addEventListener('loadingdone', medir); // con otra letra, otro alto

    // Se guarda el desplazamiento para recuperarlo al recargar o al volver desde otra página
    const anotar = function () {
      anotarPosicion();
      guardar('sessionStorage', CLAVE_POSICION, { posiciones: posiciones, fichas: fichasDe, ultima: ultimaPosicion,
        ultimasFichas: ultimasFichas, orden: orden });
    };
    window.addEventListener('pagehide', anotar);
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'hidden') anotar();
    });
    window.addEventListener('pageshow', function (evento) {
      if (!evento.persisted) return; // solo si la página volvió de la memoria del navegador
      sincronizarCarrito();
      window.scrollTo(0, posiciones[indice] || 0); // Safari la deja arriba
      window.setTimeout(function () { ponerBusqueda(busqueda); }, 0); // y enseguida vacía el buscador
    });
  }

  function arrancar() {
    $('cargando').hidden = true;
    if (N) contacto = N.revisarContacto(config.contacto);
    pintarTienda();

    // Cada archivo deja algo en la página: si falta, no cargó o tiene un error. Sin alguno no se puede vender
    const danado = [
      ['configuracion.js', esObjeto(window.KBAL_CONFIG)],
      ['productos.js', Array.isArray(window.KBAL_PRODUCTOS) && Array.isArray(window.KBAL_CATEGORIAS)],
      ['recursos/departamentos.js', departamentos.length > 0],
      ['recursos/nucleo.js', Boolean(N)]
    ].find(function (archivo) { return !archivo[1]; });
    if (danado) {
      mostrarErrorDeCarga(danado[0]);
      return;
    }

    const pedidos = N.revisarPedidos(config.pedidos);
    $('franja-demo').hidden = pedidos.estado !== 'demo';
    $('franja-error').hidden = pedidos.estado !== 'error';
    $('franja-error-texto').textContent = pedidos.mensaje;

    const guardado = leerGuardado('sessionStorage', CLAVE_ULTIMO);
    if (esObjeto(guardado) && esPedido(guardado.pedido)) {
      ultimoPedido = { pedido: guardado.pedido, demo: guardado.demo === true };
    }

    const carritoGuardado = leerGuardado('localStorage', CLAVE_CARRITO);
    const avisos = cargarProductos();
    prepararCatalogo(); // va antes que prepararPagina: la búsqueda pendiente se hace antes de mirar qué se tocó
    prepararPagina();
    prepararDialogo($('ventana-producto'));
    prepararDialogo($('panel-carrito'));
    prepararVentanaProducto();
    prepararCarrito();
    prepararPago();
    pintarCarrito();
    revisarTienda(N.revisarConfiguracion(window.KBAL_CONFIG).concat(contacto.avisos, avisos), pedidos);

    // Las posiciones las maneja la tienda: el navegador no sabe qué vista estaba abierta
    if ('scrollRestoration' in window.history) window.history.scrollRestoration = 'manual';
    const estado = window.history.state;
    // Lo que el cliente buscó mientras cargaba la tienda: sigue en el buscador o, si pulsó Enter, en la dirección
    const enDireccion = new URLSearchParams(window.location.search).get('buscar');
    const escrito = ($('buscar').value || enDireccion || '').trim();
    if (estado && typeof estado.kbal === 'number') {
      indice = estado.kbal;
      vistaPrevia = estado.previa || '';
      if (typeof estado.buscar === 'string') ponerBusqueda(estado.buscar);
      const anotado = leerGuardado('sessionStorage', CLAVE_POSICION);
      if (esObjeto(anotado) && esObjeto(anotado.posiciones)) {
        Object.assign(posiciones, anotado.posiciones);
        Object.assign(fichasDe, anotado.fichas);
        ultimaPosicion = Number(anotado.ultima) || 0;
        ultimasFichas = Number(anotado.ultimasFichas) || 0;
        $('ordenar').value = anotado.orden;
        orden = $('ordenar').value || 'destacados';
      }
    } else {
      // Sin «#» también es el catálogo: así tocar «Todos» o el logotipo no agrega una entrada que no cambia nada
      const hash = window.location.hash;
      const pedida = analizarRuta(hash);
      const directo = pedida.tipo === 'carrito' || Boolean(pedida.tipo === 'producto' && buscarProducto(pedida.id));
      window.history.replaceState(null, '', (enDireccion === null ? '' : window.location.pathname) + (directo ? '#/' : hash || '#/'));
      marcarEntrada();
      if (directo) { // enlace a un producto: debajo queda el catálogo, para que «atrás» cierre la ventana
        indice = 1;
        vistaPrevia = 'catalogo';
        window.history.pushState(null, '', hash);
        marcarEntrada();
      }
    }
    window.addEventListener('popstate', alVolver);
    window.addEventListener('hashchange', alCambiarHash);
    aplicarRuta('inicio');
    if (escrito && vista === 'catalogo' && !dialogoActivo) buscar(escrito);
    avisarPerdidos(carritoGuardado);
    recordarDuda();
  }

  arrancar();
})();
