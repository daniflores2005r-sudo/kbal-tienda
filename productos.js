/*
 * ============================================================================
 *  PRODUCTOS DE TU TIENDA KBAL
 * ============================================================================
 *  Aquí está todo lo que vendes: lo que escribas en este archivo es lo que se
 *  ve en la tienda. No necesitas saber programar. Solo cambia los textos que
 *  están entre comillas y los números, sin borrar comillas ni comas.
 *
 *  Los productos salen de tu catálogo de Drop, con su «Precio sugerido». El
 *  precio del proveedor NO lo escribas aquí: este archivo lo puede ver cualquiera.
 *
 *  Cada producto es un bloque que empieza con { y termina con },
 *  Las líneas que empiezan con // son notas: la tienda no las lee.
 *
 *  QUÉ SIGNIFICA CADA DATO
 *    id              Nombre interno, único. Solo minúsculas, números y guiones
 *                    (sin espacios, tildes ni ñ). No lo cambies después de
 *                    publicar: los carritos guardados de tus clientes lo usan.
 *    codigo          (opcional) El código del producto con tu proveedor; en Drop es el
 *                    que empieza con ID-. No sale en la tienda: te llega en el pedido,
 *                    junto al nombre, para que encuentres el producto en Drop.
 *    nombre          El nombre que ve el cliente.
 *    categoria       El id de una de las categorías de la lista de abajo.
 *    precio          Precio en dólares, con punto y sin signo. Ejemplo: 24.99
 *    precioAnterior  (opcional) El precio de antes. Si lo pones, el producto sale
 *                    en oferta: precio anterior tachado y porcentaje de descuento.
 *    descripcion     Una o dos frases: qué es y para qué sirve. Usa también otros
 *                    nombres con que lo buscan (bocina, parlante): el buscador los lee.
 *    detalles        (opcional) Datos cortos que se muestran como lista.
 *    imagen          La foto del producto (una sola), guardada en la carpeta
 *                    imagenes/productos
 *    etiqueta        (opcional) Texto corto sobre la foto: "Nuevo", "Más vendido"…
 *    opciones        (opcional) Tallas, colores, etc. que el cliente debe elegir.
 *    destacado       (opcional) true = aparece entre los primeros de la tienda.
 *    disponible      (opcional) false = se ve como "Agotado" y no se puede pedir.
 *
 *  CÓMO HACER LO MÁS COMÚN
 *    Agregar un producto   Copia un bloque completo, desde su { hasta su },
 *                          pégalo debajo de otro bloque y cambia los valores.
 *                          Ponle un id nuevo y deja la coma después de cada }
 *    Quitar un producto    Borra su bloque completo, desde { hasta },
 *    Cambiar un precio     Cambia solo el número. Ejemplo:  precio: 19.99,
 *    Ponerlo en oferta     Agrega en su bloque la línea  precioAnterior: 29.99,  (un
 *                          precio mayor que el actual). Para quitarla, borra esa línea.
 *    Marcarlo agotado      Agrega en su bloque la línea  disponible: false,  (sin
 *                          comillas). Cuando vuelvas a tenerlo, borra esa línea.
 *    Poner tu propia foto  Sube una foto cuadrada de 800 × 800 px, en .jpg o .webp y
 *                          de menos de 300 KB, a la carpeta imagenes/productos y
 *                          escribe su ruta:  imagen: "imagenes/productos/mi-foto.jpg",
 *                          Nombre del archivo: en minúsculas, sin espacios ni tildes.
 *                          ¿Aún no tienes foto? Deja  imagen: "",  y saldrá un recuadro.
 *    Tallas o colores      Agrega:  opciones: [{ nombre: "Talla", valores: ["S", "M"] }],
 *                          Si son talla y color, van dos grupos separados por una coma:
 *                          [{ nombre: "Talla", valores: ["S", "M"] }, { nombre: "Color", valores: ["Negro"] }]
 *
 *  DESPUÉS DE CADA CAMBIO
 *  Guarda y publica el cambio (el README dice cómo). Luego abre tu tienda con
 *  /?revisar al final de la dirección: te dice qué producto tiene algo mal
 *  escrito, o si todo está en orden.
 *
 *  LOS 4 ERRORES MÁS COMUNES
 *  Si la tienda deja de mostrar los productos, el aviso te dice la línea del error.
 *  Casi siempre es una de estas cosas:
 *    1. Falta una coma. Cada dato termina en coma y cada bloque termina en },
 *    2. Falta la comilla que cierra un texto. Así no:  nombre: "Gorra ajustable,
 *       Tampoco pongas comillas dentro de un texto: escribe 15 pulgadas, no 15"
 *    3. Las comillas son curvas “ ” en lugar de rectas ". Aparecen al pegar textos
 *       desde WhatsApp, Notas o Word: bórralas y escríbelas aquí.
 *    4. El precio lleva coma o signo de dólar. Así no: 24,99 ni $24.99  Así sí: 24.99
 *  Consejo: haz un cambio a la vez y revisa tu tienda después de publicarlo.
 * ============================================================================
 */

