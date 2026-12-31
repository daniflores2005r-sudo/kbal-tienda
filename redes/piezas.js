'use strict';
/*
 * CONTENIDO DE LAS REDES DE KBAL
 * ---------------------------------------------------------------------------
 * Cada bloque es una publicación, y se publican en el orden de esta lista (el número es solo su
 * nombre). De aquí salen los videos y las imágenes:
 *
 *   node redes/estudio/hacer.js              hace todas
 *   node redes/estudio/hacer.js 04 12        hace solo las que empiezan con 04 y con 12
 *
 * Los nombres de los productos van por su id de productos.js, y el precio se lee de ahí
 * cada vez: nunca se escribe a mano. En los textos, {precio:id-del-producto} se cambia
 * por el precio actual.
 *
 * tipo      tres        video: gancho, tres productos y cierre
 *           mapa        video: los 14 departamentos
 *           muro        video: nueve productos con su precio
 *           como        video: cómo se compra
 *           hecho       video ya terminado: redes/hechos/<id>.mp4
 *           producto    imagen de un producto
 *           cual        imagen con cuatro productos numerados
 *           pregunta    imagen de pregunta y respuesta
 *           carrusel    varias imágenes: portada, un producto por imagen y cierre
 *           pasos       varias imágenes: cómo se compra
 * formato   reel o post: en qué forma se publica en Instagram y Facebook
 * pulso     (videos) tiempos por minuto de la música: 90 o 120
 * tema      color de fondo: anil, tinta, maiz o lavado
 * nota      (producto, opcional) segunda línea del pie, en vez de «Pagas en efectivo al recibir»
 * pide      (tres y muro, opcional) la pregunta del cierre, en vez de «¿Cuál te llevas?»
 * tope      (muro) todos cuestan menos de esa cantidad y el gancho lleva billetes; sin tope, el gancho
 *           lleva las tres primeras fotos y hace falta «remate»
 * remate    en muro, las dos líneas sobre las nueve fichas, en vez de «Cada uno, menos de $…»;
 *           en pregunta (opcional), la última línea, en vez de «Y el envío es gratis»
 * hasta     (opcional) último día en que tiene sentido publicarla, AAAA-MM-DD
 */
const TIENDA = 'kbal-tienda.higgsfield.app';
const CIERRE = 'Envío gratis en todo El Salvador 🇸🇻\n💵 Pagas en efectivo al recibir\n🛒 ' + TIENDA;
/* Instagram y TikTok aceptan cinco como máximo: estas tres y dos de cada pieza */
const ETIQUETAS = '#Kbal #ElSalvador #EnvioGratis';

