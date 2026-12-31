/*
 * Kbal · Núcleo de la tienda (lógica pura)
 *
 * Aquí viven las reglas de la tienda: precios, catálogo, carrito, validación del
 * formulario, armado del pedido y de la petición que lo envía por correo.
 * No toca la página, la red ni el almacenamiento: solo recibe datos y devuelve datos.
 *
 * Reglas de todo el archivo:
 *   - Nunca lanza errores por datos mal escritos: devuelve un valor "vacío".
 *   - Nunca modifica lo que recibe: siempre devuelve objetos y arreglos nuevos.
 *   - Los importes son centavos enteros (USD); solo formatearPrecio produce texto.
 *
 * En el navegador queda disponible como window.KbalNucleo; en Node, con require().
 * Normalmente no hace falta editar este archivo.
 */
(function (raiz, fabrica) {
  if (typeof module === 'object' && module.exports) { module.exports = fabrica(); }
  else { raiz.KbalNucleo = fabrica(); }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // ════════════════════════════════════════════════════════════════════════
  // Constantes
  // ════════════════════════════════════════════════════════════════════════

  const MAXIMO_POR_PRODUCTO = 20;
  const FORMA_PAGO = 'Pago contra entrega';
  const ENVIO_TEXTO = 'Gratis';

  // ════════════════════════════════════════════════════════════════════════
  // Utilidades internas (no se exportan)
  // ════════════════════════════════════════════════════════════════════════

  // ¿La propiedad es propia del objeto? Seguro ante claves como "__proto__" o "constructor".
  function tiene(objeto, clave) {
    return Object.prototype.hasOwnProperty.call(objeto, clave);
  }

  // Objeto de datos: ni nulo, ni arreglo, ni texto, ni número.
  function esObjeto(valor) {
    return valor !== null && typeof valor === 'object' && !Array.isArray(valor);
  }

  // Lee una propiedad propia; undefined si falta o si "objeto" no es un objeto.
  function leer(objeto, clave) {
    return esObjeto(objeto) && tiene(objeto, clave) ? objeto[clave] : undefined;
  }

  // Crea una propiedad propia sin sorpresas aunque la clave sea "__proto__".
  function definir(objeto, clave, valor) {
    Object.defineProperty(objeto, clave, {
      value: valor, enumerable: true, writable: true, configurable: true
    });
  }

  // Copia superficial y segura de las propiedades propias de un objeto.
  function copiar(objeto) {
    const copia = {};
    if (esObjeto(objeto)) {
      Object.keys(objeto).forEach(function (clave) { definir(copia, clave, objeto[clave]); });
    }
    return copia;
  }

  // String() que nunca falla (null → 'null').
  function aCadena(valor) {
    try { return String(valor); } catch (error) { return ''; }
  }

  // Texto de cualquier valor: null y undefined → ''.
  function aTexto(valor) {
    return valor === null || valor === undefined ? '' : aCadena(valor);
  }

  // Number() que nunca falla (un símbolo, por ejemplo → NaN).
  function aNumero(valor) {
    try { return Number(valor); } catch (error) { return NaN; }
  }

  // Número finito o 0 (para ordenar sin sorpresas).
  function numeroOCero(valor) {
    return Number.isFinite(valor) ? valor : 0;
  }

  // Rellena con ceros a la izquierda: ceros(5, 2) → '05'.
  function ceros(numero, ancho) {
    let texto = String(numero);
    while (texto.length < ancho) { texto = '0' + texto; }
    return texto;
  }

  // encodeURIComponent que nunca falla (repara medios emojis sueltos).
  function codificar(valor) {
    const texto = aTexto(valor);
    try {
      return encodeURIComponent(texto);
    } catch (error) {
      return encodeURIComponent(texto.replace(PARES_Y_SUELTOS, function (tramo) {
        return tramo.length === 2 ? tramo : '\ufffd';
      }));
    }
  }

  // ════════════════════════════════════════════════════════════════════════
  // 1. Texto
  // ════════════════════════════════════════════════════════════════════════

  const CONTROL = /[\u0000-\u001f\u007f]/g;
  const INVISIBLES = /[\u200b\u200e\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g;   // vienen al copiar de un chat o de una página
  const BLANCOS = /\s+/g;
  const BLANCOS_FINALES = /\s+$/;
  const DIACRITICOS = /[\u0300-\u036f]/g;
  const MEDIO_EMOJI_FINAL = /[\ud800-\udbff]$/;
  const PARES_Y_SUELTOS = /[\ud800-\udbff][\udc00-\udfff]|[\ud800-\udfff]/g;

  function sinTildes(texto) {
    return texto.normalize('NFD').replace(DIACRITICOS, '');
  }

  /**
   * Prepara un texto para buscar: sin acentos, en minúsculas y con espacios simples.
   * normalizarTexto('  Audífonos   BLUETOOTH ') → 'audifonos bluetooth'
   */
  function normalizarTexto(valor) {
    return sinTildes(aTexto(valor))
      .toLowerCase()
      .replace(BLANCOS, ' ')
      .trim();
  }

  /**
   * Limpia un texto escrito por una persona: quita saltos de línea y espacios de sobra.
   * Si "maximo" es un entero positivo, corta el texto a esa cantidad de caracteres.
   */
  function limpiarTexto(valor, maximo) {
    const texto = aTexto(valor).replace(INVISIBLES, '').replace(CONTROL, ' ').replace(BLANCOS, ' ').trim();
    if (!Number.isInteger(maximo) || maximo <= 0 || texto.length <= maximo) { return texto; }
    // Al cortar no se deja medio emoji al final (rompería los enlaces de WhatsApp y correo).
    return texto.slice(0, maximo).replace(MEDIO_EMOJI_FINAL, '').replace(BLANCOS_FINALES, '');
  }

  // ════════════════════════════════════════════════════════════════════════
  // 2. Dinero
  // ════════════════════════════════════════════════════════════════════════

  /**
   * Convierte un precio en dólares (número o texto como '9.5') a centavos enteros.
   * Devuelve NaN si no es un precio válido (texto raro, negativo, vacío, otro tipo).
   */
  function aCentavos(precio) {
    let dolares = NaN;
    if (typeof precio === 'number') {
      dolares = precio;
    } else if (typeof precio === 'string' && precio.trim() !== '') {
      dolares = Number(precio);
    }
    if (!Number.isFinite(dolares) || dolares < 0) { return NaN; }
    const centavos = Math.round(dolares * 100);
    return Number.isFinite(centavos) ? centavos + 0 : NaN;   // "+ 0" convierte -0 en 0
  }

  // Separa los miles con coma: 1234567 → '1,234,567'.
  function conMiles(entero) {
    return String(entero).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  /**
   * Convierte centavos a texto: formatearPrecio(123456) → '$1,234.56'.
   * Valores no válidos o negativos → '$0.00'.
   */
  function formatearPrecio(centavos) {
    if (!Number.isFinite(centavos) || centavos < 0) { return '$0.00'; }
    const total = Math.round(centavos);
    return '$' + conMiles(Math.floor(total / 100)) + '.' + ceros(total % 100, 2);
  }

  /**
   * Porcentaje de descuento entre el precio actual y el anterior (ambos en centavos).
   * porcentajeDescuento(2499, 2999) → 17. Si no hay oferta → 0.
   */
  function porcentajeDescuento(precio, precioAnterior) {
    if (!Number.isFinite(precio) || !Number.isFinite(precioAnterior)) { return 0; }
    if (!(precio > 0) || !(precioAnterior > precio)) { return 0; }
    return Math.round((1 - precio / precioAnterior) * 100);
  }

  // ════════════════════════════════════════════════════════════════════════
  // 3. Catálogo
  // ════════════════════════════════════════════════════════════════════════

  const ID_VALIDO = /^[a-z0-9]+(-[a-z0-9]+)*$/;
  const DATOS_PRODUCTO = ['id', 'codigo', 'nombre', 'categoria', 'precio', 'precioAnterior', 'descripcion', 'detalles', 'imagen',
    'etiqueta', 'opciones', 'destacado', 'disponible'];

  // Sí o no escrito por el dueño: true, false, "sí", "no"… Cualquier otra cosa → "respaldo".
  function siONo(valor, respaldo) {
    if (valor === true || valor === false) { return valor; }
    const texto = normalizarTexto(valor);
    if (texto === 'true' || texto === 'si') { return true; }
    if (texto === 'false' || texto === 'no') { return false; }
    return respaldo;
  }

  // ¿El dueño escribió algo en este dato?
  function escrito(valor) {
    return valor !== undefined && valor !== null && valor !== '';
  }

  // El texto de la lista que solo se distingue de "escrito" por tildes o mayúsculas; '' si no hay ninguno.
  function parecido(texto, lista) {
    const buscado = normalizarTexto(texto);
    return lista.find(function (otro) { return buscado !== '' && normalizarTexto(otro) === buscado; }) || '';
  }

  // Un dato con el nombre mal escrito («disponble», «categoría») no hace nada: sin un aviso, el dueño creería que sí.
  function avisarDesconocidos(objeto, conocidos, quien, avisos) {
    if (!esObjeto(objeto)) { return; }
    Object.keys(objeto).forEach(function (nombre) {
      if (conocidos.indexOf(nombre) !== -1) { return; }
      const correcto = parecido(nombre, conocidos);
      avisos.push(quien + ': la tienda no conoce el dato ' + JSON.stringify(limpiarTexto(nombre, 40)) + ' y no lo usa. ' +
        (correcto ? 'Escríbelo así: ' + correcto : 'Revisa cómo se escribe: va sin tildes y las mayúsculas también cuentan.'));
    });
  }

  // Una coma de más, como la que queda al borrar un producto, deja un hueco en la lista: no hace daño ni se cuenta.
  function sinHuecos(lista) {
    return lista.filter(function (dato) { return dato !== undefined; });
  }

  // Categorías válidas { id, nombre } y, si el dueño la puso, su imagen. Sin repetidas.
  function prepararCategorias(crudas, avisos) {
    const categorias = [];
    if (!Array.isArray(crudas)) {
      avisos.push('La lista de categorías no es válida (debe ser una lista entre corchetes): no se cargó ninguna categoría.');
      return categorias;
    }
    const vistas = new Set();
    sinHuecos(crudas).forEach(function (cruda, i) {
      const id = limpiarTexto(leer(cruda, 'id'));
      const nombre = limpiarTexto(leer(cruda, 'nombre'));
      avisarDesconocidos(cruda, ['id', 'nombre', 'imagen'], 'Categoría n.º ' + (i + 1), avisos);
      if (id === '' || nombre === '') {
        avisos.push('Categoría n.º ' + (i + 1) + ': le falta el id o el nombre; no se muestra.');
      } else if (vistas.has(id)) {
        avisos.push('Categoría "' + id + '": el id está repetido; solo se usa la primera.');
      } else {
        vistas.add(id);
        const categoria = { id: id, nombre: nombre };
        const imagen = prepararImagen(leer(cruda, 'imagen'), 'Categoría "' + id + '"', 'imagenes/categorias/ropa.webp', avisos);
        if (imagen !== '') { categoria.imagen = imagen; }
        categorias.push(categoria);
      }
    });
    return categorias;
  }

  // Lista de textos limpios y no vacíos (para "detalles"). También acepta un solo texto, sin corchetes.
  function limpiarLista(cruda) {
    const textos = typeof cruda === 'string' ? [cruda] : cruda;
    const lista = [];
    if (!Array.isArray(textos)) { return lista; }
    for (let i = 0; i < textos.length; i += 1) {
      const texto = limpiarTexto(textos[i]);
      if (texto !== '') { lista.push(texto); }
    }
    return lista;
  }

  // Valores de un grupo de opciones: limpios, sin vacíos ni repetidos. También acepta un solo texto: "S, M, L".
  function limpiarValores(crudos) {
    const valores = [];
    const lista = typeof crudos === 'string' ? crudos.split(',') : crudos;
    if (!Array.isArray(lista)) { return valores; }
    lista.forEach(function (crudo) {   // forEach salta los huecos de una coma doble
      const valor = limpiarTexto(aCadena(crudo));
      if (valor !== '' && valores.indexOf(valor) === -1) { valores.push(valor); }
    });
    return valores;
  }

  // Grupos de opciones válidos de un producto (tallas, colores…).
  function prepararOpciones(crudas, quien, avisos) {
    const opciones = [];
    if (!Array.isArray(crudas)) {
      if (escrito(crudas)) {
        avisos.push(quien + ': "opciones" no está bien escrito, por eso se vende sin elegir talla ni color. ' +
          'Debe ser así: opciones: [{ nombre: "Talla", valores: ["S", "M"] }]');
      }
      return opciones;
    }
    const nombres = new Set();
    for (let i = 0; i < crudas.length; i += 1) {
      const nombre = limpiarTexto(leer(crudas[i], 'nombre'));
      const valores = limpiarValores(leer(crudas[i], 'valores'));
      if (nombre === '' || valores.length === 0) {
        avisos.push(quien + ': el grupo de opciones n.º ' + (i + 1) +
          ' no es válido (necesita "nombre" y al menos un valor en "valores"); se ignoró.');
        continue;
      }
      if (nombres.has(nombre)) {
        avisos.push(quien + ': el grupo de opciones "' + nombre + '" está repetido; se ignoró el segundo.');
        continue;
      }
      nombres.add(nombre);
      opciones.push({ nombre: nombre, valores: valores });
    }
    return opciones;
  }

  // La dirección de la foto de un producto o de una categoría. También se acepta entre corchetes, pero es una sola.
  function prepararImagen(cruda, quien, ejemplo, avisos) {
    const fotos = (Array.isArray(cruda) ? cruda : [cruda]).filter(escrito);
    const imagen = typeof fotos[0] === 'string' ? fotos[0].trim() : '';
    if (fotos.length > 1) {
      avisos.push(quien + ': lleva una sola foto; solo se usa la primera.');
    } else if (fotos.length && typeof fotos[0] !== 'string') {
      avisos.push(quien + ': imagen debe ir entre comillas, por ejemplo "' + ejemplo + '"; mientras tanto sale sin foto.');
    }
    if (/\.hei[cf]$/i.test(imagen)) {   // en un iPhone sí se ve, y el dueño no se enteraría
      avisos.push(quien + ': su foto es ' + imagen.slice(-5).toLowerCase() + ', un formato de iPhone que muchos teléfonos no abren; ' +
        'súbela como .jpg.');
    }
    return imagen;
  }

  // El código con que el proveedor conoce el producto pasa de aquí al carrito y al pedido, solo si el dueño lo escribió.
  function conCodigo(datos, origen) {
    const codigo = limpiarTexto(leer(origen, 'codigo'));
    if (codigo !== '') { datos.codigo = codigo; }
    return datos;
  }

  // Valida un producto crudo: devuelve su forma normalizada, o null (y deja un aviso).
  function prepararProducto(crudo, indice, nombresCategoria, vistos, avisos) {
    const escrita = limpiarTexto(leer(crudo, 'nombre'), 40);
    const donde = 'Producto #' + (indice + 1) + (escrita ? ' (' + escrita + ')' : '');
    if (!esObjeto(crudo)) {
      avisos.push(donde + ': no es un producto válido (debe ir entre llaves); se omitió.');
      return null;
    }
    const id = leer(crudo, 'id');
    if (typeof id !== 'string' || !ID_VALIDO.test(id)) {
      avisarDesconocidos(crudo, DATOS_PRODUCTO, donde, avisos);   // quizá lo escribió como «Id» o «ID»
      const corregido = normalizarTexto(id).replace(/[^a-z0-9]+/g, '-').slice(0, 80).replace(/^-|-$/g, '');
      const comoEsta = typeof id === 'number' ? String(id) : JSON.stringify(aTexto(id).slice(0, 80));   // 123 va sin comillas
      avisos.push(donde + (escrito(id) ? ': su id ' + comoEsta + ' no es válido' : ': le falta el id') +
        ': va entre comillas y solo puede llevar minúsculas (sin tildes ni ñ), números y guiones. ' + (corregido ? 'Escríbelo así: ' : 'Por ejemplo: ') +
        JSON.stringify(corregido || 'taza-roja-2') + '. El producto se omitió.');
      return null;
    }
    const quien = 'Producto "' + id + '"';
    if (vistos.has(id)) {
      avisos.push(quien + ': el id está repetido (cada producto necesita un id distinto); se omitió el segundo.');
      return null;
    }
    vistos.add(id);
    avisarDesconocidos(crudo, DATOS_PRODUCTO, quien, avisos);
    const nombre = limpiarTexto(leer(crudo, 'nombre'));
    if (nombre === '') {
      avisos.push(quien + ': le falta el nombre; se omitió.');
      return null;
    }
    const categoria = limpiarTexto(leer(crudo, 'categoria'));
    if (categoria === '') {
      avisos.push(quien + ': le falta el dato categoria; se omitió.');
      return null;
    }
    if (!nombresCategoria.has(categoria)) {
      let correcta = '';   // quizá escribió el nombre de la categoría, o el id con una tilde
      nombresCategoria.forEach(function (nombre, clave) { if (parecido(categoria, [clave, nombre])) { correcta = clave; } });
      avisos.push(quien + ': su categoría ' + JSON.stringify(limpiarTexto(categoria, 40)) + ' no existe en la lista de categorías' +
        (correcta ? '. Escríbela así: ' + JSON.stringify(correcta) + '. El producto se omitió.' : '; se omitió.'));
      return null;
    }
    const precio = aCentavos(leer(crudo, 'precio'));
    if (!Number.isInteger(precio) || precio <= 0) {
      avisos.push(quien + ': el precio no es válido (debe ser un número mayor que 0, por ejemplo 12.99); se omitió.');
      return null;
    }

    const anterior = aCentavos(leer(crudo, 'precioAnterior'));
    const precioAnterior = anterior > precio ? anterior : null;
    if (precioAnterior === null && escrito(leer(crudo, 'precioAnterior'))) {
      avisos.push(quien + ': precioAnterior debe ser un número mayor que el precio, por ejemplo 29.99; no sale en oferta.');
    }
    const disponible = siONo(leer(crudo, 'disponible'), null);
    if (disponible === null && escrito(leer(crudo, 'disponible'))) {
      avisos.push(quien + ': disponible debe ser true o false (sin comillas); mientras tanto se puede comprar.');
    }
    const categoriaNombre = nombresCategoria.get(categoria);
    const descripcion = limpiarTexto(leer(crudo, 'descripcion'));
    const detalles = limpiarLista(leer(crudo, 'detalles'));
    const imagen = prepararImagen(leer(crudo, 'imagen'), quien, 'imagenes/productos/taza.jpg', avisos);
    const etiqueta = limpiarTexto(leer(crudo, 'etiqueta'));
    const opciones = prepararOpciones(leer(crudo, 'opciones'), quien, avisos);
    const valores = opciones.map(function (grupo) { return grupo.nombre + ' ' + grupo.valores.join(' '); });
    return conCodigo({
      id: id,
      nombre: nombre,
      categoria: categoria,
      categoriaNombre: categoriaNombre,
      precio: precio,
      precioAnterior: precioAnterior,
      descuento: porcentajeDescuento(precio, precioAnterior),
      descripcion: descripcion,
      detalles: detalles,
      imagen: imagen,
      etiqueta: etiqueta,
      opciones: opciones,
      disponible: disponible !== false,
      destacado: siONo(leer(crudo, 'destacado'), false),
      orden: indice,
      busqueda: normalizarTexto([nombre, descripcion, etiqueta, categoriaNombre].concat(detalles, valores).join(' '))
        .replace(COMA_DE_MILES, '$1')
    }, crudo);
  }

  // Productos válidos, en el orden en que se escribieron.
  function prepararProductos(crudos, categorias, avisos) {
    const productos = [];
    if (!Array.isArray(crudos)) {
      avisos.push('La lista de productos no es válida (debe ser una lista entre corchetes): no se cargó ningún producto.');
      return productos;
    }
    const nombresCategoria = new Map();
    categorias.forEach(function (categoria) { nombresCategoria.set(categoria.id, categoria.nombre); });
    const vistos = new Set();
    sinHuecos(crudos).forEach(function (crudo, i) {
      const producto = prepararProducto(crudo, i, nombresCategoria, vistos, avisos);
      if (producto !== null) { productos.push(producto); }
    });
    return productos;
  }

  /**
   * Revisa y ordena lo que el dueño escribió en productos.js.
   * Devuelve { productos, categorias, avisos }: lo mal escrito se omite y se explica en "avisos".
   */
  function prepararCatalogo(productosCrudos, categoriasCrudas) {
    const avisos = [];
    const categorias = prepararCategorias(categoriasCrudas, avisos);
    const productos = prepararProductos(productosCrudos, categorias, avisos);
    return { productos: productos, categorias: categorias, avisos: avisos };
  }

  // Comparadores de la lista: reciben { producto, posicion }.
  function porOrden(a, b) {
    return (numeroOCero(a.producto.orden) - numeroOCero(b.producto.orden)) || (a.posicion - b.posicion);
  }

  function porDestacados(a, b) {
    const agotados = (a.producto.disponible === false ? 1 : 0) - (b.producto.disponible === false ? 1 : 0);
    const destacados = (a.producto.destacado === true ? 0 : 1) - (b.producto.destacado === true ? 0 : 1);
    return agotados || destacados || porOrden(a, b);
  }

  function porPrecioAscendente(a, b) {
    return (numeroOCero(a.producto.precio) - numeroOCero(b.producto.precio)) || porOrden(a, b);
  }

  function porPrecioDescendente(a, b) {
    return (numeroOCero(b.producto.precio) - numeroOCero(a.producto.precio)) || porOrden(a, b);
  }

  // Uno solo para todos los nombres: con localeCompare se crearía otro en cada comparación, y eso es lo lento
  const COMPARADOR = new Intl.Collator('es', { sensitivity: 'base' });

  function porNombre(a, b) {
    return COMPARADOR.compare(aTexto(a.producto.nombre), aTexto(b.producto.nombre)) || porOrden(a, b);
  }

  // Elige el comparador; cualquier valor desconocido usa "destacados".
  function comparadorDe(orden) {
    if (orden === 'precio-asc') { return porPrecioAscendente; }
    if (orden === 'precio-desc') { return porPrecioDescendente; }
    if (orden === 'nombre') { return porNombre; }
    return porDestacados;
  }

  const COMA_DE_MILES = /(\d),(?=\d{3})/g;
  const PALABRAS_VACIAS = ['a', 'con', 'de', 'del', 'el', 'en', 'la', 'las', 'los', 'o', 'para', 'por', 'un', 'una', 'y'];

  // Palabras de una búsqueda, sin signos ni artículos: '¿Gorras de color negro?' → ['gorras', 'color', 'negro']
  function palabrasDeBusqueda(texto) {
    const escritas = normalizarTexto(texto).replace(COMA_DE_MILES, '$1');
    const utiles = escritas.split(/[^a-z0-9-]+/).filter(function (palabra) {
      return /[a-z0-9]/.test(palabra) && PALABRAS_VACIAS.indexOf(palabra) === -1;
    });
    if (utiles.length) { return utiles; }
    return escritas === '' ? [] : [escritas];   // solo un artículo, o letras de otro alfabeto
  }

  // Una palabra sin el final del plural ni del género: gorras y gorra → 'gorr'; rojas y rojo → 'roj'
  function raizDe(palabra) {
    return palabra.replace(palabra.length > 4 ? /(as|os|es|a|o|e|s)$/ : /[aoe]$/, '').replace(/c$/, 'z');
  }

  // ¿"plural" es el plural de "palabra"? aro → aros; mes → meses; luz → luces
  function esPlural(plural, palabra) {
    return plural === palabra + 's' || plural === palabra.replace(/z$/, 'c') + 'es';
  }

  // ¿Son la misma palabra en singular o plural, masculino o femenino? Si una es muy corta solo cuenta el
  // plural exacto: 'mesas' no es 'mes'.
  function esLaMisma(una, otra) {
    if (una.length < 4 || otra.length < 4) { return esPlural(una, otra) || esPlural(otra, una); }
    return raizDe(una) === raizDe(otra);
  }

  const FINALES = ['', 'a', 'as', 'e', 'es', 'o', 'os', 's'];

  // Prepara una palabra para buscarla en todo el catálogo: saca las que son la misma ('luz' → 'luces'; 'roja' → 'rojo',
  // 'rojas'…) y el comienzo que comparten. Sacar la raíz de cada palabra de cada producto haría esperar con cada letra.
  function prepararPalabra(palabra) {
    const formas = new Set();
    [palabra, palabra.slice(0, -1), palabra.slice(0, -2)].forEach(function (base) {
      [base, base.replace(/z$/, 'c'), base.replace(/c$/, 'z')].forEach(function (inicio) {
        FINALES.forEach(function (final) {
          if (esLaMisma(inicio + final, palabra)) { formas.add(inicio + final); }
        });
      });
    });
    let comienzo = palabra;
    formas.forEach(function (forma) {
      while (forma.indexOf(comienzo) !== 0) { comienzo = comienzo.slice(0, -1); }
    });
    return { escrita: palabra, formas: formas, comienzo: comienzo };
  }

  // ¿El texto trae la palabra tal cual (también a medio escribir) u otra de sus formas?
  function contienePalabra(texto, palabra) {
    return texto.indexOf(palabra.escrita) !== -1 || (texto.indexOf(palabra.comienzo) !== -1 &&
      texto.split(/[^a-z0-9]+/).some(function (otra) { return palabra.formas.has(otra); }));
  }

  // ¿El texto trae la palabra escrita con espacios o guiones? 'powerbank' → 'power bank'; '5lb' → '5 lb'
  function contieneSeparada(texto, palabra) {
    const letras = palabra.escrita.replace(/[^a-z0-9]+/g, '').split('');
    return letras.length > 0 && new RegExp('(^|[^a-z0-9])' + letras.join('[^a-z0-9]*')).test(texto);
  }

  /**
   * Filtra y ordena la lista normalizada de productos.
   * filtros = { categoria, busqueda, orden } (todo opcional). Devuelve un arreglo nuevo.
   */
  function filtrarProductos(productos, filtros) {
    if (!Array.isArray(productos)) { return []; }
    const categoria = leer(filtros, 'categoria');
    const todas = categoria === 'todos' || categoria === '' || categoria === null || categoria === undefined;
    const palabras = palabrasDeBusqueda(leer(filtros, 'busqueda')).map(prepararPalabra);
    const candidatos = [];
    productos.forEach(function (producto, posicion) {
      if (esObjeto(producto) && (todas || producto.categoria === categoria)) {
        candidatos.push({ producto: producto, posicion: posicion, texto: aTexto(producto.busqueda) });
      }
    });
    const losQueTraen = function (coincide) {
      return candidatos.filter(function (candidato) {
        return palabras.every(function (palabra) { return coincide(candidato.texto, palabra); });
      });
    };
    let elegidos = losQueTraen(contienePalabra);
    if (!elegidos.length) {   // solo si no hay nada: 'powerbank' también encuentra 'Power bank', y '5lb', '5 lb'
      elegidos = losQueTraen(function (texto, palabra) {
        return contienePalabra(texto, palabra) || contieneSeparada(texto, palabra);
      });
    }
    return elegidos.sort(comparadorDe(leer(filtros, 'orden'))).map(function (elegido) {
      return elegido.producto;
    });
  }

  // ════════════════════════════════════════════════════════════════════════
  // 4. Carrito
  // ════════════════════════════════════════════════════════════════════════
  // Un carrito es un arreglo de líneas { id, opciones, cantidad }.
  // No guarda precios ni nombres: siempre se leen del catálogo.

  const PUNTO_MEDIO = ' \u00b7 ';   // espacio + punto medio + espacio

  // Cantidad entera de unidades; 0 si no es un número finito de 1 o más.
  function cantidadEntera(valor) {
    const cantidad = Math.floor(aNumero(valor));
    return Number.isFinite(cantidad) && cantidad >= 1 ? cantidad : 0;
  }

  // Tope de unidades por producto; si no es un número de 1 o más, usa el de la tienda.
  function topeDe(maximo) {
    const tope = Math.floor(aNumero(maximo));
    return tope >= 1 ? tope : MAXIMO_POR_PRODUCTO;
  }

  /**
   * Identidad de una línea del carrito: el id más sus opciones ordenadas.
   * claveLinea('camiseta-basica', { Talla: 'M', Color: 'Negro' }) → 'camiseta-basica|Color=Negro|Talla=M'
   */
  function claveLinea(id, opciones) {
    let clave = aTexto(id);
    if (esObjeto(opciones)) {
      Object.keys(opciones).sort().forEach(function (nombre) {
        clave += '|' + nombre + '=' + aTexto(opciones[nombre]);
      });
    }
    return clave;
  }

  // Grupos de opciones bien formados de un producto.
  function gruposDe(producto) {
    const grupos = leer(producto, 'opciones');
    if (!Array.isArray(grupos)) { return []; }
    return grupos.filter(function (grupo) {
      return typeof leer(grupo, 'nombre') === 'string' && Array.isArray(leer(grupo, 'valores'));
    });
  }

  /**
   * Comprueba que se eligió un valor válido en cada grupo de opciones del producto.
   * Devuelve { valido, faltantes, opciones }; "opciones" solo trae los grupos del producto.
   */
  function validarOpciones(producto, opciones) {
    const elegidas = {};
    const faltantes = [];
    gruposDe(producto).forEach(function (grupo) {
      const elegido = esObjeto(opciones) && tiene(opciones, grupo.nombre) &&
        grupo.valores.indexOf(opciones[grupo.nombre]) !== -1;
      if (elegido) { definir(elegidas, grupo.nombre, opciones[grupo.nombre]); }
      else { faltantes.push(grupo.nombre); }
    });
    return { valido: faltantes.length === 0, faltantes: faltantes, opciones: elegidas };
  }

  // ¿Esta línea del carrito es la de esa clave?
  function esLinea(linea, clave) {
    return typeof clave === 'string' && esObjeto(linea) &&
      claveLinea(leer(linea, 'id'), leer(linea, 'opciones')) === clave;
  }

  // Posición de la primera línea con esa clave; -1 si no está.
  function buscarLinea(carrito, clave) {
    for (let i = 0; i < carrito.length; i += 1) {
      if (esLinea(carrito[i], clave)) { return i; }
    }
    return -1;
  }

  // Copia de una línea con otra cantidad (la original no se toca).
  function conCantidad(linea, cantidad) {
    const nueva = copiar(linea);
    definir(nueva, 'cantidad', cantidad);
    return nueva;
  }

  /**
   * Agrega unidades de un producto al carrito, sin pasar del máximo por producto.
   * Devuelve { carrito, ok, motivo, clave }; motivo: '', 'no-disponible', 'opciones' o 'maximo'.
   */
  function agregarAlCarrito(carrito, producto, opciones, cantidad, maximo) {
    const recibido = Array.isArray(carrito) ? carrito : [];
    const id = leer(producto, 'id');
    if (typeof id !== 'string' || id === '' || leer(producto, 'disponible') === false) {
      return { carrito: recibido, ok: false, motivo: 'no-disponible', clave: '' };
    }
    const validacion = validarOpciones(producto, opciones);
    if (!validacion.valido) {
      return { carrito: recibido, ok: false, motivo: 'opciones', clave: '' };
    }
    const pedida = cantidadEntera(cantidad) || 1;
    const tope = topeDe(maximo);
    const clave = claveLinea(id, validacion.opciones);
    const indice = buscarLinea(recibido, clave);
    const actual = indice === -1 ? 0 : cantidadEntera(leer(recibido[indice], 'cantidad'));
    const nueva = Math.min(actual + pedida, tope);
    if (nueva === actual) {
      return { carrito: recibido, ok: false, motivo: 'maximo', clave: clave };
    }
    const nuevo = recibido.slice();
    if (indice === -1) {
      nuevo.push({ id: id, opciones: validacion.opciones, cantidad: nueva });
    } else {
      nuevo[indice] = conCantidad(recibido[indice], nueva);
    }
    return { carrito: nuevo, ok: true, motivo: actual + pedida > tope ? 'maximo' : '', clave: clave };
  }

  /**
   * Cambia la cantidad de una línea: 0 o menos la quita y nunca pasa del máximo.
   * Devuelve siempre un carrito nuevo.
   */
  function cambiarCantidad(carrito, clave, cantidad, maximo) {
    const nuevo = Array.isArray(carrito) ? carrito.slice() : [];
    const pedida = Math.floor(aNumero(cantidad));
    const indice = buscarLinea(nuevo, clave);
    if (!Number.isFinite(pedida) || indice === -1) { return nuevo; }
    if (pedida <= 0) { return quitarDelCarrito(nuevo, clave); }
    nuevo[indice] = conCantidad(nuevo[indice], Math.min(pedida, topeDe(maximo)));
    return nuevo;
  }

  /**
   * Quita del carrito la línea de esa clave. Devuelve un carrito nuevo.
   */
  function quitarDelCarrito(carrito, clave) {
    if (!Array.isArray(carrito)) { return []; }
    return carrito.filter(function (linea) { return !esLinea(linea, clave); });
  }

  /**
   * Total de unidades del carrito (lo que muestra el contador).
   */
  function contarUnidades(carrito) {
    if (!Array.isArray(carrito)) { return 0; }
    return carrito.reduce(function (suma, linea) {
      return suma + cantidadEntera(leer(linea, 'cantidad'));
    }, 0);
  }

  // Mapa id → producto (solo objetos con id de texto; si se repite, gana el primero).
  function indexarProductos(productos) {
    const porId = new Map();
    if (!Array.isArray(productos)) { return porId; }
    productos.forEach(function (producto) {
      const id = leer(producto, 'id');
      if (typeof id === 'string' && !porId.has(id)) { porId.set(id, producto); }
    });
    return porId;
  }

  // Línea guardada → línea válida para el catálogo actual, o null si hay que descartarla.
  function reconciliarLinea(guardada, porId) {
    const id = leer(guardada, 'id');
    const producto = typeof id === 'string' ? porId.get(id) : undefined;
    if (leer(producto, 'disponible') !== true) { return null; }
    const validacion = validarOpciones(producto, leer(guardada, 'opciones'));
    const cantidad = cantidadEntera(leer(guardada, 'cantidad'));
    if (!validacion.valido || cantidad === 0) { return null; }
    return { id: id, opciones: validacion.opciones, cantidad: cantidad };
  }

  /**
   * Convierte lo guardado en el dispositivo (no confiable) en un carrito válido para
   * el catálogo actual: descarta lo que ya no existe y une las líneas repetidas.
   */
  function reconciliarCarrito(guardado, productos, maximo) {
    const carrito = [];
    if (!Array.isArray(guardado)) { return carrito; }
    const porId = indexarProductos(productos);
    const tope = topeDe(maximo);
    const posiciones = new Map();   // clave → posición dentro de "carrito"
    for (let i = 0; i < guardado.length; i += 1) {
      const linea = reconciliarLinea(guardado[i], porId);
      if (linea === null) { continue; }
      const clave = claveLinea(linea.id, linea.opciones);
      if (posiciones.has(clave)) {
        const primera = carrito[posiciones.get(clave)];
        primera.cantidad = Math.min(primera.cantidad + linea.cantidad, tope);
      } else {
        linea.cantidad = Math.min(linea.cantidad, tope);
        posiciones.set(clave, carrito.length);
        carrito.push(linea);
      }
    }
    return carrito;
  }

  /**
   * Lo que el cliente tenía guardado en su carrito y ya no se puede pedir (agotado, retirado o sin esa talla).
   * Devuelve el nombre de cada producto; '' si ya no está en el catálogo.
   */
  function productosPerdidos(guardado, productos) {
    if (!Array.isArray(guardado)) { return []; }
    const porId = indexarProductos(productos);
    return guardado.filter(function (linea) {
      return typeof leer(linea, 'id') === 'string' && cantidadEntera(leer(linea, 'cantidad')) > 0 &&
        reconciliarLinea(linea, porId) === null;
    }).map(function (linea) {
      return aTexto(leer(porId.get(leer(linea, 'id')), 'nombre'));
    });
  }

  // Opciones elegidas como texto, en el orden de los grupos del producto: 'Talla: M · Color: Negro'.
  function textoDeOpciones(producto, opciones) {
    return gruposDe(producto).filter(function (grupo) {
      return tiene(opciones, grupo.nombre);
    }).map(function (grupo) {
      return grupo.nombre + ': ' + aTexto(opciones[grupo.nombre]);
    }).join(PUNTO_MEDIO);
  }

  // Datos de una línea para mostrarla; null si su producto ya no está en el catálogo.
  function detallarLinea(linea, porId) {
    const id = leer(linea, 'id');
    const producto = typeof id === 'string' ? porId.get(id) : undefined;
    const precio = leer(producto, 'precio');
    const cantidad = cantidadEntera(leer(linea, 'cantidad'));
    if (!Number.isFinite(precio) || precio < 0 || cantidad === 0) { return null; }
    const opciones = copiar(leer(linea, 'opciones'));
    return conCodigo({
      clave: claveLinea(id, opciones),
      id: id,
      nombre: aTexto(leer(producto, 'nombre')),
      imagen: aTexto(leer(producto, 'imagen')),
      opciones: opciones,
      opcionesTexto: textoDeOpciones(producto, opciones),
      cantidad: cantidad,
      precioUnitario: precio,
      subtotal: precio * cantidad
    }, producto);
  }

  /**
   * Resumen del carrito con nombres y precios del catálogo:
   * { lineas, unidades, subtotal, envio, total } (importes en centavos; el envío es gratis).
   */
  function resumenCarrito(carrito, productos) {
    const resumen = { lineas: [], unidades: 0, subtotal: 0, envio: 0, total: 0 };
    if (!Array.isArray(carrito)) { return resumen; }
    const porId = indexarProductos(productos);
    carrito.forEach(function (linea) {
      const detalle = detallarLinea(linea, porId);
      if (detalle === null) { return; }
      resumen.lineas.push(detalle);
      resumen.unidades += detalle.cantidad;
      resumen.subtotal += detalle.subtotal;
    });
    resumen.total = resumen.subtotal;
    return resumen;
  }

  // ════════════════════════════════════════════════════════════════════════
  // 5. Validación de los datos del cliente
  // ════════════════════════════════════════════════════════════════════════

  const TELEFONO_VALIDO = /^[267][0-9]{7}$/;
  // nombre@correo.com: sin espacios, comas ni tildes, y sin puntos de más al principio, al final o seguidos
  const CORREO_VALIDO = /^[\w!#$%&'*+=?^`{|}~-]+(\.[\w!#$%&'*+=?^`{|}~-]+)*@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/i;

  // Los 9 campos del formulario, en orden, con su largo máximo.
  const CAMPOS_CLIENTE = [
    ['nombre', 60], ['apellido', 60], ['correo', 120], ['telefono', 20], ['departamento', 60],
    ['ciudad', 80], ['direccion', 200], ['referencia', 200], ['indicaciones', 300]
  ];

  // Mensajes que se muestran bajo cada campo: uno si está vacío y otro si está mal escrito.
  const MENSAJES_CLIENTE = {
    nombre: ['Escribe tu nombre.', 'Tu nombre debe tener al menos 2 letras.'],
    apellido: ['Escribe tu apellido.', 'Tu apellido debe tener al menos 2 letras.'],
    correo: ['Escribe tu correo electrónico.', 'Revisa tu correo: debe ser como nombre@correo.com.'],
    telefono: ['Escribe un teléfono de 8 dígitos, por ejemplo 7123-4567.',
      'Escribe un teléfono de 8 dígitos, por ejemplo 7123-4567.'],
    departamento: ['Elige tu departamento.', 'Elige un departamento de la lista.'],
    ciudad: ['Elige tu ciudad.', 'Elige una ciudad de la lista.'],
    direccion: ['Escribe tu dirección.',
      'Escribe una dirección más completa: colonia, calle o pasaje y número de casa.'],
    referencia: ['Escribe un punto de referencia.',
      'Escribe un punto de referencia más claro, por ejemplo: frente a la farmacia.']
  };
  const MENSAJE_CIUDAD_SIN_DEPARTAMENTO = 'Elige primero el departamento y luego tu ciudad.';

  /**
   * Revisa un teléfono de El Salvador: 8 dígitos, empieza con 2, 6 o 7 (admite el 503 delante).
   * Devuelve { valido, digitos, formato: '7123-4567', internacional: '+503 7123-4567' }.
   */
  function normalizarTelefono(valor) {
    let digitos = aTexto(valor).replace(/[^0-9]/g, '');
    if (digitos.length === 11 && digitos.slice(0, 3) === '503') { digitos = digitos.slice(3); }
    const valido = TELEFONO_VALIDO.test(digitos);
    const formato = valido ? digitos.slice(0, 4) + '-' + digitos.slice(4) : '';
    return {
      valido: valido,
      digitos: digitos,
      formato: formato,
      internacional: valido ? '+503 ' + formato : ''
    };
  }

  /**
   * ¿El texto es un correo electrónico bien escrito? 'ana@correo.com' sí; 'ana@correo.com.' no.
   */
  function esCorreo(valor) {
    if (typeof valor !== 'string') { return false; }
    const correo = valor.trim();
    return correo.length <= 254 && CORREO_VALIDO.test(correo);
  }

  // Ciudades del departamento con ese nombre exacto; null si el departamento no existe.
  function ciudadesDe(departamentos, nombre) {
    if (!Array.isArray(departamentos) || nombre === '') { return null; }
    for (let i = 0; i < departamentos.length; i += 1) {
      if (leer(departamentos[i], 'nombre') === nombre) {
        const ciudades = leer(departamentos[i], 'ciudades');
        return Array.isArray(ciudades) ? ciudades : [];
      }
    }
    return null;
  }

  /**
   * Limpia y revisa los 9 datos del formulario de pedido.
   * Devuelve { valido, errores, datos }: "errores" trae un mensaje por cada campo con problema
   * y "datos" trae siempre los 9 campos ya limpios.
   */
  function validarDatosCliente(datos, departamentos) {
    const limpios = {};
    CAMPOS_CLIENTE.forEach(function (campo) {
      limpios[campo[0]] = limpiarTexto(leer(datos, campo[0]), campo[1]);
    });
    limpios.correo = limpios.correo.toLowerCase();
    const telefono = normalizarTelefono(limpios.telefono);
    if (telefono.valido) { limpios.telefono = telefono.internacional; }
    const ciudades = ciudadesDe(departamentos, limpios.departamento);

    const errores = {};
    const revisar = function (campo, correcto) {
      if (!correcto) { errores[campo] = MENSAJES_CLIENTE[campo][limpios[campo] === '' ? 0 : 1]; }
    };
    revisar('nombre', limpios.nombre.length >= 2);
    revisar('apellido', limpios.apellido.length >= 2);
    revisar('correo', esCorreo(limpios.correo));
    revisar('telefono', telefono.valido);
    revisar('departamento', ciudades !== null);
    revisar('ciudad', ciudades !== null && limpios.ciudad !== '' && ciudades.indexOf(limpios.ciudad) !== -1);
    if (ciudades === null) { errores.ciudad = MENSAJE_CIUDAD_SIN_DEPARTAMENTO; }
    revisar('direccion', limpios.direccion.length >= 5);
    revisar('referencia', limpios.referencia.length >= 3);
    return { valido: Object.keys(errores).length === 0, errores: errores, datos: limpios };
  }

  // ════════════════════════════════════════════════════════════════════════
  // 6. Pedido
  // ════════════════════════════════════════════════════════════════════════

  const DESFASE_EL_SALVADOR = 6 * 3600 * 1000;                  // UTC−6 todo el año
  const ALFABETO_PEDIDO = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';   // 32 símbolos; sin I, O, 0 ni 1
  const SIGNO_POR = ' \u00d7 ';                                 // espacio + × + espacio
  const RAYA = '\u2014';                                        // —
  const VINETA = '\u2022 ';                                     // • + espacio

  // Milisegundos de una fecha (objeto Date); NaN si no es una fecha válida.
  function milisegundos(fecha) {
    try {
      if (fecha === null || fecha === undefined || typeof fecha.getTime !== 'function') { return NaN; }
      const tiempo = fecha.getTime();
      return typeof tiempo === 'number' ? tiempo : NaN;
    } catch (error) {
      return NaN;
    }
  }

  /**
   * Fecha y hora de El Salvador (UTC−6, sin horario de verano) como números:
   * { anio, mes (1 a 12), dia, hora, minuto }. Si la fecha no es válida, todos son NaN.
   */
  function fechaElSalvador(fecha) {
    const local = new Date(milisegundos(fecha) - DESFASE_EL_SALVADOR);
    return {
      anio: local.getUTCFullYear(),
      mes: local.getUTCMonth() + 1,
      dia: local.getUTCDate(),
      hora: local.getUTCHours(),
      minuto: local.getUTCMinutes()
    };
  }

  /**
   * Fecha como 'DD/MM/AAAA HH:MM' (24 horas) en hora de El Salvador. Fecha no válida → ''.
   */
  function formatearFecha(fecha) {
    const partes = fechaElSalvador(fecha);
    if (!Number.isFinite(partes.anio)) { return ''; }
    return ceros(partes.dia, 2) + '/' + ceros(partes.mes, 2) + '/' + ceros(partes.anio, 4) + ' ' +
      ceros(partes.hora, 2) + ':' + ceros(partes.minuto, 2);
  }

  // Prefijo del número de pedido: solo A-Z y 0-9, máximo 6 caracteres; vacío → 'KB'.
  function sanearPrefijo(prefijo) {
    const texto = prefijo === undefined ? 'KB' : aCadena(prefijo);
    return texto.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6) || 'KB';
  }

  // Un símbolo del alfabeto de pedidos, elegido con el generador de azar recibido.
  function simboloAlAzar(aleatorio) {
    let azar;
    try { azar = aNumero(aleatorio()); } catch (error) { azar = Math.random(); }
    const indice = Math.min(31, Math.floor(azar * 32));
    return ALFABETO_PEDIDO[indice >= 0 ? indice : 0];
  }

  /**
   * Crea un número de pedido como 'KB-261226-AAAA': prefijo, fecha de El Salvador (AAMMDD)
   * y 4 símbolos al azar. Por defecto: prefijo 'KB', la fecha de ahora y Math.random.
   */
  function generarNumeroPedido(prefijo, fecha, aleatorio) {
    let partes = fechaElSalvador(fecha);
    if (!Number.isFinite(partes.anio)) { partes = fechaElSalvador(new Date()); }
    const azar = typeof aleatorio === 'function' ? aleatorio : Math.random;
    let codigo = '';
    for (let i = 0; i < 4; i += 1) { codigo += simboloAlAzar(azar); }
    const anioCorto = ((partes.anio % 100) + 100) % 100;
    return sanearPrefijo(prefijo) + '-' + ceros(anioCorto, 2) + ceros(partes.mes, 2) +
      ceros(partes.dia, 2) + '-' + codigo;
  }

  // Los 9 datos del cliente como texto (lo que falte queda vacío).
  function copiarCliente(cliente) {
    const copia = {};
    CAMPOS_CLIENTE.forEach(function (campo) { copia[campo[0]] = aTexto(leer(cliente, campo[0])); });
    return copia;
  }

  /**
   * Arma el pedido final a partir del carrito y de los datos ya validados del cliente.
   * Recibe { numero, fecha, cliente, carrito, productos, nombreTienda, reemplaza }. "reemplaza" es opcional: el
   * número de un pedido anterior que quizá ya llegó, para que el dueño no prepare los dos.
   * Devuelve un objeto plano (se puede guardar como JSON), o null si no hay nada que pedir.
   */
  function crearPedido(parametros) {
    const resumen = resumenCarrito(leer(parametros, 'carrito'), leer(parametros, 'productos'));
    if (resumen.lineas.length === 0) { return null; }
    const pedido = {
      numero: aTexto(leer(parametros, 'numero')),
      fecha: formatearFecha(leer(parametros, 'fecha')) || formatearFecha(new Date()),
      tienda: aTexto(leer(parametros, 'nombreTienda')) || 'Kbal',
      cliente: copiarCliente(leer(parametros, 'cliente')),
      lineas: resumen.lineas.map(function (linea) {
        return conCodigo({
          id: linea.id,
          nombre: linea.nombre,
          opcionesTexto: linea.opcionesTexto,
          cantidad: linea.cantidad,
          precioUnitario: linea.precioUnitario,
          subtotal: linea.subtotal
        }, linea);
      }),
      unidades: resumen.unidades,
      subtotal: resumen.subtotal,
      envio: 0,
      total: resumen.total,
      formaPago: FORMA_PAGO,
      envioTexto: ENVIO_TEXTO
    };
    const reemplaza = aTexto(leer(parametros, 'reemplaza'));
    if (reemplaza !== '') { pedido.reemplaza = reemplaza; }
    return pedido;
  }

  // Líneas bien formadas de un pedido ([] si el pedido no sirve).
  function lineasDe(pedido) {
    const lineas = leer(pedido, 'lineas');
    return Array.isArray(lineas) ? lineas.filter(esObjeto) : [];
  }

  /**
   * Los productos del pedido como texto, uno por renglón:
   * '2 × Camiseta básica de algodón (Talla: M · Color: Negro) — $19.98'
   * Si el producto tiene el código del proveedor, va entre corchetes: '1 × Afilador de cuchillos [ID-910UC] — $9.75'
   */
  function textoProductos(pedido) {
    return lineasDe(pedido).map(function (linea) {
      const opciones = aTexto(leer(linea, 'opcionesTexto'));
      const codigo = aTexto(leer(linea, 'codigo'));
      return aTexto(leer(linea, 'cantidad')) + SIGNO_POR + aTexto(leer(linea, 'nombre')) +
        (opciones === '' ? '' : ' (' + opciones + ')') +
        (codigo === '' ? '' : ' [' + codigo + ']') +
        ' ' + RAYA + ' ' + formatearPrecio(leer(linea, 'subtotal'));
    }).join('\n');
  }

  /**
   * Asunto del correo: 'Nuevo pedido KB-261226-AAAA · Ana Pérez · $32.98'
   */
  function asuntoPedido(pedido) {
    const cliente = leer(pedido, 'cliente');
    return 'Nuevo pedido ' + aTexto(leer(pedido, 'numero')) + PUNTO_MEDIO +
      aTexto(leer(cliente, 'nombre')) + ' ' + aTexto(leer(cliente, 'apellido')) + PUNTO_MEDIO +
      formatearPrecio(leer(pedido, 'total'));
  }

  /**
   * El pedido completo como texto plano (para WhatsApp, correo de respaldo y "copiar pedido").
   */
  function textoPedido(pedido) {
    const cliente = leer(pedido, 'cliente');
    const dato = function (campo) { return aTexto(leer(cliente, campo)); };
    const reemplaza = aTexto(leer(pedido, 'reemplaza'));
    return [
      'NUEVO PEDIDO ' + aTexto(leer(pedido, 'numero'))
    ].concat(reemplaza === '' ? [] : ['Reemplaza al pedido: ' + reemplaza], [
      'Tienda: ' + aTexto(leer(pedido, 'tienda')),
      'Fecha: ' + aTexto(leer(pedido, 'fecha')) + ' (hora de El Salvador)',
      '',
      'CLIENTE',
      'Nombre: ' + dato('nombre') + ' ' + dato('apellido'),
      'Teléfono: ' + dato('telefono'),
      'Correo: ' + dato('correo'),
      '',
      'ENTREGA',
      'Departamento: ' + dato('departamento'),
      'Ciudad: ' + dato('ciudad'),
      'Dirección: ' + dato('direccion'),
      'Punto de referencia: ' + dato('referencia'),
      'Indicaciones: ' + (dato('indicaciones') || RAYA),
      '',
      'PRODUCTOS',
      textoProductos(pedido),
      '',
      'Envío: ' + ENVIO_TEXTO,
      'Forma de pago: ' + FORMA_PAGO,
      'TOTAL A COBRAR: ' + formatearPrecio(leer(pedido, 'total'))
    ]).join('\n');
  }

  // ════════════════════════════════════════════════════════════════════════
  // 7. Envío del pedido por correo (proveedores)
  // ════════════════════════════════════════════════════════════════════════
  // Aquí solo se arma la petición y se interpreta la respuesta; enviarla es tarea de la interfaz.

  const CODIGO_FORMSUBMIT = /^[a-z0-9]{6,}$/i;
  const CLAVE_WEB3FORMS = /[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}/gi;
  const URL_SEGURA = /^https:\/\/[^\s/:]+\.[^\s/]\S*$/i;

  // Las claves de Web3Forms, sin repetir, en lo que escribió el dueño: quizá la pegó con algo más («Access Key: 1a2b…»).
  function clavesWeb3Forms(texto) {
    return Array.from(new Set(texto.match(CLAVE_WEB3FORMS)));
  }

  // Lo que está mal en la configuración de pedidos, como [motivo, explicación]; null si todo está bien.
  function problemaDePedidos(proveedor, correo, clave, url) {
    const entreComillas = function (texto) { return '"' + limpiarTexto(texto, 80) + '"'; };
    if (proveedor === 'formsubmit') {
      if (correo === '') { return ['falta-correo', 'falta tu correo en "correo" (o cambia "proveedor" si usas otro servicio).']; }
      if (esCorreo(correo) || CODIGO_FORMSUBMIT.test(correo)) { return null; }
      return ['correo-invalido', correo.indexOf('@') !== -1
        ? 'el correo ' + entreComillas(correo) + ' está mal escrito; debe ser como nombre@correo.com.'
        : entreComillas(correo) + ' no es un correo (le falta la @) ni un código de FormSubmit (solo letras y números).'];
    }
    if (proveedor === 'web3forms') {
      if (clave === '') { return ['falta-clave', 'falta tu clave de Web3Forms en "web3formsClave" (paso 2 del README).']; }
      if (/w3f_/i.test(clave)) {   // la "API key" de Web3Forms: con ella se pueden leer los pedidos
        return ['clave-invalida', 'la clave que empieza con "w3f_" es secreta y este archivo es público: quítala, anúlala en ' +
          'web3forms.com y pega en "web3formsClave" tu "Access Key".'];
      }
      const claves = clavesWeb3Forms(clave);
      if (claves.length === 1) { return null; }
      if (claves.length > 1) { return ['clave-invalida', 'hay más de una clave en "web3formsClave"; deja solo la más nueva.']; }
      return ['clave-invalida', clave.indexOf('@') !== -1
        ? entreComillas(clave) + ' es un correo; en "web3formsClave" va la clave que te da web3forms.com.'
        : 'la clave de "web3formsClave" está mal copiada; debe ser como 1a2b3c4d-5e6f-7a8b-9c0d-1e2f3a4b5c6d.'];
    }
    if (proveedor === 'personalizado') {
      if (url === '') { return ['falta-url', 'falta la dirección de tu servidor en "urlPersonalizada".']; }
      return URL_SEGURA.test(url) ? null
        : ['url-invalida', 'la dirección de "urlPersonalizada" está mal copiada; debe empezar con https:// y no llevar espacios.'];
    }
    return ['proveedor-desconocido', clavesWeb3Forms(proveedor).length
      ? 'tu clave va en "web3formsClave"; en "proveedor" escribe "web3forms".'
      : 'el proveedor ' + entreComillas(proveedor) + ' no existe; escribe "web3forms", "formsubmit" o "personalizado".'];
  }

  /**
   * ¿Los pedidos le llegarían al dueño? Devuelve { estado, motivo, mensaje }:
   *   'demo'   todavía no escribió nada (correo, clave y dirección vacíos): la tienda es una demostración;
   *   'error'  escribió algo, pero así no le llegaría ningún pedido: "mensaje" explica qué corregir;
   *   'lista'  todo bien.
   */
  function revisarPedidos(configPedidos) {
    const dato = function (nombre) { return limpiarTexto(leer(configPedidos, nombre)); };
    const correo = dato('correo');
    const clave = dato('web3formsClave');
    const url = dato('urlPersonalizada');
    const problema = problemaDePedidos(dato('proveedor').toLowerCase() || 'web3forms', correo, clave, url);
    if (correo + clave + url === '' && problema[0] !== 'proveedor-desconocido') {   // en "proveedor" sí escribió algo
      return { estado: 'demo', motivo: 'sin-configurar', mensaje: '' };
    }
    return problema === null ? { estado: 'lista', motivo: '', mensaje: '' }
      : { estado: 'error', motivo: problema[0], mensaje: problema[1] };
  }

  // Los productos para el correo. Si hay varios, cada uno lleva "• " delante: así se distinguen
  // aunque el programa de correo junte los renglones.
  function productosParaCorreo(pedido) {
    const renglones = textoProductos(pedido).split('\n');
    return renglones.length === 1 ? renglones[0] : VINETA + renglones.join('\n' + VINETA);
  }

  // Los datos del pedido con las etiquetas que verá el dueño en su correo (en este orden).
  function camposDelPedido(pedido) {
    const cliente = leer(pedido, 'cliente');
    const dato = function (campo) { return aTexto(leer(cliente, campo)); };
    const campos = { 'Pedido': aTexto(leer(pedido, 'numero')) };
    const reemplaza = aTexto(leer(pedido, 'reemplaza'));
    if (reemplaza !== '') { campos['Reemplaza al pedido'] = reemplaza; }
    campos['Fecha'] = aTexto(leer(pedido, 'fecha')) + ' (hora de El Salvador)';
    campos['Nombre'] = dato('nombre');
    campos['Apellido'] = dato('apellido');
    campos['Teléfono'] = dato('telefono');
    campos['Correo electrónico'] = dato('correo');
    campos['Departamento'] = dato('departamento');
    campos['Ciudad'] = dato('ciudad');
    campos['Dirección'] = dato('direccion');
    campos['Punto de referencia'] = dato('referencia');
    campos['Indicaciones'] = dato('indicaciones') || RAYA;
    campos['Productos'] = productosParaCorreo(pedido);
    campos['Unidades'] = aTexto(leer(pedido, 'unidades'));
    campos['Envío'] = ENVIO_TEXTO;
    campos['Forma de pago'] = FORMA_PAGO;
    campos['Total a cobrar'] = formatearPrecio(leer(pedido, 'total'));
    return campos;
  }

  // Petición a un servicio de correo.
  function peticion(proveedor, url, tipo, cuerpo) {
    return {
      modo: 'real',
      proveedor: proveedor,
      url: url,
      opciones: { method: 'POST', headers: { 'Content-Type': tipo, 'Accept': 'application/json' }, body: cuerpo }
    };
  }

  // Web3Forms (https://web3forms.com): necesita la clave de acceso del dueño. El pedido va como JSON, y antes el navegador
  // hace una consulta (CORS). Por si algo la bloquea, "respaldo" lleva los mismos datos para mandarlos como formulario, que
  // no la necesita. No es la primera opción porque Web3Forms suele estropear las tildes de los nombres de sus campos; por
  // eso ahí van sin ellas.
  function envioWeb3Forms(pedido, clave) {
    const propios = {
      access_key: clave,
      subject: asuntoPedido(pedido),
      from_name: (aTexto(leer(pedido, 'tienda')) || 'Kbal') + PUNTO_MEDIO + 'Pedidos',
      replyto: aTexto(leer(leer(pedido, 'cliente'), 'correo'))
    };
    const campos = camposDelPedido(pedido);
    const envio = peticion('web3forms', 'https://api.web3forms.com/submit', 'application/json',
      JSON.stringify(Object.assign({}, propios, campos)));
    envio.respaldo = Object.keys(campos).reduce(function (datos, etiqueta) {
      datos[sinTildes(etiqueta)] = campos[etiqueta];
      return datos;
    }, propios);
    return envio;
  }

  // FormSubmit (https://formsubmit.co): "destino" es el correo del dueño o el código que le entregan. El pedido va como un
  // formulario común: con JSON, el navegador hace antes una consulta (CORS) que este servicio suele rechazar. En los nombres
  // de los campos, los espacios van fijos (U+00A0): los normales podrían llegar cambiados por guiones bajos.
  function envioFormSubmit(pedido, destino) {
    const campos = camposDelPedido(pedido);
    const pares = [
      ['_subject', asuntoPedido(pedido)],
      ['_template', 'table'],
      ['_captcha', 'false'],
      ['_replyto', aTexto(leer(leer(pedido, 'cliente'), 'correo'))]
    ].concat(Object.keys(campos).map(function (etiqueta) { return [etiqueta.replace(/ /g, '\u00a0'), campos[etiqueta]]; }));
    return peticion('formsubmit', 'https://formsubmit.co/ajax/' + codificar(destino), 'application/x-www-form-urlencoded;charset=UTF-8',
      pares.map(function (par) { return codificar(par[0]) + '=' + codificar(par[1]); }).join('&'));
  }

  // Servidor propio (por ejemplo Google Apps Script): recibe el pedido completo y debe contestar {"ok": true}.
  function envioPersonalizado(pedido, url) {
    const asunto = asuntoPedido(pedido);
    const texto = textoPedido(pedido);
    let cuerpo;
    try {
      cuerpo = JSON.stringify({ asunto: asunto, texto: texto, pedido: pedido === undefined ? null : pedido });
    } catch (error) {
      cuerpo = JSON.stringify({ asunto: asunto, texto: texto, pedido: null });   // pedido no convertible a JSON
    }
    return {
      modo: 'real',
      proveedor: 'personalizado',
      url: url,
      opciones: {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },   // evita la petición previa de CORS
        body: cuerpo
      }
    };
  }

  /**
   * Arma la petición que envía el pedido al correo del dueño, según el proveedor configurado.
   * configPedidos = { proveedor, web3formsClave, correo, urlPersonalizada }.
   * Devuelve { modo: 'real', proveedor, url, opciones }, { modo: 'demo', motivo } si falta configurar
   * o { modo: 'error', motivo, mensaje } si está mal configurado (ver revisarPedidos). Con Web3Forms trae además
   * "respaldo": { campo: valor }, para mandar el pedido como formulario si el navegador no logra enviarlo.
   */
  function construirEnvio(pedido, configPedidos) {
    const revision = revisarPedidos(configPedidos);
    if (revision.estado === 'demo') { return { modo: 'demo', motivo: revision.motivo }; }
    if (revision.estado === 'error') { return { modo: 'error', motivo: revision.motivo, mensaje: revision.mensaje }; }
    const dato = function (nombre) { return limpiarTexto(leer(configPedidos, nombre)); };
    const proveedor = dato('proveedor').toLowerCase();
    if (proveedor === 'formsubmit') { return envioFormSubmit(pedido, dato('correo')); }
    if (proveedor === 'personalizado') { return envioPersonalizado(pedido, dato('urlPersonalizada')); }
    return envioWeb3Forms(pedido, clavesWeb3Forms(dato('web3formsClave'))[0]);
  }

  /**
   * ¿Los pedidos se envían de verdad? false = falta activarlos o hay algo mal escrito (ver revisarPedidos).
   */
  function pedidosConfigurados(configPedidos) {
    return revisarPedidos(configPedidos).estado === 'lista';
  }

  /**
   * Decide si el servicio de correo aceptó el pedido.
   * "cuerpo" es el JSON de la respuesta (o null). Devuelve { ok, motivo, mensaje };
   * motivo: '', 'servidor', 'rechazado' o lo que el dueño tiene que arreglar: 'clave' (Web3Forms no la reconoce) o
   * 'activacion' (falta activar FormSubmit).
   */
  function interpretarRespuesta(proveedor, estadoHttp, cuerpo) {
    // Un "sí" del servicio: true, o "true" como texto (así responde FormSubmit). Y lo mismo para un "no".
    const afirma = function (valor) { return aCadena(valor).toLowerCase() === 'true'; };
    const niega = function (valor) { return aCadena(valor).toLowerCase() === 'false'; };
    const servicio = aTexto(proveedor).trim().toLowerCase();
    const estado = aNumero(estadoHttp);
    const exito = estado >= 200 && estado < 300;
    const success = leer(cuerpo, 'success');
    const listo = leer(cuerpo, 'ok');
    const message = leer(cuerpo, 'message');
    const mensaje = typeof message === 'string' ? message : '';

    // Sin una confirmación clara, el pedido se da por no recibido: hay páginas de error que contestan 200
    let ok = exito && afirma(success);
    if (servicio !== 'formsubmit' && servicio !== 'web3forms') {   // un servidor propio puede contestar {"ok": true}
      ok = exito && !niega(success) && !niega(listo) && (afirma(success) || afirma(listo));
    }

    let motivo = '';
    if (!ok) {
      if (servicio === 'formsubmit' && /activ/i.test(mensaje)) { motivo = 'activacion'; }
      else if (servicio === 'web3forms' && /invalid.*(access key|form id)/i.test(mensaje)) { motivo = 'clave'; }
      else if (estado >= 500 || estado < 200) { motivo = 'servidor'; }
      else { motivo = 'rechazado'; }
    }
    return { ok: ok, motivo: motivo, mensaje: mensaje };
  }

  /**
   * Enlace para abrir WhatsApp con un texto ya escrito. Sin número → ''.
   * enlaceWhatsApp('7123-4567', 'Hola') → 'https://wa.me/50371234567?text=Hola'
   */
  function enlaceWhatsApp(numero, texto) {
    let digitos = aTexto(numero).replace(/[^0-9]/g, '');
    if (digitos === '') { return ''; }
    if (digitos.length === 8) { digitos = '503' + digitos; }
    return 'https://wa.me/' + digitos + '?text=' + codificar(texto || '');
  }

  /**
   * Enlace "mailto:" con asunto y cuerpo ya escritos. Si el correo no es válido → ''.
   */
  function enlaceCorreo(correo, asunto, cuerpo) {
    if (!esCorreo(correo)) { return ''; }
    return 'mailto:' + correo.trim() + '?subject=' + codificar(asunto || '') +
      '&body=' + codificar(cuerpo || '');
  }

  // ════════════════════════════════════════════════════════════════════════
  // 8. Datos de la tienda
  // ════════════════════════════════════════════════════════════════════════

  /**
   * Avisos sobre configuracion.js: datos con el nombre mal escrito y un máximo por producto que no es un número.
   * (Los pedidos y el contacto tienen sus propias revisiones: revisarPedidos y revisarContacto.)
   */
  function revisarConfiguracion(config) {
    const avisos = [];
    const quien = 'configuracion.js';
    avisarDesconocidos(config, ['nombreTienda', 'lema', 'pedidos', 'prefijoPedido', 'maximoPorProducto', 'contacto'], quien, avisos);
    avisarDesconocidos(leer(config, 'pedidos'), ['proveedor', 'web3formsClave', 'correo', 'urlPersonalizada'], quien, avisos);
    avisarDesconocidos(leer(config, 'contacto'), ['whatsapp', 'instagram', 'facebook', 'tiktok'], quien, avisos);
    const maximo = leer(config, 'maximoPorProducto');
    if (escrito(maximo) && !(aNumero(maximo) >= 1)) {
      avisos.push(quien + ': maximoPorProducto debe ser un número de 1 en adelante, por ejemplo 20; mientras tanto vale ' +
        MAXIMO_POR_PRODUCTO + '.');
    }
    return avisos;
  }

  const REDES = [
    ['instagram', 'Instagram', 'https://www.instagram.com/'],
    ['facebook', 'Facebook', 'https://www.facebook.com/'],
    ['tiktok', 'TikTok', 'https://www.tiktok.com/@']
  ];

  // Número de WhatsApp con su código de país, solo dígitos: '7123-4567' → '50371234567'. Incompleto → ''.
  function normalizarWhatsApp(valor) {
    let digitos = aTexto(valor).replace(/[^0-9]/g, '').replace(/^00/, '');
    if (digitos.length === 8) { digitos = '503' + digitos; }
    const valido = digitos.slice(0, 3) === '503' ? /^503[267][0-9]{7}$/.test(digitos) : /^[0-9]{10,15}$/.test(digitos);
    return valido ? digitos : '';
  }

  // Enlace a una red a partir de '@mitienda', 'www.instagram.com/mitienda' o la dirección completa. Si no se entiende → ''.
  function enlaceDeRed(texto, base) {
    if (/^https?:\/\/[^\s/]+\.[^\s/]/i.test(texto)) { return texto.replace(/^http:/i, 'https:'); }
    if (/^[a-z0-9-]+(\.[a-z0-9-]+)+\/[^\s/]/i.test(texto)) { return 'https://' + texto; }
    if (/^@?[\w.-]{2,60}$/.test(texto) && !/\.com$/i.test(texto)) { return base + texto.replace('@', ''); }
    return '';
  }

  /**
   * Revisa los datos de contacto de configuracion.js y los deja listos para usar.
   * Devuelve { whatsapp: dígitos, instagram, facebook, tiktok: enlaces, avisos }; lo vacío o mal escrito queda en ''.
   */
  function revisarContacto(contacto) {
    const resultado = { whatsapp: normalizarWhatsApp(leer(contacto, 'whatsapp')), avisos: [] };
    const avisar = function (nombre, valor, consejo) {
      resultado.avisos.push(nombre + ' ' + JSON.stringify(limpiarTexto(valor, 80)) + ' no se muestra en la tienda: ' + consejo);
    };
    const whatsapp = limpiarTexto(leer(contacto, 'whatsapp'));
    if (whatsapp !== '' && resultado.whatsapp === '') {
      avisar('El WhatsApp', whatsapp, 'debe tener 503 y los 8 dígitos, por ejemplo 50371234567.');
    }
    REDES.forEach(function (red) {
      const texto = limpiarTexto(leer(contacto, red[0]));
      resultado[red[0]] = enlaceDeRed(texto, red[2]);
      if (texto !== '' && resultado[red[0]] === '') {
        avisar('El enlace de ' + red[1], texto, 'pega la dirección completa, empezando con https://.');
      }
    });
    return resultado;
  }

  // ════════════════════════════════════════════════════════════════════════
  // Lo que se exporta (window.KbalNucleo en el navegador, module.exports en Node)
  // ════════════════════════════════════════════════════════════════════════

  const api = {
    MAXIMO_POR_PRODUCTO: MAXIMO_POR_PRODUCTO,
    FORMA_PAGO: FORMA_PAGO,
    ENVIO_TEXTO: ENVIO_TEXTO,
    // 1. Texto
    normalizarTexto: normalizarTexto,
    limpiarTexto: limpiarTexto,
    // 2. Dinero
    aCentavos: aCentavos,
    formatearPrecio: formatearPrecio,
    porcentajeDescuento: porcentajeDescuento,
    // 3. Catálogo
    prepararCatalogo: prepararCatalogo,
    filtrarProductos: filtrarProductos,
    // 4. Carrito
    claveLinea: claveLinea,
    validarOpciones: validarOpciones,
    agregarAlCarrito: agregarAlCarrito,
    cambiarCantidad: cambiarCantidad,
    quitarDelCarrito: quitarDelCarrito,
    contarUnidades: contarUnidades,
    reconciliarCarrito: reconciliarCarrito,
    productosPerdidos: productosPerdidos,
    resumenCarrito: resumenCarrito,
    // 5. Validación de los datos del cliente
    normalizarTelefono: normalizarTelefono,
    esCorreo: esCorreo,
    validarDatosCliente: validarDatosCliente,
    // 6. Pedido
    fechaElSalvador: fechaElSalvador,
    formatearFecha: formatearFecha,
    generarNumeroPedido: generarNumeroPedido,
    crearPedido: crearPedido,
    textoProductos: textoProductos,
    asuntoPedido: asuntoPedido,
    textoPedido: textoPedido,
    // 7. Envío del pedido por correo
    revisarPedidos: revisarPedidos,
    construirEnvio: construirEnvio,
    pedidosConfigurados: pedidosConfigurados,
    interpretarRespuesta: interpretarRespuesta,
    enlaceWhatsApp: enlaceWhatsApp,
    enlaceCorreo: enlaceCorreo,
    // 8. Datos de la tienda
    revisarConfiguracion: revisarConfiguracion,
    revisarContacto: revisarContacto
  };

  return api;
});