// ----------------------------------------------------------------------------
//  CATEGORÍAS
//  Aparecen en la tienda en este mismo orden. El "id" es el nombre interno que
//  se escribe en el dato categoria de cada producto; el "nombre" es lo que ve
//  el cliente. Puedes cambiar un nombre cuando quieras. Si cambias un id,
//  cámbialo también en todos los productos de esa categoría.
//  Para agregar una categoría, copia una línea y ponle un id y un nombre nuevos.
//  La que todavía no tiene productos no se ve en la tienda: aparece sola cuando
//  le pongas el primero.
// ----------------------------------------------------------------------------
window.KBAL_CATEGORIAS = [
  { id: "tecnologia", nombre: "Tecnología" },
  { id: "hogar", nombre: "Decoración para el hogar" },
  { id: "ecologicos", nombre: "Productos ecológicos" },
  { id: "cuidado-personal", nombre: "Cuidado personal" },
  { id: "ropa-accesorios", nombre: "Ropa y accesorios" },
  { id: "oficina", nombre: "Artículos de oficina" },
  { id: "deportes-gym", nombre: "Deportes y gym" },
  { id: "auto", nombre: "Auto" },
  { id: "mascotas", nombre: "Mascotas" },
];

// ----------------------------------------------------------------------------
//  PRODUCTOS
//  En la tienda salen en el mismo orden en que están aquí; los que tienen
//  destacado: true  aparecen primero y los agotados, al final.
// ----------------------------------------------------------------------------
window.KBAL_PRODUCTOS = [

  // ==========================================================================
  //  TECNOLOGÍA  ·  categoria: "tecnologia"
  // ==========================================================================

  {
    id: "bocina-tike-tk-662pro",
    codigo: "ID-CW3RQ",
    nombre: "Bocina TiKe TK-662Pro 40 W",
    categoria: "tecnologia",
    precio: 29.90,
    descripcion: "Parlante portátil e inalámbrico de 40 W con graves potentes, para llevar tu música a donde quieras.",
    detalles: ["Potencia de 40 W", "Portátil e inalámbrica", "Graves potentes"],
    imagen: "imagenes/productos/bocina-tike-tk-662pro.webp",
    destacado: true,
  },

  {
    id: "gafas-inteligentes",
    codigo: "ID-6M1RK",
    nombre: "Gafas inteligentes",
    categoria: "tecnologia",
    precio: 28.50,
    descripcion: "Lentes inteligentes de montura negra, con un diseño moderno y unisex para usar todos los días.",
    detalles: ["Montura negra", "Diseño moderno", "Estilo unisex"],
    imagen: "imagenes/productos/gafas-inteligentes.webp",
  },

  {
    id: "audifonos-air39-pro",
    codigo: "ID-T8Z6R",
    nombre: "Audífonos Air39 Pro",
    categoria: "tecnologia",
    precio: 10.80,
    descripcion: "Auriculares inalámbricos, también conocidos como Ultrapods Pro. Su estuche transparente tiene una pantalla que te muestra la batería al instante.",
    detalles: ["Estuche transparente con pantalla digital", "Bluetooth 5.3", "4 a 5 horas de música"],
    imagen: "imagenes/productos/audifonos-air39-pro.webp",
  },

  {
    id: "audifonos-gamer-m28",
    codigo: "ID-K2Z3O",
    nombre: "Audífonos gamer M28",
    categoria: "tecnologia",
    precio: 10.50,
    descripcion: "Auriculares inalámbricos con modo juego y modo música: sirven para jugar, ver series y escuchar tu música.",
    detalles: ["Modo juego y modo música", "Bluetooth 5.3", "Vienen con su estuche"],
    imagen: "imagenes/productos/audifonos-gamer-m28.webp",
  },

  {
    id: "audifonos-gamer-m25",
    codigo: "ID-QFU1T",
    nombre: "Audífonos gamer M25",
    categoria: "tecnologia",
    precio: 10.50,
    descripcion: "Auriculares inalámbricos con estuche metálico de estilo gamer. Con ENC, que reduce el ruido en tus llamadas.",
    detalles: ["Estuche metálico estilo gamer", "Bluetooth 5.3", "ENC: menos ruido en llamadas"],
    imagen: "imagenes/productos/audifonos-gamer-m25.webp",
  },

  {
    id: "audifonos-cuello-pantalla",
    codigo: "ID-AHNRG",
    nombre: "Audífonos de cuello con pantalla",
    categoria: "tecnologia",
    precio: 13.50,
    descripcion: "Auriculares con una banda flexible que se lleva en el cuello y no se cae: siempre los tienes a la mano para hacer ejercicio, trabajar o escuchar música.",
    detalles: ["Banda flexible", "Pantalla LED que muestra la batería"],
    imagen: "imagenes/productos/audifonos-cuello-pantalla.webp",
  },

  {
    id: "smartwatch-h13",
    codigo: "ID-536AN",
    nombre: "Smartwatch H13 de pantalla grande",
    categoria: "tecnologia",
    precio: 19.48,
    descripcion: "Reloj inteligente con pantalla grande a color, para ver la hora, tus pasos, tu ritmo cardíaco y el clima de un vistazo.",
    detalles: ["Pantalla grande a color", "Ritmo cardíaco, pasos y clima"],
    imagen: "imagenes/productos/smartwatch-h13.webp",
  },

  {
    id: "smartwatch-dz02-camara",
    codigo: "ID-LOUGR",
    nombre: "Smartwatch DZ02 con cámara",
    categoria: "tecnologia",
    precio: 22.50,
    descripcion: "Reloj inteligente con cámara integrada, para tomar fotos, hacer llamadas y escuchar música desde tu muñeca.",
    detalles: ["Cámara integrada", "Llamadas y música por Bluetooth"],
    imagen: "imagenes/productos/smartwatch-dz02-camara.webp",
  },

  {
    id: "pulsera-inteligente-m9",
    codigo: "ID-MGX3V",
    nombre: "Pulsera inteligente M9",
    categoria: "tecnologia",
    precio: 10.50,
    descripcion: "Brazalete inteligente con pantalla a color alargada: la hora, la fecha y tu actividad física en la muñeca.",
    detalles: ["Pantalla a color alargada", "Hora, fecha y actividad física"],
    imagen: "imagenes/productos/pulsera-inteligente-m9.webp",
  },

  // ==========================================================================
  //  DECORACIÓN PARA EL HOGAR  ·  categoria: "hogar"
  // ==========================================================================

  {
    id: "afilador-cuchillos",
    codigo: "ID-910UC",
    nombre: "Afilador de cuchillos",
    categoria: "hogar",
    precio: 9.75,
    descripcion: "Recupera el filo de tus cuchillos de forma rápida y sencilla. Sirve para cuchillos de cocina, de chef y más.",
    detalles: ["3 niveles de afilado", "Mango para sujetarlo mientras afilas"],
    imagen: "imagenes/productos/afilador-cuchillos.webp",
    destacado: true,
  },

  {
    id: "base-ruedas-electrodomesticos",
    codigo: "ID-DIRXG",
    nombre: "Base con ruedas para electrodomésticos",
    categoria: "hogar",
    precio: 30.00,
    descripcion: "Movilizador para poner debajo de la lavadora, la refrigeradora u otro aparato grande y moverlo sin cargarlo.",
    detalles: ["Medida ajustable", "Ruedas con freno", "Patas de apoyo"],
    imagen: "imagenes/productos/base-ruedas-electrodomesticos.webp",
  },

  // ==========================================================================
  //  PRODUCTOS ECOLÓGICOS  ·  categoria: "ecologicos"  (todavía sin productos)
  // ==========================================================================

  // ==========================================================================
  //  CUIDADO PERSONAL  ·  categoria: "cuidado-personal"
  // ==========================================================================

  {
    id: "masajeador-facial-cuello",
    codigo: "ID-X0B3R",
    nombre: "Masajeador facial y de cuello",
    categoria: "cuidado-personal",
    precio: 20.00,
    descripcion: "Masajeador eléctrico para el rostro y el cuello, con luz LED de varios colores.",
    detalles: ["Para rostro y cuello", "Luz LED de varios colores"],
    imagen: "imagenes/productos/masajeador-facial-cuello.webp",
    destacado: true,
  },

  {
    id: "kit-pestanas-magneticas",
    codigo: "ID-XX29Q",
    nombre: "Kit de pestañas magnéticas",
    categoria: "cuidado-personal",
    precio: 15.00,
    descripcion: "Pestañas postizas magnéticas con su delineador y su aplicador, todo en un mismo kit de maquillaje.",
    detalles: ["3 pares de pestañas", "Delineador magnético", "Aplicador"],
    imagen: "imagenes/productos/kit-pestanas-magneticas.webp",
    destacado: true,
  },

  {
    id: "tapete-masajeador-pies",
    codigo: "ID-FSDYK",
    nombre: "Tapete masajeador de pies EMS",
    categoria: "cuidado-personal",
    precio: 22.00,
    descripcion: "Alfombra que masajea tus pies en casa con estimulación muscular eléctrica (EMS). No la uses si tienes marcapasos o estás embarazada.",
    detalles: ["Tecnología EMS", "Para usar en casa"],
    imagen: "imagenes/productos/tapete-masajeador-pies.webp",
  },

  {
    id: "faja-correctora-postura",
    codigo: "ID-GVOTD",
    nombre: "Faja correctora de postura",
    categoria: "cuidado-personal",
    precio: 22.00,
    descripcion: "Corrector de postura negro, con tirantes cruzados en la espalda y faja en la cintura. Escribe tu talla en «Indicaciones para la entrega» al hacer tu pedido.",
    detalles: ["Tirantes cruzados en la espalda", "Faja ajustable en la cintura", "Para hombre y mujer"],
    imagen: "imagenes/productos/faja-correctora-postura.webp",
  },

  {
    id: "crema-reafirmante-busto",
    codigo: "ID-Z8MOJ",
    nombre: "Crema reafirmante para busto",
    categoria: "cuidado-personal",
    precio: 15.00,
    descripcion: "Crema corporal Kiss Beauty con colágeno e isoflavona de soya, para el cuidado del busto. Solo para uso externo.",
    detalles: ["Contenido: 120 ml", "Con colágeno e isoflavona de soya", "Marca Kiss Beauty"],
    imagen: "imagenes/productos/crema-reafirmante-busto.webp",
  },

  {
    id: "crema-reafirmante-gluteos",
    codigo: "ID-NWXFU",
    nombre: "Crema reafirmante para glúteos",
    categoria: "cuidado-personal",
    precio: 15.00,
    descripcion: "Crema corporal Kiss Beauty para el cuidado de los glúteos. Solo para uso externo.",
    detalles: ["Contenido: 120 ml", "Marca Kiss Beauty"],
    imagen: "imagenes/productos/crema-reafirmante-gluteos.webp",
  },

  {
    id: "fibra-colon-batido-verde",
    codigo: "ID-LJRXD",
    nombre: "Fibra Colon Batido Verde Mix 175 g",
    categoria: "cuidado-personal",
    precio: 20.00,
    descripcion: "Suplemento de fibra La Fórmula para preparar un batido verde. Tómalo con suficiente agua. No sustituye una alimentación equilibrada ni un tratamiento médico.",
    detalles: ["Contenido: 175 g", "Avena, apio, chía, vara de oro y alcachofa", "Endulzado con stevia"],
    imagen: "imagenes/productos/fibra-colon-batido-verde.webp",
  },

  {
    id: "glucora-gotas",
    codigo: "ID-J3GRE",
    nombre: "Glucora gotas líquidas 30 ml",
    categoria: "cuidado-personal",
    precio: 32.90,
    descripcion: "Suplemento alimenticio en gotas. No es un medicamento ni sustituye tu tratamiento: si tienes diabetes, tomas medicinas, estás embarazada o das de lactar, consulta antes a tu médico.",
    detalles: ["Contenido: 30 ml", "Berberina, canela de Ceilán, cromo, melón amargo y cúrcuma"],
    imagen: "imagenes/productos/glucora-gotas.webp",
  },

  // ==========================================================================
  //  ROPA Y ACCESORIOS  ·  categoria: "ropa-accesorios"
  // ==========================================================================

  {
    id: "short-faja-cintura-alta",
    codigo: "ID-C0MM3",
    nombre: "Short faja de cintura alta",
    categoria: "ropa-accesorios",
    precio: 25.00,
    descripcion: "Faja tipo short para mujer, de cintura alta y con detalles de encaje. Escribe tu talla en «Indicaciones para la entrega» al hacer tu pedido.",
    detalles: ["Cintura alta", "Encaje en la cintura y en las piernas"],
    imagen: "imagenes/productos/short-faja-cintura-alta.webp",
    opciones: [{ nombre: "Color", valores: ["Negro", "Beige"] }],
    destacado: true,
  },

  // ==========================================================================
  //  ARTÍCULOS DE OFICINA  ·  categoria: "oficina"  (todavía sin productos)
  // ==========================================================================

  // ==========================================================================
  //  DEPORTES Y GYM  ·  categoria: "deportes-gym"
  // ==========================================================================

  {
    id: "kit-agarre-5-en-1",
    codigo: "ID-7VYOL",
    nombre: "Kit de agarre 5 en 1",
    categoria: "deportes-gym",
    precio: 25.00,
    descripcion: "Cinco ejercitadores para entrenar manos, dedos y antebrazos: pinza con contador, ejercitador de dedos, huevo, aro y estirador.",
    detalles: ["Incluye 5 piezas", "Pinza ajustable de 5 a 60 kg"],
    imagen: "imagenes/productos/kit-agarre-5-en-1.webp",
    destacado: true,
  },

  {
    id: "banda-elastica-pedales",
    codigo: "ID-O56CD",
    nombre: "Banda elástica con pedales",
    categoria: "deportes-gym",
    precio: 23.00,
    descripcion: "Liga de resistencia con pedales y barra de agarre, para entrenar abdomen, brazos, piernas y glúteos sin salir de casa.",
    detalles: ["4 tubos de látex", "Pedales para apoyar los pies", "Color morado"],
    imagen: "imagenes/productos/banda-elastica-pedales.webp",
  },

  {
    id: "ejercitador-mano-ajustable",
    codigo: "ID-D886A",
    nombre: "Ejercitador de mano ajustable",
    categoria: "deportes-gym",
    precio: 15.00,
    descripcion: "Pinza de agarre para fortalecer manos y antebrazos. Tú eliges la resistencia con su perilla.",
    detalles: ["Resistencia ajustable de 5 a 60 kg"],
    imagen: "imagenes/productos/ejercitador-mano-ajustable.webp",
  },

  {
    id: "entrenador-dedos",
    codigo: "ID-4D04E",
    nombre: "Entrenador de dedos",
    categoria: "deportes-gym",
    precio: 15.00,
    descripcion: "Ejercitador que se sujeta a la muñeca para fortalecer los dedos al abrir y estirar la mano.",
    detalles: ["Resistencias de 13, 17 y 21 libras", "Muñequera incluida"],
    imagen: "imagenes/productos/entrenador-dedos.webp",
  },

  // ==========================================================================
  //  AUTO  ·  categoria: "auto"
  // ==========================================================================

  {
    id: "mini-aspiradora-inalambrica",
    codigo: "ID-9PDJG",
    nombre: "Mini aspiradora inalámbrica",
    categoria: "auto",
    precio: 24.00,
    descripcion: "Aspiradora portátil y ligera para limpiar el carro, la casa y la oficina, incluso en espacios reducidos.",
    detalles: ["Inalámbrica, con carga USB", "Batería de larga duración", "Incluye su caja original"],
    imagen: "imagenes/productos/mini-aspiradora-inalambrica.webp",
    destacado: true,
  },

  {
    id: "retrovisor-panoramico-broadway",
    codigo: "ID-YED5R",
    nombre: "Retrovisor panorámico Broadway",
    categoria: "auto",
    precio: 19.50,
    descripcion: "Espejo ancho para el carro que se coloca sobre el retrovisor original y te deja ver más a los lados.",
    detalles: ["Se sujeta al retrovisor original", "Marca Broadway"],
    imagen: "imagenes/productos/retrovisor-panoramico-broadway.webp",
  },

  {
    id: "cargador-bateria-12v",
    codigo: "ID-38NMY",
    nombre: "Cargador de batería para carro 12 V",
    categoria: "auto",
    precio: 30.00,
    descripcion: "Cargador inteligente YM STAR para baterías de carro de 12 V, con pinzas y pantalla. No es para baterías de litio.",
    detalles: ["Para baterías de 12 V", "Pantalla digital", "Modelo YM 1206-3"],
    imagen: "imagenes/productos/cargador-bateria-12v.webp",
  },

  // ==========================================================================
  //  MASCOTAS  ·  categoria: "mascotas"
  // ==========================================================================

  {
    id: "spray-antiaranazos-mascotas",
    codigo: "ID-V3YPA",
    nombre: "Spray antiarañazos para mascotas",
    categoria: "mascotas",
    precio: 15.00,
    descripcion: "Atomizador Yegbong que ayuda a evitar que perros y gatos arañen o muerdan los muebles y otras superficies de tu casa.",
    detalles: ["Contenido: 50 ml", "Antiarañazos y antimordeduras", "Para muebles y superficies"],
    imagen: "imagenes/productos/spray-antiaranazos-mascotas.webp",
    destacado: true,
  },

];
