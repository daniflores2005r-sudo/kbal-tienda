/*
 * ============================================================================
 *  PRODUCTOS DE TU TIENDA KBAL
 * ============================================================================
 *  Aquí está todo lo que vendes: lo que escribas en este archivo es lo que se
 *  ve en la tienda. No necesitas saber programar. Solo cambia los textos que
 *  están entre comillas y los números, sin borrar comillas ni comas.
 *
 *  OJO: los 42 productos que vienen aquí son EJEMPLOS. Cámbialos por tus
 *  productos reales (o bórralos) antes de compartir tu tienda.
 *
 *  Cada producto es un bloque que empieza con { y termina con },
 *  Las líneas que empiezan con // son notas: la tienda no las lee.
 *
 *  QUÉ SIGNIFICA CADA DATO
 *    id              Nombre interno, único. Solo minúsculas, números y guiones
 *                    (sin espacios, tildes ni ñ). No lo cambies después de
 *                    publicar: los carritos guardados de tus clientes lo usan.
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
 *                          Para dos grupos (talla y color), mira "camiseta-basica".
 *
 *  DESPUÉS DE CADA CAMBIO
 *  Guarda, espera unos minutos y abre tu tienda con /?revisar al final de la
 *  dirección: te dice qué producto tiene algo mal escrito, o si todo está en orden.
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
 *  Consejo: haz un cambio a la vez y revisa tu tienda después de guardar.
 * ============================================================================
 */

