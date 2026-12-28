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
  { id: "cocina", nombre: "Hogar y cocina" },
  { id: "ecologicos", nombre: "Productos ecológicos" },
  { id: "cuidado-personal", nombre: "Cuidado personal" },
  { id: "ropa-accesorios", nombre: "Ropa y accesorios" },
  { id: "oficina", nombre: "Artículos de oficina" },
  { id: "deportes-gym", nombre: "Deportes y gym" },
  { id: "auto", nombre: "Auto y moto" },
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
    precio: 13.50,
    descripcion: "Auriculares inalámbricos, también conocidos como Ultrapods Pro. Su estuche transparente tiene una pantalla que te muestra la batería al instante.",
    detalles: ["Estuche transparente con pantalla digital", "Bluetooth 5.3", "4 a 5 horas de música"],
    imagen: "imagenes/productos/audifonos-air39-pro.webp",
  },

  {
    id: "audifonos-gamer-m28",
    codigo: "ID-K2Z3O",
    nombre: "Audífonos gamer M28",
    categoria: "tecnologia",
    precio: 13.50,
    descripcion: "Auriculares inalámbricos con modo juego y modo música: sirven para jugar, ver series y escuchar tu música.",
    detalles: ["Modo juego y modo música", "Bluetooth 5.3", "Vienen con su estuche"],
    imagen: "imagenes/productos/audifonos-gamer-m28.webp",
  },

  {
    id: "audifonos-gamer-m25",
    codigo: "ID-QFU1T",
    nombre: "Audífonos gamer M25",
    categoria: "tecnologia",
    precio: 13.50,
    descripcion: "Auriculares inalámbricos con estuche metálico de estilo gamer. Con ENC, que reduce el ruido en tus llamadas.",
    detalles: ["Estuche metálico estilo gamer", "Bluetooth 5.3", "ENC: menos ruido en llamadas"],
    imagen: "imagenes/productos/audifonos-gamer-m25.webp",
  },

  {
    id: "audifonos-cuello-pantalla",
    codigo: "ID-AHNRG",
    nombre: "Audífonos de cuello con pantalla",
    categoria: "tecnologia",
    precio: 15.50,
    descripcion: "Auriculares con una banda flexible que se lleva en el cuello y no se cae: siempre los tienes a la mano para hacer ejercicio, trabajar o escuchar música.",
    detalles: ["Banda flexible", "Pantalla LED que muestra la batería"],
    imagen: "imagenes/productos/audifonos-cuello-pantalla.webp",
  },

  {
    id: "smartwatch-h13",
    codigo: "ID-536AN",
    nombre: "Smartwatch H13 de pantalla grande",
    categoria: "tecnologia",
    precio: 19.99,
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
    precio: 13.50,
    descripcion: "Brazalete inteligente con pantalla a color alargada: la hora, la fecha y tu actividad física en la muñeca.",
    detalles: ["Pantalla a color alargada", "Hora, fecha y actividad física"],
    imagen: "imagenes/productos/pulsera-inteligente-m9.webp",
  },

  {
    id: "cable-tipo-c-con-soporte",
    codigo: "ID-93CPS",
    nombre: "Cable tipo C con soporte para celular",
    categoria: "tecnologia",
    precio: 20.00,
    descripcion: "Cable de carga que también sirve de base: despliega sus patitas de metal y apoya el teléfono mientras carga, para ver videos, jugar o hacer videollamadas.",
    detalles: ["Largo: 1.5 m", "Conexión USB a tipo C", "Soporte plegable de metal", "Cable trenzado negro"],
    imagen: "imagenes/productos/cable-tipo-c-con-soporte.webp",
  },

  {
    id: "camara-seguridad-wifi",
    codigo: "ID-PA47Q",
    nombre: "Cámara de seguridad WiFi",
    categoria: "tecnologia",
    precio: 22.50,
    descripcion: "Vigila la casa, el negocio o el cuarto de los niños desde el celular con esta cámara WiFi, que te muestra la imagen en vivo.",
    detalles: ["Conexión WiFi", "Vista en vivo desde el celular", "Dos antenas", "Color blanco"],
    imagen: "imagenes/productos/camara-seguridad-wifi.webp",
  },

  {
    id: "aro-de-luz-rgb-tripode",
    codigo: "ID-76HBG",
    nombre: "Aro de luz RGB de 12 pulgadas con trípode",
    categoria: "tecnologia",
    precio: 21.00,
    descripcion: "Aro de luz de colores para maquillarte, tomar fotos o hacer lives. El celular va en el centro y el trípode, o tripié, sostiene todo.",
    detalles: ["Diámetro: 12 pulgadas (30 cm)", "Luz LED RGB de colores", "Incluye trípode y soporte para celular", "Se vende 1 aro; la foto muestra dos"],
    imagen: "imagenes/productos/aro-de-luz-rgb-tripode.webp",
  },

  {
    id: "kit-grabar-videos-celular",
    codigo: "ID-75MDI",
    nombre: "Kit para grabar videos con el celular",
    categoria: "tecnologia",
    precio: 15.50,
    descripcion: "Arma tu propio set para TikTok, lives o clases: pones el teléfono en el trípode de mesa, enciendes la luz y grabas tu voz con el micrófono.",
    detalles: ["Trípode de mesa", "Soporte para celular", "Luz LED", "Micrófono"],
    imagen: "imagenes/productos/kit-grabar-videos-celular.webp",
  },

  {
    id: "power-bank-seis-18000",
    codigo: "ID-E1DRQ",
    nombre: "Power bank marca Seis de 18,000 mAh",
    categoria: "tecnologia",
    precio: 16.50,
    descripcion: "Batería portátil, o cargador portátil, para recargar el celular en un viaje, en la universidad o en el bus cuando no tienes un tomacorriente cerca.",
    detalles: ["Capacidad: 18,000 mAh", "Salida de 3.6 A", "Entrada tipo C", "Se vende 1; la foto muestra dos colores"],
    imagen: "imagenes/productos/power-bank-seis-18000.webp",
  },

  {
    id: "cargador-35w-compatible-iphone",
    codigo: "ID-QQHS4",
    nombre: "Cargador de 35W compatible con iPhone",
    categoria: "tecnologia",
    precio: 14.50,
    descripcion: "Cubo con dos puertos tipo C para conectar dos aparatos a la vez, con su cable para iPhone de entrada Lightning. Práctico para la casa, la oficina o la maleta.",
    detalles: ["Potencia: 35W", "2 puertos tipo C", "Incluye cable tipo C a Lightning", "Color blanco"],
    imagen: "imagenes/productos/cargador-35w-compatible-iphone.webp",
  },

  {
    id: "cargador-45w-tipo-c",
    codigo: "ID-GEECM",
    nombre: "Cargador de 45W con cable tipo C a C",
    categoria: "tecnologia",
    precio: 13.99,
    descripcion: "Cargador de pared de carga rápida para celulares con entrada tipo C. Trae el cubo, o adaptador, y su cable, así no tienes que buscarlos por separado.",
    detalles: ["Potencia: 45W", "Incluye cable tipo C a tipo C", "Cable de 5 A", "Color negro"],
    imagen: "imagenes/productos/cargador-45w-tipo-c.webp",
  },

  {
    id: "audifonos-bluetooth-pro6",
    codigo: "ID-TOVCB",
    nombre: "Audífonos Bluetooth Pro 6",
    categoria: "tecnologia",
    precio: 13.50,
    descripcion: "Audífonos inalámbricos, o auriculares, para oír música y contestar llamadas sin cables. Se guardan y se cargan en un estuche redondo que cabe en la bolsa.",
    detalles: ["Conexión Bluetooth (TWS)", "Estuche de carga redondo", "Color blanco"],
    imagen: "imagenes/productos/audifonos-bluetooth-pro6.webp",
  },

  {
    id: "cargador-magnetico-inalambrico",
    codigo: "ID-M1017",
    nombre: "Cargador magnético inalámbrico",
    categoria: "tecnologia",
    precio: 14.99,
    descripcion: "Disco de carga delgado que se pega con imán a la parte de atrás del celular, para el escritorio o la mesa de noche. Tu teléfono debe admitir carga inalámbrica.",
    detalles: ["Carga inalámbrica", "Sujeción magnética", "Diseño delgado y ligero", "Color blanco con borde plateado"],
    imagen: "imagenes/productos/cargador-magnetico-inalambrico.webp",
  },

  {
    id: "consola-portatil-k36",
    codigo: "ID-XQHTN",
    nombre: "Consola portátil K36 con 800 juegos",
    categoria: "tecnologia",
    precio: 28.50,
    descripcion: "Consola de videojuegos de mano, tipo maquinita, con palanca, botones y pantalla a color. Trae los juegos incluidos para entretenerte en casa o en el camino.",
    detalles: ["Pantalla de 3.5 pulgadas", "800 juegos en 1", "Modelo K36", "Color anaranjado"],
    imagen: "imagenes/productos/consola-portatil-k36.webp",
  },

  {
    id: "combo-smartwatch-audifonos",
    codigo: "ID-IJMMR",
    nombre: "Combo de smartwatch y audífonos T3000",
    categoria: "tecnologia",
    precio: 21.75,
    descripcion: "Reloj inteligente y audífonos inalámbricos en una misma caja. Recibe notificaciones y llamadas en la muñeca, escucha tu música y cambia la correa según tu ropa.",
    detalles: ["Reloj inteligente con pantalla a color", "Audífonos con estuche de carga", "Correas de varios colores", "Con cargador y protector para el reloj"],
    imagen: "imagenes/productos/combo-smartwatch-audifonos.webp",
  },

  {
    id: "cargador-inalambrico-3-en-1",
    codigo: "ID-T4YS3",
    nombre: "Cargador inalámbrico plegable 3 en 1",
    categoria: "tecnologia",
    precio: 19.50,
    descripcion: "Carga celular, reloj y audífonos en una sola base que se dobla para viajar. Funciona con iPhone y Android que admitan carga Qi, y con Apple Watch y AirPods compatibles.",
    detalles: ["Carga inalámbrica de hasta 15W", "Magnético, flexible y plegable", "Conexión USB tipo C", "Color blanco"],
    imagen: "imagenes/productos/cargador-inalambrico-3-en-1.webp",
    destacado: true,
  },

  {
    id: "lentes-con-audio-bluetooth",
    codigo: "ID-KEDCJ",
    nombre: "Lentes oscuros con audio Bluetooth",
    categoria: "tecnologia",
    precio: 17.50,
    descripcion: "Gafas de sol con bocinas en las patillas: las conectas al celular por Bluetooth para oír música y atender llamadas con las manos libres.",
    detalles: ["Conexión Bluetooth", "Sonido integrado en las patillas", "Llamadas con manos libres", "Color negro"],
    imagen: "imagenes/productos/lentes-con-audio-bluetooth.webp",
    destacado: true,
  },

  {
    id: "linterna-led-recargable",
    codigo: "ID-JFMRW",
    nombre: "Linterna LED recargable por USB",
    categoria: "tecnologia",
    precio: 17.50,
    descripcion: "Lámpara de mano para los apagones, el carro o el patio. Cuatro lucecitas te indican la carga y la correa te ayuda a no soltarla.",
    detalles: ["Recargable por USB", "Indicador de carga", "Correa para la mano", "Color negro"],
    imagen: "imagenes/productos/linterna-led-recargable.webp",
  },

  {
    id: "power-bank-con-pantalla",
    codigo: "ID-00X1L",
    nombre: "Power bank con indicador de batería",
    categoria: "tecnologia",
    precio: 21.75,
    descripcion: "Cargador portátil para celulares, tabletas, audífonos y relojes. La pantalla del frente te dice cuánta carga le queda antes de salir de casa.",
    detalles: ["Pantalla con nivel de batería", "Varios puertos de carga", "Protección contra sobrecarga", "Se vende 1; la foto muestra dos colores"],
    imagen: "imagenes/productos/power-bank-con-pantalla.webp",
    destacado: true,
  },

  {
    id: "antena-digital-para-tv",
    codigo: "ID-A1AJ3",
    nombre: "Antena digital para TV HD",
    categoria: "tecnologia",
    precio: 25.00,
    descripcion: "Conéctala al televisor o al decodificador y busca los canales de señal digital terrestre, sin usar internet. Su base con imán la mantiene firme.",
    detalles: ["Full HD 1080", "Base magnética", "Incluye cable USB y conector coaxial", "Color negro"],
    imagen: "imagenes/productos/antena-digital-para-tv.webp",
  },

  {
    id: "pistola-de-soldar-60w",
    codigo: "ID-AL2EW",
    nombre: "Pistola de soldar eléctrica de 60W",
    categoria: "tecnologia",
    precio: 25.00,
    descripcion: "Cautín en forma de pistola con soporte para el rollo de estaño y gatillo, útil para soldar cables y piezas electrónicas. La punta se calienta mucho: no la toques.",
    detalles: ["Potencia: 60W", "Modelo GT10", "Soporte para rollo de estaño", "Gatillo e interruptor"],
    imagen: "imagenes/productos/pistola-de-soldar-60w.webp",
  },

  {
    id: "kit-tubos-termoencogibles",
    codigo: "ID-V6DXB",
    nombre: "Kit de tubos termoencogibles de colores",
    categoria: "tecnologia",
    precio: 17.50,
    descripcion: "Tubos termorretráctiles que se encogen con calor para cubrir y aislar uniones de cables. Vienen separados por color y grosor en su caja organizadora.",
    detalles: ["Varios grosores", "Blanco, verde, rojo, azul, amarillo y negro", "Caja plástica con divisiones"],
    imagen: "imagenes/productos/kit-tubos-termoencogibles.webp",
  },

  {
    id: "linterna-frontal-led",
    codigo: "ID-I7UXH",
    nombre: "Linterna frontal LED W689-1",
    categoria: "tecnologia",
    precio: 15.99,
    descripcion: "Lámpara de cabeza con banda elástica para caminar, acampar o reparar algo de noche con las manos libres. Tiene un sensor que responde a gestos de la mano.",
    detalles: ["Sensor de gestos", "Banda de luz amplia", "Luz de advertencia", "Modelo W689-1"],
    imagen: "imagenes/productos/linterna-frontal-led.webp",
  },

  {
    id: "mini-ventilador-portatil",
    codigo: "ID-JYZAL",
    nombre: "Mini ventilador portátil recargable",
    categoria: "tecnologia",
    precio: 15.50,
    descripcion: "Abanico de mano para llevar en la cartera y echarte aire en la parada del bus, en la fila o en la oficina. Se recarga por USB.",
    detalles: ["Batería recargable", "Carga por USB", "Argolla en la base del mango", "Color lila"],
    imagen: "imagenes/productos/mini-ventilador-portatil.webp",
  },

  {
    id: "mini-ventilador-mano-ks-k11",
    codigo: "ID-1L3TM",
    nombre: "Ventilador de mano KS-K11 con pantalla",
    categoria: "tecnologia",
    precio: 21.00,
    descripcion: "Ventilador personal de cuerpo cilíndrico y acabado metálico, con pantalla que muestra el porcentaje de batería. La foto enseña tres vistas; se vende un ventilador.",
    detalles: ["Modelo KS-K11", "Pantalla con nivel de batería", "Mango ergonómico", "Rejilla protectora"],
    imagen: "imagenes/productos/mini-ventilador-mano-ks-k11.webp",
  },

  // ==========================================================================
  //  DECORACIÓN PARA EL HOGAR  ·  categoria: "hogar"
  // ==========================================================================

  {
    id: "ventilador-techo-6-aspas",
    codigo: "ID-C1E8Y",
    nombre: "Ventilador de techo LED de 6 aspas",
    categoria: "hogar",
    precio: 27.00,
    descripcion: "Lámpara y abanico en una sola pieza: se enrosca en una rosca E27, la de los focos comunes. Lo manejas desde la cama o el sofá con el control.",
    detalles: ["6 aspas", "Rosca E27", "Potencia: 40 W", "Control remoto"],
    imagen: "imagenes/productos/ventilador-techo-6-aspas.webp",
    destacado: true,
  },

  {
    id: "ventilador-techo-3-aspas-80w",
    codigo: "ID-V3G6P",
    nombre: "Ventilador de techo LED Tik de 3 aspas",
    categoria: "hogar",
    precio: 30.00,
    descripcion: "Abanico con lámpara para la sala, el cuarto o la oficina. Puedes tener luz blanca, neutra o cálida según el momento del día.",
    detalles: ["3 aspas", "Potencia: 80 W", "Luz blanca, neutra y cálida", "Marca Tik América"],
    imagen: "imagenes/productos/ventilador-techo-3-aspas-80w.webp",
  },

  {
    id: "foco-ventilador-control-remoto",
    codigo: "ID-Z7HMG",
    nombre: "Foco ventilador de 3 velocidades",
    categoria: "hogar",
    precio: 20.50,
    descripcion: "Bombillo LED en forma de aro con un ventilador en el centro: da luz y aire desde un solo aparato. Trae control remoto, y puedes ajustar el brillo y la velocidad.",
    detalles: ["3 velocidades", "Luz cálida, neutra y fría", "Brillo regulable", "Control remoto"],
    imagen: "imagenes/productos/foco-ventilador-control-remoto.webp",
  },

  {
    id: "proyector-astronauta-galaxia",
    codigo: "ID-ZW9BS",
    nombre: "Proyector astronauta de galaxias",
    categoria: "hogar",
    precio: 19.50,
    descripcion: "Lámpara con figura de astronauta sentado que llena el techo de estrellas y nubes de colores. Queda bien en el cuarto de los niños o en una noche de películas.",
    detalles: ["Luces LED de colores", "Proyecta galaxias y estrellas", "Conexión por USB"],
    imagen: "imagenes/productos/proyector-astronauta-galaxia.webp",
    destacado: true,
  },

  {
    id: "luz-usb-estrellas",
    codigo: "ID-SQYSD",
    nombre: "Mini luz USB de estrellas",
    categoria: "hogar",
    precio: 19.99,
    descripcion: "Lamparita de cuello flexible que dibuja lunas y estrellas en la pared o el techo. La conectas a la laptop u otro puerto USB; no es un proyector de video.",
    detalles: ["Conexión USB", "Cuello flexible", "Luz amarilla tenue", "Ligera y portátil"],
    imagen: "imagenes/productos/luz-usb-estrellas.webp",
  },

  {
    id: "humidificador-aromatico-madera",
    codigo: "ID-OOO0Z",
    nombre: "Humidificador aromático tipo madera",
    categoria: "hogar",
    precio: 17.99,
    descripcion: "Difusor en forma de jarrón que suelta un vapor fino en el cuarto o la sala. Un anillo de luz de colores lo convierte también en adorno de mesa.",
    detalles: ["Tecnología ultrasónica", "Luz LED multicolor", "Acabado tipo madera"],
    imagen: "imagenes/productos/humidificador-aromatico-madera.webp",
  },

  {
    id: "luz-alambre-led-20m",
    codigo: "ID-OJ5ZB",
    nombre: "Luces de alambre LED de 20 metros",
    categoria: "hogar",
    precio: 17.50,
    descripcion: "Hilo de luces en alambre delgado que se dobla con la mano y toma la forma que quieras. Enróllalo en una baranda, un espejo o el arreglo de una fiesta.",
    detalles: ["200 luces LED", "Largo: 20 metros", "Alambre flexible", "Marca MeidiMake"],
    imagen: "imagenes/productos/luz-alambre-led-20m.webp",
  },

  {
    id: "cortina-luces-led-cascada",
    codigo: "ID-FDLRA",
    nombre: "Cortina de luces LED en cascada",
    categoria: "hogar",
    precio: 15.50,
    descripcion: "Varias guías de luces que caen en hilera, como cortina. Cuélgala detrás de la cama, en una ventana o como fondo para las fotos de un cumpleaños.",
    detalles: ["Luces LED en alambre de cobre", "Efecto de cascada", "Para interiores, terrazas y jardines"],
    imagen: "imagenes/productos/cortina-luces-led-cascada.webp",
  },

  {
    id: "lampara-touch-recargable",
    codigo: "ID-GYLJI",
    nombre: "Lámpara touch recargable de mesa",
    categoria: "hogar",
    precio: 16.99,
    descripcion: "Lámpara de noche que enciendes tocando la base. Hay modelo oval, estrella y luna: escribe el que quieres en «Indicaciones para la entrega» al hacer tu pedido.",
    detalles: ["3 niveles de iluminación", "Recargable, incluye cable USB", "Encendido táctil", "Base dorada"],
    imagen: "imagenes/productos/lampara-touch-recargable.webp",
  },

  {
    id: "espejo-flexible-cuerpo-entero",
    codigo: "ID-GZZKW",
    nombre: "Espejo flexible de 150 x 40 cm",
    categoria: "hogar",
    precio: 22.50,
    descripcion: "Espejo alargado de pared para verte de cuerpo entero antes de salir. Tiene las esquinas redondeadas y no lleva marco, así que combina con cualquier cuarto.",
    detalles: ["Medidas: 150 x 40 cm", "Esquinas redondeadas", "Sin marco"],
    imagen: "imagenes/productos/espejo-flexible-cuerpo-entero.webp",
  },

  // ==========================================================================
  //  HOGAR Y COCINA  ·  categoria: "cocina"
  // ==========================================================================

  {
    id: "afilador-cuchillos",
    codigo: "ID-910UC",
    nombre: "Afilador de cuchillos",
    categoria: "cocina",
    precio: 12.99,
    descripcion: "Recupera el filo de tus cuchillos de forma rápida y sencilla. Sirve para cuchillos de cocina, de chef y más.",
    detalles: ["3 niveles de afilado", "Mango para sujetarlo mientras afilas"],
    imagen: "imagenes/productos/afilador-cuchillos.webp",
    destacado: true,
  },

  {
    id: "base-ruedas-electrodomesticos",
    codigo: "ID-DIRXG",
    nombre: "Base con ruedas para electrodomésticos",
    categoria: "cocina",
    precio: 30.00,
    descripcion: "Movilizador para poner debajo de la lavadora, la refrigeradora u otro aparato grande y moverlo sin cargarlo.",
    detalles: ["Medida ajustable", "Ruedas con freno", "Patas de apoyo"],
    imagen: "imagenes/productos/base-ruedas-electrodomesticos.webp",
  },

  {
    id: "comal-redondo-doble-asa",
    codigo: "ID-7B5AU",
    nombre: "Comal redondo antiadherente de doble asa",
    categoria: "cocina",
    precio: 35.00,
    descripcion: "Comal o plancha redonda para cocinar tortillas, carnes y verduras en la misma tanda. Lo mueves con sus dos asas y la superficie es antiadherente.",
    detalles: ["Unos 50 cm de diámetro", "Acabado moteado negro", "Dos asas laterales", "No incluye la cocina de la foto"],
    imagen: "imagenes/productos/comal-redondo-doble-asa.webp",
  },

  {
    id: "picadora-electrica-mano",
    codigo: "ID-SVXH4",
    nombre: "Picadora eléctrica de mano",
    categoria: "cocina",
    precio: 17.50,
    descripcion: "Pica ajo, chile y otros ingredientes en porciones pequeñas con solo presionar un botón. Es un picatodo eléctrico con mango, y ves cómo va quedando por el vaso transparente.",
    detalles: ["Accionamiento eléctrico", "Recipiente transparente", "Color verde"],
    imagen: "imagenes/productos/picadora-electrica-mano.webp",
  },

  {
    id: "picador-manual-cuerda",
    codigo: "ID-ZRUNT",
    nombre: "Picador manual de verduras con cuerda",
    categoria: "cocina",
    precio: 14.50,
    descripcion: "Jala la argolla y las cuchillas pican cebolla, tomate o chile para tu chimol, sin usar electricidad. También lo buscan como picatodo manual.",
    detalles: ["Se acciona jalando una cuerda", "Recipiente transparente", "Tapa negra"],
    imagen: "imagenes/productos/picador-manual-cuerda.webp",
  },

  {
    id: "sarten-desayuno-divisiones",
    codigo: "ID-SLQH2",
    nombre: "Sartén para desayuno con 4 divisiones",
    categoria: "cocina",
    precio: 21.75,
    descripcion: "Prepara huevos, tocino y panqueques al mismo tiempo, cada uno en su espacio. Este sartén o plancha reparte el desayuno en cuatro secciones y se lava fácil.",
    detalles: ["4 divisiones", "Superficie antiadherente", "Mango con diseño tipo madera", "Color crema"],
    imagen: "imagenes/productos/sarten-desayuno-divisiones.webp",
  },

  {
    id: "cortador-pizza-motocicleta",
    codigo: "ID-RNF4U",
    nombre: "Cortador de pizza estilo motocicleta",
    categoria: "cocina",
    precio: 14.99,
    descripcion: "Una moto en miniatura que rueda sobre la pizza y la parte en porciones. Este cortapizzas también sirve para pan y masa, y es un regalo divertido para quien ama las motos.",
    detalles: ["La rueda delantera es la cuchilla", "Color negro con detalles rojos", "Trae soporte para dejarlo parado"],
    imagen: "imagenes/productos/cortador-pizza-motocicleta.webp",
  },

  {
    id: "cortador-pina-espiral",
    codigo: "ID-0I3C9",
    nombre: "Cortador de piña en espiral",
    categoria: "cocina",
    precio: 14.50,
    descripcion: "Gira el mango y saca la piña pelada, sin corazón y en rodajas en espiral. Este descorazonador te sirve para preparar fruta, jugos o postres.",
    detalles: ["Acero inoxidable 18/10", "Uso manual", "Mango negro"],
    imagen: "imagenes/productos/cortador-pina-espiral.webp",
  },

  {
    id: "pinza-agarra-platos-calientes",
    codigo: "ID-CMT6J",
    nombre: "Pinza de cocina para platos calientes",
    categoria: "cocina",
    precio: 13.50,
    descripcion: "Sujeta el borde de sartenes, ollas o platos dentro de la vaporera sin acercar la mano al calor. Es una pinza agarradora, práctica cuando no tienes a mano un guante de cocina.",
    detalles: ["Resistente al calor", "Para sartenes, ollas y vaporeras", "Color rojo"],
    imagen: "imagenes/productos/pinza-agarra-platos-calientes.webp",
  },

  {
    id: "organizador-ollas-8-niveles",
    codigo: "ID-AB76P",
    nombre: "Organizador de ollas y sartenes, 8 niveles",
    categoria: "cocina",
    precio: 19.99,
    descripcion: "Acomoda ollas, sartenes y tapas en vertical y deja de sacarlas todas para usar una. Este porta ollas aprovecha la altura del mueble. Las ollas de la foto no van incluidas.",
    detalles: ["8 niveles", "Color negro", "Ollas y sartenes no incluidos"],
    imagen: "imagenes/productos/organizador-ollas-8-niveles.webp",
  },

  {
    id: "molinillo-electrico-pimienta",
    codigo: "ID-8909K",
    nombre: "Molinillo eléctrico de sal y pimienta",
    categoria: "cocina",
    precio: 13.99,
    descripcion: "Muele sal o pimienta directo sobre el plato con una sola mano. Este molino de especias se activa con un botón y lleva una luz abajo para ver cuánto estás sirviendo.",
    detalles: ["Funciona con baterías recargables", "Uso con un solo botón", "Luz en la salida", "Depósito transparente"],
    imagen: "imagenes/productos/molinillo-electrico-pimienta.webp",
  },

  {
    id: "maquina-manual-embutidos",
    codigo: "ID-6QEW0",
    nombre: "Máquina manual para hacer embutidos",
    categoria: "cocina",
    precio: 15.50,
    descripcion: "Rellena tus propios chorizos y salchichas en casa: pones la carne sazonada en el tubo y empujas el émbolo. Es una embutidora sencilla que trabaja a mano.",
    detalles: ["Accionamiento manual", "Tubo con émbolo y boquilla", "Color gris claro"],
    imagen: "imagenes/productos/maquina-manual-embutidos.webp",
  },

  {
    id: "cortador-verduras-manivela",
    codigo: "ID-STUI2",
    nombre: "Cortador de verduras con manivela",
    categoria: "cocina",
    precio: 24.00,
    descripcion: "Metes el pepino o la zanahoria por arriba, das vuelta a la manivela y cae ya cortado. Es un rallador de tambor manual para rebanadas, rallado y cubos.",
    detalles: ["Rebana, ralla y corta en cubos", "Funciona sin electricidad", "Fácil de desarmar y limpiar", "Color verde"],
    imagen: "imagenes/productos/cortador-verduras-manivela.webp",
  },

  {
    id: "picador-rebanador-5-en-1",
    codigo: "ID-SE1VW",
    nombre: "Picador y rebanador manual 5 en 1",
    categoria: "cocina",
    precio: 17.99,
    descripcion: "Aprieta el mango y corta la verdura en cubos, tiras o rebanadas según la rejilla que le pongas. Este cortador de mano también ralla, y trae un recipiente con tapa.",
    detalles: ["Incluye 7 piezas", "5 cuchillas intercambiables", "Recipiente con tapa", "Color negro con naranja"],
    imagen: "imagenes/productos/picador-rebanador-5-en-1.webp",
  },

  {
    id: "dispensador-doble-cereales",
    codigo: "ID-RRSO6",
    nombre: "Dispensador doble de cereales y granos",
    categoria: "cocina",
    precio: 16.99,
    descripcion: "Sirve el cereal del desayuno girando la perilla, directo al tazón. Este dispensador o cerealero de dos depósitos también guarda granos, frijoles, café o confites.",
    detalles: ["2 depósitos transparentes con tapa", "Una perilla por depósito", "Base color negro"],
    imagen: "imagenes/productos/dispensador-doble-cereales.webp",
  },

  {
    id: "botella-para-hacer-hielo",
    codigo: "ID-V10GW",
    nombre: "Botella para hacer hielo portátil",
    categoria: "cocina",
    precio: 16.99,
    descripcion: "Llénala con agua, congélala por varias horas, ábrela y presiona suave para soltar las bolitas de hielo. Es un molde para hielo en forma de botella, con asa para llevarlo contigo.",
    detalles: ["Hace hielo en forma de bolitas", "Material libre de BPA", "Tapa con asa", "Reutilizable"],
    imagen: "imagenes/productos/botella-para-hacer-hielo.webp",
  },

  {
    id: "afilador-electrico-cuchillos",
    codigo: "ID-Q6D1V",
    nombre: "Afilador eléctrico de cuchillos inalámbrico",
    categoria: "cocina",
    precio: 14.50,
    descripcion: "Pasa el cuchillo por la ranura y devuélvele el filo sin buscar un tomacorriente. Este amolador Swift Sharp también es para tijeras. Úsalo con cuidado y lejos de los niños.",
    detalles: ["Funciona sin cables", "Para cuchillos y tijeras", "Marca Swift Sharp", "Color verde con negro"],
    imagen: "imagenes/productos/afilador-electrico-cuchillos.webp",
  },

  {
    id: "condimentero-giratorio-frascos",
    codigo: "ID-ZG1QA",
    nombre: "Condimentero giratorio con frascos",
    categoria: "cocina",
    precio: 25.50,
    descripcion: "Gira la torre y encuentra el orégano, la pimienta o el achiote sin mover los demás frascos. Este especiero trae sus frascos herméticos y ocupa poco espacio en la cocina.",
    detalles: ["Giro de 360 grados", "Incluye frascos herméticos", "3 niveles de frascos", "Color plateado"],
    imagen: "imagenes/productos/condimentero-giratorio-frascos.webp",
  },

  {
    id: "molino-manual-carne",
    codigo: "ID-JPO8J",
    nombre: "Molino manual de carne con manivela",
    categoria: "cocina",
    precio: 22.50,
    descripcion: "Muele en casa carne de res, cerdo o pollo para tortitas, albóndigas o embutidos. Esta moledora se prensa al borde de la mesa y también procesa verduras.",
    detalles: ["Se sujeta a la mesa con prensa", "Piezas desmontables para lavar", "Funciona con manivela"],
    imagen: "imagenes/productos/molino-manual-carne.webp",
  },

  {
    id: "selladora-vacio-alimentos",
    codigo: "ID-O9SQK",
    nombre: "Selladora al vacío para alimentos",
    categoria: "cocina",
    precio: 18.99,
    descripcion: "Pon la bolsa, presiona el botón y la máquina saca el aire y sella. Esta empacadora al vacío te ayuda a guardar carnes, pescado, frutas o granos en la refri o el congelador.",
    detalles: ["Sella al vacío", "Se maneja con botones", "Diseño compacto", "Color blanco"],
    imagen: "imagenes/productos/selladora-vacio-alimentos.webp",
  },

  {
    id: "cortador-rallador-vertical",
    codigo: "ID-LEC2K",
    nombre: "Cortador y rallador vertical de verduras",
    categoria: "cocina",
    precio: 24.00,
    descripcion: "Baja la palanca y las rebanadas caen en la bandeja, con la verdura metida en el embudo y no en tu mano. Es una mandolina vertical para tiras, rallado y cubos.",
    detalles: ["Rebanadas, tiras, rallado y cubos", "Bandeja transparente", "Color blanco con verde menta"],
    imagen: "imagenes/productos/cortador-rallador-vertical.webp",
  },

  {
    id: "mini-licuadora-portatil-420",
    codigo: "ID-62D9B",
    nombre: "Mini licuadora portátil de 420 ml",
    categoria: "cocina",
    precio: 18.50,
    descripcion: "Haz tu licuado de fresa en la oficina o antes del gimnasio, en el mismo vaso donde lo tomas. Esta batidora pequeña también es para jugos y smoothies.",
    detalles: ["Capacidad de 420 ml", "Aro para llevarla en la mano", "Color blanco"],
    imagen: "imagenes/productos/mini-licuadora-portatil-420.webp",
    destacado: true,
  },

  {
    id: "rebanador-carne-18-cortes",
    codigo: "ID-59F20",
    nombre: "Rebanador manual de carne",
    categoria: "cocina",
    precio: 25.50,
    descripcion: "Coloca la pieza en la base, baja la cuchilla múltiple y saca hasta 18 rebanadas parejas de una vez. Este cortador va con carne fresca, pollo o pescado. Guárdalo lejos de los niños.",
    detalles: ["Hasta 18 rebanadas en un corte", "Cuchilla de acero inoxidable", "Mango antideslizante", "Incluye base para la carne"],
    imagen: "imagenes/productos/rebanador-carne-18-cortes.webp",
  },

  {
    id: "molino-electrico-cafe-granos",
    codigo: "ID-I66IS",
    nombre: "Molino eléctrico de café y granos",
    categoria: "cocina",
    precio: 20.00,
    descripcion: "Café recién molido en tu cocina, y también semillas, granos o especias para tus recados. Este molinillo es compacto y deja ver el punto de la molienda por la tapa.",
    detalles: ["Recipiente de acero inoxidable", "Tapa transparente", "Para café, semillas y especias"],
    imagen: "imagenes/productos/molino-electrico-cafe-granos.webp",
    destacado: true,
  },

  {
    id: "set-cuchillos-cocina-rosado",
    codigo: "ID-U0JC6",
    nombre: "Set de cuchillos de cocina, 7 piezas",
    categoria: "cocina",
    precio: 21.50,
    descripcion: "Todo a juego en color rosado: cuatro cuchillos, pelador y tijera que se guardan en su tabla soporte. Un juego de cocina útil para quien estrena casa. Déjalo lejos de los niños.",
    detalles: ["7 piezas en total", "4 cuchillos de acero inoxidable", "Pelador, tijera y tabla soporte", "Color rosado"],
    imagen: "imagenes/productos/set-cuchillos-cocina-rosado.webp",
    destacado: true,
  },

  {
    id: "protector-estufa-set-4",
    codigo: "ID-2YVYC",
    nombre: "Protectores para estufa, set de 4",
    categoria: "cocina",
    precio: 20.00,
    descripcion: "Se ponen alrededor de los quemadores para que la grasa y los derrames no caigan sobre la cocina. Son cubiertas negras para tope de gas, con un agujero al centro para la hornilla.",
    detalles: ["Incluye 4 protectores", "Forma cuadrada con agujero central", "Color negro"],
    imagen: "imagenes/productos/protector-estufa-set-4.webp",
  },

  {
    id: "destapador-tuberias-tornado",
    codigo: "ID-XDU9T",
    nombre: "Destapador de tuberías Tornado Mundial",
    categoria: "cocina",
    precio: 14.50,
    descripcion: "Limpiador para lavamanos, lavaderos y desagües lentos: ayuda a disolver grasa, jabón y residuos en la cañería. Úsalo con guantes y lejos de los niños.",
    detalles: ["Contenido: 260 g", "Marca Tornado Mundial", "Para tuberías y drenajes"],
    imagen: "imagenes/productos/destapador-tuberias-tornado.webp",
  },

  {
    id: "limpiavidrios-doble-cara",
    codigo: "ID-MH1MK",
    nombre: "Limpiador de vidrios doble cara",
    categoria: "cocina",
    precio: 14.99,
    descripcion: "Limpiavidrios con un paño en cada cara y agarre cómodo para la mano. Te sirve para lavar ventanas, espejos y otros vidrios de la casa.",
    detalles: ["Dos caras con paño absorbente", "Mango con forma para los dedos", "Color amarillo con blanco"],
    imagen: "imagenes/productos/limpiavidrios-doble-cara.webp",
  },

  {
    id: "almohada-cervical-memory-foam",
    codigo: "ID-Q1VDA",
    nombre: "Almohada cervical de memory foam",
    categoria: "cocina",
    precio: 25.00,
    descripcion: "Almohada con forma ondulada que sigue el contorno de la cabeza y el cuello. Es de espuma viscoelástica y la funda se quita para lavarla.",
    detalles: ["Medidas: 50 x 30 cm", "Espuma memory foam (viscoelástica)", "Funda removible y lavable"],
    imagen: "imagenes/productos/almohada-cervical-memory-foam.webp",
  },

  {
    id: "bases-ruedas-electrodomesticos",
    codigo: "ID-C1MRR",
    nombre: "Bases ajustables con ruedas, 2 piezas",
    categoria: "cocina",
    precio: 20.00,
    descripcion: "Par de rieles con ruedas para poner debajo de la refri, la lavadora o un mueble pesado y moverlos al limpiar. El largo se ajusta al tamaño del aparato.",
    detalles: ["Incluye 2 bases", "Carga del par: hasta 500 libras", "Estructura metálica, largo ajustable", "Superficie antideslizante"],
    imagen: "imagenes/productos/bases-ruedas-electrodomesticos.webp",
  },

  {
    id: "trapeador-cubeta-centrifuga",
    codigo: "ID-VEY3W",
    nombre: "Trapeador con cubeta centrífuga",
    categoria: "cocina",
    precio: 19.50,
    descripcion: "Mete el trapeador en la canasta, gíralo y sale escurrido sin exprimirlo con las manos. El juego trae mopa redonda y balde con escurridor.",
    detalles: ["Mango giratorio de 360°", "Cubeta con escurridor integrado", "Cubeta verde, mopa blanca"],
    imagen: "imagenes/productos/trapeador-cubeta-centrifuga.webp",
    destacado: true,
  },

  {
    id: "estante-bano-sobre-inodoro",
    codigo: "ID-1O13U",
    nombre: "Estante para baño sobre el inodoro",
    categoria: "cocina",
    precio: 27.00,
    descripcion: "Repisa alta que se coloca alrededor del inodoro para usar el espacio de arriba. Ahí te caben toallas, champú, papel higiénico y plantas.",
    detalles: ["3 repisas", "Color blanco", "Patas antideslizantes", "Fácil de armar"],
    imagen: "imagenes/productos/estante-bano-sobre-inodoro.webp",
  },

  {
    id: "estante-organizador-lavadora",
    codigo: "ID-K46LV",
    nombre: "Estante organizador para lavadora",
    categoria: "cocina",
    precio: 27.00,
    descripcion: "Mueble de repisas que se coloca alrededor de la lavadora para usar el espacio de arriba. Deja a mano el detergente, el suavizante y la ropa doblada.",
    detalles: ["3 repisas", "Color negro"],
    imagen: "imagenes/productos/estante-organizador-lavadora.webp",
  },

  {
    id: "tendedero-giratorio-plegable",
    codigo: "ID-0OVLT",
    nombre: "Tendedero giratorio de varios niveles",
    categoria: "cocina",
    precio: 22.48,
    descripcion: "Tendedero de pie para secar ropa dentro de la casa: medias en las pinzas de arriba y toallas o camisas en los brazos. Se pliega cuando terminas.",
    detalles: ["24 pinzas para colgar", "Brazos que giran 360°", "Plegable", "Base antideslizante"],
    imagen: "imagenes/productos/tendedero-giratorio-plegable.webp",
  },

  {
    id: "zapatera-abierta-5-niveles",
    codigo: "ID-P0ETB",
    nombre: "Organizador multiusos de 5 niveles",
    categoria: "cocina",
    precio: 20.50,
    descripcion: "Zapatera abierta con una bandeja arriba para carteras, maquillaje o accesorios. Los niveles de abajo dejan los zapatos a la vista, junto a la puerta o en el cuarto.",
    detalles: ["5 niveles", "Color blanco", "Bandeja superior con borde"],
    imagen: "imagenes/productos/zapatera-abierta-5-niveles.webp",
  },

  {
    id: "zapatera-cerrada-8-niveles",
    codigo: "ID-MY7A7",
    nombre: "Zapatera con cubierta de 8 niveles",
    categoria: "cocina",
    precio: 27.00,
    descripcion: "Organizador de calzado de dos columnas con cubierta que se enrolla para abrirlo. Guarda los zapatos de toda la familia en un solo mueble y tiene bolsas al costado.",
    detalles: ["8 niveles en dos columnas", "Tubos de acero", "Cubierta enrollable de color oscuro", "Bolsas laterales"],
    imagen: "imagenes/productos/zapatera-cerrada-8-niveles.webp",
    destacado: true,
  },

  {
    id: "crema-limpiadora-multiusos",
    codigo: "ID-YGHGW",
    nombre: "Crema limpiadora multiusos Kisi",
    categoria: "cocina",
    precio: 14.99,
    descripcion: "Crema en bote para limpiar distintas superficies del hogar. Haz primero una prueba en un rincón poco visible. Úsala con guantes y lejos de los niños.",
    detalles: ["Contenido: 260 g", "Marca Kisi", "Para varias superficies"],
    imagen: "imagenes/productos/crema-limpiadora-multiusos.webp",
  },

  {
    id: "ventilador-enfriador-portatil",
    codigo: "ID-6JNF4",
    nombre: "Ventilador portátil con enfriador de aire",
    categoria: "cocina",
    precio: 21.75,
    descripcion: "Ventilador de mesa que además echa una brisa húmeda, como un mini enfriador. Se conecta por USB y lo llevas de la correa del cuarto a la oficina.",
    detalles: ["3 niveles de velocidad", "Funciona con USB", "Luz LED ambiental", "Correa para cargarlo"],
    imagen: "imagenes/productos/ventilador-enfriador-portatil.webp",
  },

  {
    id: "maquina-coser-portatil-manual",
    codigo: "ID-Q3JJR",
    nombre: "Máquina de coser portátil de mano",
    categoria: "cocina",
    precio: 16.50,
    descripcion: "Costurera pequeña que manejas con una mano, útil para ruedos, bolsas y arreglos rápidos sin sacar una máquina grande. Funciona en diferentes telas.",
    detalles: ["Color blanco", "Ligera y portátil", "Para ropa, bolsas y cierres", "Caja Handy Stitch"],
    imagen: "imagenes/productos/maquina-coser-portatil-manual.webp",
    destacado: true,
  },

  {
    id: "mini-kit-costura-estuche",
    codigo: "ID-5WHOS",
    nombre: "Mini kit de costura con estuche",
    categoria: "cocina",
    precio: 12.50,
    descripcion: "Costurero de bolsillo para pegar un botón o arreglar un ruedo donde estés. Trae lo básico, ordenado en un estuche que cabe en la cartera.",
    detalles: ["Estuche rosado con tapa", "Hilos de varios colores", "Tijeras, agujas y alfileres", "Botones y ganchos de seguridad"],
    imagen: "imagenes/productos/mini-kit-costura-estuche.webp",
  },

  // ==========================================================================
  //  PRODUCTOS ECOLÓGICOS  ·  categoria: "ecologicos"
  // ==========================================================================

  {
    id: "serie-luz-led-calida-20m",
    codigo: "ID-Y4FX2",
    nombre: "Serie solar de luz LED cálida, 20 metros",
    categoria: "ecologicos",
    precio: 20.99,
    descripcion: "Guía de luces de tono cálido para adornar la terraza, el corredor o la sala. Trae panel solar con su controlador.",
    detalles: ["200 luces LED", "Largo: 20 metros", "Panel solar y controlador", "Marca MeidiMake"],
    imagen: "imagenes/productos/serie-luz-led-calida-20m.webp",
  },

  {
    id: "lampara-solar-pared-doble",
    codigo: "ID-CZPUU",
    nombre: "Lámpara solar de pared con doble farol",
    categoria: "ecologicos",
    precio: 15.99,
    descripcion: "Farol de pared para la entrada, la cochera o el patio. Se carga con el sol y se enciende sola cuando detecta movimiento.",
    detalles: ["Sensor de movimiento", "Panel solar integrado", "Dos faroles", "Modelo CL-228"],
    imagen: "imagenes/productos/lampara-solar-pared-doble.webp",
    destacado: true,
  },

  {
    id: "reflector-solar-sensor",
    codigo: "ID-M81YO",
    nombre: "Reflector solar Seisa con sensor",
    categoria: "ecologicos",
    precio: 18.99,
    descripcion: "Lámpara para exteriores que carga de día y alumbra el patio, el portón o el pasaje cuando alguien se acerca. La foto muestra la misma lámpara de frente y por detrás.",
    detalles: ["Sensor de movimiento", "Carga solar", "Resistente al clima", "Marca Seisa"],
    imagen: "imagenes/productos/reflector-solar-sensor.webp",
    destacado: true,
  },

  {
    id: "luces-solares-esferas-colores",
    codigo: "ID-TUF3W",
    nombre: "Luces solares de esferas multicolor",
    categoria: "ecologicos",
    precio: 16.50,
    descripcion: "Guía de bombillas redondas de colores para darle ambiente de fiesta al jardín, la terraza o el corredor. Toma la energía de su panel solar.",
    detalles: ["Bombillas estilo esfera", "Luz multicolor", "Panel solar", "Marca D&X Dixung"],
    imagen: "imagenes/productos/luces-solares-esferas-colores.webp",
  },

  {
    id: "luces-solares-cobre-5m",
    codigo: "ID-1UPEP",
    nombre: "Luces solares de alambre de cobre, 5 m",
    categoria: "ecologicos",
    precio: 17.99,
    descripcion: "Alambre fino con lucecitas cálidas para enrollar en un árbol, una maceta o la baranda. El panel lleva una estaca para clavarlo en la tierra.",
    detalles: ["150 luces LED", "Largo: 5 metros", "Resistente al agua (IP44)", "Marca MeidiMake"],
    imagen: "imagenes/productos/luces-solares-cobre-5m.webp",
  },

  {
    id: "guia-solar-200-focos",
    codigo: "ID-CLCZJ",
    nombre: "Guía de luces solares de 200 focos",
    categoria: "ecologicos",
    precio: 18.99,
    descripcion: "Serie de luces para adornar la fachada, el jardín, el corredor o una fiesta. Funciona con panel solar. Escoge entre multicolor y amarillo.",
    detalles: ["200 focos LED", "Largo: 20 metros", "Con panel solar"],
    imagen: "imagenes/productos/guia-solar-200-focos.webp",
    opciones: [{ nombre: "Color", valores: ["Multicolor", "Amarillo"] }],
  },

  {
    id: "flor-solar-jardin-led",
    codigo: "ID-XZDAC",
    nombre: "Flor solar artificial para jardín",
    categoria: "ecologicos",
    precio: 27.00,
    descripcion: "Rosa decorativa con luz LED que se clava en la grama o en una maceta. De día se carga con el sol y de noche ilumina el jardín, sin cables. El precio es por una flor; la foto muestra varias.",
    detalles: ["Modelo KQ-1003", "Panel solar en el tallo", "Luz LED decorativa", "Resistente a la intemperie"],
    imagen: "imagenes/productos/flor-solar-jardin-led.webp",
  },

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
    precio: 18.99,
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

  {
    id: "plancha-cabello-sonar",
    codigo: "ID-BHIWW",
    nombre: "Plancha para cabello Sonar",
    categoria: "cuidado-personal",
    precio: 18.99,
    descripcion: "Plancha alisadora con placas cerámicas y cuatro niveles de temperatura, para que elijas el calor según tu pelo. Deja que se enfríe antes de guardarla.",
    detalles: ["Placas cerámicas", "4 temperaturas", "Hasta 750 °F"],
    imagen: "imagenes/productos/plancha-cabello-sonar.webp",
  },

  {
    id: "maquina-sonar-3-en-1",
    codigo: "ID-JAA8C",
    nombre: "Máquina de barbería Sonar 3 en 1",
    categoria: "cuidado-personal",
    precio: 18.99,
    descripcion: "Corta el cabello, rasura y recorta vellos de la nariz con el mismo kit. Una máquina de pelar recargable para arreglarte en casa entre una visita y otra al barbero.",
    detalles: ["Corta cabello, rasuradora y corta vellos", "Recargable", "Modelo SN-6020"],
    imagen: "imagenes/productos/maquina-sonar-3-en-1.webp",
  },

  {
    id: "nebulizador-portatil-usb",
    codigo: "ID-C9DG9",
    nombre: "Nebulizador portátil de malla",
    categoria: "cuidado-personal",
    precio: 17.50,
    descripcion: "Nebulizador o inhalador de mano que se carga por USB, con mascarillas para adulto y para niño. Úsalo con el medicamento y la dosis que te indique tu médico.",
    detalles: ["Mascarilla para adulto y para niño", "Incluye boquilla bucal", "Incluye cable de carga USB", "Recargable"],
    imagen: "imagenes/productos/nebulizador-portatil-usb.webp",
  },

  {
    id: "recortador-puntas-inalambrico",
    codigo: "ID-KOK3U",
    nombre: "Recortador de puntas inalámbrico",
    categoria: "cuidado-personal",
    precio: 30.00,
    descripcion: "Se pasa por el mechón como si fuera un peine. Este cortapuntas está hecho para recortar las puntas abiertas, no el largo; se usa sin cable y trae peines guía.",
    detalles: ["Recargable por USB", "Incluye 2 peines guía", "Incluye cable USB y cepillo de limpieza", "Color negro"],
    imagen: "imagenes/productos/recortador-puntas-inalambrico.webp",
  },

  {
    id: "rizador-cabello-gw-7776",
    codigo: "ID-QKKHM",
    nombre: "Rizador de cabello GW-7776",
    categoria: "cuidado-personal",
    precio: 25.20,
    descripcion: "Tenaza rizadora de calentamiento PTC para hacerte ondas o rizos en casa. El mechón se acomoda entre las varillas que rodean el tubo; cuida no tocarlo mientras esté caliente.",
    detalles: ["Marca GW, modelo GW-7776", "Calentamiento PTC", "Color rosado con blanco"],
    imagen: "imagenes/productos/rizador-cabello-gw-7776.webp",
  },

  {
    id: "limpiador-electrico-brochas",
    codigo: "ID-6H372",
    nombre: "Limpiador eléctrico de brochas",
    categoria: "cuidado-personal",
    precio: 16.99,
    descripcion: "Lava varias brochas de maquillaje a la vez: las colocas en la tapa, el agua gira dentro del vaso y tú no tienes que tallar los pinceles uno por uno.",
    detalles: ["Recipiente transparente", "Tapa con espacio para varias brochas", "Botón de encendido en la base", "Color rosado"],
    imagen: "imagenes/productos/limpiador-electrico-brochas.webp",
    destacado: true,
  },

  {
    id: "depiladora-facial-cejas-2-en-1",
    codigo: "ID-TVKX5",
    nombre: "Depiladora facial y de cejas 2 en 1",
    categoria: "cuidado-personal",
    precio: 15.50,
    descripcion: "Cambia el cabezal y pasa de perfilar las cejas a rasurar el vello del rostro. Es una rasuradora facial delgada, tipo lápiz labial, que cabe en la cosmetiquera.",
    detalles: ["Cabezal para cejas", "Cabezal para el rostro", "Recargable por USB", "Acabado de brillos multicolor"],
    imagen: "imagenes/productos/depiladora-facial-cejas-2-en-1.webp",
  },

  {
    id: "depiladora-facial-rosada",
    codigo: "ID-Y1LAF",
    nombre: "Depiladora facial recargable rosada",
    categoria: "cuidado-personal",
    precio: 16.50,
    descripcion: "Rasuradora de cabezal redondo para el vello del rostro. Por su forma de cápsula se agarra bien y va contigo en la cartera.",
    detalles: ["Recargable por USB", "Cabezal redondo", "Color rosado con dorado"],
    imagen: "imagenes/productos/depiladora-facial-rosada.webp",
  },

  {
    id: "pestanas-postizas-3d-007",
    codigo: "ID-LLHN5",
    nombre: "Pestañas postizas 3D Sweet Beauty",
    categoria: "cuidado-personal",
    precio: 12.99,
    descripcion: "Pestañas falsas hechas a mano, con acabado en capas y efecto voluminoso, para una salida o una fiesta. El modelo 007 trae un par en su estuche.",
    detalles: ["Un par, modelo 007", "Hechas a mano", "Efecto voluminoso en capas"],
    imagen: "imagenes/productos/pestanas-postizas-3d-007.webp",
  },

  {
    id: "removedor-callos-electrico",
    codigo: "ID-RIRM3",
    nombre: "Removedor de callos eléctrico JiaMiPi",
    categoria: "cuidado-personal",
    precio: 15.50,
    descripcion: "Lima eléctrica para pies con disco giratorio, pensada para las durezas de los talones. Úsala sobre piel seca y sana, sin presionar, y evítala si tienes heridas.",
    detalles: ["Con motor", "Disco para limar", "Color blanco"],
    imagen: "imagenes/productos/removedor-callos-electrico.webp",
  },

  {
    id: "masajeador-cuero-cabelludo",
    codigo: "ID-NEC1L",
    nombre: "Masajeador de cuero cabelludo",
    categoria: "cuidado-personal",
    precio: 18.50,
    descripcion: "Masajeador eléctrico para la cabeza, con puntas suaves que puedes usar mientras te lavas el pelo. No lo uses si llevas marcapasos o estás en embarazo.",
    detalles: ["Cerdas suaves", "Botón de encendido arriba", "Color lila con negro"],
    imagen: "imagenes/productos/masajeador-cuero-cabelludo.webp",
  },

  {
    id: "banda-facial-menton",
    codigo: "ID-OV0H0",
    nombre: "Banda facial para mentón",
    categoria: "cuidado-personal",
    precio: 14.50,
    descripcion: "Una venda de tela que rodea la cara y se ajusta bajo la barbilla, para acompañar tu rutina de cuidado personal en casa. Aflójala si te aprieta.",
    detalles: ["Diseño envolvente", "Ajuste alrededor del mentón", "Color verde con gris"],
    imagen: "imagenes/productos/banda-facial-menton.webp",
  },

  {
    id: "exfoliante-naranja-tubo",
    codigo: "ID-PYQF2",
    nombre: "Exfoliante de naranja en tubo",
    categoria: "cuidado-personal",
    precio: 15.50,
    descripcion: "Exfoliante o «scrub» para retirar células muertas e impurezas de la piel. Aplícalo en casa con un masaje suave, enjuaga y no lo uses sobre piel irritada.",
    detalles: ["Presentación en tubo", "Etiqueta «Orange Exfoliante»"],
    imagen: "imagenes/productos/exfoliante-naranja-tubo.webp",
  },

  {
    id: "shampoo-tinte-cafe-500ml",
    codigo: "ID-LYN60",
    nombre: "Shampoo tinte café Meidu 500 ml",
    categoria: "cuidado-personal",
    precio: 20.00,
    descripcion: "Champú que tiñe el cabello de tono castaño y ayuda a cubrir las canas. Se aplica, se deja actuar y se enjuaga. Haz una prueba de alergia 48 horas antes.",
    detalles: ["500 ml", "Tono café castaño", "3 en 1", "Para hombres y mujeres"],
    imagen: "imagenes/productos/shampoo-tinte-cafe-500ml.webp",
  },

  {
    id: "shampoo-tinte-negro-500ml",
    codigo: "ID-NMGXF",
    nombre: "Shampoo tinte negro 500 ml",
    categoria: "cuidado-personal",
    precio: 20.00,
    descripcion: "¿Canas a la vista? Este champú colorante en tono negro ayuda a cubrirlas mientras te lavas el pelo, sin salir de casa. Haz una prueba de alergia 48 horas antes.",
    detalles: ["500 ml", "Tono negro", "3 en 1", "Para hombres y mujeres"],
    imagen: "imagenes/productos/shampoo-tinte-negro-500ml.webp",
  },

  {
    id: "set-rizador-cepillo-alisador",
    codigo: "ID-RCJFP",
    nombre: "Set de rizador y cepillo alisador",
    categoria: "cuidado-personal",
    precio: 30.00,
    descripcion: "Dos aparatos para cambiar de peinado: un cepillo eléctrico inalámbrico para alisar y una tenaza automática para ondular. Vienen juntos en una caja, listos para regalar.",
    detalles: ["Cepillo alisador inalámbrico", "Rizador automático", "2 piezas en un set", "Color rosado"],
    imagen: "imagenes/productos/set-rizador-cepillo-alisador.webp",
    destacado: true,
  },

  {
    id: "cortadora-cabello-gevey-gv081",
    codigo: "ID-WDMB6",
    nombre: "Cortadora de cabello Gevey GV-081",
    categoria: "cuidado-personal",
    precio: 21.75,
    descripcion: "Máquina de pelar de cuerpo dorado con un dragón en relieve, para cortar el cabello en casa. Trae peines guía y funciona con batería recargable.",
    detalles: ["Carga por USB", "Incluye 3 peines guía", "Incluye cable y cepillo de limpieza", "Color dorado"],
    imagen: "imagenes/productos/cortadora-cabello-gevey-gv081.webp",
    destacado: true,
  },

  {
    id: "cortadora-pelo-gti-322",
    codigo: "ID-403L5",
    nombre: "Cortadora de pelo GTI-322",
    categoria: "cuidado-personal",
    precio: 17.99,
    descripcion: "Con su cuerpo transparente que deja ver el circuito y su pantalla digital, esta máquina para cortar pelo y barba no pasa desapercibida. Se recarga y se agarra con comodidad.",
    detalles: ["Recargable", "Pantalla digital", "Para barba y cabello", "Color verde limón"],
    imagen: "imagenes/productos/cortadora-pelo-gti-322.webp",
  },

  {
    id: "crema-hidratante-hoygi-100g",
    codigo: "ID-AT8J0",
    nombre: "Crema hidratante Hoygi 100 g",
    categoria: "cuidado-personal",
    precio: 32.00,
    descripcion: "Crema humectante para rostro, cuello y cuerpo, con colágeno, niacinamida, centella asiática y ácido hialurónico. El envase indica que es para todo tipo de piel.",
    detalles: ["100 g", "Con niacinamida y ácido hialurónico", "Con colágeno y centella asiática", "Para todo tipo de piel"],
    imagen: "imagenes/productos/crema-hidratante-hoygi-100g.webp",
  },

  {
    id: "crema-facial-qinglin-50g",
    codigo: "ID-VABQS",
    nombre: "Crema facial Qinglin 50 g",
    categoria: "cuidado-personal",
    precio: 29.00,
    descripcion: "Crema hidratante para la cara con polipéptidos, en caja plateada con reflejos. Extiéndela sobre el rostro limpio como parte de tu rutina de cuidado facial.",
    detalles: ["50 g", "Con polipéptidos"],
    imagen: "imagenes/productos/crema-facial-qinglin-50g.webp",
  },

  {
    id: "mascarilla-biokera-hidratante",
    codigo: "ID-Q8506",
    nombre: "Mascarilla hidratante Biokera 1 litro",
    categoria: "cuidado-personal",
    precio: 27.00,
    descripcion: "Tratamiento capilar de Salerm para cabello muy seco, con aceite de germen de trigo y sin sulfatos. El bote de un litro rinde para la familia o para tu salón.",
    detalles: ["1000 ml", "Con aceite de germen de trigo", "Sin sulfatos"],
    imagen: "imagenes/productos/mascarilla-biokera-hidratante.webp",
  },

  {
    id: "crema-depilatoria-coco-xtracare",
    codigo: "ID-03X9J",
    nombre: "Crema depilatoria de coco XtraCare",
    categoria: "cuidado-personal",
    precio: 10.99,
    descripcion: "Para quitar el vello del cuerpo en la ducha, sin rasuradora. Lleva aceite de coco y vitamina E, para piel sensible. Pruébala antes en una zona pequeña y no la uses en piel irritada.",
    detalles: ["227 g", "Con aceite de coco y vitamina E", "Para piel sensible"],
    imagen: "imagenes/productos/crema-depilatoria-coco-xtracare.webp",
  },

  {
    id: "jabon-corporal-salicilico-xtracare",
    codigo: "ID-AWJTA",
    nombre: "Jabón corporal con ácido salicílico",
    categoria: "cuidado-personal",
    precio: 11.50,
    descripcion: "Gel de baño exfoliante de XtraCare para piel del cuerpo con tendencia al acné. Combina ácido salicílico y PHA, y no tiene fragancia. Evita el contacto con los ojos.",
    detalles: ["250 ml", "Con ácido salicílico y PHA", "Sin fragancia"],
    imagen: "imagenes/productos/jabon-corporal-salicilico-xtracare.webp",
  },

  {
    id: "aceite-capilar-biokera-75ml",
    codigo: "ID-638XS",
    nombre: "Aceite capilar Biokera Yellow Shot",
    categoria: "cuidado-personal",
    precio: 33.75,
    descripcion: "Aceite para el pelo dañado o con frizz, con abisinia, almendras, plátano de Canarias y ginseng. Reparte unas gotas de medios a puntas; su fórmula es vegana.",
    detalles: ["75 ml", "Con aceites de abisinia y almendras", "Fórmula vegana"],
    imagen: "imagenes/productos/aceite-capilar-biokera-75ml.webp",
  },

  {
    id: "shampoo-biokera-yellow-shot",
    codigo: "ID-562VI",
    nombre: "Shampoo Biokera Yellow Shot 300 ml",
    categoria: "cuidado-personal",
    precio: 32.64,
    descripcion: "Champú vegano de limpieza suave para cabello maltratado, con plátano de Canarias, ginseng, manteca de mango y aceite de almendras. No lleva sulfatos.",
    detalles: ["300 ml", "Sin sulfatos", "Fórmula vegana", "Con manteca de mango"],
    imagen: "imagenes/productos/shampoo-biokera-yellow-shot.webp",
  },

  {
    id: "crema-rizos-biokera-300ml",
    codigo: "ID-X45MX",
    nombre: "Crema para rizos Biokera 300 ml",
    categoria: "cuidado-personal",
    precio: 32.64,
    descripcion: "Crema de peinar que se queda en el pelo, sin enjuague, para definir colochos y controlar el frizz. Su fórmula vegana lleva plátano de Canarias, mango y ylang ylang.",
    detalles: ["300 ml", "Sin enjuague", "Fórmula vegana", "Envase con dosificador"],
    imagen: "imagenes/productos/crema-rizos-biokera-300ml.webp",
  },

  {
    id: "mascarilla-cabello-tenido-backbar",
    codigo: "ID-XXIOU",
    nombre: "Mascarilla para cabello teñido Backbar",
    categoria: "cuidado-personal",
    precio: 29.98,
    descripcion: "Si te pintas el pelo, esta crema de tratamiento es para cuidar el color y desenredar después del lavado. Contiene extracto de semillas de girasol y vitamina E.",
    detalles: ["1000 ml", "Color Mask N.º 05 Cream Plus", "Con extracto de semillas de girasol"],
    imagen: "imagenes/productos/mascarilla-cabello-tenido-backbar.webp",
  },

  {
    id: "corrector-postura-sibote",
    codigo: "ID-OJAK1",
    nombre: "Corrector de postura ajustable Sibote",
    categoria: "cuidado-personal",
    precio: 16.99,
    descripcion: "Arnés o faja para la espalda alta, con tirantes que se ajustan en los hombros y bajo los brazos. Sirve para hombre y mujer, y se puede llevar encima de la camiseta.",
    detalles: ["Modelo ST-4250", "Tirantes ajustables", "Para hombre y mujer", "Color negro"],
    imagen: "imagenes/productos/corrector-postura-sibote.webp",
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

  {
    id: "leggins-deportivos-cintura-alta",
    codigo: "ID-8Y04W",
    nombre: "Leggins deportivos de cintura alta",
    categoria: "ropa-accesorios",
    precio: 19.50,
    descripcion: "Licras ajustadas de cintura alta para yoga, gimnasio o andar cómoda en casa. Escribe tu talla en «Indicaciones para la entrega» al hacer tu pedido.",
    detalles: ["Cintura alta", "Diseño ajustado", "Se muestran en gris jaspeado"],
    imagen: "imagenes/productos/leggins-deportivos-cintura-alta.webp",
  },

  {
    id: "cinturon-maternidad-ajustable",
    codigo: "ID-VF61E",
    nombre: "Cinturón de maternidad ajustable",
    categoria: "ropa-accesorios",
    precio: 16.99,
    descripcion: "Faja de embarazo que se coloca bajo la barriga y da soporte a la espalda. Consulta a tu médico antes de usarla. Escribe tu talla en «Indicaciones para la entrega» al hacer tu pedido.",
    detalles: ["Color beige", "Ligero y transpirable", "Cierre ajustable al frente", "Marca Sibote, modelo 9001"],
    imagen: "imagenes/productos/cinturon-maternidad-ajustable.webp",
  },

  {
    id: "camiseta-moldeadora-hombre",
    codigo: "ID-OF832",
    nombre: "Camiseta moldeadora para hombre",
    categoria: "ropa-accesorios",
    precio: 17.99,
    descripcion: "Camisa tipo faja, de manga corta y cuello redondo, que queda ceñida al torso y se puede llevar debajo de la ropa. Escribe tu talla en «Indicaciones para la entrega» al hacer tu pedido.",
    detalles: ["Color blanco", "Manga corta", "Tela transpirable", "Marca Just One Shapers"],
    imagen: "imagenes/productos/camiseta-moldeadora-hombre.webp",
  },

  {
    id: "faja-moldeadora-short-beige",
    codigo: "ID-Q025A",
    nombre: "Faja moldeadora tipo short beige",
    categoria: "ropa-accesorios",
    precio: 17.50,
    descripcion: "Short faja de talle alto que cubre abdomen, cadera y parte del muslo, para usar bajo vestidos o pantalones. Escribe tu talla en «Indicaciones para la entrega» al hacer tu pedido.",
    detalles: ["Color beige", "Talle alto, con pierna corta", "Tela elástica y transpirable", "Marca Just One Shapers"],
    imagen: "imagenes/productos/faja-moldeadora-short-beige.webp",
  },

  {
    id: "pack-4-boxers-hombre",
    codigo: "ID-8YDBD",
    nombre: "Pack de 4 bóxers para hombre",
    categoria: "ropa-accesorios",
    precio: 23.59,
    descripcion: "Cuatro calzoncillos tipo bóxer de tela perforada, frescos para el calor de todos los días. Vienen en tonos vino, gris claro, gris oscuro y azul.",
    detalles: ["Incluye 4 bóxers", "Tela perforada transpirable", "Tallas de la L a la XXXXL"],
    imagen: "imagenes/productos/pack-4-boxers-hombre.webp",
    opciones: [{ nombre: "Talla", valores: ["L", "XL", "XXL", "XXXL", "XXXXL"] }],
    destacado: true,
  },

  {
    id: "calcetas-patas-de-pollo",
    codigo: "ID-9GZOJ",
    nombre: "Calcetas de patas de pollo",
    categoria: "ropa-accesorios",
    precio: 13.99,
    descripcion: "Calcetines largos que hacen ver tus piernas como patas de gallina, con plumas arriba y garras en la punta. Un regalo divertido para alguien con buen humor.",
    detalles: ["Unitalla, ajustables", "Largas, casi hasta la rodilla", "Colores negro, amarillo y blanco"],
    imagen: "imagenes/productos/calcetas-patas-de-pollo.webp",
    destacado: true,
  },

  {
    id: "faja-con-relleno-encaje",
    codigo: "ID-JNVL8",
    nombre: "Faja con relleno y orilla de encaje",
    categoria: "ropa-accesorios",
    precio: 25.00,
    descripcion: "Short faja con relleno en los glúteos y compresión en el abdomen, de tela suave y discreta. También la conocen como calzón con pompis o levantacola.",
    detalles: ["Relleno en los glúteos", "Compresión en el abdomen", "Orilla de encaje en las piernas"],
    imagen: "imagenes/productos/faja-con-relleno-encaje.webp",
    opciones: [{ nombre: "Talla", valores: ["M", "L", "XL", "XXL"] }],
  },

  {
    id: "pasta-limpiadora-zapatos",
    codigo: "ID-WAZC0",
    nombre: "Pasta limpiadora de zapatos",
    categoria: "ropa-accesorios",
    precio: 19.99,
    descripcion: "Crema para limpiar tenis y zapatos sin mojarlos: pones un poco en una esponja y frotas. Úsala con guantes y mantenla lejos de los niños.",
    detalles: ["Crema multiusos", "Limpieza sin agua", "Envase redondo con tapa"],
    imagen: "imagenes/productos/pasta-limpiadora-zapatos.webp",
  },

  {
    id: "cinturon-sin-hebilla-pack-5",
    codigo: "ID-4D65Q",
    nombre: "Cinturón sin hebilla, pack de 5",
    categoria: "ropa-accesorios",
    precio: 18.00,
    descripcion: "Correas cortas con gancho para mantener firmes tus jeans sin el bulto del cincho al frente. Se ponen y se quitan en segundos, y son cómodas para sentarte o manejar.",
    detalles: ["Incluye 5 piezas", "Color negro", "Con gancho de metal"],
    imagen: "imagenes/productos/cinturon-sin-hebilla-pack-5.webp",
  },

  {
    id: "pulsera-magnetica-cobre-ancha",
    codigo: "ID-XPRXV",
    nombre: "Pulsera magnética de cobre ancha",
    categoria: "ropa-accesorios",
    precio: 29.00,
    descripcion: "Brazalete de eslabones anchos con diseño de inspiración romana, imanes por dentro y broche de metal. No la uses si llevas marcapasos.",
    detalles: ["Color cobre", "Eslabones con relieve", "Imanes en la parte interior"],
    imagen: "imagenes/productos/pulsera-magnetica-cobre-ancha.webp",
  },

  {
    id: "pulsera-cobre-cristales-verdes",
    codigo: "ID-O8TZW",
    nombre: "Pulsera de cobre con cristales verdes",
    categoria: "ropa-accesorios",
    precio: 33.00,
    descripcion: "Pulsera magnética con cristales verdes rodeados de piedritas brillantes, para lucirla sola o con tu reloj (el de la foto no se incluye). No la uses si llevas marcapasos.",
    detalles: ["Cristales redondos verdes", "Tono cobre rosado", "Imanes en la parte interior"],
    imagen: "imagenes/productos/pulsera-cobre-cristales-verdes.webp",
  },

  {
    id: "gafas-hd-vision-sobre-lentes",
    codigo: "ID-SU6CJ",
    nombre: "Gafas HD Vision para usar sobre lentes",
    categoria: "ropa-accesorios",
    precio: 16.99,
    descripcion: "Lentes de sol envolventes y amplios, hechos para ponértelos encima de tus lentes con aumento al manejar de día o caminar bajo el sol.",
    detalles: ["Lente oscuro y marco negro", "Diseño envolvente", "Caben sobre lentes con aumento"],
    imagen: "imagenes/productos/gafas-hd-vision-sobre-lentes.webp",
  },

  // ==========================================================================
  //  ARTÍCULOS DE OFICINA  ·  categoria: "oficina"
  // ==========================================================================

  {
    id: "tecla-enter-gigante-usb",
    codigo: "ID-53MFG",
    nombre: "Tecla Enter gigante antiestrés USB",
    categoria: "oficina",
    precio: 17.00,
    descripcion: "Un cojín en forma de tecla Enter que se conecta a la computadora y sí funciona: dale un golpe en vez de apretar la del teclado. Buen regalo para la oficina.",
    detalles: ["Conexión USB", "Suave, tipo cojín", "Color negro"],
    imagen: "imagenes/productos/tecla-enter-gigante-usb.webp",
  },

  {
    id: "cojin-de-gel-con-funda",
    codigo: "ID-3249R",
    nombre: "Cojín de gel para silla con funda",
    categoria: "oficina",
    precio: 20.50,
    descripcion: "Almohadilla de gel con forma de panal para poner en la silla de la oficina, del comedor o del carro cuando pasas mucho rato sentado. Trae su funda.",
    detalles: ["Gel con diseño de panal", "Incluye funda negra", "Color azul"],
    imagen: "imagenes/productos/cojin-de-gel-con-funda.webp",
    destacado: true,
  },

  {
    id: "cinta-doble-cara-transparente",
    codigo: "ID-DP020",
    nombre: "Cinta adhesiva doble cara transparente",
    categoria: "oficina",
    precio: 14.99,
    descripcion: "Tirro de dos caras para fijar cosas livianas y ordenar tu espacio sin que se note. Se puede quitar, lavar y volver a usar.",
    detalles: ["Transparente", "Lavable y reutilizable", "Removible"],
    imagen: "imagenes/productos/cinta-doble-cara-transparente.webp",
  },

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
    precio: 16.99,
    descripcion: "Pinza de agarre para fortalecer manos y antebrazos. Tú eliges la resistencia con su perilla.",
    detalles: ["Resistencia ajustable de 5 a 60 kg"],
    imagen: "imagenes/productos/ejercitador-mano-ajustable.webp",
  },

  {
    id: "entrenador-dedos",
    codigo: "ID-4D04E",
    nombre: "Entrenador de dedos",
    categoria: "deportes-gym",
    precio: 15.99,
    descripcion: "Ejercitador que se sujeta a la muñeca para fortalecer los dedos al abrir y estirar la mano.",
    detalles: ["Resistencias de 13, 17 y 21 libras", "Muñequera incluida"],
    imagen: "imagenes/productos/entrenador-dedos.webp",
  },

  {
    id: "brazalete-deportivo-celular",
    codigo: "ID-0LIG7",
    nombre: "Brazalete deportivo para celular",
    categoria: "deportes-gym",
    precio: 16.50,
    descripcion: "Portacelular que se ajusta al brazo para correr, caminar o entrenar con las manos libres. También tiene espacio para llevar tus audífonos.",
    detalles: ["Color fucsia con gris", "Correa ajustable al brazo", "Dos compartimentos con cierre", "Modelo YXB01"],
    imagen: "imagenes/productos/brazalete-deportivo-celular.webp",
    destacado: true,
  },

  {
    id: "mini-masajeador-electrico",
    codigo: "ID-NRS0G",
    nombre: "Mini masajeador eléctrico de parche",
    categoria: "deportes-gym",
    precio: 16.99,
    descripcion: "Masajeador en forma de mariposa que se pega sobre la piel y se controla con los botones del centro. No lo uses si llevas marcapasos o estás en embarazo.",
    detalles: ["8 modos de masaje", "Pantalla digital", "Botones para subir y bajar"],
    imagen: "imagenes/productos/mini-masajeador-electrico.webp",
  },

  {
    id: "rodillera-deportiva-correas",
    codigo: "ID-4LWQZ",
    nombre: "Rodillera deportiva con correas",
    categoria: "deportes-gym",
    precio: 12.99,
    descripcion: "Rodillera elástica con banda cruzada que sujeta la rodilla al entrenar, correr o caminar. Se vende por unidad; si quieres el par, agrega dos.",
    detalles: ["Incluye 1 pieza", "Color negro con verde", "Banda cruzada"],
    imagen: "imagenes/productos/rodillera-deportiva-correas.webp",
  },

  {
    id: "tobillera-presion-deportiva",
    codigo: "ID-Z72ET",
    nombre: "Tobillera de presión deportiva",
    categoria: "deportes-gym",
    precio: 12.99,
    descripcion: "Venda tipo calcetín abierto, con banda cruzada que da compresión y soporte al tobillo en el deporte o en tu día a día. El precio es por una sola pieza.",
    detalles: ["Incluye 1 pieza", "Color gris y negro con verde", "Deja libres los dedos y la punta del pie"],
    imagen: "imagenes/productos/tobillera-presion-deportiva.webp",
  },

  {
    id: "bascula-digital-inteligente",
    codigo: "ID-IT2KV",
    nombre: "Báscula digital inteligente",
    categoria: "deportes-gym",
    precio: 18.99,
    descripcion: "Pesa de baño que se conecta por Bluetooth a una app en tu celular para registrar tu peso y ver tu progreso. Sirve para varios usuarios en casa.",
    detalles: ["Superficie de vidrio templado", "Capacidad de hasta 160 kg", "Pantalla LCD, en kg o lb", "Conexión Bluetooth con app"],
    imagen: "imagenes/productos/bascula-digital-inteligente.webp",
    destacado: true,
  },

  // ==========================================================================
  //  AUTO Y MOTO  ·  categoria: "auto"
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
    precio: 20.50,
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

  {
    id: "cobertor-para-moto",
    codigo: "ID-9LJCL",
    nombre: "Cobertor impermeable para moto",
    categoria: "auto",
    precio: 16.50,
    descripcion: "Funda gris para tapar tu moto cuando la dejas parqueada. Este cobertor cae desde los espejos hasta cerca de las llantas y la cubre del polvo y la lluvia.",
    detalles: ["Material impermeable", "Color gris"],
    imagen: "imagenes/productos/cobertor-para-moto.webp",
  },

  {
    id: "ojos-led-para-moto",
    codigo: "ID-C2076",
    nombre: "Ojos LED para moto",
    categoria: "auto",
    precio: 13.99,
    descripcion: "Par de luces con forma de ojos para darle otra cara al frente de tu moto. Elige el color de estos focos LED decorativos antes de pedir.",
    detalles: ["Par de luces LED", "Forma de ojos con pupila", "Marco negro"],
    imagen: "imagenes/productos/ojos-led-para-moto.webp",
    opciones: [{ nombre: "Color", valores: ["Verde", "Azul", "Blanco", "Amarillo"] }],
  },

  {
    id: "soporte-celular-sombrilla-moto",
    codigo: "ID-VGAZP",
    nombre: "Soporte de celular con sombrilla para moto",
    categoria: "auto",
    precio: 16.99,
    descripcion: "Lleva el teléfono en el timón con su propia sombrilla encima, que le da sombra y lo tapa de la lluvia. Este porta celular sirve para moto y bicicleta.",
    detalles: ["Incluye sombrilla negra", "Rotación de 360 grados", "Se sujeta al tubo del timón"],
    imagen: "imagenes/productos/soporte-celular-sombrilla-moto.webp",
  },

  {
    id: "espejo-led-visera-carro",
    codigo: "ID-BMWHP",
    nombre: "Espejo con luz LED para visera de carro",
    categoria: "auto",
    precio: 20.00,
    descripcion: "Espejo iluminado que se coloca en la visera, práctico para maquillarte o arreglarte antes de bajar del carro. La luz se controla con un toque y se recarga por cable.",
    detalles: ["3 niveles de intensidad de luz", "Control táctil", "Incluye cable para cargar", "Espejo con marco de luz LED"],
    imagen: "imagenes/productos/espejo-led-visera-carro.webp",
  },

  {
    id: "gafas-amarillas-para-manejar",
    codigo: "ID-GVG8T",
    nombre: "Gafas de lentes amarillos para manejar",
    categoria: "auto",
    precio: 20.00,
    descripcion: "Lentes de color amarillo con marco negro envolvente, pensados para usar al volante. Estas gafas tienen una ventanita amarilla en cada lado. Se entrega una unidad; la foto muestra tres.",
    detalles: ["Lentes amarillos", "Marco negro", "Ventanas laterales"],
    imagen: "imagenes/productos/gafas-amarillas-para-manejar.webp",
  },

  {
    id: "parasol-plegable-para-auto",
    codigo: "ID-1MM7L",
    nombre: "Parasol plegable para auto",
    categoria: "auto",
    precio: 18.50,
    descripcion: "Tapasol que se abre como un paraguas y cubre el parabrisas por dentro mientras el carro está al sol. Al terminar lo cierras y lo guardas en su funda.",
    detalles: ["Se abre y cierra como sombrilla", "Cara plateada hacia el vidrio", "Funda negra para guardarlo"],
    imagen: "imagenes/productos/parasol-plegable-para-auto.webp",
  },

  {
    id: "soporte-celular-retrovisor",
    codigo: "ID-HQ5JF",
    nombre: "Soporte de celular para retrovisor",
    categoria: "auto",
    precio: 15.00,
    descripcion: "Se engancha al espejo retrovisor y deja el teléfono a la vista para seguir el GPS, poner música o hablar con manos libres. Un porta celular que no ocupa el tablero.",
    detalles: ["Se sujeta al espejo retrovisor", "Brazos ajustables", "Color negro"],
    imagen: "imagenes/productos/soporte-celular-retrovisor.webp",
  },

  {
    id: "cepillo-quita-grasa-parabrisas",
    codigo: "ID-VEN2J",
    nombre: "Cepillo quitagrasa para parabrisas Homonth",
    categoria: "auto",
    precio: 25.00,
    descripcion: "Limpiavidrios con esponja y líquido para retirar la película de grasa del parabrisas de tu carro. Úsalo con guantes y lejos de los niños.",
    detalles: ["Contenido: 120 ml", "Marca Homonth", "Esponja blanca con tapa"],
    imagen: "imagenes/productos/cepillo-quita-grasa-parabrisas.webp",
  },

  {
    id: "estuche-impermeable-celular-moto",
    codigo: "ID-JTUM6",
    nombre: "Estuche impermeable de celular para moto",
    categoria: "auto",
    precio: 25.00,
    descripcion: "Guarda el teléfono dentro de una caja cerrada con frente transparente y fíjala al timón de la moto. Soporte con brazo articulado para acomodar la pantalla hacia ti.",
    detalles: ["Alto total con soporte: 24 cm", "Ancho del estuche: 10 cm", "Modelo HL-69", "Color negro"],
    imagen: "imagenes/productos/estuche-impermeable-celular-moto.webp",
  },

  {
    id: "ventilador-doble-para-auto",
    codigo: "ID-NZO57",
    nombre: "Ventilador doble para auto",
    categoria: "auto",
    precio: 20.77,
    descripcion: "Dos abanicos sobre una misma base para mover el aire dentro del carro en días calurosos o viajes largos. También lo puedes poner en la oficina o en la casa.",
    detalles: ["2 cabezales ajustables", "2 velocidades", "Interruptor en la base"],
    imagen: "imagenes/productos/ventilador-doble-para-auto.webp",
  },

  {
    id: "soporte-celular-tablero-autogrip",
    codigo: "ID-URGVW",
    nombre: "Soporte de celular para tablero AutoGrip",
    categoria: "auto",
    precio: 22.00,
    descripcion: "Base para el tablero que sostiene el teléfono acostado mientras sigues el mapa. Este porta celular trae al frente una tira de números giratorios para dejar tu contacto al parquear.",
    detalles: ["Ángulo ajustable de 360 grados", "Va sobre el tablero", "Tira con números giratorios", "Color negro"],
    imagen: "imagenes/productos/soporte-celular-tablero-autogrip.webp",
  },

  {
    id: "boquilla-metalica-para-manguera",
    codigo: "ID-KTWW6",
    nombre: "Boquilla metálica a presión para manguera",
    categoria: "auto",
    precio: 18.50,
    descripcion: "Pistola de agua que conectas a tu manguera para lavar el carro, las llantas o la moto con un chorro concentrado. La salida del agua se puede ajustar.",
    detalles: ["Cuerpo metálico negro", "Chorro ajustable", "Conector dorado para manguera"],
    imagen: "imagenes/productos/boquilla-metalica-para-manguera.webp",
  },

  {
    id: "luz-estrobo-led-recargable",
    codigo: "ID-Y1F7E",
    nombre: "Luz estrobo LED recargable",
    categoria: "auto",
    precio: 13.50,
    descripcion: "Lucecita intermitente para poner en el carro, la moto o la bicicleta y darles color. Este estrobo, o «strober», cambia de tono y de modo de luz. Se entrega una unidad; la foto muestra varias.",
    detalles: ["8 colores y varios modos", "Recargable", "Resistente al agua"],
    imagen: "imagenes/productos/luz-estrobo-led-recargable.webp",
  },

  {
    id: "organizador-asiento-para-auto",
    codigo: "ID-TH0ED",
    nombre: "Organizador de asiento para auto",
    categoria: "auto",
    precio: 17.99,
    descripcion: "Cuélgalo detrás del asiento delantero y ten a mano bebidas, pañuelos, celular y papeles. Es un guardatodo con bolsas de varios tamaños para viajar con el carro ordenado.",
    detalles: ["Bolsas laterales para bebidas", "Espacio para caja de pañuelos", "Se cuelga del respaldo"],
    imagen: "imagenes/productos/organizador-asiento-para-auto.webp",
  },

  {
    id: "kit-reparar-parabrisas",
    codigo: "ID-X6M8Z",
    nombre: "Kit para reparar parabrisas",
    categoria: "auto",
    precio: 15.99,
    descripcion: "Vidrio líquido y herramienta con ventosas para reparar tú mismo golpes pequeños en el parabrisas del carro. Úsalo con guantes y lejos de los niños.",
    detalles: ["Base amarilla con ventosas", "Frasco de vidrio líquido", "Incluye cuchilla y láminas"],
    imagen: "imagenes/productos/kit-reparar-parabrisas.webp",
  },

  {
    id: "retrovisor-con-camara-carro",
    codigo: "ID-TXMTL",
    nombre: "Retrovisor con cámara para carro",
    categoria: "auto",
    precio: 32.25,
    descripcion: "Espejo y cámara de tablero en una sola pieza: graba el camino mientras manejas y te muestra el video en su pantalla. Al llenarse la memoria, sigue grabando en ciclo.",
    detalles: ["Video Full HD 1080P", "Lente gran angular de 170 grados", "Admite memoria de hasta 32 GB", "Detección de movimiento"],
    imagen: "imagenes/productos/retrovisor-con-camara-carro.webp",
    destacado: true,
  },

  {
    id: "arrancador-bateria-con-cables",
    codigo: "ID-4SH4P",
    nombre: "Arrancador de batería con cables",
    categoria: "auto",
    precio: 49.99,
    descripcion: "Para cuando el carro no enciende por batería descargada: conecta las pinzas y pásale corriente sin depender de otro vehículo. Es un «jumper» portátil fácil de llevar en el baúl.",
    detalles: ["Pinzas roja y negra", "Cables desmontables", "Color negro con amarillo"],
    imagen: "imagenes/productos/arrancador-bateria-con-cables.webp",
  },

  {
    id: "inflador-arrancador-portatil",
    codigo: "ID-KS0ZN",
    nombre: "Inflador y arrancador portátil AF-C06",
    categoria: "auto",
    precio: 61.50,
    descripcion: "Un solo aparato para una llanta baja o una batería descargada: es compresor de aire y arrancador. También carga el celular y tiene linterna para emergencias.",
    detalles: ["Pantalla digital en BAR y PSI", "Pinzas para batería", "Manguera y boquillas para inflar", "Estuche negro"],
    imagen: "imagenes/productos/inflador-arrancador-portatil.webp",
    destacado: true,
  },

  {
    id: "juego-herramientas-46-piezas",
    codigo: "ID-VEA0X",
    nombre: "Juego de herramientas de 46 piezas",
    categoria: "auto",
    precio: 16.99,
    descripcion: "Dados, puntas y trinquete acomodados en un estuche rojo, para arreglos del carro, la moto o la casa. Cada pieza de este set de llaves tiene su lugar.",
    detalles: ["46 piezas", "Dados, puntas y trinquete", "Estuche rojo"],
    imagen: "imagenes/productos/juego-herramientas-46-piezas.webp",
    destacado: true,
  },

  {
    id: "set-fusibles-auto-101-piezas",
    codigo: "ID-64YDF",
    nombre: "Set de fusibles para auto de 101 piezas",
    categoria: "auto",
    precio: 18.50,
    descripcion: "Ten un fusible de repuesto cuando se queme uno en el carro. Vienen separados por color en una caja con divisiones, junto con la pinza para sacarlos.",
    detalles: ["101 piezas", "Incluye extractor rojo", "Caja transparente con divisiones"],
    imagen: "imagenes/productos/set-fusibles-auto-101-piezas.webp",
  },

  {
    id: "set-clips-sujetadores-carro",
    codigo: "ID-69HHK",
    nombre: "Set de clips sujetadores para carro",
    categoria: "auto",
    precio: 17.50,
    descripcion: "Grapas plásticas para reponer las que se quiebran o se pierden en parachoques, guardabarros, puertas y molduras. Compara la medida con la pieza de tu carro antes de pedir.",
    detalles: ["6 tipos de clips", "Nylon y plástico", "Caja transparente con divisiones"],
    imagen: "imagenes/productos/set-clips-sujetadores-carro.webp",
  },

  {
    id: "hidrolavadora-portatil-bateria",
    codigo: "ID-MSRHW",
    nombre: "Hidrolavadora portátil de batería",
    categoria: "auto",
    precio: 41.03,
    descripcion: "Pistola de agua a presión que trabaja con batería, cómoda para lavar el carro, la moto o el patio sin arrastrar un cable de corriente. Se alimenta por manguera.",
    detalles: ["Funciona con batería", "Manguera con conector naranja", "Boquilla roja"],
    imagen: "imagenes/productos/hidrolavadora-portatil-bateria.webp",
  },

  {
    id: "desengrasante-h7-32-onzas",
    codigo: "ID-60643",
    nombre: "Desengrasante H-7 de 32 onzas",
    categoria: "auto",
    precio: 19.50,
    descripcion: "Limpiador multiusos concentrado, en botella con atomizador, para quitar la grasa pesada de distintas superficies. Úsalo con guantes y lejos de los niños.",
    detalles: ["Contenido: 32 oz (946 ml)", "Botella con atomizador", "Con fragancia"],
    imagen: "imagenes/productos/desengrasante-h7-32-onzas.webp",
  },

  {
    id: "cepillo-giratorio-lavar-auto",
    codigo: "ID-D2EB9",
    nombre: "Cepillo giratorio para lavar auto",
    categoria: "auto",
    precio: 31.50,
    descripcion: "Conéctalo a la manguera, ponle jabón al depósito y talla la carrocería mientras sale el agua. Este cepillo de lavado también sirve para superficies de la casa.",
    detalles: ["Conexión a manguera", "Depósito para jabón", "Cabezal redondo giratorio"],
    imagen: "imagenes/productos/cepillo-giratorio-lavar-auto.webp",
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

  {
    id: "gotas-oidos-perros-gatos",
    codigo: "ID-UVZ94",
    nombre: "Gotas para oídos de perros y gatos",
    categoria: "mascotas",
    precio: 17.50,
    descripcion: "Líquido Peludos para la limpieza suave de las orejas de tu mascota, sea perro o gato. Si tiene dolor o secreción, llévala al veterinario.",
    detalles: ["Contenido: 120 ml", "Para perros y gatos", "Marca Peludos"],
    imagen: "imagenes/productos/gotas-oidos-perros-gatos.webp",
  },

  {
    id: "fuente-de-agua-mascotas",
    codigo: "ID-GH63Q",
    nombre: "Bebedero tipo fuente para mascotas",
    categoria: "mascotas",
    precio: 18.99,
    descripcion: "Fuente que deja caer el agua en chorritos para que tu perro o gato beba agua en movimiento. Un plato distinto al tazón de siempre.",
    detalles: ["Caída de agua tipo fuente", "Forma cuadrada", "Color blanco con gris", "Se vende 1 bebedero; la foto muestra dos"],
    imagen: "imagenes/productos/fuente-de-agua-mascotas.webp",
  },

  {
    id: "kit-aseo-para-mascotas",
    codigo: "ID-DCDJ0",
    nombre: "Kit de aseo para mascotas con máquina",
    categoria: "mascotas",
    precio: 17.99,
    descripcion: "Arregla a tu perro en casa con máquina para cortar pelo, peine y tijeras. También trae cortaúñas y lima para las patitas, como en la peluquería canina.",
    detalles: ["Máquina de cortar pelo con cable USB", "4 peines guía", "Cortaúñas, lima y tijeras", "Peine metálico y cepillo de limpieza"],
    imagen: "imagenes/productos/kit-aseo-para-mascotas.webp",
    destacado: true,
  },

];
