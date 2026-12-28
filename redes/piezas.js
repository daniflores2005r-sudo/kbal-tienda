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
 * tema      color de fondo: anil, tinta, maiz, lavado o manta
 * nota      (producto, opcional) segunda línea del pie, en vez de «Pagas en efectivo al recibir»
 * hasta     (opcional) último día en que tiene sentido publicarla, AAAA-MM-DD
 */
const TIENDA = 'kbal-tienda.higgsfield.app';
const CIERRE = 'Envío gratis en todo El Salvador 🇸🇻\n💵 Pagas en efectivo al recibir\n🛒 ' + TIENDA;
/* Instagram y TikTok aceptan cinco como máximo: estas tres y dos de cada pieza */
const ETIQUETAS = '#Kbal #ElSalvador #EnvioGratis';

const PIEZAS = [
  { id: '01-ya-esta', tipo: 'hecho', formato: 'reel', ia: true, titulo: '¡Kbal ya está en El Salvador!',
    texto: '¡Ya está en El Salvador! 🇸🇻 Kbal es tu tienda en línea: más de 170 productos para tu casa, tu cocina, tu carro y para ti.\n\nPor ahora entregamos solo en El Salvador, en los 14 departamentos. ¿De cuál nos ves? 👇', etiquetas: '#PagoContraEntrega #ComprasEnLinea' },

  { id: '02-asi-compras', tipo: 'pasos', formato: 'post', titulo: 'Así compras en Kbal',
    texto: 'Comprar en Kbal es así de fácil:\n\n1️⃣ Entra y elige lo que te gusta\n2️⃣ Agrégalo a tu carrito\n3️⃣ Escribe a dónde te lo llevamos\n4️⃣ Paga cuando lo tengas en tus manos\n\nNo necesitas tarjeta. Guarda este post para tu primera compra 📌', etiquetas: '#CompraFacil #TiendaEnLinea' },

  { id: '03-tres-cocina', tipo: 'tres', formato: 'reel', titulo: '3 cosas para tu cocina', gancho: ['3 cosas', 'para tu cocina'], pulso: 90,
    productos: [
      { id: 'cortador-pizza-motocicleta', nombre: 'Cortador de pizza', apoyo: '¡En forma de moto!', tema: 'maiz' },
      { id: 'cortador-pina-espiral', nombre: 'Cortador de piña', apoyo: 'La pela y le quita el corazón', tema: 'lavado' },
      { id: 'mini-licuadora-portatil-420', nombre: 'Mini licuadora', apoyo: 'Portátil, de 420 ml', tema: 'tinta' }],
    texto: 'Para cocinar con menos enredo 🍕🍍🍓\n\n1. Cortador de pizza en forma de moto: {precio:cortador-pizza-motocicleta}\n2. Cortador de piña en espiral: {precio:cortador-pina-espiral}\n3. Mini licuadora portátil: {precio:mini-licuadora-portatil-420}\n\n¿Cuál le hace falta a tu cocina? 👇', etiquetas: '#Cocina #CosasParaLaCasa' },

  { id: '05-tres-moto', tipo: 'tres', formato: 'reel', titulo: '3 cosas para tu moto', gancho: ['3 cosas', 'para tu moto'], pulso: 90,
    productos: [
      { id: 'cobertor-para-moto', nombre: 'Cobertor para moto', apoyo: 'Contra el polvo y la lluvia', tema: 'lavado' },
      { id: 'soporte-celular-sombrilla-moto', nombre: 'Soporte con sombrilla', apoyo: 'Tu celular, a la sombra', tema: 'maiz' },
      { id: 'estuche-impermeable-celular-moto', nombre: 'Estuche para celular', apoyo: 'Impermeable, va en el timón', tema: 'tinta' }],
    texto: 'Si andas en moto, esto es para ti 🏍️\n\n1. Cobertor impermeable: {precio:cobertor-para-moto}\n2. Soporte de celular con sombrilla: {precio:soporte-celular-sombrilla-moto}\n3. Estuche impermeable para celular: {precio:estuche-impermeable-celular-moto}\n\n¿Cuál le hace falta a tu moto? 👇', etiquetas: '#Motos #MotosElSalvador' },

  { id: '21-comal', tipo: 'producto', formato: 'post', titulo: 'Todo en un solo comal', tema: 'anil',
    producto: 'comal-redondo-doble-asa', titular: ['El almuerzo entero,', 'en un solo comal'], nombre: 'Comal redondo antiadherente', nota: 'No incluye la cocina de la foto',
    texto: 'Tortillas, carne y verduras en la misma tanda 🥩🌽 Mide unos 50 cm, es antiadherente y tiene dos asas para moverlo.\n\n{precio:comal-redondo-doble-asa} con envío incluido; la cocina de la foto no viene. ¿Qué cocinas primero? 👇', etiquetas: '#Cocina #CarneAsada' },

  { id: '10-tres-entrenar', tipo: 'tres', formato: 'reel', titulo: '2027: ahora sí, a entrenar', gancho: ['2027:', 'ahora sí, a entrenar'], pulso: 120, hasta: '2027-01-31',
    productos: [
      { id: 'banda-elastica-pedales', nombre: 'Banda con pedales', apoyo: 'Abdomen, brazos y piernas', tema: 'maiz' },
      { id: 'ejercitador-mano-ajustable', nombre: 'Ejercitador de mano', apoyo: 'Resistencia de 5 a 60 kg', tema: 'tinta' },
      { id: 'brazalete-deportivo-celular', nombre: 'Brazalete para celular', apoyo: 'Corre con las manos libres', tema: 'lavado' }],
    texto: 'En 2027 sí 💪 Tres cosas para empezar a moverte:\n\n1. Banda elástica con pedales: {precio:banda-elastica-pedales}\n2. Ejercitador de mano: {precio:ejercitador-mano-ajustable}\n3. Brazalete para celular: {precio:brazalete-deportivo-celular}\n\n¿Cuál es tu meta? 👇', etiquetas: '#Metas2027 #Ejercicio' },

  { id: '16-orden', tipo: 'carrusel', formato: 'post', hasta: '2027-01-31', titulo: 'Casa ordenada', tema: 'lavado',
    titular: ['Tu casa,', 'en orden'],
    productos: [
      { id: 'organizador-ollas-8-niveles', nombre: 'Organizador de ollas', apoyo: '8 niveles. No incluye las ollas' },
      { id: 'estante-organizador-lavadora', nombre: 'Estante para lavadora', apoyo: 'Aprovecha el espacio de arriba' },
      { id: 'zapatera-cerrada-8-niveles', nombre: 'Zapatera con cubierta', apoyo: '8 niveles en dos columnas' },
      { id: 'tendedero-giratorio-plegable', nombre: 'Tendedero plegable', apoyo: '24 pinzas y brazos que giran' }],
    texto: 'Empezar el año con la casa en orden se siente bien 🧺 Desliza:\n\n1. Organizador de ollas de 8 niveles: {precio:organizador-ollas-8-niveles}\n2. Estante para lavadora: {precio:estante-organizador-lavadora}\n3. Zapatera con cubierta: {precio:zapatera-cerrada-8-niveles}\n4. Tendedero giratorio plegable: {precio:tendedero-giratorio-plegable}\n\n¿Por dónde empezarías? 👇', etiquetas: '#CasaOrdenada #Organizacion' },

  { id: '12-menos-de-15', tipo: 'muro', formato: 'reel', titulo: '¿Qué compras con menos de $15?', gancho: ['¿Qué compras con', 'menos de $15?'], tope: 15, pulso: 120,
    productos: [
      { id: 'mini-kit-costura-estuche', corto: 'Kit de costura' }, { id: 'audifonos-gamer-m25', corto: 'Audífonos gamer' }, { id: 'calcetas-patas-de-pollo', corto: 'Calcetas de pollo' },
      { id: 'afilador-cuchillos', corto: 'Afilador' }, { id: 'pulsera-inteligente-m9', corto: 'Pulsera inteligente' }, { id: 'limpiavidrios-doble-cara', corto: 'Limpiavidrios' },
      { id: 'picador-manual-cuerda', corto: 'Picador manual' }, { id: 'molinillo-electrico-pimienta', corto: 'Molinillo eléctrico' }, { id: 'rodillera-deportiva-correas', corto: 'Rodillera' }],
    texto: '¿Qué compras con menos de $15? 🤑 Nueve ideas, y cada una cuesta menos de $15, con el envío incluido.\n\n¿Cuál te llevas? 👇', etiquetas: '#ComprasEnLinea #Regalos' },

  { id: '23-estufa', tipo: 'producto', formato: 'post', titulo: 'Que la grasa no toque tu cocina', tema: 'lavado',
    producto: 'protector-estufa-set-4', titular: ['Que la grasa', 'no toque tu cocina'], nombre: 'Protectores para estufa', nota: 'Vienen 4, para tope de gas',
    texto: 'Se derrama la salsa y no hay que restregar la cocina 🍳 Estas cubiertas van alrededor de los quemadores para que la grasa y los derrames caigan ahí.\n\nVienen 4, para topes de gas: {precio:protector-estufa-set-4} con envío incluido. ¿Qué es lo que más se te derrama? 👇', etiquetas: '#Cocina #CosasParaLaCasa' },

  { id: '20-lava-tu-carro', tipo: 'tres', formato: 'reel', titulo: 'Lava tu carro en casa', gancho: ['Lava tu carro', 'en tu casa'], pulso: 120,
    productos: [
      { id: 'hidrolavadora-portatil-bateria', nombre: 'Hidrolavadora', apoyo: 'Portátil, trabaja con batería', tema: 'lavado' },
      { id: 'cepillo-giratorio-lavar-auto', nombre: 'Cepillo giratorio', apoyo: 'Con depósito para el jabón', tema: 'maiz' },
      { id: 'mini-aspiradora-inalambrica', nombre: 'Mini aspiradora', apoyo: 'Inalámbrica, carga por USB', tema: 'tinta' }],
    texto: 'El car wash, en tu cochera 🚗💦\n\n1. Hidrolavadora portátil de batería: {precio:hidrolavadora-portatil-bateria}\n2. Cepillo giratorio con depósito de jabón: {precio:cepillo-giratorio-lavar-auto}\n3. Mini aspiradora inalámbrica: {precio:mini-aspiradora-inalambrica}\n\n¿Cada cuánto lavas el tuyo? Di la verdad 😅', etiquetas: '#Carros #CarWash' },

  { id: '04-astronauta', tipo: 'producto', formato: 'post', titulo: 'Tu cuarto, lleno de estrellas', tema: 'tinta',
    producto: 'proyector-astronauta-galaxia', titular: ['Tu cuarto,', 'lleno de estrellas'], nombre: 'Proyector astronauta de galaxias',
    texto: 'Apaga la luz y enciende el astronauta ✨ Llena el techo de estrellas y nubes de colores. Va por USB y queda bien en el cuarto de los niños o en una noche de películas.\n\n{precio:proyector-astronauta-galaxia} con envío incluido. ¿A quién se lo regalarías?', etiquetas: '#Decoracion #Regalos' },

  { id: '19-tres-mascotas', tipo: 'tres', formato: 'reel', titulo: '3 cosas para tu mascota', gancho: ['3 cosas', 'para tu mascota'], pulso: 90,
    productos: [
      { id: 'kit-aseo-para-mascotas', nombre: 'Kit de aseo', apoyo: 'Máquina, tijeras y cortaúñas', tema: 'maiz' },
      { id: 'fuente-de-agua-mascotas', nombre: 'Fuente de agua', apoyo: 'Agua en movimiento. Se vende una', tema: 'lavado' },
      { id: 'spray-antiaranazos-mascotas', nombre: 'Spray antiarañazos', apoyo: 'Para cuidar tus muebles', tema: 'tinta' }],
    texto: 'Porque en la casa manda quien tiene cuatro patas 🐾\n\n1. Kit de aseo con máquina: {precio:kit-aseo-para-mascotas}\n2. Bebedero tipo fuente: {precio:fuente-de-agua-mascotas}\n3. Spray antiarañazos: {precio:spray-antiaranazos-mascotas}\n\n¿Cómo se llama tu mascota? 👇', etiquetas: '#Mascotas #PerrosYGatos' },

  { id: '22-parabrisas', tipo: 'producto', formato: 'post', titulo: 'Tu parabrisas, sin grasa', tema: 'maiz',
    producto: 'cepillo-quita-grasa-parabrisas', titular: ['Tu parabrisas,', 'sin grasa'], nombre: 'Cepillo quitagrasa Homonth', nota: 'Trae 120 ml de líquido',
    texto: 'Esa capa de grasa que deja el parabrisas opaco tiene arreglo 🚗 Este cepillo trae la esponja y 120 ml de líquido para retirarla.\n\n{precio:cepillo-quita-grasa-parabrisas} con envío incluido. Úsalo con guantes y lejos de los niños.', etiquetas: '#Carros #CuidadoDelCarro' },

  { id: '07-departamentos', tipo: 'mapa', formato: 'reel', titulo: '¿Llega a tu departamento?', gancho: ['¿Llega hasta', 'tu departamento?'], pulso: 90,
    texto: '¿Llega hasta tu departamento? Sí 🙌 Llevamos tu pedido a los 14, y el envío es gratis en todos.\n\nEscribe el tuyo en los comentarios 👇', etiquetas: '#PagoContraEntrega #ComprasEnLinea' },

  { id: '13-luces', tipo: 'carrusel', formato: 'post', titulo: 'Luces para tu casa', tema: 'tinta',
    titular: ['Luces que', 'cambian tu casa'],
    productos: [
      { id: 'cortina-luces-led-cascada', nombre: 'Cortina de luces', apoyo: 'Para la cama, la ventana o un cumpleaños' },
      { id: 'luces-solares-esferas-colores', nombre: 'Esferas solares', apoyo: 'Se cargan con el sol' },
      { id: 'lampara-solar-pared-doble', nombre: 'Farol solar de pared', apoyo: 'Se enciende cuando detecta movimiento' },
      { id: 'luz-alambre-led-20m', nombre: 'Luces de alambre', apoyo: '200 luces en 20 metros de alambre flexible' },
      { id: 'reflector-solar-sensor', nombre: 'Reflector solar', apoyo: 'Con sensor. La foto muestra los dos lados' }],
    texto: 'Una luz cambia todo ✨ Desliza y elige la tuya.\n\n1. Cortina de luces LED: {precio:cortina-luces-led-cascada}\n2. Esferas solares de colores: {precio:luces-solares-esferas-colores}\n3. Farol solar de pared: {precio:lampara-solar-pared-doble}\n4. Luces de alambre de 20 m: {precio:luz-alambre-led-20m}\n5. Reflector solar con sensor: {precio:reflector-solar-sensor}\n\nGuárdalo para cuando decores 📌', etiquetas: '#Decoracion #LucesLED' },

  { id: '17-como-comprar', tipo: 'como', formato: 'reel', titulo: 'Así de fácil compras en Kbal', gancho: ['¿Cómo compro', 'en Kbal?'], pulso: 90,
    texto: '¿Es tu primera vez comprando en línea? Así de fácil es en Kbal 👇\n\nEliges, escribes tu dirección y pagas en efectivo cuando te llega. Sin tarjeta y sin costo de envío.', etiquetas: '#CompraFacil #TiendaEnLinea' },

  { id: '11-sin-tarjeta', tipo: 'pregunta', formato: 'post', titulo: '¿Y si no tengo tarjeta?', tema: 'maiz',
    pregunta: ['¿Y si no', 'tengo', 'tarjeta?'], respuesta: 'No la necesitas.', apoyo: 'Pagas en efectivo cuando recibes tu pedido.',
    texto: '«¿Y si no tengo tarjeta?» No la necesitas 😌 Haces tu pedido en la tienda y pagas en efectivo cuando lo recibes.\n\n¿Tienes otra pregunta? Escríbela aquí 👇', etiquetas: '#CompraSegura #SinTarjeta' },

  { id: '15-tres-grabar', tipo: 'tres', formato: 'reel', titulo: '3 cosas para grabar mejor', gancho: ['3 cosas', 'para grabar mejor'], pulso: 120,
    productos: [
      { id: 'aro-de-luz-rgb-tripode', nombre: 'Aro de luz RGB', apoyo: '12 pulgadas, con trípode. Se vende uno', tema: 'tinta' },
      { id: 'kit-grabar-videos-celular', nombre: 'Kit para grabar', apoyo: 'Trípode, luz y micrófono', tema: 'maiz' },
      { id: 'cable-tipo-c-con-soporte', nombre: 'Cable con soporte', apoyo: 'Tipo C: carga y sostiene tu celular', tema: 'lavado' }],
    texto: '¿Grabas para TikTok o haces lives? 🎥 Tres cosas que ayudan:\n\n1. Aro de luz RGB de 12 pulgadas con trípode (se vende uno): {precio:aro-de-luz-rgb-tripode}\n2. Kit con trípode, luz y micrófono: {precio:kit-grabar-videos-celular}\n3. Cable tipo C con soporte: {precio:cable-tipo-c-con-soporte}\n\nGuarda este video para armar tu set 📌', etiquetas: '#CreadoresDeContenido #TikTokElSalvador' },

  { id: '14-enter', tipo: 'producto', formato: 'post', titulo: 'Para cuando el Excel no carga', tema: 'maiz',
    producto: 'tecla-enter-gigante-usb', titular: ['Para cuando el', 'Excel no carga'], nombre: 'Tecla Enter gigante USB',
    texto: 'Hay días en la oficina que piden esto 😤⌨️ Es un cojín en forma de tecla Enter, se conecta por USB y sí funciona: le pegas y hace Enter.\n\n{precio:tecla-enter-gigante-usb} con envío incluido. ¿Quién lo necesita más en tu trabajo? 👇', etiquetas: '#Oficina #Regalos' },

  { id: '09-ventilador-mano', tipo: 'producto', formato: 'post', titulo: 'Aire fresco en la mano', tema: 'lavado',
    producto: 'mini-ventilador-mano-ks-k11', titular: ['Aire fresco', 'en la mano'], nombre: 'Ventilador de mano KS-K11', nota: 'En la foto, tres vistas del mismo',
    texto: 'Para la parada del bus, la fila o el parque 💨 Este ventilador de mano te muestra en su pantalla cuánta batería le queda.\n\n{precio:mini-ventilador-mano-ks-k11} con envío incluido. La foto enseña tres vistas; se vende uno.', etiquetas: '#Tecnologia #Regalos' },

  { id: '08-carro', tipo: 'carrusel', formato: 'post', titulo: '5 cosas para tu carro', tema: 'maiz',
    titular: ['5 cosas', 'para tu carro'],
    productos: [
      { id: 'organizador-asiento-para-auto', nombre: 'Organizador de asiento', apoyo: 'Bebidas, pañuelos y celular en su lugar' },
      { id: 'mini-aspiradora-inalambrica', nombre: 'Mini aspiradora', apoyo: 'Inalámbrica, se carga por USB' },
      { id: 'ventilador-doble-para-auto', nombre: 'Ventilador doble', apoyo: 'Dos cabezales y dos velocidades' },
      { id: 'soporte-celular-tablero-autogrip', nombre: 'Soporte de tablero', apoyo: 'Tu celular a la vista mientras sigues el mapa' },
      { id: 'juego-herramientas-46-piezas', nombre: 'Juego de herramientas', apoyo: '46 piezas en su estuche' }],
    texto: 'Tu carro también merece lo suyo 🚗 Desliza y dinos cuál te llevas.\n\n1. Organizador de asiento: {precio:organizador-asiento-para-auto}\n2. Mini aspiradora: {precio:mini-aspiradora-inalambrica}\n3. Ventilador doble: {precio:ventilador-doble-para-auto}\n4. Soporte de celular para tablero: {precio:soporte-celular-tablero-autogrip}\n5. Juego de herramientas de 46 piezas: {precio:juego-herramientas-46-piezas}', etiquetas: '#Carros #AccesoriosParaCarro' },

  { id: '18-fuente-mascotas', tipo: 'producto', formato: 'post', titulo: 'Agua en movimiento', tema: 'anil',
    producto: 'fuente-de-agua-mascotas', titular: ['Agua que se', 'mueve para ellos'], nombre: 'Bebedero tipo fuente para mascotas', nota: 'La foto enseña dos; se vende una',
    texto: 'Para el que se queda viendo el chorro del lavamanos 🐱💧 Esta fuente deja caer el agua en chorritos para que tu perro o gato beba agua en movimiento.\n\n{precio:fuente-de-agua-mascotas} con envío incluido. La foto enseña dos; se vende uno. Enséñanos a tu mascota en los comentarios 👇', etiquetas: '#Mascotas #PerrosYGatos' },

  { id: '06-cual-cuarto', tipo: 'cual', formato: 'post', titulo: '¿Cuál pondrías en tu cuarto?', tema: 'anil',
    titular: ['¿Cuál pondrías', 'en tu cuarto?'],
    productos: ['lampara-touch-recargable', 'proyector-astronauta-galaxia', 'cortina-luces-led-cascada', 'humidificador-aromatico-madera'],
    texto: 'Cuatro ideas para tu cuarto 🌙\n\n1. Lámpara touch (luna, estrella u oval; tú eliges): {precio:lampara-touch-recargable}\n2. Proyector astronauta: {precio:proyector-astronauta-galaxia}\n3. Cortina de luces: {precio:cortina-luces-led-cascada}\n4. Humidificador: {precio:humidificador-aromatico-madera}\n\n¿Cuál pondrías en el tuyo? 👇', etiquetas: '#Decoracion #CuartosBonitos' }
];

module.exports = { TIENDA, CIERRE, ETIQUETAS, PIEZAS };