// ----------------------------------------------------------------------------
//  CATEGORÍAS
//  Aparecen en la tienda en este mismo orden. El "id" es el nombre interno que
//  se escribe en el dato categoria de cada producto; el "nombre" es lo que ve
//  el cliente. Puedes cambiar un nombre cuando quieras. Si cambias un id,
//  cámbialo también en todos los productos de esa categoría.
//  Para agregar una categoría, copia una línea y ponle un id y un nombre nuevos.
// ----------------------------------------------------------------------------
window.KBAL_CATEGORIAS = [
  { id: "tecnologia", nombre: "Tecnología" },
  { id: "hogar", nombre: "Decoración para el hogar" },
  { id: "ecologicos", nombre: "Productos ecológicos" },
  { id: "cuidado-personal", nombre: "Cuidado personal" },
  { id: "ropa-accesorios", nombre: "Ropa y accesorios" },
  { id: "oficina", nombre: "Artículos de oficina" },
  { id: "deportes-gym", nombre: "Deportes y gym" },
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
    id: "audifonos-bluetooth",
    nombre: "Audífonos inalámbricos Bluetooth",
    categoria: "tecnologia",
    precio: 24.99,
    precioAnterior: 29.99,
    descripcion: "Auriculares de diadema con almohadillas suaves para escuchar tu música y contestar llamadas sin cables. Se pliegan para llevarlos en la mochila.",
    detalles: ["Batería de hasta 20 horas", "Bluetooth 5.0 y micrófono integrado", "Incluye cable de carga USB-C"],
    imagen: "imagenes/productos/audifonos-bluetooth.svg",
    etiqueta: "Más vendido",
    opciones: [{ nombre: "Color", valores: ["Morado", "Negro", "Blanco"] }],
    destacado: true,
  },

  {
    id: "cargador-rapido-usb-c",
    nombre: "Cargador rápido USB-C 20 W",
    categoria: "tecnologia",
    precio: 12.99,
    descripcion: "Cargador de pared compacto de 20 W, con carga rápida para celulares y tablets compatibles. Trae su cable tipo C, listo para usar.",
    detalles: ["Potencia de 20 W", "Cubo de pared con puerto USB-C", "Incluye cable USB-C de 1 metro"],
    imagen: "imagenes/productos/cargador-rapido-usb-c.svg",
  },

  {
    id: "bateria-portatil-10000",
    nombre: "Batería portátil 10,000 mAh",
    categoria: "tecnologia",
    precio: 19.99,
    descripcion: "Power bank compacto para que tu celular no se quede sin carga cuando andas fuera de casa. Sus cuatro luces te indican cuánta batería le queda.",
    detalles: ["Capacidad de 10,000 mAh", "2 salidas USB y entrada USB-C", "Incluye cable corto de carga"],
    imagen: "imagenes/productos/bateria-portatil-10000.svg",
  },

  {
    id: "bocina-bluetooth",
    nombre: "Bocina Bluetooth portátil",
    categoria: "tecnologia",
    precio: 22.99,
    precioAnterior: 27.99,
    descripcion: "Parlante compacto con sonido claro y buen volumen para la casa, la playa o el paseo. Conéctalo a tu celular por Bluetooth y cuélgalo con su correa.",
    detalles: ["Batería de hasta 10 horas", "Resistente a salpicaduras", "Incluye correa y cable de carga"],
    imagen: "imagenes/productos/bocina-bluetooth.svg",
    destacado: true,
  },

  {
    id: "reloj-inteligente",
    nombre: "Reloj inteligente deportivo",
    categoria: "tecnologia",
    precio: 34.99,
    descripcion: "Smartwatch que cuenta tus pasos, registra tus entrenamientos y te muestra las notificaciones del celular en la muñeca. Su correa de silicón es cómoda para usarlo todo el día.",
    detalles: ["Pantalla táctil a color", "Batería de hasta 7 días", "Resistente al sudor y a salpicaduras"],
    imagen: "imagenes/productos/reloj-inteligente.svg",
    etiqueta: "Nuevo",
    opciones: [{ nombre: "Color", valores: ["Negro", "Rosa"] }],
    destacado: true,
  },

  {
    id: "soporte-celular",
    nombre: "Soporte ajustable para celular",
    categoria: "tecnologia",
    precio: 9.99,
    descripcion: "Portacelular de escritorio que sostiene tu teléfono a la altura y en el ángulo que prefieras, ideal para videollamadas, recetas o series. Se pliega para guardarlo.",
    detalles: ["Aluminio con base antideslizante", "Altura y ángulo ajustables", "Para celulares de 4 a 7 pulgadas"],
    imagen: "imagenes/productos/soporte-celular.svg",
  },

  // ==========================================================================
  //  DECORACIÓN PARA EL HOGAR  ·  categoria: "hogar"
  // ==========================================================================

  {
    id: "lampara-mesa-led",
    nombre: "Lámpara de mesa LED regulable",
    categoria: "hogar",
    precio: 21.99,
    descripcion: "Lámpara de luz cálida con pantalla en forma de cúpula para tu mesa de noche, tu escritorio o la sala. Ajustas la intensidad con solo tocarla.",
    detalles: ["Luz cálida con 3 niveles de intensidad", "Control táctil", "Recargable por USB (cable incluido)"],
    imagen: "imagenes/productos/lampara-mesa-led.svg",
    destacado: true,
  },

  {
    id: "set-macetas-ceramica",
    nombre: "Set de 3 macetas de cerámica",
    categoria: "hogar",
    precio: 18.99,
    descripcion: "Tres maceteros de cerámica de tamaños distintos para tus suculentas, cactus o plantas pequeñas. Le dan un toque fresco a tu sala, tu escritorio o tu ventana.",
    detalles: ["Diámetros de 8, 10 y 12 cm", "Con agujero de drenaje", "No incluye plantas"],
    imagen: "imagenes/productos/set-macetas-ceramica.svg",
    etiqueta: "Más vendido",
    destacado: true,
  },

  {
    id: "cojin-decorativo",
    nombre: "Cojín decorativo 45 × 45 cm",
    categoria: "hogar",
    precio: 11.99,
    descripcion: "Almohada decorativa de diseño geométrico que le da color a tu sofá o a tu cama. La funda tiene cierre para quitarla y lavarla.",
    detalles: ["Mide 45 × 45 cm", "Funda lavable con cierre", "Incluye relleno"],
    imagen: "imagenes/productos/cojin-decorativo.svg",
    opciones: [{ nombre: "Color", valores: ["Mostaza", "Gris", "Verde"] }],
  },

  {
    id: "espejo-redondo",
    nombre: "Espejo redondo de pared 50 cm",
    categoria: "hogar",
    precio: 29.99,
    precioAnterior: 36.99,
    descripcion: "Espejo redondo de marco delgado en tono dorado, con correa para colgarlo. Le da luz y amplitud a la entrada, la sala o tu cuarto.",
    detalles: ["Diámetro de 50 cm", "Marco metálico en tono dorado", "Correa tipo cuero para colgarlo"],
    imagen: "imagenes/productos/espejo-redondo.svg",
  },

  {
    id: "difusor-aromas",
    nombre: "Difusor de aromas ultrasónico",
    categoria: "hogar",
    precio: 19.99,
    descripcion: "Agrega agua y unas gotas de tu esencia favorita: este humidificador silencioso llena el ambiente con una bruma fina. Su luz suave sirve también de lámpara de noche.",
    detalles: ["Capacidad de 300 ml", "Se apaga solo al quedarse sin agua", "No incluye esencias ni aceites"],
    imagen: "imagenes/productos/difusor-aromas.svg",
    etiqueta: "Nuevo",
  },

  {
    id: "guirnalda-luces-led",
    nombre: "Guirnalda de luces LED 10 m",
    categoria: "hogar",
    precio: 9.99,
    descripcion: "Diez metros de luces cálidas para tu cuarto, la terraza o el árbol navideño. Déjalas fijas o elige uno de sus modos de parpadeo: lucen en Navidad y todo el año.",
    detalles: ["10 metros con 100 luces LED", "Luz cálida con 8 modos", "Se conecta al tomacorriente"],
    imagen: "imagenes/productos/guirnalda-luces-led.svg",
  },

  // ==========================================================================
  //  PRODUCTOS ECOLÓGICOS  ·  categoria: "ecologicos"
  // ==========================================================================

  {
    id: "cepillos-bambu",
    nombre: "Cepillos dentales de bambú (pack de 4)",
    categoria: "ecologicos",
    precio: 7.99,
    descripcion: "Cuatro cepillos de dientes con mango de bambú, una alternativa sencilla para usar menos plástico. Cada uno trae cerdas de un color distinto para que nadie en casa se confunda.",
    detalles: ["Pack de 4 cepillos para adulto", "Mango de bambú y cerdas suaves", "Empaque de cartón"],
    imagen: "imagenes/productos/cepillos-bambu.svg",
    destacado: true,
  },

  {
    id: "botella-acero-750",
    nombre: "Botella térmica de acero 750 ml",
    categoria: "ecologicos",
    precio: 16.99,
    descripcion: "Termo de acero inoxidable de doble pared que mantiene tu agua helada o tu café caliente por horas. Su tapa de bambú tiene asa para llevarlo a todos lados.",
    detalles: ["Capacidad de 750 ml", "Frío hasta 24 horas, caliente hasta 12", "Tapa de rosca con asa"],
    imagen: "imagenes/productos/botella-acero-750.svg",
    etiqueta: "Más vendido",
    opciones: [{ nombre: "Color", valores: ["Turquesa", "Azul", "Negro"] }],
    destacado: true,
  },

  {
    id: "bolsas-reutilizables",
    nombre: "Bolsas reutilizables de tela (pack de 3)",
    categoria: "ecologicos",
    precio: 9.99,
    descripcion: "Tres bolsas de tela resistente para el súper, el mercado o la playa. Se doblan, caben en tu cartera y te ayudan a usar menos bolsas plásticas.",
    detalles: ["Pack de 3 bolsas de 38 × 42 cm", "Tela de algodón lavable", "Asas largas para llevar al hombro"],
    imagen: "imagenes/productos/bolsas-reutilizables.svg",
  },

  {
    id: "pajillas-acero",
    nombre: "Pajillas de acero inoxidable con estuche",
    categoria: "ecologicos",
    precio: 6.99,
    descripcion: "Pajillas de metal reutilizables para tus frescos, licuados y café helado. Traen un cepillo para lavarlas por dentro y un estuche para llevarlas en tu bolso.",
    detalles: ["4 pajillas: 2 rectas y 2 curvas", "Incluye cepillo limpiador", "Estuche de tela con cordón"],
    imagen: "imagenes/productos/pajillas-acero.svg",
  },

  {
    id: "envolturas-cera-abeja",
    nombre: "Envolturas de cera de abeja (pack de 3)",
    categoria: "ecologicos",
    precio: 12.99,
    descripcion: "Paños de algodón con cera de abeja para tapar tazones y envolver frutas, pan o sándwiches sin usar plástico. Se lavan y se vuelven a usar.",
    detalles: ["3 tamaños: pequeño, mediano y grande", "Algodón con cera de abeja", "Se lavan con agua fría y jabón suave"],
    imagen: "imagenes/productos/envolturas-cera-abeja.svg",
    etiqueta: "Nuevo",
  },

  {
    id: "cubiertos-bambu",
    nombre: "Set de cubiertos de bambú para llevar",
    categoria: "ecologicos",
    precio: 8.99,
    descripcion: "Tenedor, cuchillo, cuchara y palillos de bambú en un estuche de tela que se enrolla. Llévalos en tu lonchera o tu mochila y olvídate de los cubiertos desechables.",
    detalles: ["Set de 4 piezas de bambú", "Livianos y fáciles de lavar", "Estuche de tela con cinta para amarrar"],
    imagen: "imagenes/productos/cubiertos-bambu.svg",
  },

  // ==========================================================================
  //  CUIDADO PERSONAL  ·  categoria: "cuidado-personal"
  // ==========================================================================

  {
    id: "kit-cuidado-facial",
    nombre: "Kit de cuidado facial en 3 pasos",
    categoria: "cuidado-personal",
    precio: 27.99,
    precioAnterior: 34.99,
    descripcion: "Limpiador, sérum y crema hidratante para una rutina sencilla de mañana y noche. Tres pasos de textura ligera, fáciles de seguir.",
    detalles: ["Limpiador de 100 ml", "Sérum de 30 ml con gotero", "Crema hidratante de 50 ml"],
    imagen: "imagenes/productos/kit-cuidado-facial.svg",
    destacado: true,
  },

  {
    id: "rodillo-jade",
    nombre: "Rodillo facial de jade",
    categoria: "cuidado-personal",
    precio: 12.99,
    descripcion: "Rodillo de piedra con doble cabezal para darte un masaje facial suave y fresco con tu sérum o tu crema. Viene con una piedra gua sha en forma de corazón.",
    detalles: ["Cabezal grande y cabezal pequeño", "Incluye piedra gua sha", "Piedra natural: el tono puede variar"],
    imagen: "imagenes/productos/rodillo-jade.svg",
  },

  {
    id: "aceite-argan",
    nombre: "Aceite de argán para cabello 100 ml",
    categoria: "cuidado-personal",
    precio: 13.99,
    descripcion: "Aceite ligero que da brillo y suavidad a tu pelo y ayuda a controlar el frizz. Aplica unas gotas de medios a puntas, con el cabello húmedo o seco.",
    detalles: ["Contenido: 100 ml", "Frasco de vidrio con gotero", "Para todo tipo de cabello"],
    imagen: "imagenes/productos/aceite-argan.svg",
  },

  {
    id: "recortadora-barba",
    nombre: "Recortadora de barba recargable",
    categoria: "cuidado-personal",
    precio: 24.99,
    descripcion: "Máquina rasuradora inalámbrica para recortar y perfilar tu barba al largo que te gusta. Trae peines guía de varias medidas y se recarga por USB.",
    detalles: ["Hasta 90 minutos de uso por carga", "4 peines guía de 3 a 12 mm", "Incluye cable USB y cepillo de limpieza"],
    imagen: "imagenes/productos/recortadora-barba.svg",
    etiqueta: "Nuevo",
  },

  {
    id: "set-brochas-maquillaje",
    nombre: "Set de 12 brochas de maquillaje",
    categoria: "cuidado-personal",
    precio: 15.99,
    descripcion: "Doce brochas de cerdas suaves para base, polvo, rubor, sombras y cejas. Todo lo que necesitas para tu maquillaje de diario en un solo set.",
    detalles: ["12 brochas para rostro y ojos", "Cerdas sintéticas suaves", "Mangos rosados con detalles dorados"],
    imagen: "imagenes/productos/set-brochas-maquillaje.svg",
    etiqueta: "Más vendido",
  },

  {
    id: "protector-solar-fps50",
    nombre: "Protector solar FPS 50",
    categoria: "cuidado-personal",
    precio: 14.99,
    descripcion: "Bloqueador solar FPS 50 para el día a día, la playa o tus actividades al aire libre. Se extiende fácil y se absorbe rápido.",
    detalles: ["Tubo de 100 ml", "Para rostro y cuerpo", "Textura ligera, sin sensación grasosa"],
    imagen: "imagenes/productos/protector-solar-fps50.svg",
  },

  // ==========================================================================
  //  ROPA Y ACCESORIOS  ·  categoria: "ropa-accesorios"
  // ==========================================================================

  {
    id: "camiseta-basica",
    nombre: "Camiseta básica de algodón",
    categoria: "ropa-accesorios",
    precio: 9.99,
    descripcion: "Camisa lisa de manga corta, fresca y cómoda para el calor de todos los días. Un básico que combina con todo lo que tienes en el clóset.",
    detalles: ["100% algodón", "Cuello redondo y manga corta", "Corte regular unisex"],
    imagen: "imagenes/productos/camiseta-basica.svg",
    etiqueta: "Más vendido",
    opciones: [{ nombre: "Talla", valores: ["S", "M", "L", "XL"] }, { nombre: "Color", valores: ["Coral", "Blanco", "Negro", "Gris"] }],
    destacado: true,
  },

  {
    id: "sudadera-capucha",
    nombre: "Sudadera con capucha",
    categoria: "ropa-accesorios",
    precio: 24.99,
    descripcion: "Suéter tipo hoodie con interior afelpado, capucha con cordones y bolsillo canguro. Para las mañanas frescas, el aire acondicionado o los viajes.",
    detalles: ["Algodón con poliéster", "Capucha ajustable con cordones", "Corte regular unisex"],
    imagen: "imagenes/productos/sudadera-capucha.svg",
    opciones: [{ nombre: "Talla", valores: ["S", "M", "L", "XL"] }],
  },

  {
    id: "gorra-ajustable",
    nombre: "Gorra ajustable",
    categoria: "ropa-accesorios",
    precio: 8.99,
    descripcion: "Gorra lisa de visera curva, sin logos, que combina con todo. Se ajusta por detrás para que te quede a la medida.",
    detalles: ["Talla única con ajuste trasero", "Tela de algodón", "Diseño liso de 6 paneles"],
    imagen: "imagenes/productos/gorra-ajustable.svg",
    opciones: [{ nombre: "Color", valores: ["Negro", "Azul marino", "Beige"] }],
  },

  {
    id: "mochila-urbana",
    nombre: "Mochila urbana antirrobo",
    categoria: "ropa-accesorios",
    precio: 27.99,
    precioAnterior: 33.99,
    descripcion: "Bolsón de líneas limpias con el cierre principal oculto contra la espalda y un espacio acolchado para tu laptop. Para el trabajo, la universidad o un viaje corto.",
    detalles: ["Para laptop de hasta 15.6 pulgadas", "Bolsillo frontal con cierre", "Tela resistente a salpicaduras"],
    imagen: "imagenes/productos/mochila-urbana.svg",
    destacado: true,
  },

  {
    id: "lentes-sol-polarizados",
    nombre: "Lentes de sol polarizados",
    categoria: "ropa-accesorios",
    precio: 14.99,
    descripcion: "Gafas de armazón clásico, livianas y cómodas. Su polarizado reduce los reflejos cuando manejas o caminas bajo el sol.",
    detalles: ["Polarizados con filtro UV400", "Armazón liviano unisex", "Incluye estuche y paño de limpieza"],
    imagen: "imagenes/productos/lentes-sol-polarizados.svg",
  },

  {
    id: "reloj-analogo",
    nombre: "Reloj analógico clásico",
    categoria: "ropa-accesorios",
    precio: 29.99,
    descripcion: "Reloj de pulsera para hombre o mujer, de carátula clara y diseño sencillo, con correa color café. Va igual de bien con ropa formal o casual.",
    detalles: ["Carátula de 40 mm", "Correa tipo cuero color café", "Funciona con batería (incluida)"],
    imagen: "imagenes/productos/reloj-analogo.svg",
  },

  // ==========================================================================
  //  ARTÍCULOS DE OFICINA  ·  categoria: "oficina"
  // ==========================================================================

  {
    id: "agenda-planificadora",
    nombre: "Agenda planificadora 2027",
    categoria: "oficina",
    precio: 11.99,
    descripcion: "Agenda de tapa dura para organizar tu 2027 mes a mes y semana a semana, con páginas extra para tus notas y metas.",
    detalles: ["Tamaño A5", "De enero a diciembre de 2027", "Banda elástica y cinta marcadora"],
    imagen: "imagenes/productos/agenda-planificadora.svg",
    etiqueta: "Nuevo",
    destacado: true,
  },

  {
    id: "boligrafos-gel",
    nombre: "Bolígrafos de gel (12 colores)",
    categoria: "oficina",
    precio: 6.99,
    descripcion: "Doce lapiceros de tinta de gel en colores vivos, de trazo suave y parejo. Para tus apuntes, tu agenda o para darle color a tus ideas.",
    detalles: ["12 colores distintos", "Punta fina de 0.5 mm", "Cuerpo transparente con capuchón"],
    imagen: "imagenes/productos/boligrafos-gel.svg",
  },

  {
    id: "organizador-escritorio",
    nombre: "Organizador de escritorio",
    categoria: "oficina",
    precio: 14.99,
    descripcion: "Ten a la mano tus lapiceros, tijeras, notas y clips en un solo lugar. Ordena tu escritorio en un minuto y encuentra todo a la primera.",
    detalles: ["6 compartimentos de distintos tamaños", "Mide 22 × 11 × 10 cm", "Los útiles no están incluidos"],
    imagen: "imagenes/productos/organizador-escritorio.svg",
  },

  {
    id: "mouse-inalambrico",
    nombre: "Mouse inalámbrico ergonómico",
    categoria: "oficina",
    precio: 12.99,
    descripcion: "Mouse sin cables, de forma cómoda para la mano y clic silencioso. Conecta el receptor USB a tu computadora y empieza a usarlo, sin instalar nada.",
    detalles: ["Receptor USB incluido", "Alcance de hasta 10 metros", "Usa 1 batería AA (no incluida)"],
    imagen: "imagenes/productos/mouse-inalambrico.svg",
    etiqueta: "Más vendido",
  },

  {
    id: "base-laptop",
    nombre: "Base ajustable para laptop",
    categoria: "oficina",
    precio: 19.99,
    precioAnterior: 24.99,
    descripcion: "Soporte de aluminio que eleva la pantalla de tu laptop a una altura más cómoda y deja circular el aire por debajo. Se pliega para llevarlo en tu mochila.",
    detalles: ["Aluminio con apoyos antideslizantes", "6 niveles de inclinación", "Para laptops de 10 a 15.6 pulgadas"],
    imagen: "imagenes/productos/base-laptop.svg",
  },

  {
    id: "cuadernos-a5",
    nombre: "Cuadernos de tapa dura A5 (pack de 2)",
    categoria: "oficina",
    precio: 8.99,
    descripcion: "Dos libretas de tapa dura con banda elástica para tus apuntes, listas e ideas. Tienen el tamaño justo para llevarlas en el bolso o la mochila.",
    detalles: ["Tamaño A5 (14.8 × 21 cm)", "80 hojas rayadas cada uno", "Vienen en 2 colores distintos"],
    imagen: "imagenes/productos/cuadernos-a5.svg",
  },

  // ==========================================================================
  //  DEPORTES Y GYM  ·  categoria: "deportes-gym"
  // ==========================================================================

  {
    id: "bandas-resistencia",
    nombre: "Bandas de resistencia (set de 5)",
    categoria: "deportes-gym",
    precio: 12.99,
    descripcion: "Cinco ligas elásticas de distinta resistencia para hacer ejercicio en casa o en el gym: piernas, glúteos y brazos. Empieza con la más suave y sube de nivel a tu ritmo.",
    detalles: ["5 niveles, de extra suave a extra fuerte", "Bandas tipo aro de 30 × 5 cm", "Incluye bolsa para guardarlas"],
    imagen: "imagenes/productos/bandas-resistencia.svg",
    etiqueta: "Más vendido",
    destacado: true,
  },

  {
    id: "mat-yoga",
    nombre: "Mat de yoga antideslizante 6 mm",
    categoria: "deportes-gym",
    precio: 17.99,
    descripcion: "Colchoneta acolchada con superficie antideslizante para yoga, pilates o estiramientos. Se enrolla fácil y trae correa para cargarla.",
    detalles: ["Mide 173 × 61 cm", "Grosor de 6 mm", "Incluye correa para cargarlo"],
    imagen: "imagenes/productos/mat-yoga.svg",
    opciones: [{ nombre: "Color", valores: ["Morado", "Azul", "Negro"] }],
  },

  {
    id: "mancuernas-5lb",
    nombre: "Par de mancuernas de 5 lb",
    categoria: "deportes-gym",
    precio: 19.99,
    descripcion: "Dos pesas de 5 libras para tus rutinas de brazos, hombros o cardio en casa. El neopreno da un agarre cómodo aunque sudes.",
    detalles: ["2 mancuernas de 5 lb (2.3 kg) cada una", "Recubrimiento de neopreno", "Forma hexagonal para que no rueden"],
    imagen: "imagenes/productos/mancuernas-5lb.svg",
  },

  {
    id: "cuerda-saltar",
    nombre: "Cuerda para saltar con contador",
    categoria: "deportes-gym",
    precio: 8.99,
    descripcion: "Cuerda con contador en el mango: lleva la cuenta de tus saltos mientras tú te concentras en el ritmo. El largo se ajusta a tu estatura.",
    detalles: ["Contador digital de saltos", "Largo ajustable hasta 2.8 m", "Mangos con agarre antideslizante"],
    imagen: "imagenes/productos/cuerda-saltar.svg",
  },

  {
    id: "guantes-gimnasio",
    nombre: "Guantes para gimnasio",
    categoria: "deportes-gym",
    precio: 10.99,
    descripcion: "Guantes sin dedos con palma acolchada para agarrar mejor las pesas y las barras. Se ajustan a tu muñeca con cierre de velcro.",
    detalles: ["Palma acolchada antideslizante", "Tela transpirable en el dorso", "Se venden por par"],
    imagen: "imagenes/productos/guantes-gimnasio.svg",
    opciones: [{ nombre: "Talla", valores: ["S", "M", "L"] }],
  },

  {
    id: "rueda-abdominal",
    nombre: "Rueda abdominal",
    categoria: "deportes-gym",
    precio: 13.99,
    precioAnterior: 16.99,
    descripcion: "Rueda ancha y estable para trabajar abdomen, brazos y espalda en casa. Sus mangos de espuma dan un agarre cómodo y firme.",
    detalles: ["Rueda ancha antideslizante", "Mangos con agarre de espuma", "Incluye almohadilla para las rodillas"],
    imagen: "imagenes/productos/rueda-abdominal.svg",
  },

  // Aquí termina la lista de productos. No borres la línea de abajo.
];
