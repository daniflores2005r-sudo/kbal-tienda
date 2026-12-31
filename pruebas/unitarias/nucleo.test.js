'use strict';

/*
 * Pruebas unitarias de recursos/nucleo.js: la lógica pura de la tienda Kbal.
 *
 * Cada valor esperado sale de las reglas de la tienda (el contrato del módulo), no
 * del código. Si una prueba falla, lo primero es comparar el código con la regla,
 * no cambiar la prueba.
 *
 * Cómo ejecutarlas (Node 18 o superior; no hay que instalar nada):
 *     node --test pruebas/unitarias/nucleo.test.js
 */

const { describe, it, before } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const util = require('node:util');
const vm = require('node:vm');

const RUTA_NUCLEO = path.join(__dirname, '..', '..', 'recursos', 'nucleo.js');
const RUTA_DEPARTAMENTOS = path.join(__dirname, '..', '..', 'recursos', 'departamentos.js');

// Variables globales antes y después de cargar el módulo (no debe crear ninguna).
const GLOBALES_ANTES = Object.getOwnPropertyNames(globalThis).sort();
const N = require('../../recursos/nucleo.js');
const GLOBALES_DESPUES = Object.getOwnPropertyNames(globalThis).sort();

// ===========================================================================
// Utilidades de las pruebas
// ===========================================================================

// Caracteres especiales que exige el contrato, escritos con su código para
// que no dependan de cómo se guarde este archivo.
const POR = '\u00d7'; // × signo de multiplicar (no es la letra x)
const RAYA = '\u2014'; // — raya (no es el guion)
const PUNTO_MEDIO = '\u00b7'; // · punto medio

/** Congela un valor en profundidad (objetos y arreglos anidados). */
function congelar(valor, vistos = new WeakSet()) {
  if (valor === null || typeof valor !== 'object' || vistos.has(valor)) return valor;
  vistos.add(valor);
  for (const clave of Reflect.ownKeys(valor)) congelar(valor[clave], vistos);
  return Object.freeze(valor);
}

/** Copia profunda de datos planos (objetos, arreglos y fechas). */
function clonar(valor) {
  return structuredClone(valor);
}

/** Texto corto de un valor, para los nombres de las pruebas y los mensajes. */
function mostrar(valor) {
  return util.inspect(valor, { depth: 3, breakLength: Infinity, maxArrayLength: 6, maxStringLength: 70 });
}

/** Copia a objetos planos: se compara la forma y los valores, no el prototipo. */
function aPlano(valor) {
  if (Array.isArray(valor)) return valor.map(aPlano);
  if (valor !== null && typeof valor === 'object' && !(valor instanceof Date)) {
    const copia = {};
    for (const clave of Object.keys(valor)) copia[clave] = aPlano(valor[clave]);
    return copia;
  }
  return valor;
}

/** Igualdad profunda y estricta: mismas claves (ni una más), mismos tipos y mismos valores. */
function igual(actual, esperado, mensaje) {
  assert.deepStrictEqual(aPlano(actual), aPlano(esperado), mensaje);
}

/** Llama a una función del núcleo y falla con un mensaje claro si lanza una excepción. */
function sinLanzar(nombre, argumentos) {
  try {
    return N[nombre](...argumentos);
  } catch (error) {
    const detalle = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
    assert.fail(`${nombre}(${argumentos.map(mostrar).join(', ')}) lanzó ${detalle}`);
  }
  return undefined;
}

/**
 * Comprueba que una función no modifica sus argumentos:
 * 1) después de llamarla, los argumentos siguen idénticos a una copia previa;
 * 2) con los argumentos congelados en profundidad no lanza y devuelve lo mismo.
 */
function comprobarQueNoMuta(nombre, crearArgumentos) {
  const argumentos = crearArgumentos();
  const copia = clonar(argumentos);
  const resultado = N[nombre](...argumentos);
  assert.deepStrictEqual(argumentos, copia, `${nombre} modificó sus argumentos`);
  const congelados = congelar(crearArgumentos());
  const conCongelados = sinLanzar(nombre, congelados);
  igual(conCongelados, resultado, `${nombre} dio otro resultado con los argumentos congelados`);
  return resultado;
}

/** Producto cartesiano de varias listas de valores. */
function* combinaciones(listas, prefijo = []) {
  if (prefijo.length === listas.length) {
    yield prefijo;
    return;
  }
  for (const valor of listas[prefijo.length]) yield* combinaciones(listas, [...prefijo, valor]);
}

/** true si el valor es exactamente NaN. */
function esNaN(valor) {
  return typeof valor === 'number' && Number.isNaN(valor);
}

/** Lista de ids de una lista de productos o de líneas. */
function ids(lista) {
  return lista.map((elemento) => elemento.id);
}

/** Comprueba que algo es un mensaje: una cadena no vacía. */
function comprobarMensaje(mensaje, contexto) {
  assert.equal(typeof mensaje, 'string', contexto);
  assert.ok(mensaje.trim().length > 0, `mensaje vacío: ${contexto}`);
}

// Fórmulas copiadas del contrato; solo se usan para calcular lo esperado
// cuando se prueba con muchos valores "basura".

/** normalizarTexto, según la fórmula del contrato. */
function normalizarSegunContrato(valor) {
  const texto = valor === null || valor === undefined ? '' : String(valor);
  return texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
}

/** Cantidad saneada, según el paso 3 de agregarAlCarrito. */
function cantidadSegunContrato(valor) {
  const n = Math.floor(Number(valor));
  return Number.isFinite(n) && n >= 1 ? n : 1;
}

// ===========================================================================
// Datos de prueba
// ===========================================================================

/** Valores "basura": lo que podría llegar de un archivo mal escrito o de localStorage. */
const BASURA = congelar([
  undefined, null, true, false, 0, 1, -1, 2.5, NaN, Infinity, -Infinity,
  '', '   ', 'texto', '12', '{}',
  [], [null], [1, 'a', {}],
  {}, { a: 1 }, { id: {}, opciones: 5, cantidad: 'x' },
  () => 1, new Date(0),
]);
const NO_ARREGLOS = BASURA.filter((valor) => !Array.isArray(valor));

const FUNCIONES = [
  'normalizarTexto', 'limpiarTexto',
  'aCentavos', 'formatearPrecio', 'porcentajeDescuento',
  'prepararCatalogo', 'filtrarProductos',
  'claveLinea', 'validarOpciones', 'agregarAlCarrito', 'cambiarCantidad', 'quitarDelCarrito',
  'contarUnidades', 'reconciliarCarrito', 'productosPerdidos', 'resumenCarrito',
  'normalizarTelefono', 'esCorreo', 'validarDatosCliente',
  'fechaElSalvador', 'formatearFecha', 'generarNumeroPedido', 'crearPedido',
  'textoProductos', 'asuntoPedido', 'textoPedido',
  'revisarPedidos', 'construirEnvio', 'pedidosConfigurados', 'interpretarRespuesta', 'enlaceWhatsApp', 'enlaceCorreo',
  'revisarConfiguracion',
  'revisarContacto',
];

// --- Catálogo crudo (como lo escribiría el dueño en productos.js) -----------

function crearCategoriasCrudas() {
  return [
    { id: 'tecnologia', nombre: 'Tecnología' },
    { id: 'ropa-accesorios', nombre: 'Ropa y accesorios' },
    { id: 'oficina', nombre: 'Artículos de oficina' },
  ];
}

/**
 * 18 elementos: 9 productos válidos y 9 inválidos intercalados.
 * Cada inválido tiene UN solo problema, para que el número de avisos sea inequívoco.
 */
function crearProductosCrudos() {
  return [
    /*  0 */ {
      id: 'audifonos-bluetooth',
      nombre: '  Audífonos   inalámbricos Bluetooth ',
      categoria: 'tecnologia',
      precio: 24.99,
      precioAnterior: 29.99,
      descripcion: ' Sonido claro y batería\nde larga duración. ',
      detalles: ['  Batería de 20 horas ', 'Estuche\tde carga'],
      imagen: '  imagenes/productos/audifonos-bluetooth.svg ',
      etiqueta: ' Más vendido ',
      opciones: [{ nombre: 'Color', valores: ['Negro', 'Blanco'] }],
      destacado: true,
      disponible: true,
    },
    /*  1 */ null,
    /*  2 */ { id: 'cargador-rapido', nombre: 'Cargador rápido USB-C 20 W', categoria: 'tecnologia', precio: '12.99' },
    /*  3 */ { id: 'Mal ID', nombre: 'Producto con el id mal escrito', categoria: 'tecnologia', precio: 5 },
    /*  4 */ {
      id: 'reloj-inteligente',
      nombre: 'Reloj inteligente deportivo',
      categoria: 'tecnologia',
      precio: 34.99,
      etiqueta: 'Nuevo',
      disponible: false,
    },
    /*  5 */ {
      id: 'camiseta-basica',
      nombre: 'Camiseta básica de algodón',
      categoria: 'ropa-accesorios',
      precio: 9.99,
      descripcion: 'Algodón suave para todos los días.',
      imagen: 'imagenes/productos/camiseta-basica.svg',
      opciones: [
        { nombre: 'Talla', valores: ['S', 'M', 'L'] },
        { nombre: 'Color', valores: ['Negro', 'Blanco'] },
      ],
      destacado: true,
    },
    /*  6 */ { id: 'audifonos-bluetooth', nombre: 'Audífonos con el id repetido', categoria: 'tecnologia', precio: 10 },
    /*  7 */ {
      id: 'gorra-ajustable',
      nombre: 'Gorra ajustable',
      categoria: 'ropa-accesorios',
      precio: 8.99,
      opciones: [{ nombre: 'Color', valores: ['Negro', 'Beige'] }],
      destacado: true,
      disponible: false,
    },
    /*  8 */ { id: 'sin-nombre', nombre: '   ', categoria: 'oficina', precio: 3 },
    /*  9 */ {
      id: 'mouse-inalambrico',
      nombre: 'Mouse inalámbrico ergonómico',
      categoria: 'oficina',
      precio: 12.99,
      etiqueta: 'Más vendido',
    },
    /* 10 */ { id: 'categoria-fantasma', nombre: 'Producto de una categoría que no existe', categoria: 'jardineria', precio: 4 },
    /* 11 */ {
      id: 'agenda-planificadora',
      nombre: 'Agenda planificadora 2027',
      categoria: 'oficina',
      precio: 11.99,
      etiqueta: 'Nuevo',
      destacado: true,
    },
    /* 12 */ { id: 'precio-cero', nombre: 'Producto con precio cero', categoria: 'oficina', precio: 0 },
    /* 13 */ { id: 'boligrafos-gel', nombre: 'Bolígrafos de gel (12 colores)', categoria: 'oficina', precio: 6.99 },
    /* 14 */ { id: 'base-laptop', nombre: 'Base ajustable para laptop', categoria: 'oficina', precio: 19.99, precioAnterior: '24.99' },
    /* 15 */ 'texto suelto',
    /* 16 */ { nombre: 'Producto sin id', categoria: 'oficina', precio: 5 },
    /* 17 */ { id: 'precio-texto', nombre: 'Producto con el precio escrito', categoria: 'oficina', precio: 'gratis' },
  ];
}

/** Posiciones (base 0) de los productos válidos dentro de crearProductosCrudos(). */
const INDICES_VALIDOS = [0, 2, 4, 5, 7, 9, 11, 13, 14];

/** Un aviso esperado por cada producto descartado: menciona su id o su posición #n (desde 1). */
const PROBLEMAS_DEL_CATALOGO = [
  { posicion: 2 }, // null: no es un objeto
  { posicion: 4 }, // id mal escrito
  { posicion: 7, id: 'audifonos-bluetooth' }, // id repetido
  { id: 'sin-nombre' }, // nombre vacío
  { id: 'categoria-fantasma' }, // categoría que no existe
  { id: 'precio-cero' }, // precio 0
  { posicion: 16 }, // una cadena: no es un objeto
  { posicion: 17 }, // sin id
  { id: 'precio-texto' }, // precio que no es número
];

// --- Catálogo normalizado esperado (escrito a mano a partir del contrato) ----

const CATEGORIAS = congelar([
  { id: 'tecnologia', nombre: 'Tecnología' },
  { id: 'ropa-accesorios', nombre: 'Ropa y accesorios' },
  { id: 'oficina', nombre: 'Artículos de oficina' },
]);

const CATALOGO = congelar([
  {
    id: 'audifonos-bluetooth',
    nombre: 'Audífonos inalámbricos Bluetooth',
    categoria: 'tecnologia',
    categoriaNombre: 'Tecnología',
    precio: 2499,
    precioAnterior: 2999,
    descuento: 17,
    descripcion: 'Sonido claro y batería de larga duración.',
    detalles: ['Batería de 20 horas', 'Estuche de carga'],
    imagen: 'imagenes/productos/audifonos-bluetooth.svg',
    etiqueta: 'Más vendido',
    opciones: [{ nombre: 'Color', valores: ['Negro', 'Blanco'] }],
    disponible: true,
    destacado: true,
    orden: 0,
    busqueda:
      'audifonos inalambricos bluetooth sonido claro y bateria de larga duracion. mas vendido tecnologia bateria de 20 horas estuche de carga negro blanco',
  },
  {
    id: 'cargador-rapido',
    nombre: 'Cargador rápido USB-C 20 W',
    categoria: 'tecnologia',
    categoriaNombre: 'Tecnología',
    precio: 1299,
    precioAnterior: null,
    descuento: 0,
    descripcion: '',
    detalles: [],
    imagen: '',
    etiqueta: '',
    opciones: [],
    disponible: true,
    destacado: false,
    orden: 2,
    busqueda: 'cargador rapido usb-c 20 w tecnologia',
  },
  {
    id: 'reloj-inteligente',
    nombre: 'Reloj inteligente deportivo',
    categoria: 'tecnologia',
    categoriaNombre: 'Tecnología',
    precio: 3499,
    precioAnterior: null,
    descuento: 0,
    descripcion: '',
    detalles: [],
    imagen: '',
    etiqueta: 'Nuevo',
    opciones: [],
    disponible: false,
    destacado: false,
    orden: 4,
    busqueda: 'reloj inteligente deportivo nuevo tecnologia',
  },
  {
    id: 'camiseta-basica',
    nombre: 'Camiseta básica de algodón',
    categoria: 'ropa-accesorios',
    categoriaNombre: 'Ropa y accesorios',
    precio: 999,
    precioAnterior: null,
    descuento: 0,
    descripcion: 'Algodón suave para todos los días.',
    detalles: [],
    imagen: 'imagenes/productos/camiseta-basica.svg',
    etiqueta: '',
    opciones: [
      { nombre: 'Talla', valores: ['S', 'M', 'L'] },
      { nombre: 'Color', valores: ['Negro', 'Blanco'] },
    ],
    disponible: true,
    destacado: true,
    orden: 5,
    busqueda: 'camiseta basica de algodon algodon suave para todos los dias. ropa y accesorios s m l negro blanco',
  },
  {
    id: 'gorra-ajustable',
    nombre: 'Gorra ajustable',
    categoria: 'ropa-accesorios',
    categoriaNombre: 'Ropa y accesorios',
    precio: 899,
    precioAnterior: null,
    descuento: 0,
    descripcion: '',
    detalles: [],
    imagen: '',
    etiqueta: '',
    opciones: [{ nombre: 'Color', valores: ['Negro', 'Beige'] }],
    disponible: false,
    destacado: true,
    orden: 7,
    busqueda: 'gorra ajustable ropa y accesorios negro beige',
  },
  {
    id: 'mouse-inalambrico',
    nombre: 'Mouse inalámbrico ergonómico',
    categoria: 'oficina',
    categoriaNombre: 'Artículos de oficina',
    precio: 1299,
    precioAnterior: null,
    descuento: 0,
    descripcion: '',
    detalles: [],
    imagen: '',
    etiqueta: 'Más vendido',
    opciones: [],
    disponible: true,
    destacado: false,
    orden: 9,
    busqueda: 'mouse inalambrico ergonomico mas vendido articulos de oficina',
  },
  {
    id: 'agenda-planificadora',
    nombre: 'Agenda planificadora 2027',
    categoria: 'oficina',
    categoriaNombre: 'Artículos de oficina',
    precio: 1199,
    precioAnterior: null,
    descuento: 0,
    descripcion: '',
    detalles: [],
    imagen: '',
    etiqueta: 'Nuevo',
    opciones: [],
    disponible: true,
    destacado: true,
    orden: 11,
    busqueda: 'agenda planificadora 2027 nuevo articulos de oficina',
  },
  {
    id: 'boligrafos-gel',
    nombre: 'Bolígrafos de gel (12 colores)',
    categoria: 'oficina',
    categoriaNombre: 'Artículos de oficina',
    precio: 699,
    precioAnterior: null,
    descuento: 0,
    descripcion: '',
    detalles: [],
    imagen: '',
    etiqueta: '',
    opciones: [],
    disponible: true,
    destacado: false,
    orden: 13,
    busqueda: 'boligrafos de gel (12 colores) articulos de oficina',
  },
  {
    id: 'base-laptop',
    nombre: 'Base ajustable para laptop',
    categoria: 'oficina',
    categoriaNombre: 'Artículos de oficina',
    precio: 1999,
    precioAnterior: 2499,
    descuento: 20,
    descripcion: '',
    detalles: [],
    imagen: '',
    etiqueta: '',
    opciones: [],
    disponible: true,
    destacado: false,
    orden: 14,
    busqueda: 'base ajustable para laptop articulos de oficina',
  },
]);

function productoDelCatalogo(id) {
  const producto = CATALOGO.find((p) => p.id === id);
  assert.ok(producto, `falta ${id} en los datos de prueba`);
  return producto;
}

const AUDIFONOS = productoDelCatalogo('audifonos-bluetooth'); // una opción (Color), en oferta, destacado
const CAMISETA = productoDelCatalogo('camiseta-basica'); // dos grupos de opciones (Talla y Color)
const MOUSE = productoDelCatalogo('mouse-inalambrico'); // sin opciones
const RELOJ = productoDelCatalogo('reloj-inteligente'); // agotado, sin opciones
const GORRA = productoDelCatalogo('gorra-ajustable'); // agotado, con opciones

/** Los 9 productos válidos, escritos sin ningún defecto (para comprobar "sin problemas → []"). */
function crearProductosCrudosLimpios() {
  const crudos = crearProductosCrudos();
  return INDICES_VALIDOS.map((indice) => {
    const crudo = crudos[indice];
    if (crudo.id !== 'audifonos-bluetooth') return crudo;
    return Object.assign(crudo, {
      nombre: AUDIFONOS.nombre,
      descripcion: AUDIFONOS.descripcion,
      detalles: [...AUDIFONOS.detalles],
      imagen: AUDIFONOS.imagen,
      etiqueta: AUDIFONOS.etiqueta,
    });
  });
}

/** Producto normalizado mínimo, para probar orden y empates sin depender del catálogo. */
function productoMinimo(id, orden, cambios) {
  return Object.assign(
    {
      id,
      nombre: id,
      categoria: 'pruebas',
      categoriaNombre: 'Pruebas',
      precio: 100,
      precioAnterior: null,
      descuento: 0,
      descripcion: '',
      detalles: [],
      imagen: '',
      etiqueta: '',
      opciones: [],
      disponible: true,
      destacado: false,
      orden,
      busqueda: id,
    },
    cambios
  );
}

// --- Carrito -----------------------------------------------------------------

const CLAVE_CAMISETA = 'camiseta-basica|Color=Negro|Talla=M';
const CLAVE_MOUSE = 'mouse-inalambrico';
const CLAVE_AUDIFONOS = 'audifonos-bluetooth|Color=Blanco';

/** Carrito de tres líneas (6 unidades). */
function crearCarrito() {
  return [
    { id: 'camiseta-basica', opciones: { Talla: 'M', Color: 'Negro' }, cantidad: 2 },
    { id: 'mouse-inalambrico', opciones: {}, cantidad: 1 },
    { id: 'audifonos-bluetooth', opciones: { Color: 'Blanco' }, cantidad: 3 },
  ];
}

const RESUMEN_VACIO = congelar({ lineas: [], unidades: 0, subtotal: 0, envio: 0, total: 0 });

// --- Cliente y departamentos ---------------------------------------------------

const DEPARTAMENTOS = congelar([
  { nombre: 'San Salvador', ciudades: ['San Salvador', 'Soyapango', 'Mejicanos'] },
  { nombre: 'La Libertad', ciudades: ['Santa Tecla', 'Antiguo Cuscatlán'] },
  { nombre: 'Santa Ana', ciudades: ['Santa Ana', 'Metapán'] },
]);

const CAMPOS_CLIENTE = [
  'nombre', 'apellido', 'correo', 'telefono', 'departamento', 'ciudad', 'direccion', 'referencia', 'indicaciones',
];
const CAMPOS_OBLIGATORIOS = CAMPOS_CLIENTE.filter((campo) => campo !== 'indicaciones');

/** Lo que el cliente escribe en el formulario (todo correcto). */
function crearDatosCliente() {
  return {
    nombre: 'Ana',
    apellido: 'Pérez',
    correo: 'ana@correo.com',
    telefono: '7123-4567',
    departamento: 'San Salvador',
    ciudad: 'Soyapango',
    direccion: 'Col. Escalón, pasaje 3, casa 5',
    referencia: 'Frente a la farmacia',
    indicaciones: 'Llamar al llegar',
  };
}

/** Los mismos datos ya normalizados (el `datos` que devuelve validarDatosCliente). */
const CLIENTE = congelar(Object.assign(crearDatosCliente(), { telefono: '+503 7123-4567' }));

// --- Pedido ---------------------------------------------------------------------

const FECHA_PEDIDO = new Date('2026-12-26T15:05:00Z'); // 26/12/2026 09:05 en El Salvador

function crearCarritoDelPedido() {
  return [
    { id: 'camiseta-basica', opciones: { Talla: 'M', Color: 'Negro' }, cantidad: 2 },
    { id: 'mouse-inalambrico', opciones: {}, cantidad: 1 },
  ];
}

function crearDatosDelPedido() {
  return {
    numero: 'KB-261226-AAAA',
    fecha: new Date(FECHA_PEDIDO.getTime()),
    cliente: clonar(CLIENTE),
    carrito: crearCarritoDelPedido(),
    productos: clonar(CATALOGO),
    nombreTienda: 'Kbal',
  };
}

/** El pedido esperado para crearDatosDelPedido(), escrito a mano. */
const PEDIDO = congelar({
  numero: 'KB-261226-AAAA',
  fecha: '26/12/2026 09:05',
  tienda: 'Kbal',
  cliente: clonar(CLIENTE),
  lineas: [
    {
      id: 'camiseta-basica',
      nombre: 'Camiseta básica de algodón',
      opcionesTexto: 'Talla: M · Color: Negro',
      cantidad: 2,
      precioUnitario: 999,
      subtotal: 1998,
    },
    {
      id: 'mouse-inalambrico',
      nombre: 'Mouse inalámbrico ergonómico',
      opcionesTexto: '',
      cantidad: 1,
      precioUnitario: 1299,
      subtotal: 1299,
    },
  ],
  unidades: 3,
  subtotal: 3297,
  envio: 0,
  total: 3297,
  formaPago: 'Pago contra entrega',
  envioTexto: 'Gratis',
});

/** Otro pedido: una sola línea, sin indicaciones y con otro nombre de tienda. */
const PEDIDO_SIMPLE = congelar({
  numero: 'TIENDA-261231-Z9Z9',
  fecha: '31/12/2026 21:30',
  tienda: 'Mi Tiendita',
  cliente: Object.assign(clonar(CLIENTE), { indicaciones: '' }),
  lineas: [
    {
      id: 'mouse-inalambrico',
      nombre: 'Mouse inalámbrico ergonómico',
      opcionesTexto: '',
      cantidad: 2,
      precioUnitario: 1299,
      subtotal: 2598,
    },
  ],
  unidades: 2,
  subtotal: 2598,
  envio: 0,
  total: 2598,
  formaPago: 'Pago contra entrega',
  envioTexto: 'Gratis',
});

// Los dos renglones de ejemplo del contrato, tal cual.
const TEXTO_PRODUCTOS =
  '2 × Camiseta básica de algodón (Talla: M · Color: Negro) — $19.98\n1 × Mouse inalámbrico ergonómico — $12.99';

const ASUNTO = 'Nuevo pedido KB-261226-AAAA · Ana Pérez · $32.97';

const LINEAS_TEXTO_PEDIDO = [
  'NUEVO PEDIDO KB-261226-AAAA',
  'Tienda: Kbal',
  'Fecha: 26/12/2026 09:05 (hora de El Salvador)',
  '',
  'CLIENTE',
  'Nombre: Ana Pérez',
  'Teléfono: +503 7123-4567',
  'Correo: ana@correo.com',
  '',
  'ENTREGA',
  'Departamento: San Salvador',
  'Ciudad: Soyapango',
  'Dirección: Col. Escalón, pasaje 3, casa 5',
  'Punto de referencia: Frente a la farmacia',
  'Indicaciones: Llamar al llegar',
  '',
  'PRODUCTOS',
  '2 × Camiseta básica de algodón (Talla: M · Color: Negro) — $19.98',
  '1 × Mouse inalámbrico ergonómico — $12.99',
  '',
  'Envío: Gratis',
  'Forma de pago: Pago contra entrega',
  'TOTAL A COBRAR: $32.97',
];
const TEXTO_PEDIDO = LINEAS_TEXTO_PEDIDO.join('\n');

const LINEAS_TEXTO_PEDIDO_SIMPLE = [
  'NUEVO PEDIDO TIENDA-261231-Z9Z9',
  'Tienda: Mi Tiendita',
  'Fecha: 31/12/2026 21:30 (hora de El Salvador)',
  '',
  'CLIENTE',
  'Nombre: Ana Pérez',
  'Teléfono: +503 7123-4567',
  'Correo: ana@correo.com',
  '',
  'ENTREGA',
  'Departamento: San Salvador',
  'Ciudad: Soyapango',
  'Dirección: Col. Escalón, pasaje 3, casa 5',
  'Punto de referencia: Frente a la farmacia',
  'Indicaciones: —',
  '',
  'PRODUCTOS',
  '2 × Mouse inalámbrico ergonómico — $25.98',
  '',
  'Envío: Gratis',
  'Forma de pago: Pago contra entrega',
  'TOTAL A COBRAR: $25.98',
];

// --- Envío por correo --------------------------------------------------------------

/** Orden obligatorio de las claves de `campos`. */
const ORDEN_CAMPOS = [
  'Pedido', 'Fecha', 'Nombre', 'Apellido', 'Teléfono', 'Correo electrónico', 'Departamento', 'Ciudad', 'Dirección',
  'Punto de referencia', 'Indicaciones', 'Productos', 'Unidades', 'Envío', 'Forma de pago', 'Total a cobrar',
];

/** Los `campos` esperados para PEDIDO, escritos a mano y en el orden del contrato. */
const CAMPOS = congelar({
  'Pedido': 'KB-261226-AAAA',
  'Fecha': '26/12/2026 09:05 (hora de El Salvador)',
  'Nombre': 'Ana',
  'Apellido': 'Pérez',
  'Teléfono': '+503 7123-4567',
  'Correo electrónico': 'ana@correo.com',
  'Departamento': 'San Salvador',
  'Ciudad': 'Soyapango',
  'Dirección': 'Col. Escalón, pasaje 3, casa 5',
  'Punto de referencia': 'Frente a la farmacia',
  'Indicaciones': 'Llamar al llegar',
  'Productos': '• 2 × Camiseta básica de algodón (Talla: M · Color: Negro) — $19.98\n• 1 × Mouse inalámbrico ergonómico — $12.99',
  'Unidades': '3',
  'Envío': 'Gratis',
  'Forma de pago': 'Pago contra entrega',
  'Total a cobrar': '$32.97',
});

const CABECERAS_JSON = congelar({ 'Content-Type': 'application/json', 'Accept': 'application/json' });

const CLAVE = '4c1f2a6e-1b2c-4d5e-8f90-a1b2c3d4e5f6'; // de Web3Forms