const PIEZAS = [
  { id: '01-ya-esta', tipo: 'hecho', formato: 'reel', ia: true, titulo: '¡Kbal ya está en El Salvador!',
    texto: '¡Ya está en El Salvador! 🇸🇻 Kbal es tu tienda en línea: más de 500 productos para tu casa, tu cocina, tu carro y para ti.\n\nPor ahora entregamos solo en El Salvador, en los 14 departamentos. ¿De cuál nos ves? 👇', etiquetas: '#PagoContraEntrega #ComprasEnLinea' },

  { id: '02-asi-compras', tipo: 'pasos', formato: 'post', titulo: 'Así compras en Kbal',
    texto: 'Comprar en Kbal es así de fácil:\n\n1️⃣ Entra y elige lo que te gusta\n2️⃣ Agrégalo a tu carrito\n3️⃣ Escribe a dónde te lo llevamos\n4️⃣ Paga cuando lo tengas en tus manos\n\nNo necesitas tarjeta. Guarda este post para tu primera compra 📌', etiquetas: '#CompraFacil #TiendaEnLinea' },

  { id: '03-tres-cocina', tipo: 'tres', formato: 'reel', titulo: '3 cosas para tu cocina', gancho: ['3 cosas', 'para tu cocina'], pulso: 90,
    productos: [
      { id: 'cortador-pizza-motocicleta', nombre: 'Cortador de pizza', apoyo: '¡En forma de moto!', tema: 'maiz' },
      { id: 'cortador-pina-espiral', nombre: 'Cortador de piña', apoyo: 'La pela y le quita el corazón', tema: 'lavado' },
      { id: 'mini-licuadora-portatil-420', nombre: 'Mini licuadora', apoyo: 'Portátil, de 420 ml', tema: 'tinta' }],
    texto: 'Para cocinar con menos enredo 🍕🍍🍓\n\n1. Cortador de pizza en forma de moto: {precio:cortador-pizza-motocicleta}\n2. Cortador de piña en espiral: {precio:cortador-pina-espiral}\n3. Mini licuadora portátil: {precio:mini-licuadora-portatil-420}\n\n¿Cuál le hace falta a tu cocina? 👇', etiquetas: '#Cocina #CosasParaLaCasa' },

  { id: '25-nuevos', tipo: 'muro', formato: 'reel', hasta: '2027-01-31', titulo: 'Más de 400 productos nuevos', gancho: ['Más de 400', 'productos nuevos'], remate: ['Ya están', 'en la tienda'], pulso: 120,
    productos: [
      { id: 'parlante-retro-kts-1693', corto: 'Parlante retro' }, { id: 'sillon-inflable-con-reposapies', corto: 'Sillón inflable' }, { id: 'luces-solares-medusa-jardin', corto: '2 luces de medusa' },
      { id: 'drone-plegable-camara-g-sensor', corto: 'Drone con cámara' }, { id: 'maquina-mini-donas-hyllis', corto: 'Máquina de donas' }, { id: 'lampara-oso-panda-noche', corto: 'Lámpara de panda' },
      { id: 'radio-solar-bluetooth-ktf-1490s', corto: 'Radio solar' }, { id: 'mini-lavadora-portatil-morada', corto: 'Mini lavadora' }, { id: 'rizador-automatico-cabello-lila', corto: 'Rizador' }],
    texto: 'Ya hay más de 400 productos nuevos en Kbal 📦 Para tu casa, tu cocina, tu carro y para ti. Aquí van nueve, con su precio y el envío incluido (las luces de medusa vienen en par y el color del sillón puede variar).\n\nEl resto te espera en la tienda. ¿Qué buscas primero? 👇', etiquetas: '#Novedades #ComprasEnLinea' },

  { id: '27-molino-maiz', tipo: 'producto', formato: 'post', titulo: 'Como el de la casa de la abuela', tema: 'anil',
    producto: 'molino-manual-granos-maiz', titular: ['Como el de la', 'casa de la abuela'], nombre: 'Molino manual para granos', nota: 'Se prensa a la orilla de la mesa',
    texto: 'Maíz, frijol, avena y otros granos secos, molidos a mano 🌽 Lo prensas a la orilla de la mesa y le das vuelta a la manivela. No usa electricidad.\n\n{precio:molino-manual-granos-maiz} con envío incluido. ¿Qué molían en tu casa? 👇', etiquetas: '#Cocina #CosasParaLaCasa' },

  { id: '24-clases', tipo: 'tres', formato: 'reel', hasta: '2027-01-24', titulo: 'De vuelta a clases', gancho: ['De vuelta', 'a clases'], pulso: 120,
    productos: [
      { id: 'kit-lonchera-bolso-y-recipientes', nombre: 'Kit de lonchera', apoyo: 'Bolso, recipiente y tazón', tema: 'lavado' },
      { id: 'mini-impresora-portatil-gatito', nombre: 'Mini impresora', apoyo: 'Notas y dibujos en tiras de papel', tema: 'maiz' },
      { id: 'pizarra-magica-lcd-ninos', nombre: 'Pizarra mágica', apoyo: 'Se borra con un botón. Se vende una', tema: 'tinta' }],
    texto: 'Ya casi empiezan las clases 🎒 Tres cosas que ayudan:\n\n1. Kit de lonchera con bolso y recipientes: {precio:kit-lonchera-bolso-y-recipientes}\n2. Mini impresora portátil de gatito: {precio:mini-impresora-portatil-gatito}\n3. Pizarra mágica LCD, de 3 años en adelante: {precio:pizarra-magica-lcd-ninos}\n\nLa pizarra viene en rosado, negro o celeste (la foto es de muestra). En la lonchera y la impresora, el color puede variar.\n\n¿A qué grado va tu peque este año? 👇', etiquetas: '#RegresoAClases #UtilesEscolares' },

  { id: '16-orden', tipo: 'carrusel', formato: 'post', hasta: '2027-01-31', titulo: 'Casa ordenada', tema: 'lavado',
    titular: ['Tu casa,', 'en orden'],
    productos: [
      { id: 'organizador-ollas-8-niveles', nombre: 'Organizador de ollas', apoyo: '8 niveles. No incluye las ollas' },
      { id: 'estante-organizador-lavadora', nombre: 'Estante para lavadora', apoyo: 'Aprovecha el espacio de arriba' },
      { id: 'zapatera-cerrada-8-niveles', nombre: 'Zapatera con cubierta', apoyo: '8 niveles en dos columnas' },
      { id: 'tendedero-giratorio-plegable', nombre: 'Tendedero plegable', apoyo: '24 pinzas y brazos que giran' }],
    texto: 'Empezar el año con la casa en orden se siente bien 🧺 Desliza:\n\n1. Organizador de ollas de 8 niveles: {precio:organizador-ollas-8-niveles}\n2. Estante para lavadora: {precio:estante-organizador-lavadora}\n3. Zapatera con cubierta: {precio:zapatera-cerrada-8-niveles}\n4. Tendedero giratorio plegable: {precio:tendedero-giratorio-plegable}\n\n¿Por dónde empezarías? 👇', etiquetas: '#CasaOrdenada #Organizacion' },

  { id: '10-tres-entrenar', tipo: 'tres', formato: 'reel', titulo: '2027: ahora sí, a entrenar', gancho: ['2027:', 'ahora sí, a entrenar'], pulso: 120, hasta: '2027-01-31',
    productos: [
      { id: 'banda-elastica-pedales', nombre: 'Banda con pedales', apoyo: 'Abdomen, brazos y piernas', tema: 'maiz' },
      { id: 'ejercitador-mano-ajustable', nombre: 'Ejercitador de mano', apoyo: 'Resistencia de 5 a 60 kg', tema: 'tinta' },
      { id: 'brazalete-deportivo-celular', nombre: 'Brazalete para celular', apoyo: 'Corre con las manos libres', tema: 'lavado' }],
    texto: 'En 2027 sí 💪 Tres cosas para empezar a moverte:\n\n1. Banda elástica con pedales: {precio:banda-elastica-pedales}\n2. Ejercitador de mano: {precio:ejercitador-mano-ajustable}\n3. Brazalete para celular: {precio:brazalete-deportivo-celular}\n\n¿Cuál es tu meta? 👇', etiquetas: '#Metas2027 #Ejercicio' },

  { id: '33-cuanto-envio', tipo: 'pregunta', formato: 'post', titulo: '¿Cuánto cuesta el envío?', tema: 'lavado',
    pregunta: ['¿Cuánto', 'cuesta', 'el envío?'], respuesta: 'Nada: $0.', apoyo: 'Es gratis en cada pedido, a los 14 departamentos.', remate: 'Y pagas al recibir',
    texto: '«¿Y cuánto cuesta el envío?» Nada 🚚 El precio que ves es el que pagas, en cualquiera de los 14 departamentos.\n\n¿A cuál te lo llevamos? 👇', etiquetas: '#PagoContraEntrega #ComprasEnLinea' },

  { id: '28-bocinas', tipo: 'tres', formato: 'reel', titulo: '3 bocinas que no lo parecen', gancho: ['3 bocinas que', 'no lo parecen'], pulso: 120,
    productos: [
      { id: 'parlante-retro-kts-1693', nombre: 'Una tele antigua', apoyo: 'Suena por Bluetooth y radio FM', tema: 'lavado' },
      { id: 'parlante-astronauta-k-29', nombre: 'Un astronauta', apoyo: 'Suena por Bluetooth. Se vende uno', tema: 'maiz' },
      { id: 'mochila-con-parlante-ch-m814', nombre: 'Una mochila', apoyo: 'Con bocina Bluetooth y aro de luces', tema: 'tinta' }],
    texto: 'Una tele, un astronauta y una mochila… y los tres suenan 🔊\n\n1. Parlante retro, también con radio FM: {precio:parlante-retro-kts-1693}\n2. Parlante astronauta (se vende uno): {precio:parlante-astronauta-k-29}\n3. Mochila cruzada con parlante: {precio:mochila-con-parlante-ch-m814}\n\n¿Con cuál te quedas? 👇', etiquetas: '#Bocinas #Musica' },

  { id: '21-comal', tipo: 'producto', formato: 'post', titulo: 'Todo en un solo comal', tema: 'anil',
    producto: 'comal-redondo-doble-asa', titular: ['El almuerzo entero,', 'en un solo comal'], nombre: 'Comal redondo antiadherente', nota: 'No incluye la cocina de la foto',
    texto: 'Tortillas, carne y verduras en la misma tanda 🥩🌽 Mide unos 50 cm, es antiadherente y tiene dos asas para moverlo.\n\n{precio:comal-redondo-doble-asa} con envío incluido; la cocina de la foto no viene. ¿Qué cocinas primero? 👇', etiquetas: '#Cocina #CarneAsada' },

  { id: '05-tres-moto', tipo: 'tres', formato: 'reel', titulo: '3 cosas para tu moto', gancho: ['3 cosas', 'para tu moto'], pulso: 90,
    productos: [
      { id: 'cobertor-para-moto', nombre: 'Cobertor para moto', apoyo: 'Contra el polvo y la lluvia', tema: 'lavado' },
      { id: 'soporte-celular-sombrilla-moto', nombre: 'Soporte con sombrilla', apoyo: 'Tu celular, a la sombra', tema: 'maiz' },
      { id: 'estuche-impermeable-celular-moto', nombre: 'Estuche para celular', apoyo: 'Impermeable, va en el timón', tema: 'tinta' }],
    texto: 'Si andas en moto, esto es para ti 🏍️\n\n1. Cobertor impermeable: {precio:cobertor-para-moto}\n2. Soporte de celular con sombrilla: {precio:soporte-celular-sombrilla-moto}\n3. Estuche impermeable para celular: {precio:estuche-impermeable-celular-moto}\n\n¿Cuál le hace falta a tu moto? 👇', etiquetas: '#Motos #MotosElSalvador' },

  { id: '04-astronauta', tipo: 'producto', formato: 'post', titulo: 'Tu cuarto, lleno de estrellas', tema: 'tinta',
    producto: 'proyector-astronauta-galaxia', titular: ['Tu cuarto,', 'lleno de estrellas'], nombre: 'Proyector astronauta de galaxias',
    texto: 'Apaga la luz y enciende el astronauta ✨ Llena el techo de estrellas y nubes de colores. Va por USB y queda bien en el cuarto de los niños o en una noche de películas.\n\n{precio:proyector-astronauta-galaxia} con envío incluido. ¿A quién se lo regalarías?', etiquetas: '#Decoracion #Regalos' },

  { id: '29-peluches', tipo: 'tres', formato: 'reel', titulo: '¿Nutria, koala o capibara?', gancho: ['¿Nutria, koala', 'o capibara?'], pide: ['¿A cuál', 'abrazas?'], pulso: 90,
    productos: [
      { id: 'peluche-nutria-dormilona', nombre: 'Nutria', apoyo: 'Dormilona, con las manitas juntas', tema: 'lavado' },
      { id: 'peluche-koala-que-respira', nombre: 'Koala', apoyo: 'Imita la respiración y tiene luz', tema: 'tinta' },
      { id: 'peluche-capibara-naranja', nombre: 'Capibara', apoyo: 'Con su naranja en la panza', tema: 'maiz' }],
    texto: 'Dormilones, abrazables y con mucho estilo 🥰\n\n1. Nutria dormilona: {precio:peluche-nutria-dormilona}\n2. Koala que respira, con luz en la pancita: {precio:peluche-koala-que-respira}\n3. Capibara con naranja: {precio:peluche-capibara-naranja}\n\nEl color puede variar. ¿Nutria, koala o capibara? 👇', etiquetas: '#Peluches #Capibara' },

  { id: '38-cocina-facil', tipo: 'carrusel', formato: 'post', titulo: 'Cocinar, más fácil', tema: 'anil',
    titular: ['Cocinar,', 'más fácil'],
    productos: [
      { id: 'exprimidor-electrico-naranjas', nombre: 'Exprimidor eléctrico', apoyo: 'Media naranja, un botón y a tomar' },
      { id: 'rallador-tambor-queso-verduras', nombre: 'Rallador de tambor', apoyo: 'Para queso y verduras, con manivela' },
      { id: 'olla-vidrio-transparente-1-9l', nombre: 'Olla de vidrio', apoyo: 'Ves cómo va la cocción sin destaparla' },
      { id: 'freidora-blaupunkt-1-8-litros', nombre: 'Freidora de aire', apoyo: 'Tamaño personal, de 1.8 litros' }],
    texto: 'Cuatro ayudantes para tu cocina 🍳 Desliza:\n\n1. Exprimidor eléctrico de naranjas: {precio:exprimidor-electrico-naranjas}\n2. Rallador de tambor (el color puede variar): {precio:rallador-tambor-queso-verduras}\n3. Olla de vidrio de 1.9 litros: {precio:olla-vidrio-transparente-1-9l}\n4. Freidora de aire Blaupunkt de 1.8 litros: {precio:freidora-blaupunkt-1-8-litros}\n\n¿Cuál estrenas primero? 👇', etiquetas: '#Cocina #CosasParaLaCasa' },

  { id: '12-menos-de-15', tipo: 'muro', formato: 'reel', titulo: '¿Qué compras con menos de $15?', gancho: ['¿Qué compras con', 'menos de $15?'], tope: 15, pulso: 120,
    productos: [
      { id: 'mini-kit-costura-estuche', corto: 'Kit de costura' }, { id: 'audifonos-gamer-m25', corto: 'Audífonos gamer' }, { id: 'calcetas-patas-de-pollo', corto: 'Calcetas de pollo' },
      { id: 'afilador-cuchillos', corto: 'Afilador' }, { id: 'pulsera-inteligente-m9', corto: 'Pulsera inteligente' }, { id: 'limpiavidrios-doble-cara', corto: 'Limpiavidrios' },
      { id: 'picador-manual-cuerda', corto: 'Picador manual' }, { id: 'molinillo-electrico-pimienta', corto: 'Molinillo eléctrico' }, { id: 'rodillera-deportiva-correas', corto: 'Rodillera' }],
    texto: '¿Qué compras con menos de $15? 🤑 Nueve ideas, y cada una cuesta menos de $15, con el envío incluido.\n\n¿Cuál te llevas? 👇', etiquetas: '#ComprasEnLinea #Regalos' },

  { id: '35-ondas', tipo: 'producto', formato: 'post', titulo: 'Ondas al tocar un botón', tema: 'anil',
    producto: 'rizador-automatico-cabello-lila', titular: ['Ondas al tocar', 'un botón'], nombre: 'Rizador automático', nota: 'Enrolla el mechón por ti',
    texto: 'Metes el mechón entre las guías, presionas el botón y el rizador lo enrolla por ti 💜 Práctico si te cuesta usar la tenaza de siempre.\n\n{precio:rizador-automatico-cabello-lila} con envío incluido. ¿Ondas o liso? 👇', etiquetas: '#Cabello #Belleza' },

  { id: '20-lava-tu-carro', tipo: 'tres', formato: 'reel', titulo: 'Lava tu carro en casa', gancho: ['Lava tu carro', 'en tu casa'], pulso: 120,
    productos: [
      { id: 'hidrolavadora-portatil-bateria', nombre: 'Hidrolavadora', apoyo: 'Portátil, trabaja con batería', tema: 'lavado' },
      { id: 'cepillo-giratorio-lavar-auto', nombre: 'Cepillo giratorio', apoyo: 'Con depósito para el jabón', tema: 'maiz' },
      { id: 'mini-aspiradora-inalambrica', nombre: 'Mini aspiradora', apoyo: 'Inalámbrica, carga por USB', tema: 'tinta' }],
    texto: 'El car wash, en tu cochera 🚗💦\n\n1. Hidrolavadora portátil de batería: {precio:hidrolavadora-portatil-bateria}\n2. Cepillo giratorio con depósito de jabón: {precio:cepillo-giratorio-lavar-auto}\n3. Mini aspiradora inalámbrica: {precio:mini-aspiradora-inalambrica}\n\n¿Cada cuánto lavas el tuyo? Di la verdad 😅', etiquetas: '#Carros #CarWash' },

  { id: '11-sin-tarjeta', tipo: 'pregunta', formato: 'post', titulo: '¿Y si no tengo tarjeta?', tema: 'maiz',
    pregunta: ['¿Y si no', 'tengo', 'tarjeta?'], respuesta: 'No la necesitas.', apoyo: 'Pagas en efectivo cuando recibes tu pedido.',
    texto: '«¿Y si no tengo tarjeta?» No la necesitas 😌 Haces tu pedido en la tienda y pagas en efectivo cuando lo recibes.\n\n¿Tienes otra pregunta? Escríbela aquí 👇', etiquetas: '#CompraSegura #SinTarjeta' },

  { id: '26-cafe', tipo: 'tres', formato: 'reel', titulo: 'Café recién hecho en casa', gancho: ['Café recién', 'hecho en casa'], pulso: 90,
    productos: [
      { id: 'molino-electrico-cafe-granos', nombre: 'Molino eléctrico', apoyo: 'Para café, semillas y especias', tema: 'maiz' },
      { id: 'cafetera-goteo-blaupunkt-1-2-l', nombre: 'Cafetera de goteo', apoyo: 'De 1.2 litros, con filtro lavable', tema: 'lavado' },
      { id: 'taza-agitadora-magnetica', nombre: 'Taza que revuelve sola', apoyo: 'Presionas el botón y mezcla', tema: 'tinta' }],
    texto: 'Del grano a la taza, sin salir de casa ☕\n\n1. Molino eléctrico de café y granos: {precio:molino-electrico-cafe-granos}\n2. Cafetera de goteo Blaupunkt de 1.2 litros: {precio:cafetera-goteo-blaupunkt-1-2-l}\n3. Taza agitadora magnética: {precio:taza-agitadora-magnetica}\n\n¿Con azúcar o sin azúcar? 👇', etiquetas: '#Cafe #Cocina' },

  { id: '31-tulipanes', tipo: 'producto', formato: 'post', titulo: 'Tulipanes que no se marchitan', tema: 'tinta',
    producto: 'lampara-cubo-tulipanes', titular: ['Tulipanes que', 'no se marchitan'], nombre: 'Lámpara cubo de tulipanes', nota: '12 cm por lado, con baterías',
    texto: 'Flores que no piden agua 🌷 Es una lámpara con efecto espejo: la enciendes y los tulipanes parecen no terminar nunca. Mide 12 cm por lado y trae las baterías.\n\n{precio:lampara-cubo-tulipanes} con envío incluido. Hay en rosado, morado y multicolor. ¿A quién se la regalarías? 👇', etiquetas: '#Decoracion #Regalos' },

  { id: '07-departamentos', tipo: 'mapa', formato: 'reel', titulo: '¿Llega a tu departamento?', gancho: ['¿Llega hasta', 'tu departamento?'], pulso: 90,
    texto: '¿Llega hasta tu departamento? Sí 🙌 Llevamos tu pedido a los 14, y el envío es gratis en todos.\n\nEscribe el tuyo en los comentarios 👇', etiquetas: '#PagoContraEntrega #ComprasEnLinea' },

  { id: '23-estufa', tipo: 'producto', formato: 'post', titulo: 'Que la grasa no toque tu cocina', tema: 'lavado',
    producto: 'protector-estufa-set-4', titular: ['Que la grasa', 'no toque tu cocina'], nombre: 'Protectores para estufa', nota: 'Vienen 4, para tope de gas',
    texto: 'Se derrama la salsa y no hay que restregar la cocina 🍳 Estas cubiertas van alrededor de los quemadores para que la grasa y los derrames caigan ahí.\n\nVienen 4, para topes de gas: {precio:protector-estufa-set-4} con envío incluido. ¿Qué es lo que más se te derrama? 👇', etiquetas: '#Cocina #CosasParaLaCasa' },

  { id: '30-zancudos', tipo: 'tres', formato: 'reel', titulo: 'Zancudos: aquí no', gancho: ['Zancudos:', 'aquí no'], pulso: 120,
    productos: [
      { id: 'raqueta-matamosquitos-usb', nombre: 'Raqueta eléctrica', apoyo: 'Se carga por USB, no usa pilas', tema: 'lavado' },
      { id: 'lampara-matamosquitos-portatil', nombre: 'Lámpara portátil', apoyo: 'Los atrae con luz violeta', tema: 'maiz' },
      { id: 'lampara-solar-matamosquitos-jardin', nombre: 'Farol solar', apoyo: 'Para el jardín o la terraza', tema: 'tinta' }],
    texto: 'Para dormir sin zumbidos 🦟\n\n1. Raqueta matamosquitos recargable: {precio:raqueta-matamosquitos-usb}\n2. Lámpara matamosquitos portátil: {precio:lampara-matamosquitos-portatil}\n3. Farol solar para el jardín: {precio:lampara-solar-matamosquitos-jardin}\n\nNo toques la malla ni las rejillas encendidas, y deja estos aparatos lejos de los niños. ¿A quién pican más los zancudos en tu casa? 👇', etiquetas: '#Zancudos #CosasParaLaCasa' },

  { id: '13-luces', tipo: 'carrusel', formato: 'post', titulo: 'Luces para tu casa', tema: 'tinta',
    titular: ['Luces que', 'cambian tu casa'],
    productos: [
      { id: 'cortina-luces-led-cascada', nombre: 'Cortina de luces', apoyo: 'Para la cama, la ventana o un cumpleaños' },
      { id: 'luces-solares-esferas-colores', nombre: 'Esferas solares', apoyo: 'Se cargan con el sol' },
      { id: 'lampara-solar-pared-doble', nombre: 'Farol solar de pared', apoyo: 'Se enciende cuando detecta movimiento' },
      { id: 'luz-alambre-led-20m', nombre: 'Luces de alambre', apoyo: '200 luces en 20 metros de alambre flexible' },
      { id: 'reflector-solar-sensor', nombre: 'Reflector solar', apoyo: 'Con sensor. La foto muestra los dos lados' }],
    texto: 'Una luz cambia todo ✨ Desliza y elige la tuya.\n\n1. Cortina de luces LED: {precio:cortina-luces-led-cascada}\n2. Esferas solares de colores: {precio:luces-solares-esferas-colores}\n3. Farol solar de pared: {precio:lampara-solar-pared-doble}\n4. Luces de alambre de 20 m: {precio:luz-alambre-led-20m}\n5. Reflector solar con sensor: {precio:reflector-solar-sensor}\n\nGuárdalo para cuando decores 📌', etiquetas: '#Decoracion #LucesLED' },

  { id: '19-tres-mascotas', tipo: 'tres', formato: 'reel', titulo: '3 cosas para tu mascota', gancho: ['3 cosas', 'para tu mascota'], pulso: 90,
    productos: [
      { id: 'kit-aseo-para-mascotas', nombre: 'Kit de aseo', apoyo: 'Máquina, tijeras y cortaúñas', tema: 'maiz' },
      { id: 'fuente-de-agua-mascotas', nombre: 'Fuente de agua', apoyo: 'Agua en movimiento. Se vende una', tema: 'lavado' },
      { id: 'spray-antiaranazos-mascotas', nombre: 'Spray antiarañazos', apoyo: 'Para cuidar tus muebles', tema: 'tinta' }],
    texto: 'Porque en la casa manda quien tiene cuatro patas 🐾\n\n1. Kit de aseo con máquina: {precio:kit-aseo-para-mascotas}\n2. Bebedero tipo fuente: {precio:fuente-de-agua-mascotas}\n3. Spray antiarañazos: {precio:spray-antiaranazos-mascotas}\n\n¿Cómo se llama tu mascota? 👇', etiquetas: '#Mascotas #PerrosYGatos' },

  { id: '37-minutas', tipo: 'producto', formato: 'post', titulo: 'Minutas hechas en tu casa', tema: 'maiz',
    producto: 'maquina-minutas-electrica', titular: ['Minutas hechas', 'en tu casa'], nombre: 'Máquina para hacer minutas', nota: 'Eléctrica, con un solo botón',
    texto: 'Hielo, jarabe y ya 🍧 Esta máquina eléctrica tritura el hielo para que armes las minutas en casa. El jarabe lo pones tú, del sabor que quieras.\n\n{precio:maquina-minutas-electrica} con envío incluido. ¿De qué sabor pides siempre tu minuta? 👇', etiquetas: '#Minutas #Cocina' },

  { id: '34-control', tipo: 'tres', formato: 'reel', titulo: 'Juguetes a control remoto', gancho: ['Juguetes a', 'control remoto'], pulso: 120,
    productos: [
      { id: 'carro-acrobatico-control-remoto', nombre: 'Carro acrobático', apoyo: 'Hecho para giros y acrobacias', tema: 'maiz' },
      { id: 'excavadora-control-remoto-9-canales', nombre: 'Excavadora', apoyo: 'Sube y baja su pala de metal', tema: 'lavado' },
      { id: 'drone-plegable-camara-g-sensor', nombre: 'Drone con cámara', apoyo: 'Despega y aterriza con un botón', tema: 'tinta' }],
    texto: 'Dicen que son para los niños 😏🎮\n\n1. Carro acrobático: {precio:carro-acrobatico-control-remoto}\n2. Excavadora de 9 canales: {precio:excavadora-control-remoto-9-canales}\n3. Drone plegable con cámara: {precio:drone-plegable-camara-g-sensor}\n\n¿Cuál manejarías primero? 👇', etiquetas: '#Juguetes #ControlRemoto' },

  { id: '22-parabrisas', tipo: 'producto', formato: 'post', titulo: 'Tu parabrisas, sin grasa', tema: 'maiz',
    producto: 'cepillo-quita-grasa-parabrisas', titular: ['Tu parabrisas,', 'sin grasa'], nombre: 'Cepillo quitagrasa Homonth', nota: 'Trae 120 ml de líquido',
    texto: 'Esa capa de grasa que deja el parabrisas opaco tiene arreglo 🚗 Este cepillo trae la esponja y 120 ml de líquido para retirarla.\n\n{precio:cepillo-quita-grasa-parabrisas} con envío incluido. Úsalo con guantes y lejos de los niños.', etiquetas: '#Carros #CuidadoDelCarro' },

  { id: '17-como-comprar', tipo: 'como', formato: 'reel', titulo: 'Así de fácil compras en Kbal', gancho: ['¿Cómo compro', 'en Kbal?'], pulso: 90,
    texto: '¿Es tu primera vez comprando en línea? Así de fácil es en Kbal 👇\n\nEliges, escribes tu dirección y pagas en efectivo cuando te llega. Sin tarjeta y sin costo de envío.', etiquetas: '#CompraFacil #TiendaEnLinea' },

  { id: '06-cual-cuarto', tipo: 'cual', formato: 'post', titulo: '¿Cuál pondrías en tu cuarto?', tema: 'anil',
    titular: ['¿Cuál pondrías', 'en tu cuarto?'],
    productos: ['lampara-touch-recargable', 'proyector-astronauta-galaxia', 'cortina-luces-led-cascada', 'humidificador-aromatico-madera'],
    texto: 'Cuatro ideas para tu cuarto 🌙\n\n1. Lámpara touch (luna, estrella u oval; tú eliges): {precio:lampara-touch-recargable}\n2. Proyector astronauta: {precio:proyector-astronauta-galaxia}\n3. Cortina de luces: {precio:cortina-luces-led-cascada}\n4. Humidificador: {precio:humidificador-aromatico-madera}\n\n¿Cuál pondrías en el tuyo? 👇', etiquetas: '#Decoracion #CuartosBonitos' },

  { id: '32-mas-moto', tipo: 'tres', formato: 'reel', titulo: '3 cosas más para tu moto', gancho: ['3 cosas más', 'para tu moto'], pulso: 120,
    productos: [
      { id: 'audifonos-casco-moto-y10', nombre: 'Audífonos para casco', apoyo: 'El GPS y las llamadas, en tu casco', tema: 'lavado' },
      { id: 'candado-disco-alarma-moto', nombre: 'Candado con alarma', apoyo: 'Suena a 110 decibeles', tema: 'maiz' },
      { id: 'ojos-led-para-moto', nombre: 'Ojos LED', apoyo: 'En verde, azul, blanco o amarillo', tema: 'tinta' }],
    texto: 'Segunda vuelta para quien anda en moto 🏍️\n\n1. Audífonos para casco Y10: {precio:audifonos-casco-moto-y10}\n2. Candado con alarma: {precio:candado-disco-alarma-moto}\n3. Ojos LED, el par (en la foto, los verdes de abajo): {precio:ojos-led-para-moto}\n\nQuita el candado antes de arrancar 😅 ¿Cuál le pondrías a la tuya? 👇', etiquetas: '#Motos #MotosElSalvador' },

  { id: '14-enter', tipo: 'producto', formato: 'post', titulo: 'Para cuando el Excel no carga', tema: 'maiz',
    producto: 'tecla-enter-gigante-usb', titular: ['Para cuando el', 'Excel no carga'], nombre: 'Tecla Enter gigante USB',
    texto: 'Hay días en la oficina que piden esto 😤⌨️ Es un cojín en forma de tecla Enter, se conecta por USB y sí funciona: le pegas y hace Enter.\n\n{precio:tecla-enter-gigante-usb} con envío incluido. ¿Quién lo necesita más en tu trabajo? 👇', etiquetas: '#Oficina #Regalos' },

  { id: '15-tres-grabar', tipo: 'tres', formato: 'reel', titulo: '3 cosas para grabar mejor', gancho: ['3 cosas', 'para grabar mejor'], pulso: 120,
    productos: [
      { id: 'aro-de-luz-rgb-tripode', nombre: 'Aro de luz RGB', apoyo: '12 pulgadas, con trípode. Se vende uno', tema: 'tinta' },
      { id: 'kit-grabar-videos-celular', nombre: 'Kit para grabar', apoyo: 'Trípode, luz y micrófono', tema: 'maiz' },
      { id: 'cable-tipo-c-con-soporte', nombre: 'Cable con soporte', apoyo: 'Tipo C: carga y sostiene tu celular', tema: 'lavado' }],
    texto: '¿Grabas para TikTok o haces lives? 🎥 Tres cosas que ayudan:\n\n1. Aro de luz RGB de 12 pulgadas con trípode (se vende uno): {precio:aro-de-luz-rgb-tripode}\n2. Kit con trípode, luz y micrófono: {precio:kit-grabar-videos-celular}\n3. Cable tipo C con soporte: {precio:cable-tipo-c-con-soporte}\n\nGuarda este video para armar tu set 📌', etiquetas: '#CreadoresDeContenido #TikTokElSalvador' },

  { id: '08-carro', tipo: 'carrusel', formato: 'post', titulo: '5 cosas para tu carro', tema: 'maiz',
    titular: ['5 cosas', 'para tu carro'],
    productos: [
      { id: 'organizador-asiento-para-auto', nombre: 'Organizador de asiento', apoyo: 'Bebidas, pañuelos y celular en su lugar' },
      { id: 'mini-aspiradora-inalambrica', nombre: 'Mini aspiradora', apoyo: 'Inalámbrica, se carga por USB' },
      { id: 'ventilador-doble-para-auto', nombre: 'Ventilador doble', apoyo: 'Dos cabezales y dos velocidades' },
      { id: 'soporte-celular-tablero-autogrip', nombre: 'Soporte de tablero', apoyo: 'Tu celular a la vista mientras sigues el mapa' },
      { id: 'juego-herramientas-46-piezas', nombre: 'Juego de herramientas', apoyo: '46 piezas en su estuche' }],
    texto: 'Tu carro también merece lo suyo 🚗 Desliza y dinos cuál te llevas.\n\n1. Organizador de asiento: {precio:organizador-asiento-para-auto}\n2. Mini aspiradora: {precio:mini-aspiradora-inalambrica}\n3. Ventilador doble: {precio:ventilador-doble-para-auto}\n4. Soporte de celular para tablero: {precio:soporte-celular-tablero-autogrip}\n5. Juego de herramientas de 46 piezas: {precio:juego-herramientas-46-piezas}', etiquetas: '#Carros #AccesoriosParaCarro' },

  { id: '36-nueve-mas', tipo: 'muro', formato: 'reel', titulo: '9 cosas más, cada una a menos de $15', gancho: ['9 cosas más, cada', 'una a menos de $15'], tope: 15, pulso: 120,
    productos: [
      { id: 'smartwatch-cuadrado-d20', corto: 'Smartwatch' }, { id: 'lampara-nube-tulipanes', corto: 'Lámpara de nube' }, { id: 'audifonos-diadema-p9-bluetooth', corto: 'Audífonos P9' },
      { id: 'alfombra-antideslizante-home', corto: 'Alfombra de baño' }, { id: 'quita-pelusa-recargable-pantalla', corto: 'Quita pelusa' }, { id: 'mini-plancha-cabello-colores', corto: 'Mini plancha' },
      { id: 'barra-magnetica-cuchillos', corto: 'Barra magnética' }, { id: 'polvo-compacto-blurr-italia', corto: 'Polvo compacto' }, { id: 'mini-maleta-transparente', corto: 'Maleta de juguete' }],
    texto: 'Otras nueve ideas, y cada una cuesta menos de $15, con el envío incluido 🤑\n\nLa plancha y la maletita se venden por unidad, y la barra magnética no incluye los cuchillos. En la plancha, la maletita, la lámpara y el quita pelusa, el color puede variar.\n\n¿Cuál te llevas? 👇', etiquetas: '#ComprasEnLinea #Regalos' },

  { id: '09-ventilador-mano', tipo: 'producto', formato: 'post', titulo: 'Aire fresco en la mano', tema: 'lavado',
    producto: 'mini-ventilador-mano-ks-k11', titular: ['Aire fresco', 'en la mano'], nombre: 'Ventilador de mano KS-K11', nota: 'En la foto, tres vistas del mismo',
    texto: 'Para la parada del bus, la fila o el parque 💨 Este ventilador de mano te muestra en su pantalla cuánta batería le queda.\n\n{precio:mini-ventilador-mano-ks-k11} con envío incluido. La foto enseña tres vistas; se vende uno.', etiquetas: '#Tecnologia #Regalos' },

  { id: '18-fuente-mascotas', tipo: 'producto', formato: 'post', titulo: 'Agua en movimiento', tema: 'anil',
    producto: 'fuente-de-agua-mascotas', titular: ['Agua que se', 'mueve para ellos'], nombre: 'Bebedero tipo fuente para mascotas', nota: 'La foto enseña dos; se vende una',
    texto: 'Para el que se queda viendo el chorro del lavamanos 🐱💧 Esta fuente deja caer el agua en chorritos para que tu perro o gato beba agua en movimiento.\n\n{precio:fuente-de-agua-mascotas} con envío incluido. La foto enseña dos; se vende una. Enséñanos a tu mascota en los comentarios 👇', etiquetas: '#Mascotas #PerrosYGatos' }
];

module.exports = { TIENDA, CIERRE, ETIQUETAS, PIEZAS };