const CABECERAS_FORMULARIO = congelar({ 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8', 'Accept': 'application/json' });

const CUERPO_FORMSUBMIT = congelar(
  Object.assign({ _subject: ASUNTO, _template: 'table', _captcha: 'false', _replyto: 'ana@correo.com' }, CAMPOS)
);

const CUERPO_WEB3FORMS = congelar(
  Object.assign(
    { access_key: CLAVE, subject: ASUNTO, from_name: 'Kbal · Pedidos', replyto: 'ana@correo.com' },
    CAMPOS
  )
);
// Lo mismo para mandarlo como formulario: Web3Forms estropea ahí las tildes de los nombres
const SIN_TILDES = { 'Teléfono': 'Telefono', 'Correo electrónico': 'Correo electronico', 'Dirección': 'Direccion', 'Envío': 'Envio' };
const RESPALDO_WEB3FORMS = congelar(
  Object.fromEntries(Object.entries(CUERPO_WEB3FORMS).map(([nombre, valor]) => [SIN_TILDES[nombre] || nombre, valor]))
);

const DEMO_SIN_CONFIGURAR = congelar({ modo: 'demo', motivo: 'sin-configurar' });

/** Un envío que no se puede hacer porque la configuración está mal: dice por qué y qué corregir. */
function comprobarEnvioConError(envio, motivo, contexto) {
  assert.deepStrictEqual(Object.keys(envio).sort(), ['mensaje', 'modo', 'motivo'], contexto);
  assert.strictEqual(envio.modo, 'error', contexto);
  assert.strictEqual(envio.motivo, motivo, contexto);
  comprobarMensaje(envio.mensaje, contexto);
}

// ===========================================================================
// 0. Reglas generales
// ===========================================================================

/** Carga nucleo.js como lo haría un navegador: sin `module`, sin DOM y sin temporizadores. */
function cargarComoNavegador(conSelf) {
  const codigo = fs.readFileSync(RUTA_NUCLEO, 'utf8');
  const global = {};
  if (conSelf) global.self = global;
  const contexto = vm.createContext(global);
  vm.runInContext(codigo, contexto, { filename: 'recursos/nucleo.js' });
  return { global, contexto };
}

/** Una compra completa ejecutada dentro del "navegador" simulado. */
const GUION_NAVEGADOR = `
(function () {
  var K = KbalNucleo;
  var catalogo = K.prepararCatalogo(
    [{ id: 'mouse-inalambrico', nombre: 'Mouse inalámbrico ergonómico', categoria: 'oficina', precio: 12.99 }],
    [{ id: 'oficina', nombre: 'Artículos de oficina' }]
  );
  var visibles = K.filtrarProductos(catalogo.productos, { busqueda: 'MOUSE' });
  var agregado = K.agregarAlCarrito([], visibles[0], null, 2);
  var carrito = K.reconciliarCarrito(agregado.carrito, catalogo.productos);
  var validacion = K.validarDatosCliente(
    {
      nombre: 'Ana', apellido: 'Pérez', correo: 'ana@correo.com', telefono: '7123-4567',
      departamento: 'San Salvador', ciudad: 'Soyapango', direccion: 'Col. Escalón, casa 5',
      referencia: 'Frente a la farmacia', indicaciones: ''
    },
    [{ nombre: 'San Salvador', ciudades: ['Soyapango'] }]
  );
  var fecha = new Date(Date.UTC(2026, 11, 26, 15, 5));
  var numero = K.generarNumeroPedido('KB', fecha, function () { return 0; });
  var pedido = K.crearPedido({
    numero: numero, fecha: fecha, cliente: validacion.datos, carrito: carrito,
    productos: catalogo.productos, nombreTienda: 'Kbal'
  });
  var envio = K.construirEnvio(pedido, { proveedor: 'web3forms', web3formsClave: '4c1f2a6e-1b2c-4d5e-8f90-a1b2c3d4e5f6' });
  var respuesta = K.interpretarRespuesta('web3forms', 200, { success: true, message: 'ok' });
  return JSON.stringify({
    avisos: catalogo.avisos.length,
    unidades: K.contarUnidades(carrito),
    valido: validacion.valido,
    numero: numero,
    total: K.formatearPrecio(pedido.total),
    primeraLinea: K.textoPedido(pedido).split('\\n')[0],
    url: envio.url,
    ok: respuesta.ok,
    whatsapp: K.enlaceWhatsApp('7123-4567', 'Hola')
  });
})()`;

describe('0. Reglas generales y constantes', () => {
  it('este archivo conserva los caracteres especiales del contrato (× — ·) y sus acentos', () => {
    assert.equal('×', POR);
    assert.equal('—', RAYA);
    assert.equal('·', PUNTO_MEDIO);
    assert.equal(POR.codePointAt(0), 0x00d7);
    assert.equal(RAYA.codePointAt(0), 0x2014);
    assert.equal(PUNTO_MEDIO.codePointAt(0), 0x00b7);
    assert.equal(
      TEXTO_PRODUCTOS,
      `2 ${POR} Camiseta b\u00e1sica de algod\u00f3n (Talla: M ${PUNTO_MEDIO} Color: Negro) ${RAYA} $19.98\n` +
        `1 ${POR} Mouse inal\u00e1mbrico ergon\u00f3mico ${RAYA} $12.99`
    );
    for (const clave of ORDEN_CAMPOS) assert.equal(clave, clave.normalize('NFC'), clave);
    assert.equal(ORDEN_CAMPOS[4], 'Tel\u00e9fono');
    assert.equal(ORDEN_CAMPOS[5], 'Correo electr\u00f3nico');
    assert.equal(ORDEN_CAMPOS[8], 'Direcci\u00f3n');
    assert.equal(ORDEN_CAMPOS[13], 'Env\u00edo');
  });

  it('exporta un objeto', () => {
    assert.equal(typeof N, 'object');
    assert.notEqual(N, null);
  });

  for (const nombre of FUNCIONES) {
    it(`exporta la función ${nombre}`, () => {
      assert.equal(typeof N[nombre], 'function');
    });
  }

  it('MAXIMO_POR_PRODUCTO = 20', () => {
    assert.strictEqual(N.MAXIMO_POR_PRODUCTO, 20);
  });

  it("FORMA_PAGO = 'Pago contra entrega'", () => {
    assert.strictEqual(N.FORMA_PAGO, 'Pago contra entrega');
  });

  it("ENVIO_TEXTO = 'Gratis'", () => {
    assert.strictEqual(N.ENVIO_TEXTO, 'Gratis');
  });

  it('en Node se exporta con module.exports y no crea variables globales', () => {
    assert.deepStrictEqual(GLOBALES_DESPUES, GLOBALES_ANTES);
    assert.equal(typeof globalThis.KbalNucleo, 'undefined');
  });

  it('en el navegador (con self) expone KbalNucleo con las mismas funciones y constantes', () => {
    const { global } = cargarComoNavegador(true);
    const K = global.KbalNucleo;
    assert.equal(typeof K, 'object');
    assert.notEqual(K, null);
    assert.deepStrictEqual(Object.keys(K).sort(), Object.keys(N).sort());
    for (const nombre of FUNCIONES) assert.equal(typeof K[nombre], 'function', nombre);
    assert.strictEqual(K.MAXIMO_POR_PRODUCTO, 20);
    assert.strictEqual(K.FORMA_PAGO, 'Pago contra entrega');
    assert.strictEqual(K.ENVIO_TEXTO, 'Gratis');
    assert.deepStrictEqual(Object.keys(global).sort(), ['KbalNucleo', 'self']);
  });

  it('sin self usa this (el objeto global) y no deja ninguna otra variable global', () => {
    const { global } = cargarComoNavegador(false);
    assert.deepStrictEqual(Object.keys(global), ['KbalNucleo']);
    assert.equal(typeof global.KbalNucleo.formatearPrecio, 'function');
  });

  it('es puro: una compra completa funciona sin window, document, localStorage, fetch ni temporizadores', () => {
    const { contexto } = cargarComoNavegador(true);
    assert.equal(
      vm.runInContext('typeof window + typeof document + typeof localStorage + typeof fetch + typeof setTimeout', contexto),
      'undefined'.repeat(5)
    );
    const salida = JSON.parse(vm.runInContext(GUION_NAVEGADOR, contexto));
    assert.deepStrictEqual(salida, {
      avisos: 0,
      unidades: 2,
      valido: true,
      numero: 'KB-261226-AAAA',
      total: '$25.98',
      primeraLinea: 'NUEVO PEDIDO KB-261226-AAAA',
      url: 'https://api.web3forms.com/submit',
      ok: true,
      whatsapp: 'https://wa.me/50371234567?text=Hola',
    });
  });
});

// ===========================================================================
// 1. Texto
// ===========================================================================

describe('1. Texto', () => {
  describe('normalizarTexto', () => {
    const casos = [
      // [entrada, esperado]
      ['  Audífonos   BLUETOOTH ', 'audifonos bluetooth'], // ejemplo del contrato
      ['Ñandú', 'nandu'], // ejemplo del contrato
      [null, ''], // ejemplo del contrato
      [42, '42'], // ejemplo del contrato
      [undefined, ''],
      ['', ''],
      ['   ', ''],
      ['\t Lámpara \n de  MESA\r\n', 'lampara de mesa'],
      ['ÁÉÍÓÚ áéíóú Üü Ññ', 'aeiou aeiou uu nn'],
      ['Cafe\u0301 ya descompuesto', 'cafe ya descompuesto'],
      ['Cojín 45 × 45 cm', 'cojin 45 × 45 cm'],
      ['YA ESTÁ EN MAYÚSCULAS', 'ya esta en mayusculas'],
      ['USB-C 20 W (rápido)', 'usb-c 20 w (rapido)'],
      [0, '0'],
      [12.5, '12.5'],
      [false, 'false'],
    ];
    for (const [entrada, esperado] of casos) {
      it(`normalizarTexto(${mostrar(entrada)}) → ${mostrar(esperado)}`, () => {
        assert.strictEqual(N.normalizarTexto(entrada), esperado);
      });
    }

    it('es idempotente: normalizar dos veces da lo mismo', () => {
      for (const [entrada] of casos) {
        const una = N.normalizarTexto(entrada);
        assert.strictEqual(N.normalizarTexto(una), una, mostrar(entrada));
      }
    });

    it('nunca lanza y siempre devuelve una cadena', () => {
      for (const valor of BASURA) {
        assert.equal(typeof sinLanzar('normalizarTexto', [valor]), 'string', mostrar(valor));
      }
    });
  });

  describe('limpiarTexto', () => {
    const casos = [
      // [argumentos, esperado]
      [['  Col.  Escalón \n casa 5 '], 'Col. Escalón casa 5'], // ejemplo del contrato
      [['abcdef', 3], 'abc'], // ejemplo del contrato
      [[undefined], ''], // ejemplo del contrato
      [[null], ''],
      [[''], ''],
      [['   '], ''],
      [[42], '42'],
      [[0], '0'],
      [['línea 1\nlínea 2\r\nlínea 3'], 'línea 1 línea 2 línea 3'],
      [['a\tb'], 'a b'],
      [['a\u0000b\u001fc\u007fd'], 'a b c d'],
      [['\u0007 Hola \u001b'], 'Hola'],
      [['\u202a+503 7123-4567\u202c'], '+503 7123-4567'], // copiado de los contactos del celular
      [['ana\u200b@correo.com\ufeff'], 'ana@correo.com'], // copiado de un chat
      [['\u{1F469}\u200d\u{1F4BB} Ana'], '\u{1F469}\u200d\u{1F4BB} Ana'], // un emoji compuesto queda entero
      [['ÁRBOL  Ñandú  ÜBER'], 'ÁRBOL Ñandú ÜBER'], // conserva mayúsculas y acentos
      [['abc', 10], 'abc'],
      [['abcdef', 6], 'abcdef'],
      [['abcdef', 1], 'a'],
      [['ab cdef', 3], 'ab'], // corta y vuelve a recortar el final
      [['   abcdef   ', 3], 'abc'], // primero limpia, después corta
      [['a    bcdef', 3], 'a b'], // primero colapsa los espacios, después corta
      [['Col. Escalón\ncasa 5', 12], 'Col. Escalón'],
      [['abcdef', 0], 'abcdef'], // 0 no es un entero positivo: no corta
      [['abcdef', -2], 'abcdef'],
      [['abcdef', 2.5], 'abcdef'], // no es entero: no corta
      [['abcdef', NaN], 'abcdef'],
      [['abcdef', Infinity], 'abcdef'],
      [['abcdef', null], 'abcdef'],
      [['abcdef', undefined], 'abcdef'],
    ];
    for (const [argumentos, esperado] of casos) {
      it(`limpiarTexto(${argumentos.map(mostrar).join(', ')}) → ${mostrar(esperado)}`, () => {
        assert.strictEqual(N.limpiarTexto(...argumentos), esperado);
      });
    }

    it('es idempotente: limpiar dos veces da lo mismo', () => {
      for (const [argumentos] of casos) {
        const una = N.limpiarTexto(...argumentos);
        assert.strictEqual(N.limpiarTexto(una, argumentos[1]), una, mostrar(argumentos));
      }
    });

    it('nunca lanza y siempre devuelve una cadena (cualquier valor y cualquier máximo)', () => {
      for (const argumentos of combinaciones([BASURA, BASURA])) {
        assert.equal(typeof sinLanzar('limpiarTexto', argumentos), 'string', mostrar(argumentos));
      }
    });
  });
});

// ===========================================================================
// 2. Dinero
// ===========================================================================

describe('2. Dinero', () => {
  describe('aCentavos', () => {
    const validos = [
      // [precio, centavos]
      [24.99, 2499], // ejemplo del contrato
      ['9.5', 950], // ejemplo del contrato
      [0.1 + 0.2, 30], // ejemplo del contrato
      [0, 0], // ejemplo del contrato
      [19.99, 1999],
      [0.07, 7],
      [4.35, 435],
      [1234.56, 123456],
      [100, 10000],
      [0.01, 1],
      [0.004, 0],
      [1.005, 100], // Math.round(n * 100) literal: 1.005 * 100 = 100.49999999999999
      ['10', 1000],
      ['0', 0],
      ['19.99', 1999],
      ['0.5', 50],
    ];
    for (const [precio, centavos] of validos) {
      it(`aCentavos(${mostrar(precio)}) → ${centavos}`, () => {
        assert.strictEqual(N.aCentavos(precio), centavos);
      });
    }

    const invalidos = [
      -1, 'abc', null, '', true, // ejemplos del contrato
      undefined, false, NaN, Infinity, -Infinity, -0.01, '-5',
      '12,50', '12abc', '$5', 'gratis',
      {}, [], [5], ['5'], () => 5, new Date(0), 10n, Symbol('precio'),
    ];
    for (const precio of invalidos) {
      it(`aCentavos(${mostrar(precio)}) → NaN`, () => {
        assert.ok(esNaN(N.aCentavos(precio)), `devolvió ${mostrar(N.aCentavos(precio))}`);
      });
    }

    it('nunca lanza: devuelve NaN o un entero ≥ 0', () => {
      for (const valor of BASURA) {
        const r = sinLanzar('aCentavos', [valor]);
        assert.equal(typeof r, 'number', mostrar(valor));
        assert.ok(Number.isNaN(r) || (Number.isInteger(r) && r >= 0), `${mostrar(valor)} → ${mostrar(r)}`);
      }
    });
  });

  describe('formatearPrecio', () => {
    const casos = [
      // [centavos, texto]
      [2499, '$24.99'], // ejemplo del contrato
      [0, '$0.00'], // ejemplo del contrato
      [5, '$0.05'], // ejemplo del contrato
      [123456, '$1,234.56'], // ejemplo del contrato
      [100000000, '$1,000,000.00'], // ejemplo del contrato
      [1, '$0.01'],
      [10, '$0.10'],
      [99, '$0.99'],
      [100, '$1.00'],
      [101, '$1.01'],
      [3297, '$32.97'],
      [99999, '$999.99'],
      [100000, '$1,000.00'],
      [1000000, '$10,000.00'],
      [123456789, '$1,234,567.89'],
      [1999.5, '$20.00'], // redondea con Math.round
      [1999.4, '$19.99'],
      [0.4, '$0.00'],
      [0.5, '$0.01'],
      [NaN, '$0.00'],
      [Infinity, '$0.00'],
      [-Infinity, '$0.00'],
      [-1, '$0.00'],
      [-2499, '$0.00'],
      [-0.4, '$0.00'],
      [undefined, '$0.00'],
      [null, '$0.00'],
      ['abc', '$0.00'],
      [{}, '$0.00'],
    ];
    for (const [centavos, texto] of casos) {
      it(`formatearPrecio(${mostrar(centavos)}) → ${mostrar(texto)}`, () => {
        assert.strictEqual(N.formatearPrecio(centavos), texto);
      });
    }

    it('nunca lanza y siempre devuelve un precio bien formado', () => {
      for (const valor of BASURA) {
        const r = sinLanzar('formatearPrecio', [valor]);
        assert.equal(typeof r, 'string', mostrar(valor));
        assert.match(r, /^\$(0|[1-9]\d{0,2}(,\d{3})*)\.\d{2}$/, mostrar(valor));
      }
    });
  });

  describe('porcentajeDescuento', () => {
    const casos = [
      // [[precio, precioAnterior], porcentaje]
      [[2499, 2999], 17], // ejemplo del contrato
      [[2799, 3499], 20], // ejemplo del contrato
      [[1000, 1000], 0], // ejemplo del contrato
      [[1000, null], 0], // ejemplo del contrato
      [[500, 1000], 50],
      [[1500, 2000], 25],
      [[1999, 2499], 20],
      [[1, 3], 67],
      [[100, 10000], 99],
      [[999, 1000], 0], // 0.1 % se redondea a 0
      [[0, 1000], 0], // el precio debe ser > 0
      [[-5, 1000], 0],
      [[1000, 500], 0], // el anterior debe ser mayor
      [[1000, 0], 0],
      [[1000, -2000], 0],
      [[1000, undefined], 0],
      [[undefined, 1000], 0],
      [[null, 1000], 0],
      [[NaN, 1000], 0],
      [[1000, NaN], 0],
      [[1000, Infinity], 0], // deben ser finitos
      [[Infinity, Infinity], 0],
      [[undefined, undefined], 0],
    ];
    for (const [argumentos, porcentaje] of casos) {
      it(`porcentajeDescuento(${argumentos.map(mostrar).join(', ')}) → ${porcentaje}`, () => {
        assert.strictEqual(N.porcentajeDescuento(...argumentos), porcentaje);
      });
    }

    it('nunca lanza: devuelve un entero entre 0 y 100', () => {
      for (const argumentos of combinaciones([BASURA, BASURA])) {
        const r = sinLanzar('porcentajeDescuento', argumentos);
        assert.ok(Number.isInteger(r) && r >= 0 && r <= 100, `${mostrar(argumentos)} → ${mostrar(r)}`);
      }
    });
  });
});

// ===========================================================================
// 3. Catálogo
// ===========================================================================

/** ¿El aviso menciona la posición #n (y no #n0, #n1...)? */
function mencionaPosicion(aviso, posicion) {
  return new RegExp(`#${posicion}(?!\\d)`).test(aviso);
}

/** ¿El aviso menciona el problema esperado (por id, por posición, o cualquiera de los dos)? */
function mencionaProblema(aviso, problema) {
  const porId = problema.id !== undefined && aviso.includes(problema.id);
  const porPosicion = problema.posicion !== undefined && mencionaPosicion(aviso, problema.posicion);
  return porId || porPosicion;
}

/** Un aviso por problema; cada aviso menciona el id o la posición #n de su producto. */
function comprobarAvisos(avisos, problemas) {
  assert.ok(Array.isArray(avisos), 'avisos debe ser un arreglo');
  for (const aviso of avisos) comprobarMensaje(aviso, 'aviso');
  assert.equal(avisos.length, problemas.length, `se esperaban ${problemas.length} avisos: ${mostrar(avisos)}`);
  for (const problema of problemas) {
    assert.ok(
      avisos.some((aviso) => mencionaProblema(aviso, problema)),
      `ningún aviso menciona ${mostrar(problema)}: ${JSON.stringify(avisos)}`
    );
  }
  for (const aviso of avisos) {
    assert.ok(
      problemas.some((problema) => mencionaProblema(aviso, problema)),
      `el aviso no menciona ningún id ni posición esperados: ${aviso}`
    );
  }
}

describe('3. Catálogo', () => {
  describe('prepararCatalogo: catálogo completo', () => {
    const preparar = () => N.prepararCatalogo(crearProductosCrudos(), crearCategoriasCrudas());

    it('devuelve { productos, categorias, avisos }', () => {
      const r = preparar();
      assert.deepStrictEqual(Object.keys(r).sort(), ['avisos', 'categorias', 'productos']);
      assert.ok(Array.isArray(r.productos));
      assert.ok(Array.isArray(r.categorias));
      assert.ok(Array.isArray(r.avisos));
    });

    it('conserva las categorías válidas, en su orden y con forma { id, nombre }', () => {
      igual(preparar().categorias, CATEGORIAS);
    });

    it('acepta solo los productos válidos, en el orden en que estaban', () => {
      assert.deepStrictEqual(ids(preparar().productos), ids(CATALOGO));
    });

    for (const esperado of CATALOGO) {
      it(`normaliza "${esperado.id}" con la forma exacta del contrato`, () => {
        const producto = preparar().productos.find((p) => p.id === esperado.id);
        igual(Object.assign({}, producto, { busqueda: '' }), Object.assign({}, esperado, { busqueda: '' }));
        for (const palabra of esperado.busqueda.split(' ')) assert.ok(producto.busqueda.includes(palabra), palabra);
      });
    }

    it('orden = índice dentro de productosCrudos (los descartados también cuentan)', () => {
      assert.deepStrictEqual(preparar().productos.map((p) => p.orden), INDICES_VALIDOS);
    });

    it('precio y precioAnterior quedan en centavos enteros', () => {
      for (const producto of preparar().productos) {
        assert.ok(Number.isInteger(producto.precio) && producto.precio > 0, producto.id);
        assert.ok(producto.precioAnterior === null || Number.isInteger(producto.precioAnterior), producto.id);
      }
    });

    it('agrega un aviso por cada producto descartado, que menciona su id o su posición #n', () => {
      comprobarAvisos(preparar().avisos, PROBLEMAS_DEL_CATALOGO);
    });

    it('catálogo sin problemas → avisos = []', () => {
      const r = N.prepararCatalogo(crearProductosCrudosLimpios(), crearCategoriasCrudas());
      assert.deepStrictEqual(r.avisos, []);
      assert.deepStrictEqual(ids(r.productos), ids(CATALOGO));
      assert.deepStrictEqual(r.productos.map((p) => p.orden), [0, 1, 2, 3, 4, 5, 6, 7, 8]);
      igual(
        r.productos.map((p) => Object.assign({}, p, { orden: -1, busqueda: '' })),
        CATALOGO.map((p) => Object.assign({}, p, { orden: -1, busqueda: '' }))
      );
    });

    it('no modifica los datos crudos (ni congelados)', () => {
      comprobarQueNoMuta('prepararCatalogo', () => [crearProductosCrudos(), crearCategoriasCrudas()]);
    });
  });

  describe('prepararCatalogo: campos de un producto', () => {
    const BASE = { id: 'producto-prueba', nombre: 'Producto de prueba', categoria: 'oficina', precio: 10 };

    /** Prepara un catálogo de un solo producto y devuelve su forma normalizada. */
    function prepararUno(cambios) {
      const r = N.prepararCatalogo([Object.assign({}, BASE, cambios)], crearCategoriasCrudas());
      assert.equal(r.productos.length, 1, `el producto debió aceptarse: ${JSON.stringify(r.avisos)}`);
      return r.productos[0];
    }

    /** Los avisos que deja un catálogo de un solo producto. */
    function avisosDe(cambios) {
      return N.prepararCatalogo([Object.assign({}, BASE, cambios)], crearCategoriasCrudas()).avisos;
    }

    /** Un solo aviso, que dice en qué producto y en qué dato está el problema. */
    function comprobarAvisoDe(cambios, dato) {
      const avisos = avisosDe(cambios);
      assert.equal(avisos.length, 1, `${mostrar(cambios)}: ${mostrar(avisos)}`);
      assert.ok(avisos[0].includes(BASE.id) && avisos[0].includes(dato), avisos[0]);
    }

    it('codigo (el del proveedor) pasa del producto al carrito y al pedido; sin él, el dato no aparece', () => {
      const alPedido = (cambios) => {
        const productos = [prepararUno(cambios)];
        const carrito = [{ id: BASE.id, opciones: {}, cantidad: 1 }];
        const pedido = N.crearPedido({ numero: 'KB-1', fecha: new Date(), cliente: {}, carrito, productos });
        return [productos[0], N.resumenCarrito(carrito, productos).lineas[0], pedido.lineas[0]];
      };
      for (const [codigo, limpio] of [['ID-910UC', 'ID-910UC'], ['  ID-910UC\n', 'ID-910UC'], [91045, '91045']]) {
        assert.deepStrictEqual(alPedido({ codigo }).map((dato) => dato.codigo), [limpio, limpio, limpio], mostrar(codigo));
        assert.deepStrictEqual(avisosDe({ codigo }), []);
      }
      for (const cambios of [{}, { codigo: '' }, { codigo: '   ' }, { codigo: null }]) {
        assert.ok(alPedido(cambios).every((dato) => !('codigo' in dato)), mostrar(cambios));
      }
      assert.doesNotMatch(prepararUno({ codigo: 'ID-910UC' }).busqueda, /910uc/, 'el buscador de la tienda no lo usa');
    });

    it('producto mínimo: valores por defecto de todos los campos opcionales', () => {
      const r = N.prepararCatalogo([Object.assign({}, BASE)], crearCategoriasCrudas());
      assert.deepStrictEqual(r.avisos, []);
      igual(r.productos, [
        {
          id: 'producto-prueba',
          nombre: 'Producto de prueba',
          categoria: 'oficina',
          categoriaNombre: 'Artículos de oficina',
          precio: 1000,
          precioAnterior: null,
          descuento: 0,
          descripcion: '',
          detalles: [],
          imagen: '',
          etiqueta: '',
          opciones: [],
          disponible: true,
          destacado: false,
          orden: 0,
          busqueda: 'producto de prueba articulos de oficina',
        },
      ]);
    });

    it('limpia el nombre', () => {
      assert.strictEqual(prepararUno({ nombre: '  Lámpara   de\nmesa ' }).nombre, 'Lámpara de mesa');
    });

    it('categoria es el id y categoriaNombre el nombre de esa categoría', () => {
      const producto = prepararUno({ categoria: 'ropa-accesorios' });
      assert.strictEqual(producto.categoria, 'ropa-accesorios');
      assert.strictEqual(producto.categoriaNombre, 'Ropa y accesorios');
    });

    for (const [precio, centavos] of [[10, 1000], ['12.50', 1250], [0.01, 1], [1234.56, 123456], [9.99, 999]]) {
      it(`precio ${mostrar(precio)} → ${centavos} centavos`, () => {
        assert.strictEqual(prepararUno({ precio }).precio, centavos);
      });
    }

    const casosPrecioAnterior = [
      // [precioAnterior crudo (el precio es 10), precioAnterior esperado, descuento esperado]
      [15, 1500, 33],
      ['15', 1500, 33],
      [12.5, 1250, 20],
      [10.01, 1001, 0], // es mayor, pero el descuento se redondea a 0
      [10, null, 0], // igual al precio: no es oferta
      [10.004, null, 0], // se redondea a 1000 centavos: igual al precio
      [9.99, null, 0], // menor que el precio
      [0, null, 0],
      [-20, null, 0],
      ['abc', null, 0],
      [true, null, 0],
      [null, null, 0],
      [undefined, null, 0],
    ];
    for (const [crudo, esperado, descuento] of casosPrecioAnterior) {
      it(`precioAnterior ${mostrar(crudo)} (precio 10) → precioAnterior ${esperado}, descuento ${descuento}`, () => {
        const producto = prepararUno({ precioAnterior: crudo });
        assert.strictEqual(producto.precio, 1000);
        assert.strictEqual(producto.precioAnterior, esperado);
        assert.strictEqual(producto.descuento, descuento);
      });
    }

    it('un precioAnterior que no sirve deja un aviso; si no hay o está bien, ninguno', () => {
      for (const precioAnterior of [10, 9.99, 0, -20, 'abc', '29,99', '$29.99', true]) {
        comprobarAvisoDe({ precioAnterior }, 'precioAnterior');
      }
      for (const precioAnterior of [undefined, null, '', 15, '15']) {
        assert.deepStrictEqual(avisosDe({ precioAnterior }), [], mostrar(precioAnterior));
      }
    });

    for (const [crudo, esperado] of [
      [undefined, true], [true, true], [false, false], [null, true], ['', true],
      ['false', false], ['no', false], [' No ', false], ['FALSE', false], ['true', true], ['sí', true], // escrito entre comillas
      [0, true], ['agotado', true], // no se entiende: se puede comprar (y se avisa)
    ]) {
      it(`disponible ${mostrar(crudo)} → ${esperado ? 'se puede comprar' : 'agotado'}`, () => {
        assert.strictEqual(prepararUno({ disponible: crudo }).disponible, esperado);
      });
    }

    it('un "disponible" que no se entiende deja un aviso; sí, no, true y false entre comillas, no', () => {
      for (const disponible of ['agotado', 0, 1, {}]) comprobarAvisoDe({ disponible }, 'disponible');
      for (const disponible of [undefined, null, '', true, false, 'true', 'false', 'sí', 'no']) {
        assert.deepStrictEqual(avisosDe({ disponible }), [], mostrar(disponible));
      }
    });

    for (const [crudo, esperado] of [
      [undefined, false], [true, true], [false, false], [null, false], ['', false],
      ['true', true], ['sí', true], ['Si', true], ['false', false], ['no', false],
      [1, false], ['claro', false],
    ]) {
      it(`destacado ${mostrar(crudo)} → ${esperado}`, () => {
        assert.strictEqual(prepararUno({ destacado: crudo }).destacado, esperado);
      });
    }

    for (const [crudo, esperado] of [
      ['  Línea 1\n\tLínea 2  ', 'Línea 1 Línea 2'], ['', ''], [undefined, ''], [null, ''],
    ]) {
      it(`descripcion ${mostrar(crudo)} → ${mostrar(esperado)}`, () => {
        assert.strictEqual(prepararUno({ descripcion: crudo }).descripcion, esperado);
      });
    }

    for (const [crudo, esperado] of [[' Nuevo ', 'Nuevo'], ['Más\nvendido', 'Más vendido'], ['', ''], [undefined, ''], [null, '']]) {
      it(`etiqueta ${mostrar(crudo)} → ${mostrar(esperado)}`, () => {
        assert.strictEqual(prepararUno({ etiqueta: crudo }).etiqueta, esperado);
      });
    }

    for (const [crudo, esperado] of [
      ['  imagenes/productos/foto.jpg ', 'imagenes/productos/foto.jpg'], ['', ''], ['  ', ''], [undefined, ''], [null, ''],
      [['imagenes/productos/foto.jpg'], 'imagenes/productos/foto.jpg'], [['', 'foto.jpg'], 'foto.jpg'], [[], ''],
    ]) {
      it(`imagen ${mostrar(crudo)} → ${mostrar(esperado)}, sin avisos`, () => {
        assert.strictEqual(prepararUno({ imagen: crudo }).imagen, esperado);
        assert.deepStrictEqual(avisosDe({ imagen: crudo }), []);
      });
    }

    for (const [crudo, esperado, dice] of [
      [['foto-1.jpg', 'foto-2.jpg'], 'foto-1.jpg', 'una sola foto; solo se usa la primera'],
      [42, '', 'imagen debe ir entre comillas'], [{ url: 'foto.jpg' }, '', 'imagen debe ir entre comillas'], [[true], '', 'imagen debe ir entre comillas'],
      ['imagenes/productos/IMG_0042.HEIC', 'imagenes/productos/IMG_0042.HEIC', 'su foto es .heic, un formato de iPhone que muchos teléfonos no abren'],
      ['foto.heif', 'foto.heif', 'súbela como .jpg'],
    ]) {
      it(`imagen ${mostrar(crudo)}: el aviso dice «${dice}»`, () => {
        assert.strictEqual(prepararUno({ imagen: crudo }).imagen, esperado);
        comprobarAvisoDe({ imagen: crudo }, dice);
      });
    }

    for (const [crudo, esperado] of [
      [[' Acero inoxidable ', '', 'Mantiene\nel frío', '   '], ['Acero inoxidable', 'Mantiene el frío']],
      [[], []],
      [undefined, []],
      [null, []],
      ['  Hecha a mano, de barro ', ['Hecha a mano, de barro']],
      ['   ', []],
      [{ 0: 'tampoco' }, []],
    ]) {
      it(`detalles ${mostrar(crudo)} → ${mostrar(esperado)}`, () => {
        assert.deepStrictEqual(prepararUno({ detalles: crudo }).detalles, esperado);
      });
    }

    it('se puede buscar por el nombre, la descripción, la etiqueta, la categoría, los detalles y los valores de las opciones', () => {
      const producto = prepararUno({
        nombre: 'Termo de ACERO',
        descripcion: 'Mantiene el café caliente.',
        etiqueta: 'Nuevo',
        detalles: ['500 ml', 'Sin BPA'],
        opciones: [{ nombre: 'Tono', valores: ['Azul', 'Marrón'] }],
      });
      for (const busqueda of ['termo de acero', 'cafe caliente', 'nuevo', 'artículos de oficina', '500 ml', 'bpa', 'termo azul', 'marron']) {
        assert.deepStrictEqual(ids(N.filtrarProductos([producto], { busqueda })), ['producto-prueba'], busqueda);
      }
      assert.deepStrictEqual(N.filtrarProductos([producto], { busqueda: 'termo verde' }), []);
    });

    describe('opciones', () => {
      it('conserva los grupos válidos en su orden', () => {
        const opciones = [
          { nombre: 'Talla', valores: ['S', 'M'] },
          { nombre: 'Color', valores: ['Negro', 'Blanco', 'Gris'] },
        ];
        const r = N.prepararCatalogo([Object.assign({}, BASE, { opciones })], crearCategoriasCrudas());
        igual(r.productos[0].opciones, opciones);
        assert.deepStrictEqual(r.avisos, []);
      });

      it('limpia nombres y valores, y quita los valores vacíos y los repetidos (queda el primero)', () => {
        const producto = prepararUno({
          opciones: [{ nombre: '  Talla  ', valores: [' S ', 'M', 'S', '', 'L', 'M', '   ', 'X\nL'] }],
        });
        igual(producto.opciones, [{ nombre: 'Talla', valores: ['S', 'M', 'L', 'X L'] }]);
      });

      it('convierte a texto los valores numéricos', () => {
        const producto = prepararUno({ opciones: [{ nombre: 'Talla', valores: [38, 39, 40, 39] }] });
        igual(producto.opciones, [{ nombre: 'Talla', valores: ['38', '39', '40'] }]);
      });

      it('los valores se pueden escribir en un solo texto, separados por comas', () => {
        const opciones = [{ nombre: 'Talla', valores: 'S, M ,L,, M' }, { nombre: 'Sabor', valores: 'Fresa' }];
        igual(prepararUno({ opciones }).opciones, [
          { nombre: 'Talla', valores: ['S', 'M', 'L'] },
          { nombre: 'Sabor', valores: ['Fresa'] },
        ]);
        assert.deepStrictEqual(avisosDe({ opciones }), []);
      });

      for (const crudo of [undefined, null, '', []]) {
        it(`opciones ${mostrar(crudo)} → producto sin opciones, sin avisos`, () => {
          igual(prepararUno({ opciones: crudo }).opciones, []);
          assert.deepStrictEqual(avisosDe({ opciones: crudo }), []);
        });
      }

      for (const crudo of ['Talla S', 5, {}, { nombre: 'Talla', valores: ['S', 'M'] }]) {
        it(`opciones ${mostrar(crudo)} (no es una lista) → se vende sin elegir y deja un aviso`, () => {
          igual(prepararUno({ opciones: crudo }).opciones, []);
          comprobarAvisoDe({ opciones: crudo }, 'opciones');
        });
      }

      it('ignora los grupos inválidos o repetidos con un aviso cada uno; el producto se conserva', () => {
        const crudo = Object.assign({}, BASE, {
          id: 'producto-opciones',
          opciones: [
            { nombre: 'Talla', valores: ['S', 'M'] }, // válido
            'Color', // no es un objeto
            null, // no es un objeto
            { nombre: '   ', valores: ['A'] }, // nombre vacío
            { nombre: 'Sabor', valores: 5 }, // valores no es una lista ni un texto
            { nombre: 'Aroma', valores: ['', '   '] }, // ningún valor no vacío
            { nombre: 'Peso', valores: [] }, // ningún valor
            { nombre: 'Talla', valores: ['XL'] }, // nombre repetido
            { nombre: 'Color', valores: ['Rojo'] }, // válido
          ],
        });
        const r = N.prepararCatalogo([crudo], crearCategoriasCrudas());
        assert.deepStrictEqual(ids(r.productos), ['producto-opciones']);
        igual(r.productos[0].opciones, [
          { nombre: 'Talla', valores: ['S', 'M'] },
          { nombre: 'Color', valores: ['Rojo'] },
        ]);
        assert.equal(r.avisos.length, 7, mostrar(r.avisos));
        for (const aviso of r.avisos) {
          comprobarMensaje(aviso, 'aviso de opciones');
          assert.ok(aviso.includes('producto-opciones'), `el aviso no menciona el id del producto: ${aviso}`);
        }
      });
    });
  });

  describe('prepararCatalogo: productos que se descartan', () => {
    const A = { id: 'producto-a', nombre: 'Producto A', categoria: 'oficina', precio: 10 };
    const B = { id: 'producto-b', nombre: 'Producto B', categoria: 'tecnologia', precio: 20 };
    const conCambios = (cambios) => Object.assign({ id: 'lampara-luna', nombre: 'Lámpara luna', categoria: 'oficina', precio: 15 }, cambios);
    const sinCampo = (campo) => {
      const crudo = conCambios({});
      delete crudo[campo];
      return crudo;
    };

    const descartes = [
      // [descripción, elemento crudo en la posición 3, cómo debe mencionarlo el aviso]
      ['null', null, { posicion: 3 }],
      ['un número', 42, { posicion: 3 }],
      ['una cadena', 'lampara-luna', { posicion: 3 }],
      ['un booleano', true, { posicion: 3 }],
      ['un arreglo vacío', [], { posicion: 3 }],
      ['sin id', sinCampo('id'), { posicion: 3 }],
      ['id vacío', conCambios({ id: '' }), { posicion: 3 }],
      ['id con mayúsculas', conCambios({ id: 'Lampara-Luna' }), { posicion: 3 }],
      ['id con un espacio', conCambios({ id: 'lampara luna' }), { posicion: 3 }],
      ['id con tilde', conCambios({ id: 'lámpara-luna' }), { posicion: 3 }],
      ['id con ñ', conCambios({ id: 'muñeca' }), { posicion: 3 }],
      ['id con guion al final', conCambios({ id: 'lampara-' }), { posicion: 3 }],
      ['id con guion al inicio', conCambios({ id: '-lampara' }), { posicion: 3 }],
      ['id con doble guion', conCambios({ id: 'lampara--luna' }), { posicion: 3 }],
      ['id con guion bajo', conCambios({ id: 'lampara_luna' }), { posicion: 3 }],
      ['id con punto', conCambios({ id: 'lampara.luna' }), { posicion: 3 }],
      ['id con espacios alrededor', conCambios({ id: ' lampara-luna ' }), { posicion: 3 }],
      ['id numérico (no es una cadena)', conCambios({ id: 123 }), { posicion: 3 }],
      ['id null', conCambios({ id: null }), { posicion: 3 }],
      ['sin nombre', sinCampo('nombre'), { id: 'lampara-luna' }],
      ['nombre vacío', conCambios({ nombre: '' }), { id: 'lampara-luna' }],
      ['nombre con solo espacios', conCambios({ nombre: '    ' }), { id: 'lampara-luna' }],
      ['nombre con solo saltos de línea', conCambios({ nombre: '\n\t\r' }), { id: 'lampara-luna' }],
      ['nombre null', conCambios({ nombre: null }), { id: 'lampara-luna' }],
      ['sin categoría', sinCampo('categoria'), { id: 'lampara-luna' }],
      ['categoría que no existe', conCambios({ categoria: 'jardineria' }), { id: 'lampara-luna' }],
      ['categoría con el nombre en vez del id', conCambios({ categoria: 'Tecnología' }), { id: 'lampara-luna' }],
      ['categoría con otras mayúsculas', conCambios({ categoria: 'OFICINA' }), { id: 'lampara-luna' }],
      ['categoría null', conCambios({ categoria: null }), { id: 'lampara-luna' }],
      ['categoría vacía', conCambios({ categoria: '' }), { id: 'lampara-luna' }],
      ['categoría "constructor" (propiedad heredada de Object)', conCambios({ categoria: 'constructor' }), { id: 'lampara-luna' }],
      ['categoría "toString" (propiedad heredada de Object)', conCambios({ categoria: 'toString' }), { id: 'lampara-luna' }],
      ['sin precio', sinCampo('precio'), { id: 'lampara-luna' }],
      ['precio 0', conCambios({ precio: 0 }), { id: 'lampara-luna' }],
      ['precio negativo', conCambios({ precio: -5 }), { id: 'lampara-luna' }],
      ['precio con letras', conCambios({ precio: 'gratis' }), { id: 'lampara-luna' }],
      ['precio con coma decimal', conCambios({ precio: '12,50' }), { id: 'lampara-luna' }],
      ['precio vacío', conCambios({ precio: '' }), { id: 'lampara-luna' }],
      ['precio null', conCambios({ precio: null }), { id: 'lampara-luna' }],
      ['precio true', conCambios({ precio: true }), { id: 'lampara-luna' }],
      ['precio NaN', conCambios({ precio: NaN }), { id: 'lampara-luna' }],
      ['precio Infinity', conCambios({ precio: Infinity }), { id: 'lampara-luna' }],
      ['precio que se redondea a 0 centavos', conCambios({ precio: 0.004 }), { id: 'lampara-luna' }],
      ['precio en un arreglo', conCambios({ precio: [15] }), { id: 'lampara-luna' }],
      ['precio en un objeto', conCambios({ precio: {} }), { id: 'lampara-luna' }],
    ];
    for (const [descripcion, crudo, problema] of descartes) {
      it(`descarta el producto: ${descripcion}`, () => {
        const r = N.prepararCatalogo([Object.assign({}, A), Object.assign({}, B), crudo], crearCategoriasCrudas());
        assert.deepStrictEqual(ids(r.productos), ['producto-a', 'producto-b']);
        comprobarAvisos(r.avisos, [problema]);
      });
    }

    it('un espacio de más en la categoría no quita el producto de la tienda', () => {
      const r = N.prepararCatalogo([conCambios({ categoria: 'oficina ' })], crearCategoriasCrudas());
      assert.deepStrictEqual(ids(r.productos), ['lampara-luna'], mostrar(r.avisos));
      assert.strictEqual(r.productos[0].categoria, 'oficina');
    });

    // El aviso dice cómo se escribe: quien vende no tiene por qué saber que la tilde o la ñ son el problema
    for (const [id, escrito, corregido] of [
      ['taza ', '"taza "', '"taza"'],
      ['Gorra Negra', '"Gorra Negra"', '"gorra-negra"'],
      ['muñeca-año-1', '"muñeca-año-1"', '"muneca-ano-1"'],
      ['lámpara_luna', '"lámpara_luna"', '"lampara-luna"'],
      [123, 'su id 123 ', '"123"'],
      ['¡!', '"¡!"', '"taza-roja-2"'],
      ['', ': le falta el id: ', '"taza-roja-2"'],
      [undefined, ': le falta el id: ', '"taza-roja-2"'],
      ['audifonos-inalambricos-bluetooth-con-micrófono', '-micrófono"', '"audifonos-inalambricos-bluetooth-con-microfono"'],
      ['X'.repeat(90), '"' + 'X'.repeat(80) + '"', '"' + 'x'.repeat(80) + '"'],
    ]) {
      it(`id ${mostrar(id)}: el aviso muestra lo escrito y propone ${corregido}`, () => {
        const r = N.prepararCatalogo([conCambios({ id })], crearCategoriasCrudas());
        assert.deepStrictEqual(r.productos, []);
        assert.equal(r.avisos.length, 1, mostrar(r.avisos));
        assert.ok(r.avisos[0].includes(escrito), r.avisos[0]);
        assert.ok(r.avisos[0].includes((corregido === '"taza-roja-2"' ? 'Por ejemplo: ' : 'Escríbelo así: ') + corregido + '.'), r.avisos[0]);
        const segundo = N.prepararCatalogo([conCambios({ id: JSON.parse(corregido) })], crearCategoriasCrudas());
        assert.deepStrictEqual([ids(segundo.productos), segundo.avisos], [[JSON.parse(corregido)], []], 'lo que propone sirve');
      });
    }

    for (const dato of ['Id', 'ID', 'íd']) {
      it(`el id escrito como «${dato}»: los avisos lo dicen, y en qué producto`, () => {
        const crudo = Object.assign({ [dato]: 'lampara-luna' }, sinCampo('id'));
        const r = N.prepararCatalogo([Object.assign({}, A), crudo], crearCategoriasCrudas());
        assert.deepStrictEqual(ids(r.productos), ['producto-a']);
        const quien = `Producto #2 (${crudo.nombre}): `;
        assert.equal(r.avisos[0], quien + `la tienda no conoce el dato "${dato}" y no lo usa. Escríbelo así: id`);
        assert.ok(r.avisos.length === 2 && r.avisos[1].startsWith(quien + 'le falta el id: '), r.avisos[1]);
      });
    }

    for (const [categoria, dice] of [
      ['Tecnología', 'Escríbela así: "tecnologia".'], ['tecnología', 'Escríbela así: "tecnologia".'], ['OFICINA', 'Escríbela así: "oficina".'],
      ['Artículos de oficina', 'Escríbela así: "oficina".'], ['ropa y accesorios', 'Escríbela así: "ropa-accesorios".'],
      ['jardineria', '"jardineria" no existe en la lista de categorías; se omitió.'], ['', 'le falta el dato categoria'], [null, 'le falta el dato categoria'],
    ]) {
      it(`categoría ${mostrar(categoria)}: el aviso dice «${dice}»`, () => {
        const r = N.prepararCatalogo([conCambios({ categoria })], crearCategoriasCrudas());
        assert.equal(r.avisos.length, 1, mostrar(r.avisos));
        assert.ok(r.avisos[0].includes(dice), r.avisos[0]);
      });
    }

    for (const [dato, dice] of [
      ['categoría', 'Escríbelo así: categoria'], ['Categoria', 'Escríbelo así: categoria'], ['descripción', 'Escríbelo así: descripcion'],
      ['precioanterior', 'Escríbelo así: precioAnterior'], ['disponble', 'va sin tildes y las mayúsculas también cuentan'], ['ñ', 'va sin tildes'],
    ]) {
      it(`el dato «${dato}» no existe: el aviso dice «${dice}»`, () => {
        const r = N.prepararCatalogo([conCambios({ [dato]: 'oficina' })], crearCategoriasCrudas());
        assert.equal(r.avisos.length, 1, mostrar(r.avisos));
        assert.ok(r.avisos[0].includes(JSON.stringify(dato)) && r.avisos[0].includes(dice), r.avisos[0]);
      });
    }

    for (const id of ['a', '7', 'a1-b2-c3', 'mat-yoga', '100-natural', 'constructor', 'valueof', 'x-1-y']) {
      it(`acepta el id ${mostrar(id)}`, () => {
        const r = N.prepararCatalogo([Object.assign({}, A), conCambios({ id })], crearCategoriasCrudas());
        assert.deepStrictEqual(ids(r.productos), ['producto-a', id]);
        assert.deepStrictEqual(r.avisos, []);
      });
    }

    it('id repetido: conserva el primero, descarta el segundo y agrega un aviso', () => {
      const repetido = Object.assign({}, A, { nombre: 'Otro producto con el mismo id', precio: 99 });
      const r = N.prepararCatalogo([Object.assign({}, A), repetido, Object.assign({}, B)], crearCategoriasCrudas());
      assert.deepStrictEqual(ids(r.productos), ['producto-a', 'producto-b']);
      assert.strictEqual(r.productos[0].nombre, 'Producto A');
      assert.strictEqual(r.productos[0].precio, 1000);
      assert.deepStrictEqual(r.productos.map((p) => p.orden), [0, 2]);
      comprobarAvisos(r.avisos, [{ id: 'producto-a', posicion: 2 }]);
    });

    for (const crudos of [null, undefined, 'productos', 42, true, { 0: A }]) {
      it(`productosCrudos ${mostrar(crudos)} (no es un arreglo) → productos [] y un aviso`, () => {
        const r = N.prepararCatalogo(crudos, crearCategoriasCrudas());
        assert.deepStrictEqual(r.productos, []);
        igual(r.categorias, CATEGORIAS);
        assert.equal(r.avisos.length, 1, mostrar(r.avisos));
        comprobarMensaje(r.avisos[0], 'aviso');
      });
    }

    it('productosCrudos = [] → productos []', () => {
      const r = N.prepararCatalogo([], crearCategoriasCrudas());
      assert.deepStrictEqual(r.productos, []);
      igual(r.categorias, CATEGORIAS);
      assert.deepStrictEqual(r.avisos, []);
    });

    it('una lista llena de basura: no lanza, descarta todo y avisa de cada posición #n', () => {
      const r = sinLanzar('prepararCatalogo', [BASURA, crearCategoriasCrudas()]);
      assert.deepStrictEqual(r.productos, []);
      const escrita = BASURA.filter((crudo) => crudo !== undefined);
      assert.ok(r.avisos.length >= escrita.length, mostrar(r.avisos));
      escrita.forEach((crudo, i) => {
        assert.ok(r.avisos.some((aviso) => mencionaPosicion(aviso, i + 1)), `ningún aviso menciona #${i + 1} (${mostrar(crudo)})`);
      });
    });

    it('las comas de más no son un problema, ni se cuentan al decir cuál producto está mal', () => {
      // eslint-disable-next-line no-sparse-arrays
      const r = N.prepararCatalogo([, Object.assign({}, A), , , conCambios({ id: 'Mal Escrito' }), Object.assign({}, B), undefined], [
        , { id: 'oficina', nombre: 'Artículos de oficina' }, , { id: 'tecnologia', nombre: 'Tecnología' }, { id: 'ropa-accesorios' },
      ]);
      assert.deepStrictEqual(ids(r.categorias), ['oficina', 'tecnologia']);
      assert.deepStrictEqual(ids(r.productos), ['producto-a', 'producto-b']);
      assert.equal(r.avisos.length, 2, mostrar(r.avisos));
      assert.ok(r.avisos[0].startsWith('Categoría n.º 3: '), r.avisos[0]);
      assert.ok(mencionaPosicion(r.avisos[1], 2), r.avisos[1]);
    });
  });

  describe('prepararCatalogo: categorías', () => {
    it('id repetido: se ignora la segunda y se agrega un aviso', () => {
      const r = N.prepararCatalogo([], [
        { id: 'tecnologia', nombre: 'Tecnología' },
        { id: 'oficina', nombre: 'Artículos de oficina' },
        { id: 'tecnologia', nombre: 'Tecnología repetida' },
      ]);
      igual(r.categorias, [
        { id: 'tecnologia', nombre: 'Tecnología' },
        { id: 'oficina', nombre: 'Artículos de oficina' },
      ]);
      assert.equal(r.avisos.length, 1, mostrar(r.avisos));
      comprobarMensaje(r.avisos[0], 'aviso');
    });

    it('los productos de una categoría repetida usan el nombre de la primera', () => {
      const r = N.prepararCatalogo(
        [{ id: 'cable-usb', nombre: 'Cable USB', categoria: 'tecnologia', precio: 3 }],
        [
          { id: 'tecnologia', nombre: 'Tecnología' },
          { id: 'tecnologia', nombre: 'Tecnología repetida' },
        ]
      );
      assert.deepStrictEqual(ids(r.productos), ['cable-usb']);
      assert.strictEqual(r.productos[0].categoriaNombre, 'Tecnología');
    });

    it('omite los elementos que no son objetos o que no tienen id o nombre', () => {
      const r = sinLanzar('prepararCatalogo', [
        [],
        [
          null,
          'tecnologia',
          7,
          { id: 'tecnologia', nombre: 'Tecnología' },
          { id: '', nombre: 'Sin id' },
          { id: 'sin-nombre', nombre: '   ' },
          { nombre: 'Solo nombre' },
          { id: 'solo-id' },
          {},
          { id: 'oficina', nombre: 'Artículos de oficina' },
        ],
      ]);
      igual(r.categorias, [
        { id: 'tecnologia', nombre: 'Tecnología' },
        { id: 'oficina', nombre: 'Artículos de oficina' },
      ]);
      // Un aviso por cada una, con su lugar en la lista
      for (const lugar of [1, 2, 3, 5, 6, 7, 8, 9]) {
        assert.equal(r.avisos.filter((aviso) => aviso.includes(`n.º ${lugar}:`)).length, 1, `n.º ${lugar}: ${mostrar(r.avisos)}`);
      }
      assert.equal(r.avisos.length, 8);
    });

    it('avisa de los datos con otro nombre, como en los productos', () => {
      const r = N.prepararCatalogo([], [{ ID: 'hogar', nombre: 'Hogar' }, { id: 'ropa', nombre: 'Ropa', descripcion: 'De todo' }]);
      assert.deepStrictEqual(ids(r.categorias), ['ropa']);
      assert.equal(r.avisos.length, 3, mostrar(r.avisos));
      assert.match(r.avisos[0], /^Categoría n\.º 1: .*"ID".*Escríbelo así: id$/);
      assert.match(r.avisos[1], /^Categoría n\.º 1: le falta el id o el nombre/);
      assert.match(r.avisos[2], /^Categoría n\.º 2: .*"descripcion"/);
    });

    it('lleva la imagen que puso el dueño; sin ella, el dato no aparece', () => {
      const r = N.prepararCatalogo([], [
        { id: 'hogar', nombre: 'Hogar', imagen: ' imagenes/categorias/hogar.webp ' },
        { id: 'viaje', nombre: 'Viaje', imagen: '' },
        { id: 'ropa', nombre: 'Ropa' },
      ]);
      igual(r.categorias, [
        { id: 'hogar', nombre: 'Hogar', imagen: 'imagenes/categorias/hogar.webp' },
        { id: 'viaje', nombre: 'Viaje' },
        { id: 'ropa', nombre: 'Ropa' },
      ]);
      assert.deepStrictEqual(r.avisos, []);
    });

    for (const [crudo, esperado, dice] of [
      [42, undefined, /imagen debe ir entre comillas, por ejemplo "imagenes\/categorias\//],
      [['uno.webp', 'dos.webp'], 'uno.webp', /lleva una sola foto; solo se usa la primera/],
      ['IMG_7.HEIC', 'IMG_7.HEIC', /su foto es \.heic/],
    ]) {
      it(`imagen de categoría ${mostrar(crudo)}: avisa y dice cuál categoría es`, () => {
        const r = N.prepararCatalogo([], [{ id: 'hogar', nombre: 'Hogar', imagen: crudo }]);
        assert.strictEqual(r.categorias[0].imagen, esperado);
        assert.equal(r.avisos.length, 1, mostrar(r.avisos));
        assert.match(r.avisos[0], /^Categoría "hogar": /);
        assert.match(r.avisos[0], dice);
      });
    }

    it('limpia el nombre de la categoría', () => {
      const r = N.prepararCatalogo(
        [{ id: 'florero', nombre: 'Florero', categoria: 'hogar', precio: 7 }],
        [{ id: 'hogar', nombre: '  Decoración   para\nel hogar ' }]
      );
      igual(r.categorias, [{ id: 'hogar', nombre: 'Decoración para el hogar' }]);
      assert.strictEqual(r.productos[0].categoriaNombre, 'Decoración para el hogar');
      assert.strictEqual(r.productos[0].busqueda, 'florero decoracion para el hogar');
    });

    for (const crudas of [null, undefined, 'categorias', 42, { 0: { id: 'oficina', nombre: 'Oficina' } }]) {
      it(`categoriasCrudas ${mostrar(crudas)} (no es un arreglo) → categorias [] y un aviso`, () => {
        const r = N.prepararCatalogo([], crudas);
        assert.deepStrictEqual(r.categorias, []);
        assert.deepStrictEqual(r.productos, []);
        assert.equal(r.avisos.length, 1, mostrar(r.avisos));
        comprobarMensaje(r.avisos[0], 'aviso');
      });
    }

    it('sin categorías válidas se descartan todos los productos (un aviso por cada uno, más el de categorías)', () => {
      const r = N.prepararCatalogo(crearProductosCrudosLimpios(), null);
      assert.deepStrictEqual(r.categorias, []);
      assert.deepStrictEqual(r.productos, []);
      assert.equal(r.avisos.length, 10, mostrar(r.avisos));
      for (const producto of CATALOGO) {
        assert.ok(r.avisos.some((aviso) => aviso.includes(producto.id)), `ningún aviso menciona ${producto.id}`);
      }
    });

    it('ni productos ni categorías son arreglos → todo vacío y dos avisos', () => {
      for (const argumentos of [[null, null], [undefined, undefined], ['x', 5], []]) {
        const r = sinLanzar('prepararCatalogo', argumentos);
        assert.deepStrictEqual(r.productos, [], mostrar(argumentos));
        assert.deepStrictEqual(r.categorias, [], mostrar(argumentos));
        assert.equal(r.avisos.length, 2, mostrar(r.avisos));
      }
    });

    it('nunca lanza, lleguen los datos que lleguen', () => {
      for (const argumentos of combinaciones([BASURA, BASURA])) {
        const r = sinLanzar('prepararCatalogo', argumentos);
        assert.ok(r !== null && typeof r === 'object', mostrar(argumentos));
        assert.deepStrictEqual(r.productos, [], mostrar(argumentos));
        assert.deepStrictEqual(r.categorias, [], mostrar(argumentos));
        assert.ok(Array.isArray(r.avisos), mostrar(argumentos));
        assert.ok(r.avisos.every((aviso) => typeof aviso === 'string'), mostrar(argumentos));
      }
    });
  });

  describe('filtrarProductos', () => {
    // Órdenes esperados del catálogo de prueba (ver los datos al inicio del archivo).
    const DESTACADOS = [
      'audifonos-bluetooth', 'camiseta-basica', 'agenda-planificadora', // disponibles y destacados
      'cargador-rapido', 'mouse-inalambrico', 'boligrafos-gel', 'base-laptop', // disponibles
      'gorra-ajustable', // agotado y destacado
      'reloj-inteligente', // agotado
    ];
    const PRECIO_ASCENDENTE = [
      'boligrafos-gel', 'gorra-ajustable', 'camiseta-basica', 'agenda-planificadora',
      'cargador-rapido', 'mouse-inalambrico', // empate a $12.99: primero el de menor `orden`
      'base-laptop', 'audifonos-bluetooth', 'reloj-inteligente',
    ];
    const PRECIO_DESCENDENTE = [
      'reloj-inteligente', 'audifonos-bluetooth', 'base-laptop',
      'cargador-rapido', 'mouse-inalambrico', // empate a $12.99: también primero el de menor `orden`
      'agenda-planificadora', 'camiseta-basica', 'gorra-ajustable', 'boligrafos-gel',
    ];
    const POR_NOMBRE = [
      'agenda-planificadora', 'audifonos-bluetooth', 'base-laptop', 'boligrafos-gel', 'camiseta-basica',
      'cargador-rapido', 'gorra-ajustable', 'mouse-inalambrico', 'reloj-inteligente',
    ];
    /** El mismo catálogo en otro orden: el resultado no debe depender del orden de entrada. */
    const REVUELTO = congelar([5, 2, 8, 0, 6, 3, 7, 1, 4].map((indice) => CATALOGO[indice]));
    const AL_REVES = congelar([...CATALOGO].reverse());

    describe('sin filtros', () => {
      for (const [descripcion, filtros] of [
        ['sin el segundo argumento', undefined],
        ['filtros null', null],
        ['filtros {}', {}],
        ["orden 'destacados'", { orden: 'destacados' }],
        ['orden desconocido', { orden: 'por-popularidad' }],
        ['orden null', { orden: null }],
        ["categoria 'todos'", { categoria: 'todos' }],
        ["categoria ''", { categoria: '' }],
        ['categoria null', { categoria: null }],
        ['categoria undefined', { categoria: undefined }],
        ["busqueda ''", { busqueda: '' }],
        ['busqueda con solo espacios', { busqueda: '   ' }],
        ['busqueda null', { busqueda: null }],
        ['todo vacío', { categoria: 'todos', busqueda: '', orden: 'destacados' }],
      ]) {
        it(`${descripcion} → todos los productos, en orden "destacados"`, () => {
          const r = filtros === undefined ? N.filtrarProductos(CATALOGO) : N.filtrarProductos(CATALOGO, filtros);
          assert.deepStrictEqual(ids(r), DESTACADOS);
        });
      }

      it('devuelve un arreglo nuevo aunque no filtre ni cambie el orden', () => {
        const enOrden = DESTACADOS.map((id) => productoDelCatalogo(id));
        const r = N.filtrarProductos(enOrden, {});
        assert.deepStrictEqual(ids(r), DESTACADOS);
        assert.notStrictEqual(r, enOrden);
      });

      it('lista vacía → []', () => {
        const vacia = [];
        const r = N.filtrarProductos(vacia, { busqueda: 'mouse' });
        assert.deepStrictEqual(r, []);
        assert.notStrictEqual(r, vacia);
      });
    });

    describe('categoria', () => {
      const casos = [
        ['tecnologia', ['audifonos-bluetooth', 'cargador-rapido', 'reloj-inteligente']],
        ['ropa-accesorios', ['camiseta-basica', 'gorra-ajustable']],
        ['oficina', ['agenda-planificadora', 'mouse-inalambrico', 'boligrafos-gel', 'base-laptop']],
        ['no-existe', []],
        ['Tecnología', []], // se compara con el id, no con el nombre
        ['TECNOLOGIA', []],
        ['constructor', []],
      ];
      for (const [categoria, esperado] of casos) {
        it(`categoria ${mostrar(categoria)} → ${esperado.length} productos`, () => {
          assert.deepStrictEqual(ids(N.filtrarProductos(CATALOGO, { categoria })), esperado);
        });
      }
    });

    describe('busqueda', () => {
      const casos = [
        // [texto buscado, ids esperados en orden "destacados"]
        ['audifonos', ['audifonos-bluetooth']],
        ['AUDÍFONOS', ['audifonos-bluetooth']], // sin distinguir mayúsculas ni acentos
        ['audi', ['audifonos-bluetooth']], // basta una parte de la palabra
        ['  Bluetooth   audif ', ['audifonos-bluetooth']], // varias palabras, en cualquier orden
        ['inalambric', ['audifonos-bluetooth', 'mouse-inalambrico']],
        ['INALÁMBRICO', ['audifonos-bluetooth', 'mouse-inalambrico']],
        ['mouse bluetooth', []], // deben aparecer TODAS las palabras
        ['oficina', ['agenda-planificadora', 'mouse-inalambrico', 'boligrafos-gel', 'base-laptop']], // nombre de la categoría
        ['ROPA   accesorios', ['camiseta-basica', 'gorra-ajustable']],
        ['nuevo', ['agenda-planificadora', 'reloj-inteligente']], // etiqueta
        ['vendido más', ['audifonos-bluetooth', 'mouse-inalambrico']],
        ['estuche', ['audifonos-bluetooth']], // detalles
        ['carga', ['audifonos-bluetooth', 'cargador-rapido']],
        ['suave algodón', ['camiseta-basica']], // descripción
        ['ajustable', ['base-laptop', 'gorra-ajustable']], // el agotado va al final
        [20, ['audifonos-bluetooth', 'agenda-planificadora', 'cargador-rapido']], // un número se busca como texto
        ['zzz', []],
        ['audifonos zzz', []],
      ];
      for (const [busqueda, esperado] of casos) {
        it(`busqueda ${mostrar(busqueda)} → ${mostrar(esperado)}`, () => {
          assert.deepStrictEqual(ids(N.filtrarProductos(CATALOGO, { busqueda })), esperado);
        });
      }
    });

    describe('busqueda como la escribe la gente', () => {
      const crudo = (id, nombre, cambios) => Object.assign({ id, nombre, categoria: 'varios', precio: 5 }, cambios);
      const { productos, avisos } = N.prepararCatalogo([
        crudo('audifonos', 'Audífonos inalámbricos', { opciones: [{ nombre: 'Color', valores: ['Negro', 'Blanco'] }] }),
        crudo('bateria', 'Batería portátil 10,000 mAh', { descripcion: 'Power bank con salida USB-C.' }),
        crudo('gorra', 'Gorra ajustable', { opciones: [{ nombre: 'Color', valores: ['Negro', 'Rojo'] }] }),
        crudo('guirnalda', 'Guirnalda de luces'),
        crudo('lampara', 'Lámpara de luz cálida'),
        crudo('agenda', 'Agenda mes a mes'),
        crudo('aro', 'Aro de pilates'),
        crudo('ligas', 'Ligas de resistencia', { detalles: ['Sube de nivel a tu ritmo'] }),
        crudo('pesas', 'Par de pesas de 5 lb'),
        crudo('playera', 'Playera básica', { opciones: [{ nombre: 'Talla', valores: 'S, M, XL' }] }),
        crudo('reloj', 'Reloj analógico'),
        crudo('taza', 'Taza de cerámica'),
        crudo('top', 'Top deportivo'),
      ], [{ id: 'varios', nombre: 'Varios' }]);
      const buscar = (busqueda) => ids(N.filtrarProductos(productos, { busqueda }));

      it('el catálogo de estas pruebas está bien escrito', () => {
        assert.deepStrictEqual(avisos, []);
        assert.equal(productos.length, 13);
      });

      const grupos = [
        ['en plural o en singular', [
          ['gorras', ['gorra']], ['audífono', ['audifonos']], ['relojes', ['reloj']], ['pesa', ['pesas']], ['liga', ['ligas']],
          ['luces', ['guirnalda', 'lampara']], ['luz', ['guirnalda', 'lampara']],
        ]],
        ['en plural, con palabras de cuatro letras (tazas, vasos, velas…)', [['tazas', ['taza']], ['tazas de cerámica', ['taza']]]],
        ['en plural, con palabras de tres letras', [['tops', ['top']], ['aros', ['aro']], ['meses', ['agenda']], ['mesas', []]]],
        ['por un color o una talla, en masculino o femenino', [
          ['gorra negra', ['gorra']], ['audifonos negros', ['audifonos']], ['negro', ['audifonos', 'gorra']], ['playera xl', ['playera']],
          ['gorra verde', []],
        ]],
        ['por un color de cuatro letras (rojo, roja, rojas)', [['gorra roja', ['gorra']], ['gorras rojas', ['gorra']], ['gorra rojo', ['gorra']]]],
        ['diciendo «color» o «talla»', [['¿Gorras de color negro?', ['gorra']], ['playera talla M', ['playera']]]],
        ['con artículos, preposiciones y signos', [
          ['las gorras', ['gorra']], ['una lampara de luz', ['lampara']], ['gorra.', ['gorra']], ['¿relojes?', ['reloj']],
          ['taza y cerámica', ['taza']],
        ]],
        ['con un guion suelto entre las palabras', [['gorra - negro', ['gorra']]]],
        ['con o sin coma de miles', [['10000 mah', ['bateria']], ['10,000 mAh', ['bateria']], ['10,000', ['bateria']]]],
        ['junto o separado', [
          ['powerbank', ['bateria']], ['power bank', ['bateria']], ['power-bank', ['bateria']], ['usbc', ['bateria']], ['USB C', ['bateria']], ['usb-c', ['bateria']],
        ]],
        ['con la medida pegada al número', [['pesas 5lb', ['pesas']], ['pesas de 5lb', ['pesas']], ['bateria 10000mah', ['bateria']]]],
        ['a medio escribir', [['aud', ['audifonos']], ['gorra neg', ['gorra']]]],
        ['solo con un artículo: no falla y busca lo escrito', [['de cerámica', ['taza']], ['lámpara de', ['lampara']]]],
        ['si no se vende, no sale nada', [
          ['zapatos', []], ['licuadora', []], ['asdfgh', []], ['gorra zzz', []], ['xyz123', []], ['???', []], ['耳机', []],
        ]],
        ['no une el final de una palabra con el principio de otra («nivel a» no es «vela»)', [['vela', []]]],
      ];
      for (const [descripcion, casos] of grupos) {
        it(`${descripcion}: ${casos.map(([busqueda]) => `«${busqueda}»`).join(', ')}`, () => {
          for (const [busqueda, esperado] of casos) assert.deepStrictEqual(buscar(busqueda), esperado, busqueda);
        });
      }

      it('cualquier forma de una palabra encuentra a las demás', () => {
        const familias = [
          ['negro', 'negra', 'negros', 'negras'], ['rojo', 'roja', 'rojos', 'rojas'], ['gigante', 'giganta', 'gigantes', 'gigantas'],
          ['short', 'shorts', 'shortes'], ['lápiz', 'lápices'], ['luz', 'luces'], ['top', 'tops'], ['mes', 'meses'], ['as', 'ases'],
        ];
        for (const familia of familias) {
          for (const escrita of familia) {
            const lista = N.prepararCatalogo([crudo('uno', 'Un ' + escrita)], [{ id: 'varios', nombre: 'Varios' }]).productos;
            for (const buscada of familia) {
              assert.deepStrictEqual(ids(N.filtrarProductos(lista, { busqueda: buscada })), ['uno'], `«${buscada}» encuentra «${escrita}»`);
            }
          }
        }
      });

      it('la búsqueda junta también respeta la categoría', () => {
        assert.deepStrictEqual(N.filtrarProductos(productos, { categoria: 'otra', busqueda: 'powerbank' }), []);
        assert.deepStrictEqual(ids(N.filtrarProductos(productos, { categoria: 'varios', busqueda: 'powerbank' })), ['bateria']);
      });
    });

    describe('orden', () => {
      for (const [nombre, lista] of [['en su orden', CATALOGO], ['al revés', AL_REVES], ['revuelto', REVUELTO]]) {
        it(`'destacados' (catálogo ${nombre}): disponibles antes que agotados, destacados primero, luego \`orden\``, () => {
          assert.deepStrictEqual(ids(N.filtrarProductos(lista, { orden: 'destacados' })), DESTACADOS);
          assert.deepStrictEqual(ids(N.filtrarProductos(lista)), DESTACADOS);
        });

        it(`'precio-asc' (catálogo ${nombre}): precio ascendente; empate → \`orden\` ascendente`, () => {
          assert.deepStrictEqual(ids(N.filtrarProductos(lista, { orden: 'precio-asc' })), PRECIO_ASCENDENTE);
        });

        it(`'precio-desc' (catálogo ${nombre}): precio descendente; empate → \`orden\` ascendente`, () => {
          assert.deepStrictEqual(ids(N.filtrarProductos(lista, { orden: 'precio-desc' })), PRECIO_DESCENDENTE);
        });

        it(`'nombre' (catálogo ${nombre}): alfabético en español`, () => {
          assert.deepStrictEqual(ids(N.filtrarProductos(lista, { orden: 'nombre' })), POR_NOMBRE);
        });
      }

      it("'destacados': un agotado destacado va después de cualquier disponible", () => {
        const lista = [
          productoMinimo('agotado-destacado', 0, { disponible: false, destacado: true }),
          productoMinimo('agotado', 1, { disponible: false }),
          productoMinimo('disponible-b', 2),
          productoMinimo('destacado-b', 3, { destacado: true }),
          productoMinimo('disponible-a', 4),
          productoMinimo('destacado-a', 5, { destacado: true }),
        ];
        assert.deepStrictEqual(ids(N.filtrarProductos(lista, { orden: 'destacados' })), [
          'destacado-b', 'destacado-a', 'disponible-b', 'disponible-a', 'agotado-destacado', 'agotado',
        ]);
      });

      it('empate de precio entre tres productos → `orden` ascendente, tanto en asc como en desc', () => {
        const lista = [
          productoMinimo('tercero', 5, { precio: 500 }),
          productoMinimo('caro', 4, { precio: 900 }),
          productoMinimo('primero', 1, { precio: 500 }),
          productoMinimo('barato', 2, { precio: 100 }),
          productoMinimo('segundo', 3, { precio: 500 }),
        ];
        assert.deepStrictEqual(ids(N.filtrarProductos(lista, { orden: 'precio-asc' })), [
          'barato', 'primero', 'segundo', 'tercero', 'caro',
        ]);
        assert.deepStrictEqual(ids(N.filtrarProductos(lista, { orden: 'precio-desc' })), [
          'caro', 'primero', 'segundo', 'tercero', 'barato',
        ]);
      });

      it("'nombre' no distingue mayúsculas ni acentos; a igualdad, `orden` ascendente", () => {
        const lista = [
          productoMinimo('zapato', 0, { nombre: 'zapato deportivo' }),
          productoMinimo('abaco', 1, { nombre: 'Ábaco de madera' }),
          productoMinimo('taza-mayusculas', 2, { nombre: 'TAZA' }),
          productoMinimo('oso', 3, { nombre: 'Oso de peluche' }),
          productoMinimo('taza-minusculas', 4, { nombre: 'taza' }),
          productoMinimo('nube', 5, { nombre: 'Nube decorativa' }),
          productoMinimo('taza-tilde', 6, { nombre: 'Tazá' }),
        ];
        const esperado = ['abaco', 'nube', 'oso', 'taza-mayusculas', 'taza-minusculas', 'taza-tilde', 'zapato'];
        assert.deepStrictEqual(ids(N.filtrarProductos(lista, { orden: 'nombre' })), esperado);
        assert.deepStrictEqual(ids(N.filtrarProductos([...lista].reverse(), { orden: 'nombre' })), esperado);
      });

      it("'nombre' usa localeCompare(…, 'es', { sensitivity: 'base' }) (la ñ va después de la n)", () => {
        const lista = [
          productoMinimo('oso', 0, { nombre: 'Oso de peluche' }),
          productoMinimo('nandu', 1, { nombre: 'Ñandú de peluche' }),
          productoMinimo('nube', 2, { nombre: 'Nube decorativa' }),
          productoMinimo('nino', 3, { nombre: 'Niño jugando' }),
          productoMinimo('ninera', 4, { nombre: 'niñera' }),
        ];
        const segunContrato = [...lista].sort(
          (a, b) => a.nombre.localeCompare(b.nombre, 'es', { sensitivity: 'base' }) || a.orden - b.orden
        );
        assert.deepStrictEqual(ids(N.filtrarProductos(lista, { orden: 'nombre' })), ids(segunContrato));
      });
    });

    describe('filtros combinados', () => {
      const casos = [
        [{ categoria: 'tecnologia', busqueda: 'inalambric' }, ['audifonos-bluetooth']],
        [{ categoria: 'oficina', busqueda: 'inalambric' }, ['mouse-inalambrico']],
        [{ categoria: 'ropa-accesorios', busqueda: 'mouse' }, []],
        [{ categoria: 'tecnologia', orden: 'precio-asc' }, ['cargador-rapido', 'audifonos-bluetooth', 'reloj-inteligente']],
        [{ categoria: 'tecnologia', orden: 'precio-desc' }, ['reloj-inteligente', 'audifonos-bluetooth', 'cargador-rapido']],
        [{ categoria: 'ropa-accesorios', orden: 'nombre' }, ['camiseta-basica', 'gorra-ajustable']],
        [
          { categoria: 'oficina', busqueda: 'articulos', orden: 'precio-desc' },
          ['base-laptop', 'mouse-inalambrico', 'agenda-planificadora', 'boligrafos-gel'],
        ],
        [{ busqueda: 'ajustable', orden: 'precio-asc' }, ['gorra-ajustable', 'base-laptop']],
        [{ categoria: 'todos', busqueda: 'nuevo', orden: 'nombre' }, ['agenda-planificadora', 'reloj-inteligente']],
      ];
      for (const [filtros, esperado] of casos) {
        it(`${mostrar(filtros)} → ${mostrar(esperado)}`, () => {
          assert.deepStrictEqual(ids(N.filtrarProductos(CATALOGO, filtros)), esperado);
          assert.deepStrictEqual(ids(N.filtrarProductos(REVUELTO, filtros)), esperado);
        });
      }
    });

    describe('inmutabilidad y datos basura', () => {
      for (const orden of ['destacados', 'precio-asc', 'precio-desc', 'nombre']) {
        it(`no modifica la lista ni los filtros (orden '${orden}', lista revuelta y congelada)`, () => {
          const r = comprobarQueNoMuta('filtrarProductos', () => [clonar(REVUELTO), { categoria: 'todos', busqueda: 'a', orden }]);
          assert.ok(Array.isArray(r));
        });
      }

      it('productos que no es un arreglo → []', () => {
        for (const valor of NO_ARREGLOS) {
          assert.deepStrictEqual(sinLanzar('filtrarProductos', [valor, {}]), [], mostrar(valor));
          assert.deepStrictEqual(sinLanzar('filtrarProductos', [valor]), [], mostrar(valor));
        }
      });

      it('filtros con cualquier forma: no lanza y no filtra nada', () => {
        for (const filtros of BASURA) {
          assert.deepStrictEqual(ids(sinLanzar('filtrarProductos', [CATALOGO, filtros])), DESTACADOS, mostrar(filtros));
        }
      });

      it('categoria con cualquier valor: solo coincide con el id exacto', () => {
        for (const categoria of BASURA) {
          const sinFiltro = categoria === undefined || categoria === null || categoria === '';
          const r = sinLanzar('filtrarProductos', [CATALOGO, { categoria }]);
          assert.deepStrictEqual(ids(r), sinFiltro ? DESTACADOS : [], mostrar(categoria));
        }
      });

      it('busqueda con cualquier valor: no lanza; sin texto salen todos y con texto, en el mismo orden', () => {
        for (const busqueda of BASURA) {
          const r = ids(sinLanzar('filtrarProductos', [CATALOGO, { busqueda }]));
          if (normalizarSegunContrato(busqueda) === '') assert.deepStrictEqual(r, DESTACADOS, mostrar(busqueda));
          else assert.deepStrictEqual(r, DESTACADOS.filter((id) => r.includes(id)), mostrar(busqueda));
        }
        assert.deepStrictEqual(ids(N.filtrarProductos(CATALOGO, { busqueda: true })), []);
        assert.deepStrictEqual(ids(N.filtrarProductos(CATALOGO, { busqueda: 12 })), ['boligrafos-gel']);
      });

      it('orden con cualquier valor desconocido → "destacados"', () => {
        for (const orden of BASURA) {
          assert.deepStrictEqual(ids(sinLanzar('filtrarProductos', [REVUELTO, { orden }])), DESTACADOS, mostrar(orden));
        }
      });
    });
  });
});

// ===========================================================================
// 4. Carrito
// ===========================================================================

describe('4. Carrito', () => {
  describe('claveLinea', () => {
    it("claveLinea('camiseta-basica', { Talla: 'M', Color: 'Negro' }) → 'camiseta-basica|Color=Negro|Talla=M'", () => {
      assert.strictEqual(N.claveLinea('camiseta-basica', { Talla: 'M', Color: 'Negro' }), 'camiseta-basica|Color=Negro|Talla=M');
    });

    it("claveLinea('mouse-inalambrico', {}) → 'mouse-inalambrico'", () => {
      assert.strictEqual(N.claveLinea('mouse-inalambrico', {}), 'mouse-inalambrico');
    });

    it("claveLinea('x', null) → 'x'", () => {
      assert.strictEqual(N.claveLinea('x', null), 'x');
    });

    it('sin opciones (undefined) → solo el id', () => {
      assert.strictEqual(N.claveLinea('x', undefined), 'x');
      assert.strictEqual(N.claveLinea('x'), 'x');
    });

    it('no depende del orden en que se escribieron las opciones', () => {
      assert.strictEqual(N.claveLinea('camiseta-basica', { Color: 'Negro', Talla: 'M' }), CLAVE_CAMISETA);
      assert.strictEqual(N.claveLinea('camiseta-basica', { Talla: 'M', Color: 'Negro' }), CLAVE_CAMISETA);
    });

    it('una sola opción', () => {
      assert.strictEqual(N.claveLinea('audifonos-bluetooth', { Color: 'Blanco' }), CLAVE_AUDIFONOS);
    });

    it('distingue valores distintos de la misma opción', () => {
      assert.notStrictEqual(
        N.claveLinea('camiseta-basica', { Talla: 'M', Color: 'Negro' }),
        N.claveLinea('camiseta-basica', { Talla: 'L', Color: 'Negro' })
      );
    });

    it('ordena las claves con sort() por defecto: mayúsculas antes que minúsculas y acentos al final', () => {
      assert.strictEqual(N.claveLinea('p', { b: '1', B: '2', a: '3' }), 'p|B=2|a=3|b=1');
      assert.strictEqual(N.claveLinea('p', { 'Área': 'x', Zona: 'y', ancho: 'z' }), 'p|Zona=y|ancho=z|Área=x');
    });

    it('acepta valores que no son cadenas', () => {
      assert.strictEqual(N.claveLinea('zapato', { Talla: 38 }), 'zapato|Talla=38');
    });

    it('no modifica las opciones (ni congeladas)', () => {
      const r = comprobarQueNoMuta('claveLinea', () => ['camiseta-basica', { Talla: 'M', Color: 'Negro' }]);
      assert.strictEqual(r, CLAVE_CAMISETA);
    });

    it('nunca lanza y siempre devuelve una cadena', () => {
      for (const argumentos of combinaciones([BASURA, BASURA])) {
        assert.equal(typeof sinLanzar('claveLinea', argumentos), 'string', mostrar(argumentos));
      }
      for (const opciones of [undefined, null, {}, '', 0, false]) {
        assert.strictEqual(sinLanzar('claveLinea', ['mouse-inalambrico', opciones]), 'mouse-inalambrico', mostrar(opciones));
      }
    });
  });

  describe('validarOpciones', () => {
    it('todas las opciones elegidas y válidas', () => {
      igual(N.validarOpciones(CAMISETA, { Talla: 'M', Color: 'Negro' }), {
        valido: true,
        faltantes: [],
        opciones: { Talla: 'M', Color: 'Negro' },
      });
    });

    it('el resultado sigue el orden de los grupos del producto, no el de la entrada', () => {
      const r = N.validarOpciones(CAMISETA, { Color: 'Blanco', Talla: 'L' });
      igual(r, { valido: true, faltantes: [], opciones: { Talla: 'L', Color: 'Blanco' } });
      assert.deepStrictEqual(Object.keys(r.opciones), ['Talla', 'Color']);
    });

    it('descarta las claves que no son grupos del producto', () => {
      igual(N.validarOpciones(CAMISETA, { Talla: 'M', Color: 'Negro', Sabor: 'Fresa', cantidad: 3 }), {
        valido: true,
        faltantes: [],
        opciones: { Talla: 'M', Color: 'Negro' },
      });
    });

    it('falta un grupo → va a faltantes', () => {
      igual(N.validarOpciones(CAMISETA, { Talla: 'M' }), {
        valido: false,
        faltantes: ['Color'],
        opciones: { Talla: 'M' },
      });
    });

    it('un valor que no está en la lista del grupo → va a faltantes', () => {
      igual(N.validarOpciones(CAMISETA, { Talla: 'XXL', Color: 'Negro' }), {
        valido: false,
        faltantes: ['Talla'],
        opciones: { Color: 'Negro' },
      });
    });

    it('el valor debe coincidir exactamente (mayúsculas incluidas)', () => {
      igual(N.validarOpciones(CAMISETA, { Talla: 'm', Color: 'negro' }), {
        valido: false,
        faltantes: ['Talla', 'Color'],
        opciones: {},
      });
    });

    it('faltantes sigue el orden de los grupos del producto', () => {
      igual(N.validarOpciones(CAMISETA, {}), { valido: false, faltantes: ['Talla', 'Color'], opciones: {} });
    });

    it('opciones null o undefined se tratan como {}', () => {
      const esperado = { valido: false, faltantes: ['Talla', 'Color'], opciones: {} };
      igual(N.validarOpciones(CAMISETA, null), esperado);
      igual(N.validarOpciones(CAMISETA, undefined), esperado);
      igual(N.validarOpciones(CAMISETA), esperado);
    });

    it('un solo grupo', () => {
      igual(N.validarOpciones(AUDIFONOS, { Color: 'Blanco' }), { valido: true, faltantes: [], opciones: { Color: 'Blanco' } });
      igual(N.validarOpciones(AUDIFONOS, { Color: 'Verde' }), { valido: false, faltantes: ['Color'], opciones: {} });
    });

    it('producto sin opciones → { valido: true, faltantes: [], opciones: {} }', () => {
      const esperado = { valido: true, faltantes: [], opciones: {} };
      igual(N.validarOpciones(MOUSE, {}), esperado);
      igual(N.validarOpciones(MOUSE, null), esperado);
      igual(N.validarOpciones(MOUSE, undefined), esperado);
      igual(N.validarOpciones(MOUSE, { Color: 'Rojo' }), esperado);
      igual(N.validarOpciones({ id: 'sin-campo-opciones' }, { Color: 'Rojo' }), esperado);
    });

    it('un grupo llamado como una propiedad heredada de Object no se da por elegido', () => {
      const producto = productoMinimo('raro', 0, { opciones: [{ nombre: 'constructor', valores: ['a', 'b'] }] });
      igual(N.validarOpciones(producto, {}), { valido: false, faltantes: ['constructor'], opciones: {} });
      igual(N.validarOpciones(producto, { constructor: 'b' }), { valido: true, faltantes: [], opciones: { constructor: 'b' } });
    });

    it('no modifica el producto ni las opciones (ni congelados)', () => {
      comprobarQueNoMuta('validarOpciones', () => [clonar(CAMISETA), { Color: 'Negro', Talla: 'M', Sobra: 'x' }]);
      comprobarQueNoMuta('validarOpciones', () => [clonar(CAMISETA), { Talla: 'XXL' }]);
    });

    it('nunca lanza: opciones con cualquier forma', () => {
      for (const opciones of BASURA) {
        igual(
          sinLanzar('validarOpciones', [CAMISETA, opciones]),
          { valido: false, faltantes: ['Talla', 'Color'], opciones: {} },
          mostrar(opciones)
        );
        igual(sinLanzar('validarOpciones', [MOUSE, opciones]), { valido: true, faltantes: [], opciones: {} }, mostrar(opciones));
      }
    });
  });

  describe('agregarAlCarrito', () => {
    it('producto sin opciones a un carrito vacío: cantidad 1 por defecto', () => {
      const carrito = [];
      const r = N.agregarAlCarrito(carrito, MOUSE);
      igual(r, {
        carrito: [{ id: 'mouse-inalambrico', opciones: {}, cantidad: 1 }],
        ok: true,
        motivo: '',
        clave: 'mouse-inalambrico',
      });
      assert.notStrictEqual(r.carrito, carrito, 'debe devolver un arreglo nuevo');
      assert.deepStrictEqual(carrito, []);
    });

    it('producto con opciones: guarda las opciones normalizadas y devuelve la clave', () => {
      const r = N.agregarAlCarrito([], CAMISETA, { Color: 'Negro', Talla: 'M', Sobra: 'x' }, 2);
      igual(r, {
        carrito: [{ id: 'camiseta-basica', opciones: { Talla: 'M', Color: 'Negro' }, cantidad: 2 }],
        ok: true,
        motivo: '',
        clave: CLAVE_CAMISETA,
      });
    });

    it('la línea nueva va al final y las demás no cambian', () => {
      const carrito = crearCarrito();
      const r = N.agregarAlCarrito(carrito, CAMISETA, { Talla: 'L', Color: 'Negro' }, 1);
      igual(r, {
        carrito: [...crearCarrito(), { id: 'camiseta-basica', opciones: { Talla: 'L', Color: 'Negro' }, cantidad: 1 }],
        ok: true,
        motivo: '',
        clave: 'camiseta-basica|Color=Negro|Talla=L',
      });
      assert.notStrictEqual(r.carrito, carrito);
      igual(carrito, crearCarrito());
    });

    it('si la línea ya existe suma la cantidad en su misma posición, con un objeto nuevo', () => {
      const carrito = crearCarrito();
      const lineaOriginal = carrito[1];
      const r = N.agregarAlCarrito(carrito, MOUSE, {}, 4);
      igual(r, {
        carrito: [
          { id: 'camiseta-basica', opciones: { Talla: 'M', Color: 'Negro' }, cantidad: 2 },
          { id: 'mouse-inalambrico', opciones: {}, cantidad: 5 },
          { id: 'audifonos-bluetooth', opciones: { Color: 'Blanco' }, cantidad: 3 },
        ],
        ok: true,
        motivo: '',
        clave: 'mouse-inalambrico',
      });
      assert.notStrictEqual(r.carrito, carrito, 'debe devolver un arreglo nuevo');
      assert.notStrictEqual(r.carrito[1], lineaOriginal, 'la línea cambiada debe ser un objeto nuevo');
      igual(carrito, crearCarrito(), 'no debe modificar el carrito recibido');
      assert.strictEqual(lineaOriginal.cantidad, 1);
    });

    it('reconoce la línea existente aunque sus opciones estén en otro orden', () => {
      const r = N.agregarAlCarrito(crearCarrito(), CAMISETA, { Color: 'Negro', Talla: 'M' }, 3);
      assert.strictEqual(r.ok, true);
      assert.strictEqual(r.clave, CLAVE_CAMISETA);
      assert.equal(r.carrito.length, 3);
      igual(r.carrito[0], { id: 'camiseta-basica', opciones: { Talla: 'M', Color: 'Negro' }, cantidad: 5 });
    });

    it('opciones distintas del mismo producto son líneas distintas', () => {
      let carrito = [];
      carrito = N.agregarAlCarrito(carrito, AUDIFONOS, { Color: 'Negro' }).carrito;
      carrito = N.agregarAlCarrito(carrito, AUDIFONOS, { Color: 'Blanco' }, 2).carrito;
      carrito = N.agregarAlCarrito(carrito, AUDIFONOS, { Color: 'Negro' }, 3).carrito;
      igual(carrito, [
        { id: 'audifonos-bluetooth', opciones: { Color: 'Negro' }, cantidad: 4 },
        { id: 'audifonos-bluetooth', opciones: { Color: 'Blanco' }, cantidad: 2 },
      ]);
    });

    describe('cantidad', () => {
      const casos = [
        // [cantidad recibida, cantidad que se agrega]
        [undefined, 1], [null, 1], [0, 1], [-3, 1], [0.5, 1], [NaN, 1], ['abc', 1], ['3abc', 1], [Infinity, 1], [-Infinity, 1],
        [1, 1], [7, 7], [2.9, 2], ['3', 3], ['2.7', 2], [20, 20],
      ];
      for (const [cantidad, esperada] of casos) {
        it(`cantidad ${mostrar(cantidad)} → agrega ${esperada}`, () => {
          const r = N.agregarAlCarrito([], MOUSE, {}, cantidad);
          igual(r, {
            carrito: [{ id: 'mouse-inalambrico', opciones: {}, cantidad: esperada }],
            ok: true,
            motivo: '',
            clave: 'mouse-inalambrico',
          });
        });
      }
    });

    describe('máximo por producto', () => {
      const conMouse = (cantidad) => [
        { id: 'camiseta-basica', opciones: { Talla: 'M', Color: 'Negro' }, cantidad: 2 },
        { id: 'mouse-inalambrico', opciones: {}, cantidad },
      ];

      it('llegar justo al máximo (15 + 5 = 20) → ok y sin motivo', () => {
        const r = N.agregarAlCarrito(conMouse(15), MOUSE, {}, 5);
        igual(r, { carrito: conMouse(20), ok: true, motivo: '', clave: 'mouse-inalambrico' });
      });

      it("pasarse del máximo (19 + 5) → se queda en 20, ok y motivo 'maximo'", () => {
        const carrito = conMouse(19);
        const r = N.agregarAlCarrito(carrito, MOUSE, {}, 5);
        igual(r, { carrito: conMouse(20), ok: true, motivo: 'maximo', clave: 'mouse-inalambrico' });
        assert.notStrictEqual(r.carrito, carrito);
        igual(carrito, conMouse(19));
      });

      it("ya estaba en el máximo (20 + 1) → ok false, motivo 'maximo', la clave y el MISMO carrito", () => {
        const carrito = conMouse(20);
        const r = N.agregarAlCarrito(carrito, MOUSE, {}, 1);
        igual(r, { carrito: conMouse(20), ok: false, motivo: 'maximo', clave: 'mouse-inalambrico' });
        assert.strictEqual(r.carrito, carrito, 'debe devolver la misma referencia');
      });

      it("pedir más del máximo de una vez (25) → agrega 20, ok y motivo 'maximo'", () => {
        const r = N.agregarAlCarrito([], MOUSE, {}, 25);
        igual(r, {
          carrito: [{ id: 'mouse-inalambrico', opciones: {}, cantidad: 20 }],
          ok: true,
          motivo: 'maximo',
          clave: 'mouse-inalambrico',
        });
      });

      it('el máximo por defecto es MAXIMO_POR_PRODUCTO (también con maximo = undefined)', () => {
        assert.strictEqual(N.agregarAlCarrito([], MOUSE, {}, 999).carrito[0].cantidad, 20);
        assert.strictEqual(N.agregarAlCarrito([], MOUSE, {}, 999, undefined).carrito[0].cantidad, 20);
        assert.strictEqual(N.agregarAlCarrito([], MOUSE, {}, 20).motivo, '');
        assert.strictEqual(N.agregarAlCarrito([], MOUSE, {}, 21).motivo, 'maximo');
      });

      it('respeta un máximo distinto', () => {
        igual(N.agregarAlCarrito([], MOUSE, {}, 10, 5), {
          carrito: [{ id: 'mouse-inalambrico', opciones: {}, cantidad: 5 }],
          ok: true,
          motivo: 'maximo',
          clave: 'mouse-inalambrico',
        });
        igual(N.agregarAlCarrito(conMouse(3), MOUSE, {}, 2, 5), {
          carrito: conMouse(5),
          ok: true,
          motivo: '',
          clave: 'mouse-inalambrico',
        });
        igual(N.agregarAlCarrito([], MOUSE, {}, 30, 50), {
          carrito: [{ id: 'mouse-inalambrico', opciones: {}, cantidad: 30 }],
          ok: true,
          motivo: '',
          clave: 'mouse-inalambrico',
        });
        const lleno = conMouse(5);
        const r = N.agregarAlCarrito(lleno, MOUSE, {}, 1, 5);
        igual(r, { carrito: conMouse(5), ok: false, motivo: 'maximo', clave: 'mouse-inalambrico' });
        assert.strictEqual(r.carrito, lleno);
      });

      it('el máximo se aplica por línea, no por producto', () => {
        let carrito = N.agregarAlCarrito([], AUDIFONOS, { Color: 'Negro' }, 20).carrito;
        const r = N.agregarAlCarrito(carrito, AUDIFONOS, { Color: 'Blanco' }, 20);
        assert.strictEqual(r.ok, true);
        assert.strictEqual(r.motivo, '');
        carrito = r.carrito;
        assert.deepStrictEqual(carrito.map((linea) => linea.cantidad), [20, 20]);
      });
    });

    describe('no se puede agregar', () => {
      it("producto null → ok false, motivo 'no-disponible', clave '' y el MISMO carrito", () => {
        for (const producto of [null, undefined]) {
          const carrito = crearCarrito();
          const r = N.agregarAlCarrito(carrito, producto, {}, 1);
          igual(r, { carrito: crearCarrito(), ok: false, motivo: 'no-disponible', clave: '' }, mostrar(producto));
          assert.strictEqual(r.carrito, carrito, 'debe devolver la misma referencia');
        }
      });

      it("producto agotado → ok false, motivo 'no-disponible', clave '' y el MISMO carrito", () => {
        const carrito = crearCarrito();
        const r = N.agregarAlCarrito(carrito, RELOJ, {}, 1);
        igual(r, { carrito: crearCarrito(), ok: false, motivo: 'no-disponible', clave: '' });
        assert.strictEqual(r.carrito, carrito, 'debe devolver la misma referencia');
      });

      it("faltan opciones → ok false, motivo 'opciones', clave '' y el MISMO carrito", () => {
        for (const opciones of [undefined, null, {}, { Talla: 'M' }, { Talla: 'XXL', Color: 'Negro' }, { Color: 'Negro' }]) {
          const carrito = crearCarrito();
          const r = N.agregarAlCarrito(carrito, CAMISETA, opciones, 1);
          igual(r, { carrito: crearCarrito(), ok: false, motivo: 'opciones', clave: '' }, mostrar(opciones));
          assert.strictEqual(r.carrito, carrito, 'debe devolver la misma referencia');
        }
      });

      it("agotado y sin opciones elegidas → gana 'no-disponible'", () => {
        const carrito = [];
        const r = N.agregarAlCarrito(carrito, GORRA, {}, 1);
        igual(r, { carrito: [], ok: false, motivo: 'no-disponible', clave: '' });
        assert.strictEqual(r.carrito, carrito);
      });
    });

    describe('carrito que no es un arreglo', () => {
      for (const carrito of [undefined, null, 'basura', 42, {}, true]) {
        it(`carrito ${mostrar(carrito)} se trata como []`, () => {
          igual(N.agregarAlCarrito(carrito, MOUSE, {}, 2), {
            carrito: [{ id: 'mouse-inalambrico', opciones: {}, cantidad: 2 }],
            ok: true,
            motivo: '',
            clave: 'mouse-inalambrico',
          });
          igual(N.agregarAlCarrito(carrito, null), { carrito: [], ok: false, motivo: 'no-disponible', clave: '' });
          igual(N.agregarAlCarrito(carrito, RELOJ), { carrito: [], ok: false, motivo: 'no-disponible', clave: '' });
          igual(N.agregarAlCarrito(carrito, CAMISETA, {}), { carrito: [], ok: false, motivo: 'opciones', clave: '' });
        });
      }
    });

    it('un id igual a una propiedad heredada de Object se agrega como cualquier otro', () => {
      const producto = productoMinimo('constructor', 0);
      const r = N.agregarAlCarrito([], producto, {}, 2);
      igual(r, { carrito: [{ id: 'constructor', opciones: {}, cantidad: 2 }], ok: true, motivo: '', clave: 'constructor' });
      igual(N.agregarAlCarrito(r.carrito, producto, {}, 1).carrito, [{ id: 'constructor', opciones: {}, cantidad: 3 }]);
    });

    it('no modifica sus argumentos (ni congelados) en ningún caso', () => {
      comprobarQueNoMuta('agregarAlCarrito', () => [crearCarrito(), clonar(MOUSE), {}, 2]); // línea existente
      comprobarQueNoMuta('agregarAlCarrito', () => [crearCarrito(), clonar(CAMISETA), { Color: 'Blanco', Talla: 'S', Sobra: 1 }, 1]); // línea nueva
      comprobarQueNoMuta('agregarAlCarrito', () => [crearCarrito(), clonar(CAMISETA), { Talla: 'S' }, 1]); // faltan opciones
      comprobarQueNoMuta('agregarAlCarrito', () => [crearCarrito(), clonar(RELOJ), {}, 1]); // agotado
      comprobarQueNoMuta('agregarAlCarrito', () => [crearCarrito(), clonar(MOUSE), {}, 5, 1]); // ya en el máximo
    });

    it('con el carrito congelado sigue devolviendo la misma referencia cuando no agrega', () => {
      const carrito = congelar(crearCarrito());
      assert.strictEqual(sinLanzar('agregarAlCarrito', [carrito, null]).carrito, carrito);
      assert.strictEqual(sinLanzar('agregarAlCarrito', [carrito, RELOJ]).carrito, carrito);
      assert.strictEqual(sinLanzar('agregarAlCarrito', [carrito, CAMISETA, {}]).carrito, carrito);
      assert.strictEqual(sinLanzar('agregarAlCarrito', [carrito, MOUSE, {}, 1, 1]).carrito, carrito);
      const agregado = sinLanzar('agregarAlCarrito', [carrito, MOUSE, {}, 1]);
      assert.notStrictEqual(agregado.carrito, carrito);
      assert.strictEqual(agregado.carrito[1].cantidad, 2);
    });

    it('nunca lanza: carrito, opciones y cantidad pueden ser cualquier cosa', () => {
      const carritos = [...NO_ARREGLOS, []];
      for (const [carrito, opciones, cantidad] of combinaciones([carritos, BASURA, BASURA])) {
        const contexto = mostrar([carrito, opciones, cantidad]);
        // Producto sin opciones: siempre se agrega, con la cantidad saneada.
        const esperada = Math.min(cantidadSegunContrato(cantidad), 20);
        igual(
          sinLanzar('agregarAlCarrito', [carrito, MOUSE, opciones, cantidad]),
          {
            carrito: [{ id: 'mouse-inalambrico', opciones: {}, cantidad: esperada }],
            ok: true,
            motivo: cantidadSegunContrato(cantidad) > 20 ? 'maximo' : '',
            clave: 'mouse-inalambrico',
          },
          contexto
        );
        // Producto con opciones: ninguna "basura" trae Talla y Color válidos.
        igual(
          sinLanzar('agregarAlCarrito', [carrito, CAMISETA, opciones, cantidad]),
          { carrito: [], ok: false, motivo: 'opciones', clave: '' },
          contexto
        );
        // Sin producto o agotado.
        for (const producto of [null, undefined, RELOJ]) {
          igual(
            sinLanzar('agregarAlCarrito', [carrito, producto, opciones, cantidad]),
            { carrito: [], ok: false, motivo: 'no-disponible', clave: '' },
            contexto
          );
        }
      }
    });
  });

  describe('cambiarCantidad', () => {
    const conMouse = (cantidad) => [
      { id: 'camiseta-basica', opciones: { Talla: 'M', Color: 'Negro' }, cantidad: 2 },
      { id: 'mouse-inalambrico', opciones: {}, cantidad },
      { id: 'audifonos-bluetooth', opciones: { Color: 'Blanco' }, cantidad: 3 },
    ];
    const sinMouse = () => [
      { id: 'camiseta-basica', opciones: { Talla: 'M', Color: 'Negro' }, cantidad: 2 },
      { id: 'audifonos-bluetooth', opciones: { Color: 'Blanco' }, cantidad: 3 },
    ];

    it('cambia la cantidad de la línea en su misma posición, con un objeto nuevo', () => {
      const carrito = crearCarrito();
      const lineaOriginal = carrito[1];
      const r = N.cambiarCantidad(carrito, CLAVE_MOUSE, 4);
      igual(r, conMouse(4));
      assert.notStrictEqual(r, carrito, 'debe devolver un arreglo nuevo');
      assert.notStrictEqual(r[1], lineaOriginal, 'la línea cambiada debe ser un objeto nuevo');
      igual(carrito, crearCarrito(), 'no debe modificar el carrito recibido');
    });

    it('encuentra la línea por su clave (id + opciones ordenadas)', () => {
      const r = N.cambiarCantidad(crearCarrito(), CLAVE_CAMISETA, 7);
      igual(r, [
        { id: 'camiseta-basica', opciones: { Talla: 'M', Color: 'Negro' }, cantidad: 7 },
        { id: 'mouse-inalambrico', opciones: {}, cantidad: 1 },
        { id: 'audifonos-bluetooth', opciones: { Color: 'Blanco' }, cantidad: 3 },
      ]);
    });

    const casos = [
      // [cantidad, resultado esperado: número = nueva cantidad, 'quita' o 'igual']
      [5, 5], [1, 1], ['4', 4], [2.7, 2], ['2.7', 2], [20, 20], // valores normales
      [21, 20], [999, 20], // por encima del máximo
      [0, 'quita'], [-1, 'quita'], [0.5, 'quita'], [-0.5, 'quita'], [null, 'quita'], // n <= 0 (Number(null) es 0)
      [NaN, 'igual'], ['abc', 'igual'], ['3abc', 'igual'], [undefined, 'igual'], [Infinity, 'igual'], [-Infinity, 'igual'], // n no finito
    ];
    for (const [cantidad, esperado] of casos) {
      const descripcion =
        esperado === 'quita' ? 'quita la línea' : esperado === 'igual' ? 'copia sin cambios' : `la línea queda con ${esperado}`;
      it(`cantidad ${mostrar(cantidad)} → ${descripcion}`, () => {
        const carrito = crearCarrito();
        const r = N.cambiarCantidad(carrito, CLAVE_MOUSE, cantidad);
        if (esperado === 'quita') igual(r, sinMouse());
        else if (esperado === 'igual') igual(r, crearCarrito());
        else igual(r, conMouse(esperado));
        assert.notStrictEqual(r, carrito, 'siempre debe devolver un arreglo nuevo');
        igual(carrito, crearCarrito(), 'no debe modificar el carrito recibido');
      });
    }

    it('respeta un máximo distinto', () => {
      igual(N.cambiarCantidad(crearCarrito(), CLAVE_MOUSE, 9, 5), conMouse(5));
      igual(N.cambiarCantidad(crearCarrito(), CLAVE_MOUSE, 5, 5), conMouse(5));
      igual(N.cambiarCantidad(crearCarrito(), CLAVE_MOUSE, 3, 5), conMouse(3));
      igual(N.cambiarCantidad(crearCarrito(), CLAVE_MOUSE, 30, 50), conMouse(30));
      igual(N.cambiarCantidad(crearCarrito(), CLAVE_MOUSE, 30, undefined), conMouse(20));
    });

    it('clave inexistente → copia sin cambios (arreglo nuevo)', () => {
      for (const clave of ['no-existe', 'camiseta-basica', 'camiseta-basica|Talla=M|Color=Negro', '', undefined, null]) {
        const carrito = crearCarrito();
        const r = N.cambiarCantidad(carrito, clave, 5);
        igual(r, crearCarrito(), mostrar(clave));
        assert.notStrictEqual(r, carrito, mostrar(clave));
      }
    });

    it('carrito vacío → [] (arreglo nuevo)', () => {
      const carrito = [];
      const r = N.cambiarCantidad(carrito, CLAVE_MOUSE, 3);
      assert.deepStrictEqual(r, []);
      assert.notStrictEqual(r, carrito);
    });

    it('no modifica el carrito (ni congelado)', () => {
      comprobarQueNoMuta('cambiarCantidad', () => [crearCarrito(), CLAVE_MOUSE, 4]);
      comprobarQueNoMuta('cambiarCantidad', () => [crearCarrito(), CLAVE_MOUSE, 0]);
      comprobarQueNoMuta('cambiarCantidad', () => [crearCarrito(), CLAVE_MOUSE, 99]);
      comprobarQueNoMuta('cambiarCantidad', () => [crearCarrito(), 'no-existe', 4]);
      comprobarQueNoMuta('cambiarCantidad', () => [crearCarrito(), CLAVE_MOUSE, 'abc']);
    });

    it('nunca lanza: carrito que no es un arreglo → []', () => {
      for (const [carrito, clave, cantidad] of combinaciones([NO_ARREGLOS, BASURA, BASURA])) {
        assert.deepStrictEqual(sinLanzar('cambiarCantidad', [carrito, clave, cantidad]), [], mostrar([carrito, clave, cantidad]));
      }
    });

    it('nunca lanza: clave y cantidad con cualquier valor', () => {
      for (const [clave, cantidad] of combinaciones([BASURA, BASURA])) {
        igual(sinLanzar('cambiarCantidad', [crearCarrito(), clave, cantidad]), crearCarrito(), mostrar([clave, cantidad]));
      }
      for (const cantidad of BASURA) {
        const n = Math.floor(Number(cantidad));
        let esperado;
        if (!Number.isFinite(n)) esperado = crearCarrito();
        else if (n <= 0) esperado = sinMouse();
        else esperado = conMouse(Math.min(n, 20));
        igual(sinLanzar('cambiarCantidad', [crearCarrito(), CLAVE_MOUSE, cantidad]), esperado, mostrar(cantidad));
      }
    });
  });

  describe('quitarDelCarrito', () => {
    it('quita la línea de esa clave y devuelve un arreglo nuevo', () => {
      const carrito = crearCarrito();
      const r = N.quitarDelCarrito(carrito, CLAVE_CAMISETA);
      igual(r, [
        { id: 'mouse-inalambrico', opciones: {}, cantidad: 1 },
        { id: 'audifonos-bluetooth', opciones: { Color: 'Blanco' }, cantidad: 3 },
      ]);
      assert.notStrictEqual(r, carrito);
      igual(carrito, crearCarrito(), 'no debe modificar el carrito recibido');
    });

    it('quita solo esa línea (no las demás del mismo producto)', () => {
      const carrito = [
        { id: 'audifonos-bluetooth', opciones: { Color: 'Negro' }, cantidad: 1 },
        { id: 'audifonos-bluetooth', opciones: { Color: 'Blanco' }, cantidad: 2 },
      ];
      igual(N.quitarDelCarrito(carrito, CLAVE_AUDIFONOS), [
        { id: 'audifonos-bluetooth', opciones: { Color: 'Negro' }, cantidad: 1 },
      ]);
    });

    it('puede vaciar el carrito', () => {
      igual(N.quitarDelCarrito([{ id: 'mouse-inalambrico', opciones: {}, cantidad: 9 }], CLAVE_MOUSE), []);
    });

    it('clave inexistente → copia sin cambios (arreglo nuevo)', () => {
      for (const clave of ['no-existe', 'camiseta-basica', '', undefined, null]) {
        const carrito = crearCarrito();
        const r = N.quitarDelCarrito(carrito, clave);
        igual(r, crearCarrito(), mostrar(clave));
        assert.notStrictEqual(r, carrito, mostrar(clave));
      }
    });

    it('carrito vacío → [] (arreglo nuevo)', () => {
      const carrito = [];
      const r = N.quitarDelCarrito(carrito, CLAVE_MOUSE);
      assert.deepStrictEqual(r, []);
      assert.notStrictEqual(r, carrito);
    });

    it('no modifica el carrito (ni congelado)', () => {
      comprobarQueNoMuta('quitarDelCarrito', () => [crearCarrito(), CLAVE_MOUSE]);
      comprobarQueNoMuta('quitarDelCarrito', () => [crearCarrito(), 'no-existe']);
    });

    it('nunca lanza: carrito que no es un arreglo → []; clave con cualquier valor → copia', () => {
      for (const [carrito, clave] of combinaciones([NO_ARREGLOS, BASURA])) {
        assert.deepStrictEqual(sinLanzar('quitarDelCarrito', [carrito, clave]), [], mostrar([carrito, clave]));
      }
      for (const clave of BASURA) {
        igual(sinLanzar('quitarDelCarrito', [crearCarrito(), clave]), crearCarrito(), mostrar(clave));
      }
    });
  });

  describe('contarUnidades', () => {
    it('suma las cantidades', () => {
      assert.strictEqual(N.contarUnidades(crearCarrito()), 6);
      assert.strictEqual(N.contarUnidades([{ id: 'mouse-inalambrico', opciones: {}, cantidad: 20 }]), 20);
    });

    it('carrito vacío → 0', () => {
      assert.strictEqual(N.contarUnidades([]), 0);
    });

    it('lo que no es un arreglo → 0 (nunca lanza)', () => {
      for (const valor of NO_ARREGLOS) {
        assert.strictEqual(sinLanzar('contarUnidades', [valor]), 0, mostrar(valor));
      }
      assert.strictEqual(sinLanzar('contarUnidades', []), 0);
    });

    it('no modifica el carrito (ni congelado)', () => {
      assert.strictEqual(comprobarQueNoMuta('contarUnidades', () => [crearCarrito()]), 6);
    });
  });

  describe('reconciliarCarrito', () => {
    it('un carrito válido se conserva, con líneas nuevas', () => {
      const guardado = crearCarrito();
      const r = N.reconciliarCarrito(guardado, CATALOGO);
      igual(r, crearCarrito());
      assert.notStrictEqual(r, guardado, 'debe devolver un arreglo nuevo');
      r.forEach((linea, indice) => assert.notStrictEqual(linea, guardado[indice], 'cada línea debe ser un objeto nuevo'));
      igual(guardado, crearCarrito(), 'no debe modificar lo guardado');
    });

    it('funciona con lo que sale de JSON.parse (como en localStorage)', () => {
      const guardado = JSON.parse(JSON.stringify(crearCarrito()));
      igual(N.reconciliarCarrito(guardado, CATALOGO), crearCarrito());
    });

    const descartes = [
      ['null', null],
      ['una cadena', 'mouse-inalambrico'],
      ['un número', 42],
      ['un booleano', true],
      ['un arreglo', ['mouse-inalambrico', 1]],
      ['un objeto vacío', {}],
      ['sin id', { opciones: {}, cantidad: 1 }],
      ['un producto que ya no existe', { id: 'no-existe', opciones: {}, cantidad: 1 }],
      ['un id que es una propiedad heredada de Object', { id: 'constructor', opciones: {}, cantidad: 1 }],
      ['el id "__proto__"', { id: '__proto__', opciones: {}, cantidad: 1 }],
      ['un id que no es una cadena', { id: 5, opciones: {}, cantidad: 1 }],
      ['un producto agotado', { id: 'reloj-inteligente', opciones: {}, cantidad: 1 }],
      ['un producto agotado con opciones válidas', { id: 'gorra-ajustable', opciones: { Color: 'Negro' }, cantidad: 1 }],
      ['una opción que ya no existe', { id: 'camiseta-basica', opciones: { Talla: 'XXL', Color: 'Negro' }, cantidad: 1 }],
      ['falta una opción', { id: 'camiseta-basica', opciones: { Talla: 'M' }, cantidad: 1 }],
      ['faltan todas las opciones', { id: 'camiseta-basica', opciones: {}, cantidad: 1 }],
      ['opciones null en un producto que las exige', { id: 'camiseta-basica', opciones: null, cantidad: 1 }],
      ['cantidad 0', { id: 'mouse-inalambrico', opciones: {}, cantidad: 0 }],
      ['cantidad negativa', { id: 'mouse-inalambrico', opciones: {}, cantidad: -2 }],
      ['cantidad 0.9', { id: 'mouse-inalambrico', opciones: {}, cantidad: 0.9 }],
      ['cantidad con letras', { id: 'mouse-inalambrico', opciones: {}, cantidad: 'abc' }],
      ['cantidad "3abc"', { id: 'mouse-inalambrico', opciones: {}, cantidad: '3abc' }],
      ['sin cantidad', { id: 'mouse-inalambrico', opciones: {} }],
      ['cantidad null', { id: 'mouse-inalambrico', opciones: {}, cantidad: null }],
      ['cantidad NaN', { id: 'mouse-inalambrico', opciones: {}, cantidad: NaN }],
      ['cantidad Infinity', { id: 'mouse-inalambrico', opciones: {}, cantidad: Infinity }],
    ];
    for (const [descripcion, linea] of descartes) {
      it(`descarta la línea: ${descripcion}`, () => {
        const antes = { id: 'audifonos-bluetooth', opciones: { Color: 'Negro' }, cantidad: 1 };
        const despues = { id: 'base-laptop', opciones: {}, cantidad: 2 };
        igual(sinLanzar('reconciliarCarrito', [[antes, linea, despues], CATALOGO]), [antes, despues]);
        igual(sinLanzar('reconciliarCarrito', [[linea], CATALOGO]), []);
      });
    }

    const normalizaciones = [
      [
        'quita las claves de opciones que sobran y las ordena como el producto',
        { id: 'camiseta-basica', opciones: { Color: 'Negro', Talla: 'M', Sobra: 'x' }, cantidad: 2 },
        { id: 'camiseta-basica', opciones: { Talla: 'M', Color: 'Negro' }, cantidad: 2 },
      ],
      [
        'quita las propiedades que sobran en la línea',
        { id: 'mouse-inalambrico', opciones: {}, cantidad: 2, precio: 1, nombre: 'Mouse a un centavo' },
        { id: 'mouse-inalambrico', opciones: {}, cantidad: 2 },
      ],
      [
        'opciones null en un producto sin opciones → {}',
        { id: 'mouse-inalambrico', opciones: null, cantidad: 2 },
        { id: 'mouse-inalambrico', opciones: {}, cantidad: 2 },
      ],
      [
        'sin opciones en un producto sin opciones → {}',
        { id: 'mouse-inalambrico', cantidad: 2 },
        { id: 'mouse-inalambrico', opciones: {}, cantidad: 2 },
      ],
      [
        'opciones de más en un producto sin opciones → {}',
        { id: 'mouse-inalambrico', opciones: { Color: 'Rojo' }, cantidad: 2 },
        { id: 'mouse-inalambrico', opciones: {}, cantidad: 2 },
      ],
      [
        'cantidad en texto → número',
        { id: 'mouse-inalambrico', opciones: {}, cantidad: '3' },
        { id: 'mouse-inalambrico', opciones: {}, cantidad: 3 },
      ],
      [
        'cantidad con decimales → hacia abajo',
        { id: 'mouse-inalambrico', opciones: {}, cantidad: 2.9 },
        { id: 'mouse-inalambrico', opciones: {}, cantidad: 2 },
      ],
      [
        'cantidad mayor que el máximo → 20',
        { id: 'mouse-inalambrico', opciones: {}, cantidad: 50 },
        { id: 'mouse-inalambrico', opciones: {}, cantidad: 20 },
      ],
      [
        'cantidad igual al máximo → 20',
        { id: 'mouse-inalambrico', opciones: {}, cantidad: 20 },
        { id: 'mouse-inalambrico', opciones: {}, cantidad: 20 },
      ],
    ];
    for (const [descripcion, linea, esperada] of normalizaciones) {
      it(`normaliza la línea: ${descripcion}`, () => {
        igual(sinLanzar('reconciliarCarrito', [[linea], CATALOGO]), [esperada]);
      });
    }

    it('fusiona las líneas con la misma clave en la posición de la primera', () => {
      const guardado = [
        { id: 'camiseta-basica', opciones: { Talla: 'M', Color: 'Negro' }, cantidad: 2 },
        { id: 'mouse-inalambrico', opciones: {}, cantidad: 1 },
        { id: 'camiseta-basica', opciones: { Color: 'Negro', Talla: 'M' }, cantidad: 3 }, // misma clave, otro orden
        { id: 'camiseta-basica', opciones: { Talla: 'L', Color: 'Negro' }, cantidad: 1 }, // otra clave
        { id: 'mouse-inalambrico', opciones: null, cantidad: '4' },
      ];
      igual(N.reconciliarCarrito(guardado, CATALOGO), [
        { id: 'camiseta-basica', opciones: { Talla: 'M', Color: 'Negro' }, cantidad: 5 },
        { id: 'mouse-inalambrico', opciones: {}, cantidad: 5 },
        { id: 'camiseta-basica', opciones: { Talla: 'L', Color: 'Negro' }, cantidad: 1 },
      ]);
    });

    it('la suma de una fusión también se limita al máximo', () => {
      const guardado = [
        { id: 'mouse-inalambrico', opciones: {}, cantidad: 15 },
        { id: 'base-laptop', opciones: {}, cantidad: 1 },
        { id: 'mouse-inalambrico', opciones: {}, cantidad: 10 },
        { id: 'mouse-inalambrico', opciones: {}, cantidad: 10 },
      ];
      igual(N.reconciliarCarrito(guardado, CATALOGO), [
        { id: 'mouse-inalambrico', opciones: {}, cantidad: 20 },
        { id: 'base-laptop', opciones: {}, cantidad: 1 },
      ]);
    });

    it('respeta un máximo distinto', () => {
      const guardado = [
        { id: 'mouse-inalambrico', opciones: {}, cantidad: 50 },
        { id: 'base-laptop', opciones: {}, cantidad: 3 },
        { id: 'base-laptop', opciones: {}, cantidad: 3 },
        { id: 'audifonos-bluetooth', opciones: { Color: 'Negro' }, cantidad: 2 },
      ];
      igual(N.reconciliarCarrito(guardado, CATALOGO, 5), [
        { id: 'mouse-inalambrico', opciones: {}, cantidad: 5 },
        { id: 'base-laptop', opciones: {}, cantidad: 5 },
        { id: 'audifonos-bluetooth', opciones: { Color: 'Negro' }, cantidad: 2 },
      ]);
      igual(N.reconciliarCarrito(guardado, CATALOGO, 100), [
        { id: 'mouse-inalambrico', opciones: {}, cantidad: 50 },
        { id: 'base-laptop', opciones: {}, cantidad: 6 },
        { id: 'audifonos-bluetooth', opciones: { Color: 'Negro' }, cantidad: 2 },
      ]);
      igual(N.reconciliarCarrito(guardado, CATALOGO, undefined), [
        { id: 'mouse-inalambrico', opciones: {}, cantidad: 20 },
        { id: 'base-laptop', opciones: {}, cantidad: 6 },
        { id: 'audifonos-bluetooth', opciones: { Color: 'Negro' }, cantidad: 2 },
      ]);
    });

    it('un carrito guardado con de todo: queda solo lo válido, fusionado y en orden', () => {
      const guardado = [
        { id: 'camiseta-basica', opciones: { Color: 'Negro', Talla: 'M', Sobra: 'x' }, cantidad: 2, precio: 1 },
        null,
        'basura',
        42,
        { id: 'no-existe', opciones: {}, cantidad: 1 },
        { id: 'reloj-inteligente', opciones: {}, cantidad: 1 },
        { id: 'camiseta-basica', opciones: { Talla: 'XXL', Color: 'Negro' }, cantidad: 1 },
        { id: 'camiseta-basica', opciones: { Talla: 'M' }, cantidad: 1 },
        { id: 'mouse-inalambrico', opciones: null, cantidad: '3' },
        { id: 'audifonos-bluetooth', opciones: { Color: 'Blanco' }, cantidad: 0 },
        { id: 'audifonos-bluetooth', opciones: { Color: 'Blanco' }, cantidad: 'abc' },
        { id: 'audifonos-bluetooth', opciones: { Color: 'Negro' }, cantidad: 2.9 },
        { id: 'camiseta-basica', opciones: { Talla: 'M', Color: 'Negro' }, cantidad: 4 },
        { id: 'mouse-inalambrico', opciones: {}, cantidad: 50 },
        [],
        { opciones: {}, cantidad: 1 },
      ];
      igual(sinLanzar('reconciliarCarrito', [guardado, CATALOGO]), [
        { id: 'camiseta-basica', opciones: { Talla: 'M', Color: 'Negro' }, cantidad: 6 },
        { id: 'mouse-inalambrico', opciones: {}, cantidad: 20 },
        { id: 'audifonos-bluetooth', opciones: { Color: 'Negro' }, cantidad: 2 },
      ]);
      igual(sinLanzar('reconciliarCarrito', [guardado, CATALOGO, 5]), [
        { id: 'camiseta-basica', opciones: { Talla: 'M', Color: 'Negro' }, cantidad: 5 },
        { id: 'mouse-inalambrico', opciones: {}, cantidad: 5 },
        { id: 'audifonos-bluetooth', opciones: { Color: 'Negro' }, cantidad: 2 },
      ]);
    });

    it('lo que no es un arreglo → []', () => {
      for (const valor of NO_ARREGLOS) {
        assert.deepStrictEqual(sinLanzar('reconciliarCarrito', [valor, CATALOGO]), [], mostrar(valor));
      }
      assert.deepStrictEqual(sinLanzar('reconciliarCarrito', ['[{"id":"mouse-inalambrico","opciones":{},"cantidad":1}]', CATALOGO]), []);
    });

    it('un arreglo lleno de basura → [] y la línea buena se conserva (nunca lanza)', () => {
      assert.deepStrictEqual(sinLanzar('reconciliarCarrito', [BASURA, CATALOGO]), []);
      const buena = { id: 'mouse-inalambrico', opciones: {}, cantidad: 2 };
      igual(sinLanzar('reconciliarCarrito', [[...BASURA, buena, ...BASURA], CATALOGO]), [buena]);
    });

    it('sin catálogo no queda ninguna línea', () => {
      assert.deepStrictEqual(sinLanzar('reconciliarCarrito', [crearCarrito(), []]), []);
      for (const productos of NO_ARREGLOS) {
        assert.deepStrictEqual(sinLanzar('reconciliarCarrito', [crearCarrito(), productos]), [], mostrar(productos));
      }
    });

    it('carrito vacío → [] (arreglo nuevo)', () => {
      const guardado = [];
      const r = N.reconciliarCarrito(guardado, CATALOGO);
      assert.deepStrictEqual(r, []);
      assert.notStrictEqual(r, guardado);
    });

    it('no modifica lo guardado ni el catálogo (ni congelados)', () => {
      comprobarQueNoMuta('reconciliarCarrito', () => [
        [
          { id: 'camiseta-basica', opciones: { Color: 'Negro', Talla: 'M', Sobra: 'x' }, cantidad: '2', precio: 1 },
          { id: 'mouse-inalambrico', opciones: null, cantidad: 50 },
          { id: 'camiseta-basica', opciones: { Talla: 'M', Color: 'Negro' }, cantidad: 4 },
          { id: 'no-existe', opciones: {}, cantidad: 1 },
          null,
        ],
        clonar(CATALOGO),
      ]);
    });
  });

  describe('productosPerdidos', () => {
    const linea = (id, opciones, cantidad = 1) => ({ id, opciones, cantidad });
    const casos = [
      ['todo se puede pedir', crearCarrito(), []],
      ['carrito vacío', [], []],
      ['agotado', [linea('reloj-inteligente', {})], ['Reloj inteligente deportivo']],
      ['retirado del catálogo: ya no se sabe su nombre', [linea('ya-no-existe', {})], ['']],
      ['la talla que eligió ya no existe', [linea('camiseta-basica', { Talla: 'XXL', Color: 'Negro' })], ['Camiseta básica de algodón']],
      ['ahora hay que elegir color y antes no', [linea('audifonos-bluetooth', {})], ['Audífonos inalámbricos Bluetooth']],
      ['ya no tiene opciones: se puede pedir', [linea('mouse-inalambrico', { Color: 'Rojo' })], []],
      ['pide más del máximo: se puede pedir', [linea('mouse-inalambrico', {}, 50)], []],
      [
        'varios: en el orden del carrito y sin los que siguen a la venta',
        [linea('reloj-inteligente', {}), linea('mouse-inalambrico', {}), linea('ya-no-existe', {}), linea('gorra-ajustable', { Color: 'Negro' })],
        ['Reloj inteligente deportivo', '', 'Gorra ajustable'],
      ],
      [
        'las líneas dañadas no cuentan: nunca fueron un producto',
        [null, 'reloj-inteligente', {}, linea(5, {}), linea('reloj-inteligente', {}, 0), linea('reloj-inteligente', {}, 'x'), linea('ya-no-existe', {}, -1)],
        [],
      ],
    ];
    for (const [descripcion, guardado, esperado] of casos) {
      it(`${descripcion} → ${mostrar(esperado)}`, () => {
        assert.deepStrictEqual(N.productosPerdidos(guardado, CATALOGO), esperado);
      });
    }

    it('lo que no se pierde es justo lo que deja reconciliarCarrito', () => {
      const guardado = [...crearCarrito(), linea('reloj-inteligente', {}), linea('ya-no-existe', {})];
      assert.equal(N.reconciliarCarrito(guardado, CATALOGO).length + N.productosPerdidos(guardado, CATALOGO).length, guardado.length);
    });

    it('carrito que no es una lista → []; catálogo que no es una lista → todo perdido y sin nombre', () => {
      for (const valor of NO_ARREGLOS) {
        assert.deepStrictEqual(sinLanzar('productosPerdidos', [valor, CATALOGO]), [], mostrar(valor));
        assert.deepStrictEqual(sinLanzar('productosPerdidos', [crearCarrito(), valor]), ['', '', ''], mostrar(valor));
      }
    });

    it('nunca lanza, y no modifica el carrito ni el catálogo (ni congelados)', () => {
      for (const argumentos of combinaciones([[...BASURA, BASURA], [...BASURA, BASURA]])) {
        const r = sinLanzar('productosPerdidos', argumentos);
        assert.ok(Array.isArray(r) && r.every((nombre) => typeof nombre === 'string'), mostrar(argumentos));
      }
      comprobarQueNoMuta('productosPerdidos', () => [[linea('reloj-inteligente', {}), null, ...crearCarrito()], clonar(CATALOGO)]);
    });
  });

  describe('resumenCarrito', () => {
    const RESUMEN = {
      lineas: [
        {
          clave: CLAVE_CAMISETA,
          id: 'camiseta-basica',
          nombre: 'Camiseta básica de algodón',
          imagen: 'imagenes/productos/camiseta-basica.svg',
          opciones: { Talla: 'M', Color: 'Negro' },
          opcionesTexto: 'Talla: M · Color: Negro',
          cantidad: 2,
          precioUnitario: 999,
          subtotal: 1998,
        },
        {
          clave: CLAVE_MOUSE,
          id: 'mouse-inalambrico',
          nombre: 'Mouse inalámbrico ergonómico',
          imagen: '',
          opciones: {},
          opcionesTexto: '',
          cantidad: 1,
          precioUnitario: 1299,
          subtotal: 1299,
        },
        {
          clave: CLAVE_AUDIFONOS,
          id: 'audifonos-bluetooth',
          nombre: 'Audífonos inalámbricos Bluetooth',
          imagen: 'imagenes/productos/audifonos-bluetooth.svg',
          opciones: { Color: 'Blanco' },
          opcionesTexto: 'Color: Blanco',
          cantidad: 3,
          precioUnitario: 2499,
          subtotal: 7497,
        },
      ],
      unidades: 6,
      subtotal: 10794,
      envio: 0,
      total: 10794,
    };

    it('devuelve líneas, unidades, subtotal, envío 0 y total con la forma exacta del contrato', () => {
      igual(N.resumenCarrito(crearCarrito(), CATALOGO), RESUMEN);
    });

    it('todos los importes son centavos enteros y el envío es gratis', () => {
      const r = N.resumenCarrito(crearCarrito(), CATALOGO);
      assert.strictEqual(r.envio, 0);
      assert.strictEqual(r.total, r.subtotal);
      for (const linea of r.lineas) {
        assert.ok(Number.isInteger(linea.precioUnitario), linea.id);
        assert.ok(Number.isInteger(linea.subtotal), linea.id);
        assert.strictEqual(linea.subtotal, linea.precioUnitario * linea.cantidad, linea.id);
      }
      assert.ok(Number.isInteger(r.subtotal));
    });

    it("opcionesTexto usa ' · ' (U+00B7) y sigue el orden de los grupos del producto", () => {
      const carrito = [{ id: 'camiseta-basica', opciones: { Color: 'Negro', Talla: 'M' }, cantidad: 1 }];
      const [linea] = N.resumenCarrito(carrito, CATALOGO).lineas;
      assert.strictEqual(linea.opcionesTexto, `Talla: M ${PUNTO_MEDIO} Color: Negro`);
      assert.strictEqual(linea.opcionesTexto, 'Talla: M · Color: Negro');
      assert.strictEqual(linea.clave, CLAVE_CAMISETA);
    });

    it('lee el nombre, la imagen y el precio del catálogo actual, no del carrito', () => {
      const carrito = [{ id: 'mouse-inalambrico', opciones: {}, cantidad: 2, nombre: 'Otro nombre', precio: 1, precioUnitario: 1 }];
      const otroCatalogo = [Object.assign({}, MOUSE, { nombre: 'Mouse renovado', precio: 1550, imagen: 'imagenes/productos/mouse.jpg' })];
      const r = N.resumenCarrito(carrito, otroCatalogo);
      igual(r, {
        lineas: [
          {
            clave: 'mouse-inalambrico',
            id: 'mouse-inalambrico',
            nombre: 'Mouse renovado',
            imagen: 'imagenes/productos/mouse.jpg',
            opciones: {},
            opcionesTexto: '',
            cantidad: 2,
            precioUnitario: 1550,
            subtotal: 3100,
          },
        ],
        unidades: 2,
        subtotal: 3100,
        envio: 0,
        total: 3100,
      });
    });

    it('omite las líneas cuyo id no existe en el catálogo y no las cuenta', () => {
      const carrito = [
        { id: 'no-existe', opciones: {}, cantidad: 5 },
        { id: 'mouse-inalambrico', opciones: {}, cantidad: 1 },
        { id: 'constructor', opciones: {}, cantidad: 3 },
        { id: 'toString', opciones: {}, cantidad: 3 },
        { id: '__proto__', opciones: {}, cantidad: 3 },
        { id: 'base-laptop', opciones: {}, cantidad: 2 },
      ];
      const r = sinLanzar('resumenCarrito', [carrito, CATALOGO]);
      assert.deepStrictEqual(ids(r.lineas), ['mouse-inalambrico', 'base-laptop']);
      assert.strictEqual(r.unidades, 3);
      assert.strictEqual(r.subtotal, 1299 + 2 * 1999);
      assert.strictEqual(r.total, 5297);
      assert.strictEqual(r.envio, 0);
    });

    it('incluye una línea si su id existe en el catálogo, aunque el producto esté agotado', () => {
      const r = N.resumenCarrito([{ id: 'reloj-inteligente', opciones: {}, cantidad: 1 }], CATALOGO);
      assert.deepStrictEqual(ids(r.lineas), ['reloj-inteligente']);
      assert.strictEqual(r.total, 3499);
    });

    it('encuentra un producto cuyo id es una propiedad heredada de Object', () => {
      const catalogo = [productoMinimo('constructor', 0, { nombre: 'Juego de construcción', precio: 750 })];
      const r = N.resumenCarrito([{ id: 'constructor', opciones: {}, cantidad: 2 }], catalogo);
      assert.deepStrictEqual(r.lineas.map((linea) => linea.nombre), ['Juego de construcción']);
      assert.strictEqual(r.total, 1500);
    });

    it('conserva el orden del carrito', () => {
      const carrito = crearCarrito().reverse();
      assert.deepStrictEqual(ids(N.resumenCarrito(carrito, CATALOGO).lineas), [
        'audifonos-bluetooth', 'mouse-inalambrico', 'camiseta-basica',
      ]);
    });

    it('carrito vacío → { lineas: [], unidades: 0, subtotal: 0, envio: 0, total: 0 }', () => {
      igual(N.resumenCarrito([], CATALOGO), RESUMEN_VACIO);
    });

    it('carrito que no es un arreglo → resumen vacío (nunca lanza)', () => {
      for (const valor of NO_ARREGLOS) {
        igual(sinLanzar('resumenCarrito', [valor, CATALOGO]), RESUMEN_VACIO, mostrar(valor));
      }
      igual(sinLanzar('resumenCarrito', []), RESUMEN_VACIO);
    });

    it('sin catálogo → resumen vacío (nunca lanza)', () => {
      igual(sinLanzar('resumenCarrito', [crearCarrito(), []]), RESUMEN_VACIO);
      for (const productos of NO_ARREGLOS) {
        igual(sinLanzar('resumenCarrito', [crearCarrito(), productos]), RESUMEN_VACIO, mostrar(productos));
      }
    });

    it('no modifica el carrito ni el catálogo (ni congelados)', () => {
      igual(comprobarQueNoMuta('resumenCarrito', () => [crearCarrito(), clonar(CATALOGO)]), RESUMEN);
    });
  });
});

// ===========================================================================
// 5. Validación de los datos del cliente
// ===========================================================================

/** Forma del resultado de validarDatosCliente: claves de error exactas, mensajes y las 9 claves de datos. */
function comprobarValidacion(r, clavesConError, contexto) {
  assert.ok(r !== null && typeof r === 'object', contexto);
  assert.deepStrictEqual(Object.keys(r).sort(), ['datos', 'errores', 'valido'], contexto);
  assert.ok(r.errores !== null && typeof r.errores === 'object' && !Array.isArray(r.errores), contexto);
  assert.deepStrictEqual(Object.keys(r.errores).sort(), [...clavesConError].sort(), contexto);
  for (const [campo, mensaje] of Object.entries(r.errores)) comprobarMensaje(mensaje, `error de ${campo}`);
  assert.strictEqual(r.valido, clavesConError.length === 0, contexto);
  assert.deepStrictEqual(Object.keys(r.datos).sort(), [...CAMPOS_CLIENTE].sort(), contexto);
  for (const campo of CAMPOS_CLIENTE) assert.equal(typeof r.datos[campo], 'string', `datos.${campo} debe ser una cadena`);
}

describe('5. Validación de los datos del cliente', () => {
  describe('normalizarTelefono', () => {
    const validos = [
      // [valor, digitos, formato, internacional]
      ['7123-4567', '71234567', '7123-4567', '+503 7123-4567'], // ejemplo del contrato
      ['71234567', '71234567', '7123-4567', '+503 7123-4567'], // ejemplo del contrato
      ['+503 7123 4567', '71234567', '7123-4567', '+503 7123-4567'], // ejemplo del contrato
      ['(503) 2222-3333', '22223333', '2222-3333', '+503 2222-3333'], // ejemplo del contrato
      [' 6012 3456 ', '60123456', '6012-3456', '+503 6012-3456'], // ejemplo del contrato
      ['50371234567', '71234567', '7123-4567', '+503 7123-4567'],
      ['503-6999-0000', '69990000', '6999-0000', '+503 6999-0000'],
      ['7.1.2.3.4.5.6.7', '71234567', '7123-4567', '+503 7123-4567'],
      ['Tel: 2222 3333', '22223333', '2222-3333', '+503 2222-3333'],
      [71234567, '71234567', '7123-4567', '+503 7123-4567'], // un número
      [50322223333, '22223333', '2222-3333', '+503 2222-3333'],
      ['20000000', '20000000', '2000-0000', '+503 2000-0000'],
      ['69999999', '69999999', '6999-9999', '+503 6999-9999'],
      ['79999999', '79999999', '7999-9999', '+503 7999-9999'],
    ];
    for (const [valor, digitos, formato, internacional] of validos) {
      it(`normalizarTelefono(${mostrar(valor)}) → válido, ${internacional}`, () => {
        igual(N.normalizarTelefono(valor), { valido: true, digitos, formato, internacional });
      });
    }

    const invalidos = [
      // [valor, digitos]
      ['1234-5678', '12345678'], // ejemplo del contrato: empieza con 1
      ['7123456', '7123456'], // ejemplo del contrato: 7 dígitos
      ['712345678', '712345678'], // ejemplo del contrato: 9 dígitos
      ['', ''], // ejemplo del contrato
      [null, ''], // ejemplo del contrato
      ['abc', ''], // ejemplo del contrato
      [undefined, ''],
      ['0123-4567', '01234567'],
      ['3123-4567', '31234567'],
      ['4123-4567', '41234567'],
      ['5123-4567', '51234567'],
      ['8123-4567', '81234567'],
      ['9123-4567', '91234567'],
      ['50312345', '50312345'], // 8 dígitos que empiezan con 5: el 503 no se quita
      ['+503 1234 5678', '12345678'], // se quita el 503, pero el número empieza con 1
      ['12345678901', '12345678901'], // 11 dígitos que no empiezan con 503
      ['503 7123 456', '5037123456'], // 10 dígitos
      ['0050371234567', '0050371234567'], // 13 dígitos
      ['503503712345', '503503712345'], // 12 dígitos
      [7123456, '7123456'],
      [{}, ''],
    ];
    for (const [valor, digitos] of invalidos) {
      it(`normalizarTelefono(${mostrar(valor)}) → no válido (dígitos ${mostrar(digitos)})`, () => {
        igual(N.normalizarTelefono(valor), { valido: false, digitos, formato: '', internacional: '' });
      });
    }

    it('nunca lanza y siempre devuelve la misma forma', () => {
      for (const valor of BASURA) {
        const r = sinLanzar('normalizarTelefono', [valor]);
        assert.deepStrictEqual(Object.keys(r).sort(), ['digitos', 'formato', 'internacional', 'valido'], mostrar(valor));
        assert.strictEqual(r.valido, false, mostrar(valor));
        assert.match(r.digitos, /^\d*$/, mostrar(valor));
        assert.strictEqual(r.formato, '', mostrar(valor));
        assert.strictEqual(r.internacional, '', mostrar(valor));
      }
    });
  });

  describe('esCorreo', () => {
    const casos = [
      // [valor, esperado]
      ['ana@correo.com', true], // ejemplo del contrato
      [' Ana.Perez+1@mi-correo.com.sv ', true], // ejemplo del contrato
      ['ana@correo', false], // ejemplo del contrato
      ['ana correo@x.com', false], // ejemplo del contrato
      ['@x.com', false], // ejemplo del contrato
      ['', false], // ejemplo del contrato
      [null, false], // ejemplo del contrato
      ['a@b.co', true],
      ['PEDIDOS@KBAL.COM', true],
      ['juan_perez-99@sub.dominio.com.sv', true],
      ['\tana@correo.com\n', true], // se recorta antes de comprobar
      [`${'a'.repeat(248)}@b.com`, true], // 254 caracteres
      [`  ${'a'.repeat(248)}@b.com  `, true], // 254 después de recortar
      [`${'a'.repeat(249)}@b.com`, false], // 255 caracteres
      ['a@b.c', false], // la terminación necesita 2 caracteres o más
      ['ana@', false],
      ['ana', false],
      ['ana@@correo.com', false],
      ['ana@correo@otro.com', false],
      ['ana@co rreo.com', false],
      ['ana@correo.com sv', false],
      ['ana@correo.', false],
      ["o'brien@correo.com", true],
      ['ana@123.com', true],
      ['ana@gmail.com.', false], // signos de más al final, muy común al escribir en el celular
      ['ana@gmail.com,', false],
      ['ana@gmail,com', false],
      ['ana@gmail..com', false],
      ['ana@.com', false],
      ['.ana@gmail.com', false],
      ['ana.@gmail.com', false],
      ['ana..perez@gmail.com', false],
      ['peña@gmail.com', false], // tildes y ñ
      ['ana@gmáil.com', false],
      ['ana@gmail.c0m', false],
      ['Ana <ana@gmail.com>', false],
      ['ana@gmail.com;luis@gmail.com', false],
      ['mailto:ana@gmail.com', false],
      ['https://formsubmit.co/ana@gmail.com', false],
      ['   ', false],
      [undefined, false],
      [42, false],
      [true, false],
      [{}, false],
      [['ana@correo.com'], false], // un arreglo no es una cadena
      [{ toString: () => 'ana@correo.com' }, false],
    ];
    for (const [valor, esperado] of casos) {
      it(`esCorreo(${mostrar(valor)}) → ${esperado}`, () => {
        assert.strictEqual(N.esCorreo(valor), esperado);
      });
    }

    it('nunca lanza y siempre devuelve un booleano', () => {
      for (const valor of BASURA) {
        assert.strictEqual(sinLanzar('esCorreo', [valor]), false, mostrar(valor));
      }
    });
  });

  describe('validarDatosCliente', () => {
    const validar = (cambios) => N.validarDatosCliente(Object.assign(crearDatosCliente(), cambios), DEPARTAMENTOS);

    it('datos correctos → válido, sin errores y con los datos normalizados', () => {
      const r = N.validarDatosCliente(crearDatosCliente(), DEPARTAMENTOS);
      comprobarValidacion(r, [], 'datos correctos');
      igual(r, { valido: true, errores: {}, datos: CLIENTE });
    });

    it('devuelve un objeto de datos nuevo y no modifica la entrada (ni congelada)', () => {
      const entrada = crearDatosCliente();
      const r = N.validarDatosCliente(entrada, DEPARTAMENTOS);
      assert.notStrictEqual(r.datos, entrada);
      igual(entrada, crearDatosCliente());
      comprobarQueNoMuta('validarDatosCliente', () => [crearDatosCliente(), clonar(DEPARTAMENTOS)]);
      comprobarQueNoMuta('validarDatosCliente', () => [{ nombre: '  A  ', telefono: 123, sobra: [1, 2] }, clonar(DEPARTAMENTOS)]);
    });

    describe('qué campos tienen error', () => {
      const casos = [
        // [descripción, cambios sobre los datos correctos, campos con error]
        ['nombre vacío', { nombre: '' }, ['nombre']],
        ['nombre con solo espacios', { nombre: '     ' }, ['nombre']],
        ['nombre de una letra', { nombre: 'A' }, ['nombre']],
        ['nombre de una letra con espacios', { nombre: '  A  ' }, ['nombre']],
        ['nombre de dos letras', { nombre: 'Al' }, []],
        ['nombre null', { nombre: null }, ['nombre']],
        ['nombre undefined', { nombre: undefined }, ['nombre']],
        ['apellido vacío', { apellido: '' }, ['apellido']],
        ['apellido de una letra', { apellido: 'P' }, ['apellido']],
        ['apellido de dos letras', { apellido: 'Pi' }, []],
        ['correo vacío', { correo: '' }, ['correo']],
        ['correo sin terminación', { correo: 'ana@correo' }, ['correo']],
        ['correo con un espacio', { correo: 'ana correo@x.com' }, ['correo']],
        ['correo sin usuario', { correo: '@x.com' }, ['correo']],
        ['correo con mayúsculas y espacios alrededor', { correo: '  Ana.Perez+1@Mi-Correo.COM.SV ' }, []],
        ['teléfono vacío', { telefono: '' }, ['telefono']],
        ['teléfono que empieza con 1', { telefono: '1234-5678' }, ['telefono']],
        ['teléfono de 7 dígitos', { telefono: '7123456' }, ['telefono']],
        ['teléfono de 9 dígitos', { telefono: '712345678' }, ['telefono']],
        ['teléfono con letras', { telefono: 'no tengo' }, ['telefono']],
        ['teléfono con código de país', { telefono: '+503 7123 4567' }, []],
        ['teléfono fijo', { telefono: '2222-3333' }, []],
        ['teléfono como número', { telefono: 71234567 }, []],
        ['departamento vacío (la ciudad tampoco vale)', { departamento: '' }, ['departamento', 'ciudad']],
        ['departamento desconocido', { departamento: 'Atlántida' }, ['departamento', 'ciudad']],
        ['departamento en minúsculas (debe ser exacto)', { departamento: 'san salvador' }, ['departamento', 'ciudad']],
        ['departamento sin espacio', { departamento: 'SanSalvador' }, ['departamento', 'ciudad']],
        ['departamento null', { departamento: null }, ['departamento', 'ciudad']],
        ['departamento con espacios de más', { departamento: '  San   Salvador ' }, []],
        ['otro departamento con una ciudad suya', { departamento: 'La Libertad', ciudad: 'Antiguo Cuscatlán' }, []],
        ['otro departamento con la ciudad del primero', { departamento: 'La Libertad' }, ['ciudad']],
        ['ciudad vacía', { ciudad: '' }, ['ciudad']],
        ['ciudad de otro departamento', { ciudad: 'Santa Tecla' }, ['ciudad']],
        ['ciudad en minúsculas (debe ser exacta)', { ciudad: 'soyapango' }, ['ciudad']],
        ['ciudad sin tilde', { departamento: 'Santa Ana', ciudad: 'Metapan' }, ['ciudad']],
        ['ciudad desconocida', { ciudad: 'Springfield' }, ['ciudad']],
        ['ciudad con espacios de más', { ciudad: '  Soyapango  ' }, []],
        ['ciudad con el mismo nombre que su departamento', { ciudad: 'San Salvador' }, []],
        ['dirección vacía', { direccion: '' }, ['direccion']],
        ['dirección de 4 caracteres', { direccion: 'Casa' }, ['direccion']],
        ['dirección de 4 caracteres con espacios', { direccion: '  Casa   ' }, ['direccion']],
        ['dirección de 5 caracteres', { direccion: 'Casa5' }, []],
        ['referencia vacía', { referencia: '' }, ['referencia']],
        ['referencia de 2 caracteres', { referencia: 'ab' }, ['referencia']],
        ['referencia de 3 caracteres', { referencia: 'abc' }, []],
        ['indicaciones vacías (son opcionales)', { indicaciones: '' }, []],
        ['indicaciones con solo espacios', { indicaciones: '    ' }, []],
        ['indicaciones null', { indicaciones: null }, []],
        ['indicaciones undefined', { indicaciones: undefined }, []],
        ['nombre y apellido', { nombre: '', apellido: 'X' }, ['nombre', 'apellido']],
        ['correo y teléfono', { correo: 'ana', telefono: '123' }, ['correo', 'telefono']],
        ['dirección y referencia', { direccion: 'a', referencia: 'b' }, ['direccion', 'referencia']],
        [
          'cuatro campos a la vez',
          { nombre: '', correo: 'x', telefono: '123', direccion: 'a' },
          ['nombre', 'correo', 'telefono', 'direccion'],
        ],
        [
          'todo vacío',
          { nombre: '', apellido: '', correo: '', telefono: '', departamento: '', ciudad: '', direccion: '', referencia: '', indicaciones: '' },
          CAMPOS_OBLIGATORIOS,
        ],
        [
          'todo con solo espacios',
          { nombre: ' ', apellido: ' ', correo: ' ', telefono: ' ', departamento: ' ', ciudad: ' ', direccion: ' ', referencia: ' ', indicaciones: ' ' },
          CAMPOS_OBLIGATORIOS,
        ],
      ];
      for (const [descripcion, cambios, conError] of casos) {
        it(`${descripcion} → errores en [${conError.join(', ')}]`, () => {
          comprobarValidacion(validar(cambios), conError, descripcion);
        });
      }

      for (const campo of CAMPOS_OBLIGATORIOS) {
        it(`si falta la propiedad ${campo} hay error en ese campo`, () => {
          const datos = crearDatosCliente();
          delete datos[campo];
          const conError = campo === 'departamento' ? ['departamento', 'ciudad'] : [campo];
          const r = N.validarDatosCliente(datos, DEPARTAMENTOS);
          comprobarValidacion(r, conError, campo);
          assert.strictEqual(r.datos[campo], '');
        });
      }

      it('si falta la propiedad indicaciones no hay error y queda como cadena vacía', () => {
        const datos = crearDatosCliente();
        delete datos.indicaciones;
        const r = N.validarDatosCliente(datos, DEPARTAMENTOS);
        comprobarValidacion(r, [], 'sin indicaciones');
        igual(r.datos, Object.assign({}, CLIENTE, { indicaciones: '' }));
      });
    });

    it('un correo copiado de un chat, con caracteres que no se ven, vale y queda limpio', () => {
      for (const correo of ['ana@gmail.com\u200b', '\u200bana@gmail.com', '\u202aana@gmail.com\u202c', 'ana\u2060@gmail.com\ufeff']) {
        const r = validar({ correo });
        assert.deepStrictEqual(r.errores, {}, mostrar(correo));
        assert.strictEqual(r.datos.correo, 'ana@gmail.com');
      }
    });

    it('un correo con un punto o una coma de más pide revisarlo', () => {
      for (const correo of ['ana@gmail.com.', 'ana@gmail.com,']) {
        assert.deepStrictEqual(Object.keys(validar({ correo }).errores), ['correo'], correo);
      }
    });

    describe('valores normalizados en datos', () => {
      it('limpia espacios, saltos de línea y tabuladores de todos los campos', () => {
        const r = N.validarDatosCliente(
          {
            nombre: '  Ana   María ',
            apellido: '\tPérez\nLópez ',
            correo: ' ana@correo.com ',
            telefono: ' 7123-4567 ',
            departamento: ' San  Salvador ',
            ciudad: ' Soyapango\n',
            direccion: ' Col. Escalón,\n pasaje 3,   casa 5 ',
            referencia: ' Frente a  la farmacia ',
            indicaciones: ' Llamar\tal llegar \n',
          },
          DEPARTAMENTOS
        );
        comprobarValidacion(r, [], 'datos con espacios de más');
        igual(r.datos, {
          nombre: 'Ana María',
          apellido: 'Pérez López',
          correo: 'ana@correo.com',
          telefono: '+503 7123-4567',
          departamento: 'San Salvador',
          ciudad: 'Soyapango',
          direccion: 'Col. Escalón, pasaje 3, casa 5',
          referencia: 'Frente a la farmacia',
          indicaciones: 'Llamar al llegar',
        });
      });

      it('conserva mayúsculas y acentos del texto', () => {
        const r = validar({ nombre: 'JOSÉ Ángel', apellido: 'Núñez de la O', direccion: 'Pasaje Ñandú #5' });
        assert.strictEqual(r.datos.nombre, 'JOSÉ Ángel');
        assert.strictEqual(r.datos.apellido, 'Núñez de la O');
        assert.strictEqual(r.datos.direccion, 'Pasaje Ñandú #5');
      });

      it('el correo queda en minúsculas', () => {
        assert.strictEqual(validar({ correo: '  Ana.Perez+1@Mi-Correo.COM.SV ' }).datos.correo, 'ana.perez+1@mi-correo.com.sv');
        assert.strictEqual(validar({ correo: 'PEDIDOS@KBAL.COM' }).datos.correo, 'pedidos@kbal.com');
      });

      it('el correo queda en minúsculas aunque no sea válido', () => {
        const r = validar({ correo: ' ANA@Correo ' });
        comprobarValidacion(r, ['correo'], 'correo no válido');
        assert.strictEqual(r.datos.correo, 'ana@correo');
      });

      for (const telefono of ['7123-4567', '71234567', '+503 7123 4567', '(503) 7123-4567', ' 7123 4567 ', 71234567]) {
        it(`el teléfono ${mostrar(telefono)} queda en formato internacional`, () => {
          assert.strictEqual(validar({ telefono }).datos.telefono, '+503 7123-4567');
        });
      }

      it('un teléfono no válido queda como el texto limpio', () => {
        const r = validar({ telefono: '  123   45 ' });
        comprobarValidacion(r, ['telefono'], 'teléfono no válido');
        assert.strictEqual(r.datos.telefono, '123 45');
        assert.strictEqual(validar({ telefono: 'no tengo\n' }).datos.telefono, 'no tengo');
      });

      it('los campos con error conservan su texto limpio', () => {
        const r = validar({ nombre: ' A ', departamento: ' Atlántida ', ciudad: ' Tela ', direccion: ' x ', referencia: ' y ' });
        comprobarValidacion(r, ['nombre', 'departamento', 'ciudad', 'direccion', 'referencia'], 'varios errores');
        igual(r.datos, Object.assign({}, CLIENTE, { nombre: 'A', departamento: 'Atlántida', ciudad: 'Tela', direccion: 'x', referencia: 'y' }));
      });

      it('no copia propiedades que no son campos del formulario', () => {
        const r = N.validarDatosCliente(Object.assign(crearDatosCliente(), { trampa: 'soy un robot', id: 7 }), DEPARTAMENTOS);
        comprobarValidacion(r, [], 'con propiedades de más');
        igual(r.datos, CLIENTE);
      });
    });

    describe('longitud máxima de cada campo', () => {
      const limites = [
        // [campo, máximo, texto largo]
        ['nombre', 60, 'N'.repeat(70)],
        ['apellido', 60, 'A'.repeat(61)],
        ['correo', 120, `${'c'.repeat(130)}@correo.com`],
        ['telefono', 20, '1'.repeat(30)],
        ['departamento', 60, 'D'.repeat(75)],
        ['ciudad', 80, 'C'.repeat(90)],
        ['direccion', 200, 'd'.repeat(250)],
        ['referencia', 200, 'r'.repeat(201)],
        ['indicaciones', 300, 'i'.repeat(400)],
      ];
      for (const [campo, maximo, largo] of limites) {
        it(`${campo} se corta a ${maximo} caracteres`, () => {
          const r = validar({ [campo]: largo });
          assert.strictEqual(r.datos[campo], largo.slice(0, maximo));
          assert.equal(r.datos[campo].length, maximo);
        });

        it(`${campo} con exactamente ${maximo} caracteres no se corta`, () => {
          const justo = largo.slice(0, maximo);
          assert.strictEqual(validar({ [campo]: justo }).datos[campo], justo);
        });
      }

      it('después de cortar se vuelve a recortar el final', () => {
        const r = validar({ nombre: `${'a'.repeat(59)} ${'b'.repeat(10)}` });
        assert.strictEqual(r.datos.nombre, 'a'.repeat(59));
      });

      it('un texto largo sigue siendo válido si cumple su regla después del corte', () => {
        comprobarValidacion(
          validar({ nombre: 'N'.repeat(70), apellido: 'A'.repeat(70), direccion: 'd'.repeat(250), referencia: 'r'.repeat(250), indicaciones: 'i'.repeat(400) }),
          [],
          'textos largos'
        );
      });

      it('un correo que deja de ser correo al cortarlo tiene error', () => {
        comprobarValidacion(validar({ correo: `${'c'.repeat(130)}@correo.com` }), ['correo'], 'correo largo');
      });
    });

    describe('datos de entrada que no son un objeto', () => {
      const VACIOS = {
        nombre: '', apellido: '', correo: '', telefono: '', departamento: '', ciudad: '', direccion: '', referencia: '', indicaciones: '',
      };
      for (const datos of [null, undefined, 'texto', 42, true, [], {}]) {
        it(`datos ${mostrar(datos)} → 8 errores (todos menos indicaciones) y datos vacíos`, () => {
          const r = sinLanzar('validarDatosCliente', [datos, DEPARTAMENTOS]);
          comprobarValidacion(r, CAMPOS_OBLIGATORIOS, mostrar(datos));
          assert.equal(Object.keys(r.errores).length, 8);
          assert.ok(!('indicaciones' in r.errores));
          igual(r.datos, VACIOS);
          assert.strictEqual(r.valido, false);
        });
      }

      it('sin argumentos → 8 errores', () => {
        comprobarValidacion(sinLanzar('validarDatosCliente', []), CAMPOS_OBLIGATORIOS, 'sin argumentos');
      });
    });

    describe('departamentos', () => {
      for (const departamentos of [null, undefined, 'San Salvador', 42, {}, []]) {
        it(`departamentos ${mostrar(departamentos)} se trata como []: departamento y ciudad no valen`, () => {
          const r = sinLanzar('validarDatosCliente', [crearDatosCliente(), departamentos]);
          comprobarValidacion(r, ['departamento', 'ciudad'], mostrar(departamentos));
          igual(r.datos, CLIENTE);
        });
      }

      it('todas las parejas departamento–ciudad de la lista son válidas', () => {
        for (const departamento of DEPARTAMENTOS) {
          for (const ciudad of departamento.ciudades) {
            comprobarValidacion(validar({ departamento: departamento.nombre, ciudad }), [], `${departamento.nombre} / ${ciudad}`);
          }
        }
      });

      it('una ciudad solo vale dentro de su propio departamento', () => {
        for (const departamento of DEPARTAMENTOS) {
          for (const otro of DEPARTAMENTOS) {
            if (otro === departamento) continue;
            for (const ciudad of otro.ciudades) {
              if (departamento.ciudades.includes(ciudad)) continue;
              comprobarValidacion(validar({ departamento: departamento.nombre, ciudad }), ['ciudad'], `${departamento.nombre} / ${ciudad}`);
            }
          }
        }
      });
    });

    it('nunca lanza: datos con cualquier forma', () => {
      const listas = [...NO_ARREGLOS, []];
      for (const [datos, departamentos] of combinaciones([BASURA, listas])) {
        const r = sinLanzar('validarDatosCliente', [datos, departamentos]);
        comprobarValidacion(r, CAMPOS_OBLIGATORIOS, mostrar([datos, departamentos]));
      }
    });

    it('nunca lanza: cada campo con cualquier valor', () => {
      for (const valor of BASURA) {
        const datos = {};
        for (const campo of CAMPOS_CLIENTE) datos[campo] = valor;
        const r = sinLanzar('validarDatosCliente', [datos, DEPARTAMENTOS]);
        assert.deepStrictEqual(Object.keys(r).sort(), ['datos', 'errores', 'valido'], mostrar(valor));
        assert.deepStrictEqual(Object.keys(r.datos).sort(), [...CAMPOS_CLIENTE].sort(), mostrar(valor));
        for (const campo of CAMPOS_CLIENTE) assert.equal(typeof r.datos[campo], 'string', `${campo}: ${mostrar(valor)}`);
        assert.strictEqual(r.valido, Object.keys(r.errores).length === 0, mostrar(valor));
        assert.ok('departamento' in r.errores && 'ciudad' in r.errores && 'correo' in r.errores, mostrar(valor));
        assert.ok(!('indicaciones' in r.errores), mostrar(valor));
        for (const mensaje of Object.values(r.errores)) comprobarMensaje(mensaje, mostrar(valor));
      }
    });
  });
});

// ===========================================================================
// 6. Pedido
// ===========================================================================

/** Ejecuta una función con el reloj del sistema en otra zona horaria y luego lo restaura. */
function conZonaHoraria(zona, funcion) {
  const anterior = process.env.TZ;
  process.env.TZ = zona;
  try {
    return funcion();
  } finally {
    if (anterior === undefined) delete process.env.TZ;
    else process.env.TZ = anterior;
  }
}

const ZONAS = ['UTC', 'America/El_Salvador', 'America/New_York', 'Asia/Tokyo', 'Pacific/Kiritimati', 'Pacific/Pago_Pago'];

/** Fecha de El Salvador en formato AAMMDD, calculada como indica el contrato. */
function fechaCortaSegunContrato(fecha) {
  const local = new Date(fecha.getTime() - 6 * 3600 * 1000);
  const dos = (n) => String(n).padStart(2, '0');
  return dos(local.getUTCFullYear() % 100) + dos(local.getUTCMonth() + 1) + dos(local.getUTCDate());
}

describe('6. Pedido', () => {
  const INSTANTES = [
    // [instante UTC, partes en El Salvador, texto DD/MM/AAAA HH:MM, AAMMDD]
    ['2026-12-26T15:05:00Z', { anio: 2026, mes: 12, dia: 26, hora: 9, minuto: 5 }, '26/12/2026 09:05', '261226'], // ejemplo del contrato
    ['2027-01-01T03:30:00Z', { anio: 2026, mes: 12, dia: 31, hora: 21, minuto: 30 }, '31/12/2026 21:30', '261231'], // ejemplo del contrato
    ['2026-01-01T00:00:00Z', { anio: 2025, mes: 12, dia: 31, hora: 18, minuto: 0 }, '31/12/2025 18:00', '251231'],
    ['2026-03-01T05:59:59Z', { anio: 2026, mes: 2, dia: 28, hora: 23, minuto: 59 }, '28/02/2026 23:59', '260228'],
    ['2026-03-01T06:00:00Z', { anio: 2026, mes: 3, dia: 1, hora: 0, minuto: 0 }, '01/03/2026 00:00', '260301'],
    ['2028-03-01T02:00:00Z', { anio: 2028, mes: 2, dia: 29, hora: 20, minuto: 0 }, '29/02/2028 20:00', '280229'], // año bisiesto
    ['2026-07-05T07:08:09Z', { anio: 2026, mes: 7, dia: 5, hora: 1, minuto: 8 }, '05/07/2026 01:08', '260705'], // sin horario de verano
    ['2026-10-10T23:59:00Z', { anio: 2026, mes: 10, dia: 10, hora: 17, minuto: 59 }, '10/10/2026 17:59', '261010'],
    ['2030-02-03T12:00:00Z', { anio: 2030, mes: 2, dia: 3, hora: 6, minuto: 0 }, '03/02/2030 06:00', '300203'],
  ];

  describe('fechaElSalvador', () => {
    for (const [instante, partes] of INSTANTES) {
      it(`${instante} → ${mostrar(partes)}`, () => {
        igual(N.fechaElSalvador(new Date(instante)), partes);
      });
    }

    it('no depende de la zona horaria del equipo', () => {
      for (const zona of ZONAS) {
        conZonaHoraria(zona, () => {
          for (const [instante, partes] of INSTANTES) {
            igual(N.fechaElSalvador(new Date(instante)), partes, `${zona} ${instante}`);
          }
        });
      }
    });

    it('no modifica la fecha recibida', () => {
      const fecha = new Date('2026-12-26T15:05:00Z');
      N.fechaElSalvador(fecha);
      assert.strictEqual(fecha.getTime(), Date.parse('2026-12-26T15:05:00Z'));
      assert.doesNotThrow(() => N.fechaElSalvador(Object.freeze(new Date('2026-12-26T15:05:00Z'))));
    });
  });

  describe('formatearFecha', () => {
    for (const [instante, , texto] of INSTANTES) {
      it(`${instante} → ${mostrar(texto)}`, () => {
        assert.strictEqual(N.formatearFecha(new Date(instante)), texto);
      });
    }

    it('no depende de la zona horaria del equipo', () => {
      for (const zona of ZONAS) {
        conZonaHoraria(zona, () => {
          for (const [instante, , texto] of INSTANTES) {
            assert.strictEqual(N.formatearFecha(new Date(instante)), texto, `${zona} ${instante}`);
          }
        });
      }
    });

    it('no modifica la fecha recibida', () => {
      const fecha = new Date('2027-01-01T03:30:00Z');
      N.formatearFecha(fecha);
      assert.strictEqual(fecha.getTime(), Date.parse('2027-01-01T03:30:00Z'));
    });
  });

  describe('generarNumeroPedido', () => {
    const FECHA = new Date('2026-12-26T15:05:00Z');
    const cero = () => 0;
    /** Devuelve los valores de la lista, uno por llamada, y cuenta las llamadas. */
    const secuencia = (valores) => {
      const azar = () => valores[azar.llamadas++ % valores.length];
      azar.llamadas = 0;
      return azar;
    };

    it("generarNumeroPedido('KB', 2026-12-26T15:05Z, () => 0) → 'KB-261226-AAAA'", () => {
      assert.strictEqual(N.generarNumeroPedido('KB', new Date('2026-12-26T15:05:00Z'), () => 0), 'KB-261226-AAAA');
    });

    it("con () => 0.999 → 'KB-261226-9999'", () => {
      assert.strictEqual(N.generarNumeroPedido('KB', new Date('2026-12-26T15:05:00Z'), () => 0.999), 'KB-261226-9999');
    });

    it("generarNumeroPedido('', 2027-01-01T03:30Z, () => 0) → 'KB-261231-AAAA'", () => {
      assert.strictEqual(N.generarNumeroPedido('', new Date('2027-01-01T03:30:00Z'), () => 0), 'KB-261231-AAAA');
    });

    for (const [instante, , , corta] of INSTANTES) {
      it(`usa la fecha de El Salvador: ${instante} → ${corta}`, () => {
        assert.strictEqual(N.generarNumeroPedido('KB', new Date(instante), cero), `KB-${corta}-AAAA`);
      });
    }

    it('la fecha no depende de la zona horaria del equipo', () => {
      for (const zona of ZONAS) {
        conZonaHoraria(zona, () => {
          for (const [instante, , , corta] of INSTANTES) {
            assert.strictEqual(N.generarNumeroPedido('KB', new Date(instante), cero), `KB-${corta}-AAAA`, `${zona} ${instante}`);
          }
        });
      }
    });

    const prefijos = [
      // [prefijo recibido, prefijo saneado]
      ['KB', 'KB'],
      ['kb', 'KB'],
      ['kbal', 'KBAL'],
      ['Kbal01', 'KBAL01'],
      ['abc123xyz', 'ABC123'], // máximo 6 caracteres
      ['mi tienda!', 'MITIEN'], // solo A-Z y 0-9
      ['k-b_a.l', 'KBAL'],
      ['ñandú', 'AND'], // las letras con tilde o ñ no son A-Z
      [123, '123'],
      ['', 'KB'],
      ['---', 'KB'],
      ['   ', 'KB'],
      ['¡¿?!', 'KB'],
      [undefined, 'KB'], // valor por defecto
    ];
    for (const [prefijo, saneado] of prefijos) {
      it(`prefijo ${mostrar(prefijo)} → ${mostrar(saneado)}`, () => {
        assert.strictEqual(N.generarNumeroPedido(prefijo, FECHA, cero), `${saneado}-261226-AAAA`);
      });
    }

    it('cada carácter sale de alfabeto[Math.min(31, Math.floor(aleatorio() * 32))], en orden', () => {
      // 0 → A, 0.5 → S (índice 16), 0.03125 → B (índice 1), 0.96875 → 9 (índice 31)
      assert.strictEqual(N.generarNumeroPedido('KB', FECHA, secuencia([0, 0.5, 0.03125, 0.96875])), 'KB-261226-ASB9');
      // índices 8, 13, 23 y 24: J (no hay I), P (no hay O), Z y 2 (no hay 0 ni 1)
      assert.strictEqual(N.generarNumeroPedido('KB', FECHA, secuencia([8 / 32, 13 / 32, 23 / 32, 24 / 32])), 'KB-261226-JPZ2');
    });

    it('recorre los 32 símbolos del alfabeto ABCDEFGHJKLMNPQRSTUVWXYZ23456789', () => {
      const alfabeto = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
      assert.equal(alfabeto.length, 32);
      for (let indice = 0; indice < 32; indice += 1) {
        const numero = N.generarNumeroPedido('KB', FECHA, () => (indice + 0.5) / 32);
        assert.strictEqual(numero, `KB-261226-${alfabeto[indice].repeat(4)}`, `índice ${indice}`);
      }
    });

    it('si aleatorio() devuelve 1 se usa el último símbolo (Math.min(31, …))', () => {
      assert.strictEqual(N.generarNumeroPedido('KB', FECHA, () => 1), 'KB-261226-9999');
    });

    it('llama a aleatorio() una vez por carácter (4 veces)', () => {
      const azar = secuencia([0.1, 0.2, 0.3, 0.4]);
      N.generarNumeroPedido('KB', FECHA, azar);
      assert.strictEqual(azar.llamadas, 4);
    });

    it('sin argumentos: prefijo KB, fecha de hoy en El Salvador y 4 símbolos al azar del alfabeto', () => {
      const antes = fechaCortaSegunContrato(new Date());
      const numeros = [];
      for (let i = 0; i < 300; i += 1) numeros.push(N.generarNumeroPedido());
      const despues = fechaCortaSegunContrato(new Date());
      for (const numero of numeros) {
        assert.match(numero, /^KB-\d{6}-[A-HJ-NP-Z2-9]{4}$/);
        assert.ok([antes, despues].includes(numero.slice(3, 9)), `fecha inesperada en ${numero}`);
      }
      assert.ok(new Set(numeros).size > 250, 'los números deberían ser casi todos distintos');
    });

    it('con prefijo y sin más argumentos usa la fecha actual y Math.random', () => {
      const antes = fechaCortaSegunContrato(new Date());
      const numero = N.generarNumeroPedido('tienda');
      const despues = fechaCortaSegunContrato(new Date());
      assert.match(numero, /^TIENDA-\d{6}-[A-HJ-NP-Z2-9]{4}$/);
      assert.ok([antes, despues].includes(numero.slice(7, 13)), `fecha inesperada en ${numero}`);
    });

    it('nunca lanza con un prefijo raro: siempre PREFIJO-AAMMDD-XXXX', () => {
      for (const prefijo of BASURA) {
        const numero = sinLanzar('generarNumeroPedido', [prefijo, FECHA, cero]);
        assert.match(numero, /^[A-Z0-9]{1,6}-261226-AAAA$/, mostrar(prefijo));
      }
    });

    it('no modifica la fecha recibida', () => {
      const fecha = new Date('2026-12-26T15:05:00Z');
      N.generarNumeroPedido('KB', fecha, cero);
      assert.strictEqual(fecha.getTime(), Date.parse('2026-12-26T15:05:00Z'));
    });
  });

  describe('crearPedido', () => {
    it('crea el pedido con la forma exacta del contrato', () => {
      igual(N.crearPedido(crearDatosDelPedido()), PEDIDO);
    });

    it('usa las constantes de forma de pago y de envío', () => {
      const pedido = N.crearPedido(crearDatosDelPedido());
      assert.strictEqual(pedido.formaPago, N.FORMA_PAGO);
      assert.strictEqual(pedido.envioTexto, N.ENVIO_TEXTO);
      assert.strictEqual(pedido.envio, 0);
      assert.strictEqual(pedido.total, pedido.subtotal);
    });

    it('cada línea tiene solo id, nombre, opcionesTexto, cantidad, precioUnitario y subtotal', () => {
      const pedido = N.crearPedido(crearDatosDelPedido());
      for (const linea of pedido.lineas) {
        assert.deepStrictEqual(Object.keys(linea).sort(), ['cantidad', 'id', 'nombre', 'opcionesTexto', 'precioUnitario', 'subtotal']);
      }
    });

    it('es un objeto plano que sobrevive a JSON.stringify sin perder nada', () => {
      const pedido = N.crearPedido(crearDatosDelPedido());
      igual(JSON.parse(JSON.stringify(pedido)), PEDIDO);
      igual(JSON.parse(JSON.stringify(pedido)), pedido);
    });

    it('fecha = formatearFecha(fecha) en hora de El Salvador', () => {
      const datos = Object.assign(crearDatosDelPedido(), { fecha: new Date('2027-01-01T03:30:00Z') });
      assert.strictEqual(N.crearPedido(datos).fecha, '31/12/2026 21:30');
    });

    it('numero se copia tal cual', () => {
      const datos = Object.assign(crearDatosDelPedido(), { numero: 'TIENDA-270101-Z9Z9' });
      assert.strictEqual(N.crearPedido(datos).numero, 'TIENDA-270101-Z9Z9');
    });

    it("tienda = nombreTienda, o 'Kbal' si falta o está vacío", () => {
      assert.strictEqual(N.crearPedido(Object.assign(crearDatosDelPedido(), { nombreTienda: 'Mi Tiendita' })).tienda, 'Mi Tiendita');
      for (const nombreTienda of [undefined, '', null]) {
        assert.strictEqual(N.crearPedido(Object.assign(crearDatosDelPedido(), { nombreTienda })).tienda, 'Kbal', mostrar(nombreTienda));
      }
      const sinNombre = crearDatosDelPedido();
      delete sinNombre.nombreTienda;
      assert.strictEqual(N.crearPedido(sinNombre).tienda, 'Kbal');
    });

    it('cliente lleva exactamente los 9 campos del formulario', () => {
      const datos = crearDatosDelPedido();
      datos.cliente = Object.assign(datos.cliente, { trampa: 'no debe viajar en el pedido' });
      const pedido = N.crearPedido(datos);
      igual(pedido.cliente, CLIENTE);
    });

    it('indicaciones vacías se conservan como cadena vacía', () => {
      const datos = crearDatosDelPedido();
      datos.cliente.indicaciones = '';
      assert.strictEqual(N.crearPedido(datos).cliente.indicaciones, '');
    });

    it('reemplaza: lleva el número del pedido anterior que quizá ya llegó', () => {
      const conReemplazo = (reemplaza) => N.crearPedido(Object.assign(crearDatosDelPedido(), { reemplaza }));
      igual(conReemplazo('KB-261226-BBBB'), Object.assign({}, PEDIDO, { reemplaza: 'KB-261226-BBBB' }));
      igual(conReemplazo('KB-261226-BBBB, KB-261226-CCCC').reemplaza, 'KB-261226-BBBB, KB-261226-CCCC');
      for (const vacio of [undefined, null, '']) igual(conReemplazo(vacio), PEDIDO, mostrar(vacio));
    });

    it('usa resumenCarrito: omite las líneas de productos que no existen', () => {
      const datos = crearDatosDelPedido();
      datos.carrito = [
        { id: 'no-existe', opciones: {}, cantidad: 4 },
        { id: 'base-laptop', opciones: {}, cantidad: 1 },
        { id: 'mouse-inalambrico', opciones: {}, cantidad: 1 },
      ];
      const pedido = N.crearPedido(datos);
      igual(pedido.lineas, [
        { id: 'base-laptop', nombre: 'Base ajustable para laptop', opcionesTexto: '', cantidad: 1, precioUnitario: 1999, subtotal: 1999 },
        { id: 'mouse-inalambrico', nombre: 'Mouse inalámbrico ergonómico', opcionesTexto: '', cantidad: 1, precioUnitario: 1299, subtotal: 1299 },
      ]);
      assert.strictEqual(pedido.unidades, 2);
      assert.strictEqual(pedido.subtotal, 3298);
      assert.strictEqual(pedido.total, 3298);
    });

    it('sin ninguna línea válida → null', () => {
      for (const carrito of [[], [{ id: 'no-existe', opciones: {}, cantidad: 1 }], ...NO_ARREGLOS]) {
        const datos = Object.assign(crearDatosDelPedido(), { carrito });
        assert.strictEqual(sinLanzar('crearPedido', [datos]), null, mostrar(carrito));
      }
      for (const productos of [[], ...NO_ARREGLOS]) {
        const datos = Object.assign(crearDatosDelPedido(), { productos });
        assert.strictEqual(sinLanzar('crearPedido', [datos]), null, mostrar(productos));
      }
    });

    it('sin datos ({}) → null', () => {
      assert.strictEqual(sinLanzar('crearPedido', [{}]), null);
    });

    it('no modifica sus argumentos (ni congelados)', () => {
      igual(comprobarQueNoMuta('crearPedido', () => [crearDatosDelPedido()]), PEDIDO);
    });
  });

  describe('textoProductos', () => {
    it('con opciones: «2 × Camiseta básica de algodón (Talla: M · Color: Negro) — $19.98»', () => {
      const pedido = Object.assign({}, PEDIDO, { lineas: [PEDIDO.lineas[0]] });
      assert.strictEqual(N.textoProductos(pedido), '2 × Camiseta básica de algodón (Talla: M · Color: Negro) — $19.98');
    });

    it('sin opciones: «1 × Mouse inalámbrico ergonómico — $12.99»', () => {
      const pedido = Object.assign({}, PEDIDO, { lineas: [PEDIDO.lineas[1]] });
      assert.strictEqual(N.textoProductos(pedido), '1 × Mouse inalámbrico ergonómico — $12.99');
    });

    it("una línea por producto, unidas con '\\n' y sin salto final", () => {
      const texto = N.textoProductos(PEDIDO);
      assert.strictEqual(texto, TEXTO_PRODUCTOS);
      assert.deepStrictEqual(texto.split('\n'), [
        '2 × Camiseta básica de algodón (Talla: M · Color: Negro) — $19.98',
        '1 × Mouse inalámbrico ergonómico — $12.99',
      ]);
    });

    it('usa × (U+00D7), — (U+2014) y · (U+00B7), no caracteres parecidos', () => {
      const texto = N.textoProductos(PEDIDO);
      assert.strictEqual(
        texto,
        `2 ${POR} Camiseta básica de algodón (Talla: M ${PUNTO_MEDIO} Color: Negro) ${RAYA} $19.98\n1 ${POR} Mouse inalámbrico ergonómico ${RAYA} $12.99`
      );
      assert.equal(texto.split(POR).length - 1, 2);
      assert.equal(texto.split(RAYA).length - 1, 2);
      assert.equal(texto.split(PUNTO_MEDIO).length - 1, 1);
      assert.doesNotMatch(texto, /[\u2013\u2212\u2022\u2219\u2027*]| x | - /);
    });

    it('el importe es el subtotal de la línea, con separador de miles', () => {
      const pedido = Object.assign({}, PEDIDO, {
        lineas: [
          { id: 'reloj-inteligente', nombre: 'Reloj inteligente deportivo', opcionesTexto: '', cantidad: 20, precioUnitario: 123456, subtotal: 2469120 },
        ],
      });
      assert.strictEqual(N.textoProductos(pedido), '20 × Reloj inteligente deportivo — $24,691.20');
    });

    it('con el código del proveedor: entre corchetes, después de las opciones', () => {
      const lineas = PEDIDO.lineas.map((linea, i) => Object.assign({}, linea, { codigo: `ID-${i + 1}ABC` }));
      assert.deepStrictEqual(N.textoProductos(Object.assign({}, PEDIDO, { lineas })).split('\n'), [
        '2 × Camiseta básica de algodón (Talla: M · Color: Negro) [ID-1ABC] — $19.98',
        '1 × Mouse inalámbrico ergonómico [ID-2ABC] — $12.99',
      ]);
    });

    it('un pedido de una sola línea no lleva saltos', () => {
      assert.strictEqual(N.textoProductos(PEDIDO_SIMPLE), '2 × Mouse inalámbrico ergonómico — $25.98');
    });

    it('sin líneas → cadena vacía', () => {
      assert.strictEqual(N.textoProductos(Object.assign({}, PEDIDO, { lineas: [] })), '');
    });

    it('no modifica el pedido (ni congelado)', () => {
      assert.strictEqual(comprobarQueNoMuta('textoProductos', () => [clonar(PEDIDO)]), TEXTO_PRODUCTOS);
    });
  });

  describe('asuntoPedido', () => {
    it("ejemplo del contrato: 'Nuevo pedido KB-261226-AAAA · Ana Pérez · $32.98'", () => {
      const pedido = N.crearPedido(
        Object.assign(crearDatosDelPedido(), {
          carrito: [
            { id: 'base-laptop', opciones: {}, cantidad: 1 },
            { id: 'mouse-inalambrico', opciones: {}, cantidad: 1 },
          ],
        })
      );
      assert.strictEqual(N.asuntoPedido(pedido), 'Nuevo pedido KB-261226-AAAA · Ana Pérez · $32.98');
    });

    it('el mismo ejemplo con un pedido escrito a mano', () => {
      const pedido = Object.assign({}, PEDIDO, { subtotal: 3298, total: 3298 });
      assert.strictEqual(N.asuntoPedido(pedido), 'Nuevo pedido KB-261226-AAAA · Ana Pérez · $32.98');
    });

    it('número · nombre apellido · total, separados por « · » (U+00B7)', () => {
      assert.strictEqual(N.asuntoPedido(PEDIDO), ASUNTO);
      assert.strictEqual(N.asuntoPedido(PEDIDO), `Nuevo pedido KB-261226-AAAA ${PUNTO_MEDIO} Ana Pérez ${PUNTO_MEDIO} $32.97`);
      assert.strictEqual(N.asuntoPedido(PEDIDO_SIMPLE), 'Nuevo pedido TIENDA-261231-Z9Z9 · Ana Pérez · $25.98');
    });

    it('el total lleva separador de miles', () => {
      const pedido = Object.assign({}, PEDIDO, {
        cliente: Object.assign({}, CLIENTE, { nombre: 'José Ángel', apellido: 'Núñez de la O' }),
        total: 123456,
      });
      assert.strictEqual(N.asuntoPedido(pedido), 'Nuevo pedido KB-261226-AAAA · José Ángel Núñez de la O · $1,234.56');
    });

    it('no modifica el pedido (ni congelado)', () => {
      assert.strictEqual(comprobarQueNoMuta('asuntoPedido', () => [clonar(PEDIDO)]), ASUNTO);
    });
  });

  describe('textoPedido', () => {
    it('tiene exactamente el formato del contrato, renglón por renglón', () => {
      assert.deepStrictEqual(N.textoPedido(PEDIDO).split('\n'), LINEAS_TEXTO_PEDIDO);
      assert.strictEqual(N.textoPedido(PEDIDO), TEXTO_PEDIDO);
    });

    it('no termina con salto de línea ni empieza con espacios', () => {
      const texto = N.textoPedido(PEDIDO);
      assert.ok(texto.startsWith('NUEVO PEDIDO KB-261226-AAAA\n'));
      assert.ok(texto.endsWith('TOTAL A COBRAR: $32.97'));
      assert.doesNotMatch(texto, /\r/);
      assert.equal(texto.split('\n').length, 23);
    });

    it('Indicaciones muestra — (U+2014) si está vacía; usa el nombre de tienda, la fecha y el total del pedido', () => {
      const lineas = N.textoPedido(PEDIDO_SIMPLE).split('\n');
      assert.deepStrictEqual(lineas, LINEAS_TEXTO_PEDIDO_SIMPLE);
      assert.strictEqual(lineas[14], `Indicaciones: ${RAYA}`);
    });

    it('incluye textoProductos(pedido) tal cual', () => {
      assert.ok(N.textoPedido(PEDIDO).includes(`\nPRODUCTOS\n${TEXTO_PRODUCTOS}\n\nEnvío: Gratis\n`));
    });

    it('«Reemplaza al pedido» va en el segundo renglón, solo si el pedido reemplaza a otro', () => {
      const [primera, ...resto] = LINEAS_TEXTO_PEDIDO;
      assert.deepStrictEqual(N.textoPedido(Object.assign({}, PEDIDO, { reemplaza: 'KB-261226-BBBB' })).split('\n'), [
        primera, 'Reemplaza al pedido: KB-261226-BBBB', ...resto,
      ]);
      for (const reemplaza of [undefined, null, '']) {
        assert.strictEqual(N.textoPedido(Object.assign({}, PEDIDO, { reemplaza })), TEXTO_PEDIDO, mostrar(reemplaza));
      }
    });

    it('el pedido creado por crearPedido produce el mismo texto', () => {
      assert.strictEqual(N.textoPedido(N.crearPedido(crearDatosDelPedido())), TEXTO_PEDIDO);
    });

    it('no modifica el pedido (ni congelado)', () => {
      assert.strictEqual(comprobarQueNoMuta('textoPedido', () => [clonar(PEDIDO)]), TEXTO_PEDIDO);
    });
  });
});

// ===========================================================================
// 7. Envío del pedido por correo (proveedores)
// ===========================================================================

/** Los campos de un envío, venga en JSON o como formulario (ahí los nombres llevan espacios fijos). */
function leerCuerpo(envio) {
  const { headers, body } = envio.opciones;
  if (headers['Content-Type'] !== CABECERAS_FORMULARIO['Content-Type']) return JSON.parse(body);
  return Object.fromEntries(body.split('&').map((par) => {
    const [nombre, valor, ...sobra] = par.split('=').map(decodeURIComponent);
    assert.deepStrictEqual([sobra.length, nombre.includes(' ')], [0, false], par);
    return [nombre.replace(/\u00a0/g, ' '), valor];
  }));
}

/** Comprueba un envío "real": sobre exacto y cuerpo con las claves en orden. */
function comprobarEnvioReal(envio, esperado) {
  assert.deepStrictEqual(Object.keys(envio).sort(), ['modo', 'opciones', 'proveedor'].concat(esperado.respaldo ? 'respaldo' : [], 'url'));
  assert.strictEqual(envio.modo, 'real');
  if (esperado.respaldo) assert.deepStrictEqual(Object.entries(envio.respaldo), Object.entries(esperado.respaldo));
  assert.strictEqual(envio.proveedor, esperado.proveedor);
  assert.strictEqual(envio.url, esperado.url);
  assert.deepStrictEqual(Object.keys(envio.opciones).sort(), ['body', 'headers', 'method']);
  assert.strictEqual(envio.opciones.method, 'POST');
  igual(envio.opciones.headers, esperado.cabeceras);
  assert.equal(typeof envio.opciones.body, 'string');
  const cuerpo = leerCuerpo(envio);
  assert.deepStrictEqual(cuerpo, clonar(esperado.cuerpo));
  assert.deepStrictEqual(Object.keys(cuerpo), Object.keys(esperado.cuerpo), 'las claves del cuerpo deben ir en el orden del contrato');
}

describe('7. Envío del pedido por correo (proveedores)', () => {
  describe('revisarPedidos', () => {
    const DEMO = { estado: 'demo', motivo: 'sin-configurar', mensaje: '' };
    const LISTA = { estado: 'lista', motivo: '', mensaje: '' };

    for (const config of [
      {}, null, undefined, { proveedor: 'web3forms', web3formsClave: '', correo: '', urlPersonalizada: '' }, { proveedor: 'formsubmit' },
      { proveedor: 'web3forms' }, { proveedor: 'personalizado', urlPersonalizada: '  ' }, { proveedor: ' ', correo: ' \n' },
    ]) {
      it(`${mostrar(config)} → demostración: todavía no hay nada escrito`, () => {
        igual(N.revisarPedidos(config), DEMO);
      });
    }

    for (const config of [
      { proveedor: 'web3forms', web3formsClave: CLAVE },
      { web3formsClave: `  ${CLAVE.toUpperCase()} \n` },
      { proveedor: null, web3formsClave: CLAVE },
      { proveedor: ' WEB3FORMS ', web3formsClave: `Access Key: "${CLAVE}".` }, // pegada con algo más
      { proveedor: 'web3forms', web3formsClave: `${CLAVE} ${CLAVE}` }, // pegada dos veces
      { proveedor: 'web3forms', web3formsClave: CLAVE, correo: 'mal@escrito', urlPersonalizada: 'http://no' }, // no se usan
      { proveedor: 'formsubmit', correo: 'pedidos@kbal.com' },
      { proveedor: ' FormSubmit ', correo: '  Pedidos.Kbal+1@mi-tienda.com.sv \n' },
      { proveedor: 'formsubmit', correo: 'a1b2c3d4e5f6' }, // el código que entrega FormSubmit
      { proveedor: 'formsubmit', correo: 'ABC123' },
      { proveedor: 'Personalizado', urlPersonalizada: 'HTTPS://script.google.com/macros/s/ABC_12-3/exec?x=1' },
    ]) {
      it(`${mostrar(config)} → lista`, () => {
        igual(N.revisarPedidos(config), LISTA);
      });
    }

    const errores = [
      // [configuración, motivo, lo que tiene que decir el mensaje]
      [{ correo: 'pedidos@kbal.com' }, 'falta-clave', ['web3formsClave', 'README']],
      [{ urlPersonalizada: 'https://ejemplo.com' }, 'falta-clave', ['web3formsClave']],
      [{ web3formsClave: 'pedidos@kbal.com' }, 'clave-invalida', ['"pedidos@kbal.com" es un correo', 'web3formsClave']],
      [{ web3formsClave: 'mi clave' }, 'clave-invalida', ['web3formsClave', 'mal copiada', '1a2b3c4d-5e6f-7a8b-9c0d-1e2f3a4b5c6d']],
      [{ web3formsClave: 'YOUR_ACCESS_KEY_HERE' }, 'clave-invalida', ['mal copiada']], // la del ejemplo: responde «éxito» y no manda nada
      [{ web3formsClave: CLAVE.slice(1) }, 'clave-invalida', ['mal copiada']], // le falta la primera letra
      [{ web3formsClave: CLAVE.slice(0, -1) }, 'clave-invalida', ['mal copiada']],
      [{ web3formsClave: CLAVE.replace(/-/g, '') }, 'clave-invalida', ['mal copiada']],
      [{ web3formsClave: CLAVE.replace('4c1f', 'zzzz') }, 'clave-invalida', ['mal copiada']],
      [{ web3formsClave: 'w3f_live_a1B2c3D4e5F6' }, 'clave-invalida', ['es secreta', 'Access Key']],
      [{ web3formsClave: `Access Key: ${CLAVE} / API Key: W3F_live_a1B2c3` }, 'clave-invalida', ['es secreta', 'Access Key']],
      [{ web3formsClave: `${CLAVE}${CLAVE.replace('4c1f', 'aaaa')}` }, 'clave-invalida', ['más de una clave']], // la nueva y la vieja
      [{ proveedor: 'formsubmit', web3formsClave: CLAVE }, 'falta-correo', ['correo', 'proveedor']],
      [{ proveedor: 'formsubmit', correo: 'tienda.kbal @gmail.com' }, 'correo-invalido', ['tienda.kbal @gmail.com', 'nombre@correo.com']],
      [{ proveedor: 'formsubmit', correo: 'tienda.kbal@gmail,com' }, 'correo-invalido', ['tienda.kbal@gmail,com', 'nombre@correo.com']],
      [{ proveedor: 'formsubmit', correo: 'tienda.kbal@gmail' }, 'correo-invalido', ['tienda.kbal@gmail', 'nombre@correo.com']],
      [{ proveedor: 'formsubmit', correo: 'https://formsubmit.co/x@gmail.com' }, 'correo-invalido', ['nombre@correo.com']],
      [{ proveedor: 'formsubmit', correo: 'tienda.kbalgmail.com' }, 'correo-invalido', ['tienda.kbalgmail.com', 'falta la @']],
      [{ proveedor: 'formsubmit', correo: 'a1b2c' }, 'correo-invalido', ['a1b2c', 'falta la @', 'código']], // menos de 6
      [{ proveedor: 'personalizado', correo: 'pedidos@kbal.com' }, 'falta-url', ['urlPersonalizada']],
      [{ proveedor: 'personalizado', urlPersonalizada: 'http://ejemplo.com' }, 'url-invalida', ['urlPersonalizada', 'https://']],
      [{ proveedor: 'personalizado', urlPersonalizada: 'https://ejemplo.com/pedi dos' }, 'url-invalida', ['urlPersonalizada']],
      [{ proveedor: 'personalizado', urlPersonalizada: 'https://https://ejemplo.com' }, 'url-invalida', ['urlPersonalizada']], // pegada dos veces
      [{ proveedor: 'web3form', web3formsClave: 'clave' }, 'proveedor-desconocido', ['web3form', 'formsubmit', 'web3forms', 'personalizado']],
      [{ proveedor: 'form submit', correo: 'pedidos@kbal.com' }, 'proveedor-desconocido', ['form submit']],
      [{ proveedor: 'otro', correo: ' \n' }, 'proveedor-desconocido', ['otro']], // no es una demostración: algo escribió
      [{ proveedor: CLAVE, web3formsClave: '' }, 'proveedor-desconocido', ['tu clave va en "web3formsClave"', 'escribe "web3forms"']],
    ];
    for (const [config, motivo, textos] of errores) {
      it(`${mostrar(config)} → error '${motivo}', y el mensaje dice qué corregir`, () => {
        const r = N.revisarPedidos(config);
        assert.deepStrictEqual([r.estado, r.motivo], ['error', motivo]);
        for (const texto of textos) assert.ok(r.mensaje.includes(texto), r.mensaje);
      });
    }

    it('un dato larguísimo o con saltos de línea no desborda el mensaje', () => {
      const largo = `a\n${'x'.repeat(5000)}@`;
      for (const config of [{ web3formsClave: largo }, { proveedor: 'formsubmit', correo: largo }]) {
        const { mensaje } = N.revisarPedidos(config);
        assert.ok(mensaje.length < 250 && !mensaje.includes('\n'), mensaje);
      }
    });

    it('la clave secreta de Web3Forms no se repite en el mensaje, que está a la vista de todos', () => {
      assert.ok(!N.revisarPedidos({ web3formsClave: 'w3f_live_a1B2c3D4e5F6' }).mensaje.includes('a1B2c3'));
    });

    it('construirEnvio y pedidosConfigurados dicen siempre lo mismo', () => {
      const MODOS = { lista: 'real', demo: 'demo', error: 'error' };
      const vistos = new Set();
      for (const [proveedor, correo, web3formsClave, urlPersonalizada] of combinaciones([
        [undefined, 'formsubmit', ' WEB3FORMS', 'personalizado', 'otro', 5],
        ['', ' pedidos@kbal.com ', 'pedidos@kbal', 'a1b2c3d4', 'abc', null],
        ['', CLAVE, 'mi clave', {}],
        [undefined, 'https://ejemplo.com/x', 'http://ejemplo.com', '  '],
      ])) {
        const config = { proveedor, correo, web3formsClave, urlPersonalizada };
        const revision = N.revisarPedidos(config);
        vistos.add(revision.motivo);
        assert.strictEqual(N.pedidosConfigurados(config), revision.estado === 'lista', mostrar(config));
        for (const pedido of [PEDIDO, null]) {
          const envio = N.construirEnvio(pedido, config);
          assert.strictEqual(envio.modo, MODOS[revision.estado], mostrar(config));
          if (envio.modo === 'real') continue;
          assert.strictEqual(envio.motivo, revision.motivo, mostrar(config));
          assert.strictEqual(envio.mensaje || '', revision.mensaje, mostrar(config));
        }
      }
      assert.equal(vistos.size, 9, [...vistos].join()); // salieron los 9 motivos, contando el vacío de «lista»
    });

    it('nunca lanza, y no modifica la configuración (ni congelada)', () => {
      for (const config of BASURA) igual(sinLanzar('revisarPedidos', [config]), DEMO, mostrar(config));
      for (const [proveedor, correo, web3formsClave] of combinaciones([BASURA, BASURA, BASURA])) {
        const r = sinLanzar('revisarPedidos', [{ proveedor, correo, web3formsClave }]);
        assert.ok(['demo', 'error', 'lista'].includes(r.estado));
        assert.strictEqual(r.mensaje !== '', r.estado === 'error', mostrar(r));
      }
      comprobarQueNoMuta('revisarPedidos', () => [{ proveedor: ' Web3Forms ', correo: 'x', web3formsClave: ' mi clave ' }]);
    });
  });

  describe('construirEnvio: formsubmit', () => {
    const CONFIG = congelar({ proveedor: 'formsubmit', correo: 'pedidos@kbal.com' });
    const ESPERADO = {
      proveedor: 'formsubmit',
      url: 'https://formsubmit.co/ajax/pedidos%40kbal.com',
      cabeceras: CABECERAS_FORMULARIO,
      cuerpo: CUERPO_FORMSUBMIT,
    };

    it('devuelve modo real, la URL de FormSubmit, POST y cabeceras de formulario', () => {
      comprobarEnvioReal(N.construirEnvio(PEDIDO, CONFIG), ESPERADO);
    });

    it('va como un formulario común: tildes, saltos de línea, & y = bien escapados, y espacios fijos en los nombres', () => {
      const raro = Object.assign(clonar(PEDIDO), {
        cliente: Object.assign(clonar(PEDIDO.cliente), { direccion: 'Casa 5 & 6 = "A+B" 100%', referencia: 'Portón \ud83d azul' })
      });
      const { body } = N.construirEnvio(raro, CONFIG).opciones;
      assert.match(body, /^[\w%=&.!~*'()-]+$/, 'solo caracteres que no se pierden en el camino');
      assert.ok(body.includes('&Correo%C2%A0electr%C3%B3nico=ana%40correo.com&'), body);
      assert.ok(body.includes('&Direcci%C3%B3n=Casa%205%20%26%206%20%3D%20%22A%2BB%22%20100%25&'), body);
      assert.strictEqual(new URLSearchParams(body).get('Dirección'), 'Casa 5 & 6 = "A+B" 100%');
      assert.strictEqual(new URLSearchParams(body).get('Punto\u00a0de\u00a0referencia'), 'Portón \ufffd azul'); // medio emoji
    });

    it('el cuerpo lleva _subject, _template, _captcha, _replyto y los 16 campos, en ese orden', () => {
      const cuerpo = leerCuerpo(N.construirEnvio(PEDIDO, CONFIG));
      assert.deepStrictEqual(Object.keys(cuerpo), ['_subject', '_template', '_captcha', '_replyto', ...ORDEN_CAMPOS]);
      assert.strictEqual(cuerpo._subject, ASUNTO);
      assert.strictEqual(cuerpo._template, 'table');
      assert.strictEqual(cuerpo._captcha, 'false');
      assert.strictEqual(cuerpo._replyto, 'ana@correo.com');
    });

    for (const clave of ORDEN_CAMPOS) {
      it(`campo «${clave}» = ${mostrar(CAMPOS[clave])}`, () => {
        const cuerpo = leerCuerpo(N.construirEnvio(PEDIDO, CONFIG));
        assert.strictEqual(cuerpo[clave], CAMPOS[clave]);
      });
    }

    it('Indicaciones vacías → «—»; Unidades es texto; Total con formato de precio', () => {
      const cuerpo = leerCuerpo(N.construirEnvio(PEDIDO_SIMPLE, CONFIG));
      assert.deepStrictEqual(Object.keys(cuerpo), ['_subject', '_template', '_captcha', '_replyto', ...ORDEN_CAMPOS]);
      assert.deepStrictEqual(cuerpo, {
        '_subject': 'Nuevo pedido TIENDA-261231-Z9Z9 · Ana Pérez · $25.98',
        '_template': 'table',
        '_captcha': 'false',
        '_replyto': 'ana@correo.com',
        'Pedido': 'TIENDA-261231-Z9Z9',
        'Fecha': '31/12/2026 21:30 (hora de El Salvador)',
        'Nombre': 'Ana',
        'Apellido': 'Pérez',
        'Teléfono': '+503 7123-4567',
        'Correo electrónico': 'ana@correo.com',
        'Departamento': 'San Salvador',
        'Ciudad': 'Soyapango',
        'Dirección': 'Col. Escalón, pasaje 3, casa 5',
        'Punto de referencia': 'Frente a la farmacia',
        'Indicaciones': RAYA,
        'Productos': '2 × Mouse inalámbrico ergonómico — $25.98',
        'Unidades': '2',
        'Envío': 'Gratis',
        'Forma de pago': 'Pago contra entrega',
        'Total a cobrar': '$25.98',
      });
    });

    it('el destino puede ser el código o alias de FormSubmit', () => {
      const envio = N.construirEnvio(PEDIDO, { proveedor: 'formsubmit', correo: 'a1b2c3d4e5f6' });
      comprobarEnvioReal(envio, Object.assign({}, ESPERADO, { url: 'https://formsubmit.co/ajax/a1b2c3d4e5f6' }));
    });

    it('limpia el destino y lo codifica con encodeURIComponent', () => {
      assert.strictEqual(
        N.construirEnvio(PEDIDO, { proveedor: 'formsubmit', correo: '  pedidos@kbal.com \n' }).url,
        'https://formsubmit.co/ajax/pedidos%40kbal.com'
      );
      assert.strictEqual(
        N.construirEnvio(PEDIDO, { proveedor: 'formsubmit', correo: 'mi+tienda@kbal.com' }).url,
        'https://formsubmit.co/ajax/mi%2Btienda%40kbal.com'
      );
    });

    it('no distingue mayúsculas ni espacios en el proveedor', () => {
      for (const proveedor of ['FormSubmit', '  FORMSUBMIT  ', 'formsubmit\n']) {
        comprobarEnvioReal(N.construirEnvio(PEDIDO, { proveedor, correo: 'pedidos@kbal.com' }), ESPERADO);
      }
    });

    it('ignora la configuración de los otros proveedores', () => {
      const config = { proveedor: 'formsubmit', correo: 'pedidos@kbal.com', web3formsClave: 'clave', urlPersonalizada: 'https://ejemplo.com/pedidos' };
      comprobarEnvioReal(N.construirEnvio(PEDIDO, config), ESPERADO);
    });

    for (const correo of [undefined, null, '', '   ', '\n\t']) {
      it(`sin destino (correo ${mostrar(correo)}) → { modo: 'demo', motivo: 'sin-configurar' }`, () => {
        igual(N.construirEnvio(PEDIDO, { proveedor: 'formsubmit', correo }), DEMO_SIN_CONFIGURAR);
        // Con los datos de otro servicio ya no es una demostración: así los pedidos no llegarían
        comprobarEnvioConError(
          N.construirEnvio(PEDIDO, { proveedor: 'formsubmit', correo, web3formsClave: CLAVE, urlPersonalizada: 'https://ejemplo.com' }),
          'falta-correo'
        );
      });
    }
  });

  describe('construirEnvio: web3forms', () => {
    const CONFIG = congelar({ proveedor: 'web3forms', web3formsClave: CLAVE });
    const ESPERADO = {
      proveedor: 'web3forms',
      url: 'https://api.web3forms.com/submit',
      cabeceras: CABECERAS_JSON,
      cuerpo: CUERPO_WEB3FORMS,
      respaldo: RESPALDO_WEB3FORMS,
    };

    it('devuelve modo real, la URL de Web3Forms, POST y cabeceras JSON', () => {
      comprobarEnvioReal(N.construirEnvio(PEDIDO, CONFIG), ESPERADO);
    });

    it('el cuerpo lleva access_key, subject, from_name, replyto y los 16 campos, en ese orden', () => {
      const cuerpo = JSON.parse(N.construirEnvio(PEDIDO, CONFIG).opciones.body);
      assert.deepStrictEqual(Object.keys(cuerpo), ['access_key', 'subject', 'from_name', 'replyto', ...ORDEN_CAMPOS]);
      assert.strictEqual(cuerpo.access_key, CLAVE);
      assert.strictEqual(cuerpo.subject, ASUNTO);
      assert.strictEqual(cuerpo.from_name, `Kbal ${PUNTO_MEDIO} Pedidos`);
      assert.strictEqual(cuerpo.replyto, 'ana@correo.com');
      for (const clave of ORDEN_CAMPOS) assert.strictEqual(cuerpo[clave], CAMPOS[clave], clave);
    });

    it('respaldo: los mismos datos en el mismo orden, con nombres sin tildes', () => {
      for (const pedido of [PEDIDO, PEDIDO_SIMPLE, { ...PEDIDO, reemplaza: 'KB-261226-BBBB, KB-261226-CCCC' }, {}, null]) {
        const { opciones, respaldo } = N.construirEnvio(pedido, CONFIG);
        assert.deepStrictEqual(Object.values(respaldo), Object.values(JSON.parse(opciones.body)));
        for (const nombre of Object.keys(respaldo)) assert.match(nombre, /^[\x20-\x7e]+$/);
      }
    });

    it('from_name usa el nombre de tienda del pedido; Indicaciones vacías → «—»', () => {
      const cuerpo = JSON.parse(N.construirEnvio(PEDIDO_SIMPLE, CONFIG).opciones.body);
      assert.strictEqual(cuerpo.from_name, 'Mi Tiendita · Pedidos');
      assert.strictEqual(cuerpo.subject, 'Nuevo pedido TIENDA-261231-Z9Z9 · Ana Pérez · $25.98');
      assert.strictEqual(cuerpo.Indicaciones, RAYA);
      assert.strictEqual(cuerpo.Unidades, '2');
    });

    it('es el proveedor por defecto (vacío, ausente o null) y no distingue mayúsculas ni espacios', () => {
      for (const proveedor of [undefined, null, '', '   ', 'web3forms', 'Web3Forms', '  WEB3FORMS ', 'web3forms\n']) {
        comprobarEnvioReal(N.construirEnvio(PEDIDO, { proveedor, web3formsClave: CLAVE }), ESPERADO);
      }
      comprobarEnvioReal(N.construirEnvio(PEDIDO, { web3formsClave: CLAVE }), ESPERADO);
    });

    for (const escrita of [`  ${CLAVE}\n`, `"${CLAVE}"`, `Access Key: ${CLAVE}`, `Tu clave es ${CLAVE}, guárdala.`, `\u200b${CLAVE}`]) {
      it(`de ${mostrar(escrita)} manda solo la clave`, () => {
        comprobarEnvioReal(N.construirEnvio(PEDIDO, { web3formsClave: escrita }), ESPERADO);
      });
    }

    it('ignora la configuración de los otros proveedores', () => {
      const config = { proveedor: 'web3forms', web3formsClave: CLAVE, correo: 'pedidos@kbal.com', urlPersonalizada: 'https://ejemplo.com/pedidos' };
      comprobarEnvioReal(N.construirEnvio(PEDIDO, config), ESPERADO);
    });

    for (const clave of [undefined, null, '', '   ']) {
      it(`sin clave (${mostrar(clave)}) → { modo: 'demo', motivo: 'sin-configurar' }`, () => {
        igual(N.construirEnvio(PEDIDO, { proveedor: 'web3forms', web3formsClave: clave }), DEMO_SIN_CONFIGURAR);
        igual(N.construirEnvio(PEDIDO, { web3formsClave: clave }), DEMO_SIN_CONFIGURAR);
        comprobarEnvioConError(
          N.construirEnvio(PEDIDO, { proveedor: 'web3forms', web3formsClave: clave, correo: 'pedidos@kbal.com', urlPersonalizada: 'https://ejemplo.com' }),
          'falta-clave'
        );
      });
    }

    for (const config of [null, undefined, {}]) {
      it(`configPedidos ${mostrar(config)} → { modo: 'demo', motivo: 'sin-configurar' }`, () => {
        igual(N.construirEnvio(PEDIDO, config), DEMO_SIN_CONFIGURAR);
      });
    }

    it('sin segundo argumento → modo demo', () => {
      igual(N.construirEnvio(PEDIDO), DEMO_SIN_CONFIGURAR);
    });
  });

  describe('construirEnvio: personalizado', () => {
    const URL_PROPIA = 'https://script.google.com/macros/s/ABC123/exec';
    const CONFIG = congelar({ proveedor: 'personalizado', urlPersonalizada: URL_PROPIA });
    const ESPERADO = {
      proveedor: 'personalizado',
      url: URL_PROPIA,
      cabeceras: { 'Content-Type': 'text/plain;charset=utf-8' },
      cuerpo: { asunto: ASUNTO, texto: TEXTO_PEDIDO, pedido: PEDIDO },
    };

    it('devuelve modo real, la URL propia, POST y Content-Type text/plain (sin Accept)', () => {
      const envio = N.construirEnvio(PEDIDO, CONFIG);
      comprobarEnvioReal(envio, ESPERADO);
      assert.deepStrictEqual(Object.keys(envio.opciones.headers), ['Content-Type']);
    });

    it('el cuerpo lleva asunto, texto y el pedido completo, en ese orden', () => {
      const cuerpo = JSON.parse(N.construirEnvio(PEDIDO, CONFIG).opciones.body);
      assert.deepStrictEqual(Object.keys(cuerpo), ['asunto', 'texto', 'pedido']);
      assert.strictEqual(cuerpo.asunto, ASUNTO);
      assert.strictEqual(cuerpo.texto, TEXTO_PEDIDO);
      igual(cuerpo.pedido, PEDIDO);
    });

    it('limpia la URL y no distingue mayúsculas ni espacios en el proveedor', () => {
      for (const proveedor of ['personalizado', 'Personalizado', ' PERSONALIZADO ']) {
        comprobarEnvioReal(N.construirEnvio(PEDIDO, { proveedor, urlPersonalizada: `  ${URL_PROPIA} \n` }), ESPERADO);
      }
    });

    for (const url of [undefined, null, '', '   ']) {
      it(`sin URL (${mostrar(url)}) → demostración, o error si hay datos de otro servicio`, () => {
        igual(N.construirEnvio(PEDIDO, { proveedor: 'personalizado', urlPersonalizada: url }), DEMO_SIN_CONFIGURAR);
        comprobarEnvioConError(
          N.construirEnvio(PEDIDO, { proveedor: 'personalizado', urlPersonalizada: url, correo: 'pedidos@kbal.com', web3formsClave: 'clave' }),
          'falta-url'
        );
      });
    }

    for (const url of ['http://ejemplo.com/pedidos', 'ejemplo.com/pedidos', 'ftp://ejemplo.com', '//ejemplo.com', 'javascript:alert(1)', 'https:/ejemplo.com', 'https://', 'mi https://ejemplo.com']) {
      it(`URL ${mostrar(url)} (no empieza con https://) → { modo: 'error', motivo: 'url-invalida' }`, () => {
        comprobarEnvioConError(N.construirEnvio(PEDIDO, { proveedor: 'personalizado', urlPersonalizada: url }), 'url-invalida');
      });
    }
  });

  describe('construirEnvio: otros casos', () => {
    for (const proveedor of ['mailchimp', 'correo', 'form-submit', 'web3', 'personalizada', 'smtp']) {
      it(`proveedor ${mostrar(proveedor)} (no existe) → error, aunque lo demás esté bien o vacío`, () => {
        const config = { proveedor, correo: 'pedidos@kbal.com', web3formsClave: CLAVE, urlPersonalizada: 'https://ejemplo.com/pedidos' };
        comprobarEnvioConError(N.construirEnvio(PEDIDO, config), 'proveedor-desconocido');
        comprobarEnvioConError(N.construirEnvio(PEDIDO, { proveedor }), 'proveedor-desconocido');
      });
    }

    it('saber si la tienda está en demostración o mal configurada no requiere un pedido', () => {
      for (const pedido of [null, undefined]) {
        igual(sinLanzar('construirEnvio', [pedido, null]), DEMO_SIN_CONFIGURAR);
        igual(sinLanzar('construirEnvio', [pedido, {}]), DEMO_SIN_CONFIGURAR);
        igual(sinLanzar('construirEnvio', [pedido, { proveedor: 'formsubmit', correo: '' }]), DEMO_SIN_CONFIGURAR);
        igual(sinLanzar('construirEnvio', [pedido, { proveedor: 'web3forms', web3formsClave: '' }]), DEMO_SIN_CONFIGURAR);
        igual(sinLanzar('construirEnvio', [pedido, { proveedor: 'personalizado', urlPersonalizada: '' }]), DEMO_SIN_CONFIGURAR);
        comprobarEnvioConError(sinLanzar('construirEnvio', [pedido, { proveedor: 'otro', correo: 'pedidos@kbal.com' }]), 'proveedor-desconocido');
      }
    });

    it('no modifica el pedido ni la configuración (ni congelados)', () => {
      comprobarQueNoMuta('construirEnvio', () => [clonar(PEDIDO), { proveedor: ' FormSubmit ', correo: ' pedidos@kbal.com ' }]);
      comprobarQueNoMuta('construirEnvio', () => [clonar(PEDIDO), { proveedor: 'web3forms', web3formsClave: ` ${CLAVE} ` }]);
      comprobarQueNoMuta('construirEnvio', () => [clonar(PEDIDO), { proveedor: 'personalizado', urlPersonalizada: 'https://ejemplo.com/pedidos' }]);
      comprobarQueNoMuta('construirEnvio', () => [clonar(PEDIDO), { proveedor: 'otro' }]);
      comprobarQueNoMuta('construirEnvio', () => [clonar(PEDIDO), {}]);
    });

    it('nunca lanza: configuración con cualquier forma → modo demo', () => {
      for (const config of BASURA) {
        igual(sinLanzar('construirEnvio', [PEDIDO, config]), DEMO_SIN_CONFIGURAR, mostrar(config));
      }
    });

    it('nunca lanza: cada campo de la configuración con cualquier valor', () => {
      for (const valor of BASURA) {
        const vacio = normalizarSegunContrato(valor) === '';
        assert.equal(sinLanzar('construirEnvio', [PEDIDO, { proveedor: valor }]).modo, vacio ? 'demo' : 'error', mostrar(valor));
        for (const config of [
          { proveedor: 'formsubmit', correo: valor },
          { proveedor: 'web3forms', web3formsClave: valor },
          { proveedor: 'personalizado', urlPersonalizada: valor },
        ]) {
          const envio = sinLanzar('construirEnvio', [PEDIDO, config]);
          assert.ok((vacio ? ['demo'] : ['real', 'error']).includes(envio.modo), mostrar(config));
        }
      }
    });
  });

  describe('«Reemplaza al pedido» en el correo', () => {
    const SERVICIOS = [{ web3formsClave: CLAVE }, { proveedor: 'formsubmit', correo: 'pedidos@kbal.com' }];
    const camposDe = (pedido, config) => Object.entries(leerCuerpo(N.construirEnvio(pedido, config))).slice(4);
    const pedidoCon = (reemplaza) => N.crearPedido(Object.assign(crearDatosDelPedido(), { reemplaza }));

    it('va justo después de «Pedido»', () => {
      const [primero, ...resto] = Object.entries(CAMPOS);
      for (const config of SERVICIOS) {
        assert.deepStrictEqual(camposDe(pedidoCon('KB-261226-BBBB'), config), [primero, ['Reemplaza al pedido', 'KB-261226-BBBB'], ...resto]);
      }
    });

    it('no aparece si el pedido no reemplaza a ninguno', () => {
      for (const config of SERVICIOS) assert.deepStrictEqual(camposDe(pedidoCon(''), config), Object.entries(CAMPOS));
    });

    it('un servidor propio lo recibe en el texto y en el pedido', () => {
      const cuerpo = JSON.parse(N.construirEnvio(pedidoCon('KB-261226-BBBB'), {
        proveedor: 'personalizado', urlPersonalizada: 'https://ejemplo.com/pedidos',
      }).opciones.body);
      assert.ok(cuerpo.texto.includes('\nReemplaza al pedido: KB-261226-BBBB\n'));
      assert.strictEqual(cuerpo.pedido.reemplaza, 'KB-261226-BBBB');
    });
  });

  describe('Productos en el correo', () => {
    const conLineas = (cantidad) => Object.assign(clonar(PEDIDO), {
      lineas: Array.from({ length: cantidad }, (_, i) => ({
        id: `p-${i + 1}`, nombre: `Producto ${i + 1}`, opcionesTexto: '', cantidad: i + 1, precioUnitario: 100, subtotal: (i + 1) * 100,
      })),
    });
    const campoProductos = (pedido, config) => leerCuerpo(N.construirEnvio(pedido, config)).Productos;
    const SERVICIOS = [{ web3formsClave: CLAVE }, { proveedor: 'formsubmit', correo: 'pedidos@kbal.com' }];

    it('un solo producto: el renglón tal cual, sin viñeta', () => {
      for (const config of SERVICIOS) assert.strictEqual(campoProductos(conLineas(1), config), '1 × Producto 1 — $1.00');
    });

    it('varios productos: cada renglón con viñeta, para distinguirlos aunque el correo junte los renglones', () => {
      for (const config of SERVICIOS) {
        assert.strictEqual(
          campoProductos(conLineas(3), config),
          '• 1 × Producto 1 — $1.00\n• 2 × Producto 2 — $2.00\n• 3 × Producto 3 — $3.00'
        );
      }
    });

    it('el texto para WhatsApp y «copiar pedido» no cambia (sin viñetas)', () => {
      assert.ok(N.textoPedido(conLineas(2)).includes('PRODUCTOS\n1 × Producto 1 — $1.00\n2 × Producto 2 — $2.00\n'));
    });
  });

  describe('pedidosConfigurados', () => {
    it('true solo cuando construirEnvio enviaría de verdad', () => {
      const casos = [
        [{ web3formsClave: CLAVE }, true],
        [{ proveedor: ' Web3Forms ', web3formsClave: CLAVE }, true],
        [{ proveedor: 'formsubmit', correo: 'pedidos@kbal.com' }, true],
        [{ proveedor: 'formsubmit', correo: 'a1b2c3d4e5f6' }, true],
        [{ proveedor: 'personalizado', urlPersonalizada: 'https://ejemplo.com/pedidos' }, true],
        [{ proveedor: 'formsubmit', correo: '' }, false],
        [{ proveedor: 'formsubmit', correo: '   ' }, false],
        [{ correo: 'pedidos@kbal.com' }, false],
        [{ web3formsClave: 'clave' }, false],
        [{ proveedor: 'personalizado', urlPersonalizada: 'http://ejemplo.com/pedidos' }, false],
        [{ proveedor: 'otro', correo: 'pedidos@kbal.com' }, false],
        [{}, false], [null, false], [undefined, false],
      ];
      for (const [config, esperado] of casos) {
        assert.strictEqual(N.pedidosConfigurados(config), esperado, mostrar(config));
        assert.strictEqual(N.construirEnvio(PEDIDO, config).modo === 'real', esperado, mostrar(config));
      }
    });

    it('nunca lanza y siempre devuelve verdadero o falso', () => {
      for (const config of BASURA) assert.strictEqual(sinLanzar('pedidosConfigurados', [config]), false, mostrar(config));
      for (const valor of BASURA) {
        assert.strictEqual(typeof sinLanzar('pedidosConfigurados', [{ proveedor: valor }]), 'boolean', mostrar(valor));
        assert.strictEqual(typeof sinLanzar('pedidosConfigurados', [{ correo: valor }]), 'boolean', mostrar(valor));
      }
    });
  });

  describe('interpretarRespuesta', () => {
    const ACTIVACION = 'This form needs Activation. We\'ve sent you an email containing an "Activate Form" link.';
    const CLAVE_MALA = 'Invalid Form ID/Access Key! Please double check for extra space!';
    const casos = [
      // [proveedor, estado HTTP, cuerpo, { ok, motivo, mensaje }]

      // --- formsubmit: success puede llegar como cadena o como booleano ---
      ['formsubmit', 200, { success: 'true', message: 'The form was submitted successfully.' }, { ok: true, motivo: '', mensaje: 'The form was submitted successfully.' }],
      ['formsubmit', 200, { success: true }, { ok: true, motivo: '', mensaje: '' }],
      ['formsubmit', 200, { success: 'True' }, { ok: true, motivo: '', mensaje: '' }],
      ['formsubmit', 200, { success: 'TRUE', message: 'ok' }, { ok: true, motivo: '', mensaje: 'ok' }],
      ['formsubmit', 201, { success: 'true' }, { ok: true, motivo: '', mensaje: '' }],
      ['formsubmit', 299, { success: 'true' }, { ok: true, motivo: '', mensaje: '' }],
      ['formsubmit', 200, { success: 'true', message: 'Form activated' }, { ok: true, motivo: '', mensaje: 'Form activated' }], // ok: sin motivo aunque diga "activ"
      ['formsubmit', 200, { success: 'false', message: ACTIVACION }, { ok: false, motivo: 'activacion', mensaje: ACTIVACION }],
      ['formsubmit', 200, { success: false, message: 'Please ACTIVATE your form' }, { ok: false, motivo: 'activacion', mensaje: 'Please ACTIVATE your form' }],
      ['formsubmit', 200, { success: 'false', message: 'Formulario inactivo' }, { ok: false, motivo: 'activacion', mensaje: 'Formulario inactivo' }],
      ['formsubmit', 500, { success: 'false', message: 'needs activation' }, { ok: false, motivo: 'activacion', mensaje: 'needs activation' }], // activación antes que servidor
      ['formsubmit', 0, { message: 'Activate' }, { ok: false, motivo: 'activacion', mensaje: 'Activate' }],
      ['formsubmit', 200, { success: 'false', message: 'Otro problema' }, { ok: false, motivo: 'rechazado', mensaje: 'Otro problema' }],
      ['formsubmit', 200, { success: 'false' }, { ok: false, motivo: 'rechazado', mensaje: '' }],
      ['formsubmit', 200, { success: false }, { ok: false, motivo: 'rechazado', mensaje: '' }],
      ['formsubmit', 200, { success: 'yes' }, { ok: false, motivo: 'rechazado', mensaje: '' }],
      ['formsubmit', 200, { success: 1 }, { ok: false, motivo: 'rechazado', mensaje: '' }],
      ['formsubmit', 200, {}, { ok: false, motivo: 'rechazado', mensaje: '' }],
      ['formsubmit', 200, null, { ok: false, motivo: 'rechazado', mensaje: '' }], // la respuesta no era JSON
      ['formsubmit', 200, undefined, { ok: false, motivo: 'rechazado', mensaje: '' }],
      ['formsubmit', 300, { success: 'true' }, { ok: false, motivo: 'rechazado', mensaje: '' }],
      ['formsubmit', 404, { success: 'true', message: 'Not found' }, { ok: false, motivo: 'rechazado', mensaje: 'Not found' }],
      ['formsubmit', 429, null, { ok: false, motivo: 'rechazado', mensaje: '' }],
      ['formsubmit', 499, null, { ok: false, motivo: 'rechazado', mensaje: '' }],
      ['formsubmit', 500, { success: 'true' }, { ok: false, motivo: 'servidor', mensaje: '' }],
      ['formsubmit', 503, null, { ok: false, motivo: 'servidor', mensaje: '' }],
      ['formsubmit', 199, { success: 'true' }, { ok: false, motivo: 'servidor', mensaje: '' }],
      ['formsubmit', 0, null, { ok: false, motivo: 'servidor', mensaje: '' }], // sin respuesta

      // --- web3forms ---
      ['web3forms', 200, { success: true, message: 'Email sent successfully!' }, { ok: true, motivo: '', mensaje: 'Email sent successfully!' }],
      ['web3forms', 200, { success: true }, { ok: true, motivo: '', mensaje: '' }],
      ['web3forms', 204, { success: true }, { ok: true, motivo: '', mensaje: '' }],
      ['web3forms', 200, { success: 'true' }, { ok: true, motivo: '', mensaje: '' }],
      ['web3forms', 200, { success: 1 }, { ok: false, motivo: 'rechazado', mensaje: '' }],
      ['web3forms', 400, { success: false, message: CLAVE_MALA }, { ok: false, motivo: 'clave', mensaje: CLAVE_MALA }],
      ['web3forms', 200, { success: false, message: 'Invalid access key' }, { ok: false, motivo: 'clave', mensaje: 'Invalid access key' }],
      ['web3forms', 429, { success: false, message: 'Too many requests for this access key' }, { ok: false, motivo: 'rechazado', mensaje: 'Too many requests for this access key' }],
      ['web3forms', 403, { success: false, message: 'This domain is not allowed' }, { ok: false, motivo: 'rechazado', mensaje: 'This domain is not allowed' }],
      ['web3forms', 200, {}, { ok: false, motivo: 'rechazado', mensaje: '' }],
      ['web3forms', 200, null, { ok: false, motivo: 'rechazado', mensaje: '' }],
      ['web3forms', 400, { success: false, message: 'Please activate your access key' }, { ok: false, motivo: 'rechazado', mensaje: 'Please activate your access key' }], // "activacion" es solo de formsubmit
      ['web3forms', 401, { success: true }, { ok: false, motivo: 'rechazado', mensaje: '' }],
      ['web3forms', 500, { success: true }, { ok: false, motivo: 'servidor', mensaje: '' }],
      ['web3forms', 502, null, { ok: false, motivo: 'servidor', mensaje: '' }],
      ['web3forms', 0, null, { ok: false, motivo: 'servidor', mensaje: '' }],

      // --- personalizado (y cualquier otro): tiene que contestar que sí, con ok o success, y ninguno en false ---
      ['personalizado', 200, { ok: true, message: 'Recibido' }, { ok: true, motivo: '', mensaje: 'Recibido' }],
      ['personalizado', 200, { success: true }, { ok: true, motivo: '', mensaje: '' }],
      ['personalizado', 200, { ok: 'true' }, { ok: true, motivo: '', mensaje: '' }],
      ['personalizado', 201, { success: 'True' }, { ok: true, motivo: '', mensaje: '' }],
      ['personalizado', 299, { ok: true, success: true }, { ok: true, motivo: '', mensaje: '' }],
      ['personalizado', 200, null, { ok: false, motivo: 'rechazado', mensaje: '' }], // una página de error que contesta 200
      ['personalizado', 200, {}, { ok: false, motivo: 'rechazado', mensaje: '' }],
      ['personalizado', 200, { success: 'false' }, { ok: false, motivo: 'rechazado', mensaje: '' }],
      ['personalizado', 200, { ok: 0 }, { ok: false, motivo: 'rechazado', mensaje: '' }],
      ['personalizado', 200, { ok: 1 }, { ok: false, motivo: 'rechazado', mensaje: '' }],
      ['personalizado', 200, { error: 'Hoja no encontrada' }, { ok: false, motivo: 'rechazado', mensaje: '' }],
      ['personalizado', 200, 'OK', { ok: false, motivo: 'rechazado', mensaje: '' }],
      ['personalizado', 200, true, { ok: false, motivo: 'rechazado', mensaje: '' }],
      ['personalizado', 200, [1, 2], { ok: false, motivo: 'rechazado', mensaje: '' }],
      ['personalizado', 204, null, { ok: false, motivo: 'rechazado', mensaje: '' }],
      ['personalizado', 299, undefined, { ok: false, motivo: 'rechazado', mensaje: '' }],
      ['personalizado', 200, { ok: false }, { ok: false, motivo: 'rechazado', mensaje: '' }],
      ['personalizado', 200, { success: false, message: 'Hoja llena' }, { ok: false, motivo: 'rechazado', mensaje: 'Hoja llena' }],
      ['personalizado', 200, { ok: true, success: false }, { ok: false, motivo: 'rechazado', mensaje: '' }],
      ['personalizado', 200, { ok: false, success: true }, { ok: false, motivo: 'rechazado', mensaje: '' }],
      ['personalizado', 200, { ok: true, success: 'false' }, { ok: false, motivo: 'rechazado', mensaje: '' }],
      ['personalizado', 200, { ok: 'false', success: true }, { ok: false, motivo: 'rechazado', mensaje: '' }],
      ['personalizado', 400, { ok: false, message: CLAVE_MALA }, { ok: false, motivo: 'rechazado', mensaje: CLAVE_MALA }],
      ['personalizado', 200, { ok: false, message: 'Falta activar el servicio' }, { ok: false, motivo: 'rechazado', mensaje: 'Falta activar el servicio' }], // "activacion" es solo de formsubmit
      ['personalizado', 302, null, { ok: false, motivo: 'rechazado', mensaje: '' }],
      ['personalizado', 403, { ok: true }, { ok: false, motivo: 'rechazado', mensaje: '' }],
      ['personalizado', 500, null, { ok: false, motivo: 'servidor', mensaje: '' }],
      ['personalizado', 599, { ok: true }, { ok: false, motivo: 'servidor', mensaje: '' }],
      ['personalizado', 100, null, { ok: false, motivo: 'servidor', mensaje: '' }],
      ['personalizado', 0, null, { ok: false, motivo: 'servidor', mensaje: '' }],
      ['otro-servicio', 200, { ok: true }, { ok: true, motivo: '', mensaje: '' }],
      ['otro-servicio', 200, null, { ok: false, motivo: 'rechazado', mensaje: '' }],
      ['otro-servicio', 200, { success: false }, { ok: false, motivo: 'rechazado', mensaje: '' }],
      ['otro-servicio', 0, null, { ok: false, motivo: 'servidor', mensaje: '' }],
      [undefined, 200, { message: 'ok' }, { ok: false, motivo: 'rechazado', mensaje: 'ok' }],
      [undefined, 500, null, { ok: false, motivo: 'servidor', mensaje: '' }],

      // --- mensaje: solo si cuerpo.message es una cadena ---
      ['personalizado', 200, { ok: true, message: 404 }, { ok: true, motivo: '', mensaje: '' }],
      ['personalizado', 200, { ok: true, message: null }, { ok: true, motivo: '', mensaje: '' }],
      ['personalizado', 200, { ok: true, message: { texto: 'no' } }, { ok: true, motivo: '', mensaje: '' }],
      ['personalizado', 200, { ok: true, message: ['activar'] }, { ok: true, motivo: '', mensaje: '' }],
      ['personalizado', 200, { ok: true, message: '' }, { ok: true, motivo: '', mensaje: '' }],
      ['formsubmit', 200, { success: 'false', message: ['activation'] }, { ok: false, motivo: 'rechazado', mensaje: '' }], // message no es cadena
    ];
    for (const [proveedor, estado, cuerpo, esperado] of casos) {
      it(`${mostrar(proveedor)}, ${estado}, ${mostrar(cuerpo)} → ${mostrar(esperado)}`, () => {
        igual(N.interpretarRespuesta(proveedor, estado, cuerpo), esperado);
      });
    }

    it('no modifica el cuerpo (ni congelado)', () => {
      comprobarQueNoMuta('interpretarRespuesta', () => ['formsubmit', 200, { success: 'false', message: 'needs activation', extra: { a: [1] } }]);
      comprobarQueNoMuta('interpretarRespuesta', () => ['personalizado', 200, { ok: true, message: 'Recibido' }]);
    });

    it('nunca lanza y siempre devuelve { ok, motivo, mensaje } coherente', () => {
      const proveedores = ['formsubmit', 'web3forms', 'personalizado', ...BASURA];
      const estados = [200, 204, 404, 500, 0, ...BASURA];
      for (const [proveedor, estado, cuerpo] of combinaciones([proveedores, estados, BASURA])) {
        const contexto = mostrar([proveedor, estado, cuerpo]);
        const r = sinLanzar('interpretarRespuesta', [proveedor, estado, cuerpo]);
        assert.deepStrictEqual(Object.keys(r).sort(), ['mensaje', 'motivo', 'ok'], contexto);
        // Ninguna "basura" trae success, ok ni message: nunca es un éxito, con ningún proveedor
        assert.strictEqual(r.ok, false, contexto);
        assert.strictEqual(r.mensaje, '', contexto);
        if (typeof estado === 'number' && !Number.isNaN(estado)) {
          assert.strictEqual(r.motivo, estado >= 500 || estado < 200 ? 'servidor' : 'rechazado', contexto);
        } else {
          assert.ok(['servidor', 'rechazado'].includes(r.motivo), contexto);
        }
      }
    });
  });

  describe('enlaceWhatsApp', () => {
    const casos = [
      // [[numero, texto], enlace]
      [['7123-4567', 'Hola'], 'https://wa.me/50371234567?text=Hola'], // ejemplo del contrato
      [['71234567', 'Hola'], 'https://wa.me/50371234567?text=Hola'],
      [[71234567, 'Hola'], 'https://wa.me/50371234567?text=Hola'],
      [['+503 7123 4567', 'Hola'], 'https://wa.me/50371234567?text=Hola'], // ya trae el código de país
      [['(503) 2222-3333', 'Hola'], 'https://wa.me/50322223333?text=Hola'],
      [['+1 (202) 555-0123', 'Hola'], 'https://wa.me/12025550123?text=Hola'], // otro país: se deja igual
      [['1234567', 'Hola'], 'https://wa.me/1234567?text=Hola'], // 7 dígitos: se deja igual
      [['7123-4567', 'Hola Kbal'], 'https://wa.me/50371234567?text=Hola%20Kbal'],
      [['7123-4567', '¿Precio?'], 'https://wa.me/50371234567?text=%C2%BFPrecio%3F'],
      [['7123-4567', 'a&b=c #1'], 'https://wa.me/50371234567?text=a%26b%3Dc%20%231'],
      [['7123-4567', ''], 'https://wa.me/50371234567?text='],
      [['7123-4567', undefined], 'https://wa.me/50371234567?text='],
      [['7123-4567', null], 'https://wa.me/50371234567?text='],
      [['7123-4567'], 'https://wa.me/50371234567?text='],
      [['', 'Hola'], ''], // sin dígitos
      [['abc', 'Hola'], ''],
      [['+ - ( )', 'Hola'], ''],
      [[null, 'Hola'], ''],
      [[undefined, 'Hola'], ''],
      [[], ''],
    ];
    for (const [argumentos, enlace] of casos) {
      it(`enlaceWhatsApp(${argumentos.map(mostrar).join(', ')}) → ${mostrar(enlace)}`, () => {
        assert.strictEqual(N.enlaceWhatsApp(...argumentos), enlace);
      });
    }

    it('lleva el texto completo del pedido codificado con encodeURIComponent', () => {
      const enlace = N.enlaceWhatsApp('7123-4567', TEXTO_PEDIDO);
      assert.strictEqual(enlace, `https://wa.me/50371234567?text=${encodeURIComponent(TEXTO_PEDIDO)}`);
      assert.strictEqual(decodeURIComponent(enlace.split('?text=')[1]), TEXTO_PEDIDO);
      assert.doesNotMatch(enlace, /[\s×—·]/);
    });

    it('nunca lanza: devuelve cadena vacía o un enlace de wa.me', () => {
      for (const argumentos of combinaciones([BASURA, BASURA])) {
        const r = sinLanzar('enlaceWhatsApp', argumentos);
        assert.equal(typeof r, 'string', mostrar(argumentos));
        assert.ok(r === '' || /^https:\/\/wa\.me\/\d+\?text=/.test(r), `${mostrar(argumentos)} → ${r}`);
      }
    });
  });

  describe('enlaceCorreo', () => {
    const casos = [
      // [[correo, asunto, cuerpo], enlace]
      [['pedidos@kbal.com', 'Nuevo pedido', 'Hola\nmundo'], 'mailto:pedidos@kbal.com?subject=Nuevo%20pedido&body=Hola%0Amundo'],
      [['  pedidos@kbal.com \n', 'Nuevo pedido', 'Hola'], 'mailto:pedidos@kbal.com?subject=Nuevo%20pedido&body=Hola'], // correo recortado
      [['Pedidos@Kbal.com', 'a&b', 'c=d?e'], 'mailto:Pedidos@Kbal.com?subject=a%26b&body=c%3Dd%3Fe'],
      [['pedidos@kbal.com', '', ''], 'mailto:pedidos@kbal.com?subject=&body='],
      [['pedidos@kbal.com', undefined, undefined], 'mailto:pedidos@kbal.com?subject=&body='],
      [['pedidos@kbal.com', null, null], 'mailto:pedidos@kbal.com?subject=&body='],
      [['pedidos@kbal.com'], 'mailto:pedidos@kbal.com?subject=&body='],
      [['pedidos@kbal.com', 'Solo asunto'], 'mailto:pedidos@kbal.com?subject=Solo%20asunto&body='],
      [['', 'Asunto', 'Cuerpo'], ''],
      [['pedidos@kbal', 'Asunto', 'Cuerpo'], ''],
      [['a1b2c3d4e5f6', 'Asunto', 'Cuerpo'], ''], // el código de FormSubmit no es un correo
      [['pedidos @kbal.com', 'Asunto', 'Cuerpo'], ''],
      [[null, 'Asunto', 'Cuerpo'], ''],
      [[undefined, 'Asunto', 'Cuerpo'], ''],
      [[42, 'Asunto', 'Cuerpo'], ''],
      [[], ''],
    ];
    for (const [argumentos, enlace] of casos) {
      it(`enlaceCorreo(${argumentos.map(mostrar).join(', ')}) → ${mostrar(enlace)}`, () => {
        assert.strictEqual(N.enlaceCorreo(...argumentos), enlace);
      });
    }

    it('lleva el asunto y el texto completo del pedido codificados con encodeURIComponent', () => {
      const enlace = N.enlaceCorreo('pedidos@kbal.com', ASUNTO, TEXTO_PEDIDO);
      assert.strictEqual(
        enlace,
        `mailto:pedidos@kbal.com?subject=${encodeURIComponent(ASUNTO)}&body=${encodeURIComponent(TEXTO_PEDIDO)}`
      );
      const [, consulta] = enlace.split('?');
      const [asunto, cuerpo] = consulta.split('&');
      assert.strictEqual(decodeURIComponent(asunto.replace('subject=', '')), ASUNTO);
      assert.strictEqual(decodeURIComponent(cuerpo.replace('body=', '')), TEXTO_PEDIDO);
    });

    it('nunca lanza: sin un correo válido devuelve cadena vacía', () => {
      for (const argumentos of combinaciones([BASURA, BASURA, BASURA])) {
        assert.strictEqual(sinLanzar('enlaceCorreo', argumentos), '', mostrar(argumentos));
      }
      for (const argumentos of combinaciones([['pedidos@kbal.com'], BASURA, BASURA])) {
        const r = sinLanzar('enlaceCorreo', argumentos);
        assert.ok(r.startsWith('mailto:pedidos@kbal.com?subject='), mostrar(argumentos));
        assert.ok(r.includes('&body='), mostrar(argumentos));
      }
    });
  });
});

// ===========================================================================
// 8. Datos de la tienda
// ===========================================================================

describe('8. Datos de la tienda', () => {
  describe('revisarConfiguracion', () => {
    const COMPLETA = {
      nombreTienda: 'Kbal', lema: 'Todo a tu puerta', prefijoPedido: 'KB', maximoPorProducto: 20,
      pedidos: { proveedor: 'web3forms', web3formsClave: '', correo: '', urlPersonalizada: '' },
      contacto: { whatsapp: '', instagram: '', facebook: '', tiktok: '' },
    };

    for (const config of [COMPLETA, {}, { pedidos: {}, contacto: null }, { maximoPorProducto: 1 }, { maximoPorProducto: '12' }, { maximoPorProducto: '' }]) {
      it(`${mostrar(config)} → ningún aviso`, () => igual(N.revisarConfiguracion(config), []));
    }

    for (const [nombre, config, dice] of [
      ['nombretienda', { nombretienda: 'Mi tienda' }, 'Escríbelo así: nombreTienda'],
      ['Lema', Object.assign({}, COMPLETA, { Lema: 'Hola' }), 'Escríbelo así: lema'],
      ['Correo', { pedidos: { Correo: 'yo@tienda.com' } }, 'Escríbelo así: correo'],
      ['whatsap', { contacto: { whatsap: '71234567' } }, 'Revisa cómo se escribe'],
    ]) {
      it(`un dato con otro nombre (${nombre}) → un aviso que lo nombra y dice «${dice}»`, () => {
        const avisos = N.revisarConfiguracion(config);
        assert.equal(avisos.length, 1, mostrar(avisos));
        comprobarMensaje(avisos[0], 'aviso');
        assert.ok(avisos[0].includes('configuracion.js') && avisos[0].includes(`"${nombre}"`) && avisos[0].includes(dice), avisos[0]);
      });
    }

    for (const maximoPorProducto of [0, -3, 'muchos', '0', false, {}]) {
      it(`maximoPorProducto: ${mostrar(maximoPorProducto)} → un aviso que dice cuánto vale mientras tanto`, () => {
        const avisos = N.revisarConfiguracion({ maximoPorProducto });
        assert.equal(avisos.length, 1, mostrar(avisos));
        assert.ok(avisos[0].includes('maximoPorProducto') && avisos[0].includes('20'), avisos[0]);
      });
    }

    it('nunca lanza y no modifica lo que recibe', () => {
      for (const valor of BASURA) {
        for (const config of [valor, { pedidos: valor, contacto: valor, maximoPorProducto: valor, nombreTienda: valor }]) {
          assert.ok(Array.isArray(sinLanzar('revisarConfiguracion', [config])));
        }
      }
      comprobarQueNoMuta('revisarConfiguracion', () => [Object.assign({ Lema: 'Hola' }, COMPLETA)]);
    });
  });

  describe('revisarContacto', () => {
    const VACIO = { whatsapp: '', instagram: '', facebook: '', tiktok: '', avisos: [] };

    for (const contacto of [{}, null, undefined, { whatsapp: '', instagram: ' ', facebook: null, tiktok: undefined }]) {
      it(`${mostrar(contacto)} → nada que mostrar y ningún aviso`, () => {
        igual(N.revisarContacto(contacto), VACIO);
      });
    }

    for (const [escrito, digitos] of [
      ['50371234567', '50371234567'], [50371234567, '50371234567'], ['+503 7123-4567', '50371234567'], ['(503) 7123 4567', '50371234567'],
      ['7123-4567', '50371234567'], ['61234567', '50361234567'], ['2222-3333', '50322223333'], ['00503 7123 4567', '50371234567'],
      ['https://wa.me/50371234567', '50371234567'], ['wa.me/50371234567', '50371234567'],
      ['https://api.whatsapp.com/send?phone=50371234567', '50371234567'],
      ['+1 (202) 555-0123', '12025550123'], ['+502 5123 4567', '50251234567'], ['+52 1 55 1234 5678', '5215512345678'], // otro país
    ]) {
      it(`WhatsApp ${mostrar(escrito)} → ${digitos}`, () => {
        igual(N.revisarContacto({ whatsapp: escrito }), Object.assign({}, VACIO, { whatsapp: digitos }));
      });
    }

    for (const escrito of ['5037123456', '503712345678', '7123456', '712345678', '1234-5678', '50312345678', '1234567890123456', 'mi número']) {
      it(`WhatsApp ${mostrar(escrito)} (incompleto o imposible) → no se muestra y avisa`, () => {
        const r = N.revisarContacto({ whatsapp: escrito });
        assert.strictEqual(r.whatsapp, '');
        assert.equal(r.avisos.length, 1);
        assert.ok(r.avisos[0].includes('WhatsApp') && r.avisos[0].includes(escrito) && r.avisos[0].includes('503'), r.avisos[0]);
      });
    }

    for (const [red, escrito, enlace] of [
      ['instagram', '@kbal.sv', 'https://www.instagram.com/kbal.sv'],
      ['instagram', 'kbal_sv', 'https://www.instagram.com/kbal_sv'],
      ['instagram', 'www.instagram.com/kbal.sv', 'https://www.instagram.com/kbal.sv'],
      ['instagram', 'instagram.com/kbal.sv/', 'https://instagram.com/kbal.sv/'],
      ['instagram', ' http://www.instagram.com/kbal.sv ', 'https://www.instagram.com/kbal.sv'],
      ['instagram', 'https://www.instagram.com/kbal.sv?igsh=abc', 'https://www.instagram.com/kbal.sv?igsh=abc'],
      ['facebook', 'KbalSV', 'https://www.facebook.com/KbalSV'],
      ['facebook', 'www.facebook.com/kbal', 'https://www.facebook.com/kbal'],
      ['facebook', 'facebook.com/profile.php?id=100', 'https://facebook.com/profile.php?id=100'],
      ['facebook', 'HTTP://fb.com/kbal', 'https://fb.com/kbal'],
      ['tiktok', '@kbal', 'https://www.tiktok.com/@kbal'],
      ['tiktok', 'kbal', 'https://www.tiktok.com/@kbal'],
      ['tiktok', 'tiktok.com/@kbal', 'https://tiktok.com/@kbal'],
      ['tiktok', 'https://www.tiktok.com/@kbal', 'https://www.tiktok.com/@kbal'],
    ]) {
      it(`${red} ${mostrar(escrito)} → ${enlace}`, () => {
        igual(N.revisarContacto({ [red]: escrito }), Object.assign({}, VACIO, { [red]: enlace }));
      });
    }

    for (const [red, nombre] of [['instagram', 'Instagram'], ['facebook', 'Facebook'], ['tiktok', 'TikTok']]) {
      for (const escrito of ['Kbal Store', 'instagram.com', 'www.facebook.com', 'https:/www.facebook.com/kbal', 'javascript:alert(1)', 'kbal@gmail.com', '@', 'https://']) {
        it(`${red} ${mostrar(escrito)} (no se entiende) → no se muestra y avisa`, () => {
          const r = N.revisarContacto({ [red]: escrito });
          assert.strictEqual(r[red], '');
          assert.equal(r.avisos.length, 1);
          assert.ok(r.avisos[0].includes(nombre) && r.avisos[0].includes(escrito), r.avisos[0]);
        });
      }
    }

    it('un aviso por cada dato mal escrito; los que están bien se muestran', () => {
      const r = N.revisarContacto({ whatsapp: '503712', instagram: '@kbal', facebook: 'Kbal Store', tiktok: 'mi cuenta' });
      assert.strictEqual(r.instagram, 'https://www.instagram.com/kbal');
      assert.equal(r.avisos.length, 3, mostrar(r.avisos));
    });

    it('nunca lanza: devuelve dígitos y enlaces seguros, o vacío; y no modifica lo que recibe', () => {
      for (const valor of [...BASURA, { toString() { throw new Error('no'); } }, Symbol('x')]) {
        sinLanzar('revisarContacto', [valor]);
        const r = sinLanzar('revisarContacto', [{ whatsapp: valor, instagram: valor, facebook: valor, tiktok: valor }]);
        assert.match(r.whatsapp, /^\d*$/);
        for (const red of ['instagram', 'facebook', 'tiktok']) assert.ok(r[red] === '' || r[red].startsWith('https://'), mostrar(r));
      }
      comprobarQueNoMuta('revisarContacto', () => [{ whatsapp: '7123-4567', instagram: '@kbal', facebook: 'Kbal Store', tiktok: '' }]);
    });
  });
});

// ===========================================================================
// Departamentos reales (recursos/departamentos.js)
// ===========================================================================

describe('Departamentos reales (recursos/departamentos.js)', () => {
  const NOMBRES = [
    'Ahuachapán', 'Cabañas', 'Chalatenango', 'Cuscatlán', 'La Libertad', 'La Paz', 'La Unión',
    'Morazán', 'San Miguel', 'San Salvador', 'San Vicente', 'Santa Ana', 'Sonsonate', 'Usulután',
  ];
  /** Un texto está "limpio" si limpiarlo (según el contrato) no lo cambia. */
  const estaLimpio = (texto) =>
    typeof texto === 'string' && texto !== '' && texto === texto.replace(/\s+/g, ' ').trim() && texto === texto.normalize('NFC');

  let departamentos;

  before(() => {
    // El archivo es un script de navegador: escribe en window.KBAL_DEPARTAMENTOS.
    const habiaWindow = Object.prototype.hasOwnProperty.call(global, 'window');
    const windowAnterior = global.window;
    global.window = {};
    try {
      delete require.cache[require.resolve(RUTA_DEPARTAMENTOS)];
      require(RUTA_DEPARTAMENTOS);
      departamentos = global.window.KBAL_DEPARTAMENTOS;
    } finally {
      if (habiaWindow) global.window = windowAnterior;
      else delete global.window;
    }
  });

  it('define window.KBAL_DEPARTAMENTOS como un arreglo', () => {
    assert.ok(Array.isArray(departamentos));
  });

  it('tiene los 14 departamentos de El Salvador, sin repetir', () => {
    assert.equal(departamentos.length, 14);
    assert.deepStrictEqual(departamentos.map((d) => d.nombre).sort(), [...NOMBRES].sort());
  });

  it('tiene 262 ciudades en total', () => {
    const total = departamentos.reduce((suma, departamento) => suma + departamento.ciudades.length, 0);
    assert.equal(total, 262);
  });

  it('cada departamento tiene nombre y una lista de ciudades no vacía', () => {
    for (const departamento of departamentos) {
      assert.deepStrictEqual(Object.keys(departamento).sort(), ['ciudades', 'nombre']);
      assert.ok(Array.isArray(departamento.ciudades) && departamento.ciudades.length > 0, departamento.nombre);
    }
  });

  it('ninguna ciudad se repite dentro de su departamento', () => {
    for (const departamento of departamentos) {
      const repetidas = departamento.ciudades.filter((ciudad, indice) => departamento.ciudades.indexOf(ciudad) !== indice);
      assert.deepStrictEqual(repetidas, [], `ciudades repetidas en ${departamento.nombre}`);
    }
  });

  it('los nombres están limpios y caben en los límites del formulario (60 y 80 caracteres)', () => {
    for (const departamento of departamentos) {
      assert.ok(estaLimpio(departamento.nombre), `departamento ${mostrar(departamento.nombre)}`);
      assert.ok(departamento.nombre.length <= 60, departamento.nombre);
      assert.strictEqual(N.limpiarTexto(departamento.nombre, 60), departamento.nombre);
      for (const ciudad of departamento.ciudades) {
        assert.ok(estaLimpio(ciudad), `ciudad ${mostrar(ciudad)} de ${departamento.nombre}`);
        assert.ok(ciudad.length <= 80, ciudad);
        assert.strictEqual(N.limpiarTexto(ciudad, 80), ciudad);
      }
    }
  });

  it('validarDatosCliente acepta una dirección real: San Salvador, Soyapango', () => {
    const r = N.validarDatosCliente(crearDatosCliente(), departamentos);
    comprobarValidacion(r, [], 'San Salvador / Soyapango');
    igual(r, { valido: true, errores: {}, datos: CLIENTE });
  });

  it('validarDatosCliente acepta las 262 parejas departamento–ciudad', () => {
    let parejas = 0;
    for (const departamento of departamentos) {
      for (const ciudad of departamento.ciudades) {
        const r = N.validarDatosCliente(Object.assign(crearDatosCliente(), { departamento: departamento.nombre, ciudad }), departamentos);
        comprobarValidacion(r, [], `${departamento.nombre} / ${ciudad}`);
        assert.strictEqual(r.datos.departamento, departamento.nombre);
        assert.strictEqual(r.datos.ciudad, ciudad);
        parejas += 1;
      }
    }
    assert.equal(parejas, 262);
  });

  it('validarDatosCliente rechaza una ciudad de otro departamento o mal escrita', () => {
    const validar = (cambios) => N.validarDatosCliente(Object.assign(crearDatosCliente(), cambios), departamentos);
    comprobarValidacion(validar({ ciudad: 'Santa Tecla' }), ['ciudad'], 'Santa Tecla es de La Libertad');
    comprobarValidacion(validar({ ciudad: 'soyapango' }), ['ciudad'], 'minúsculas');
    comprobarValidacion(validar({ departamento: 'Usulutan', ciudad: 'Usulután' }), ['departamento', 'ciudad'], 'sin tilde');
    comprobarValidacion(validar({ departamento: 'La Libertad', ciudad: 'Santa Tecla' }), [], 'La Libertad / Santa Tecla');
  });

  it('cargar el archivo no deja window definido en Node', () => {
    assert.equal(typeof globalThis.window, 'undefined');
  });
});

// ===========================================================================
// Flujo completo de una compra (todas las secciones juntas)
// ===========================================================================

describe('Flujo completo de una compra', () => {
  it('del catálogo crudo al correo del dueño', () => {
    // 1. El catálogo que escribió el dueño.
    const catalogo = N.prepararCatalogo(crearProductosCrudos(), crearCategoriasCrudas());
    const visibles = N.filtrarProductos(catalogo.productos, { categoria: 'ropa-accesorios', busqueda: 'camiseta' });
    assert.deepStrictEqual(ids(visibles), ['camiseta-basica']);

    // 2. El cliente llena el carrito.
    let carrito = [];
    let agregado = N.agregarAlCarrito(carrito, visibles[0], { Talla: 'M', Color: 'Negro' }, 1);
    assert.strictEqual(agregado.ok, true);
    carrito = agregado.carrito;
    agregado = N.agregarAlCarrito(carrito, visibles[0], { Color: 'Negro', Talla: 'M' }, 1);
    assert.strictEqual(agregado.ok, true);
    carrito = agregado.carrito;
    const mouse = N.filtrarProductos(catalogo.productos, { busqueda: 'mouse' })[0];
    carrito = N.agregarAlCarrito(carrito, mouse).carrito;
    carrito = N.agregarAlCarrito(carrito, mouse, {}, 3).carrito;
    carrito = N.cambiarCantidad(carrito, 'mouse-inalambrico', 1);
    carrito = N.agregarAlCarrito(carrito, catalogo.productos.find((p) => p.id === 'base-laptop')).carrito;
    carrito = N.quitarDelCarrito(carrito, 'base-laptop');
    assert.strictEqual(N.contarUnidades(carrito), 3);

    // 3. El carrito se guarda en el dispositivo y se vuelve a leer.
    carrito = N.reconciliarCarrito(JSON.parse(JSON.stringify(carrito)), catalogo.productos);
    igual(carrito, crearCarritoDelPedido());
    assert.strictEqual(N.formatearPrecio(N.resumenCarrito(carrito, catalogo.productos).total), '$32.97');

    // 4. El cliente llena el formulario.
    const validacion = N.validarDatosCliente(crearDatosCliente(), DEPARTAMENTOS);
    assert.strictEqual(validacion.valido, true);

    // 5. Se crea el pedido.
    const numero = N.generarNumeroPedido('KB', FECHA_PEDIDO, () => 0);
    const pedido = N.crearPedido({
      numero,
      fecha: FECHA_PEDIDO,
      cliente: validacion.datos,
      carrito,
      productos: catalogo.productos,
      nombreTienda: 'Kbal',
    });
    igual(pedido, PEDIDO);
    assert.strictEqual(N.textoPedido(pedido), TEXTO_PEDIDO);

    // 6. Se envía al correo del dueño y se interpreta la respuesta.
    const envio = N.construirEnvio(pedido, { proveedor: 'web3forms', web3formsClave: CLAVE });
    comprobarEnvioReal(envio, {
      proveedor: 'web3forms',
      url: 'https://api.web3forms.com/submit',
      cabeceras: CABECERAS_JSON,
      cuerpo: CUERPO_WEB3FORMS,
      respaldo: RESPALDO_WEB3FORMS,
    });
    igual(N.interpretarRespuesta(envio.proveedor, 200, { success: true, message: 'Email sent successfully!' }), {
      ok: true,
      motivo: '',
      mensaje: 'Email sent successfully!',
    });

    // 7. Si el envío falla, las alternativas llevan el mismo texto.
    assert.strictEqual(N.interpretarRespuesta(envio.proveedor, 0, null).ok, false);
    assert.strictEqual(N.enlaceWhatsApp('7123-4567', N.textoPedido(pedido)), `https://wa.me/50371234567?text=${encodeURIComponent(TEXTO_PEDIDO)}`);
    assert.strictEqual(
      N.enlaceCorreo('pedidos@kbal.com', N.asuntoPedido(pedido), N.textoPedido(pedido)),
      `mailto:pedidos@kbal.com?subject=${encodeURIComponent(ASUNTO)}&body=${encodeURIComponent(TEXTO_PEDIDO)}`
    );
  });
});
