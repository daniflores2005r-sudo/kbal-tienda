/*
 * ============================================================================
 *  CONFIGURACIÓN DE TU TIENDA KBAL
 * ============================================================================
 *  Aquí están los datos generales de tu tienda: su nombre, a qué correo llegan
 *  los pedidos y tus datos de contacto.
 *
 *  LO PRIMERO, y lo único obligatorio: escribe tu correo en la sección
 *  "PEDIDOS POR CORREO" (más abajo). Mientras no lo hagas, la tienda trabaja en
 *  MODO DEMOSTRACIÓN y no envía pedidos.
 *
 *  CÓMO EDITAR ESTE ARCHIVO (no necesitas saber programar)
 *    - Cambia solo lo que está entre comillas "así" (o los números).
 *    - No borres las comillas ni la coma que va al final de cada dato.
 *    - Las comillas van rectas " y no curvas “ ”. Las curvas aparecen al pegar
 *      textos desde WhatsApp, Notas o Word: bórralas y escríbelas aquí.
 *    - Las líneas que empiezan con // son explicaciones: la tienda no las lee.
 *    - Lo que no uses, déjalo vacío, así: ""
 *    - No escribas contraseñas aquí: lo que pongas en este archivo es público.
 *    - Guarda el archivo, espera unos minutos y abre tu tienda con /?revisar al
 *      final de la dirección: te dice si algo quedó mal escrito.
 * ============================================================================
 */
window.KBAL_CONFIG = {

  // Nombre de tu tienda. Aparece en la tienda y en los mensajes de WhatsApp de
  // tus clientes.
  nombreTienda: "Kbal",

  // Lema: la frase corta de la portada de la tienda. Cámbiala por la tuya; si la
  // dejas vacía, sale la de ejemplo: "Todo lo que buscas, directo a tu puerta".
  lema: "Todo lo que buscas, directo a tu puerta",

  // ==========================================================================
  //  PEDIDOS POR CORREO  (lo más importante de este archivo)
  // ==========================================================================
  //  Cada vez que un cliente confirma su compra, la tienda te manda un correo
  //  con todos sus datos y los productos que pidió. Para eso usa un servicio
  //  externo que recibe el pedido y lo reenvía a tu correo. El asunto de esos
  //  correos empieza con "Nuevo pedido", para que los encuentres fácil.
  //
  //  Mientras esta sección esté vacía, la tienda trabaja en MODO DEMOSTRACIÓN:
  //  se puede ver y probar, pero NO envía pedidos (lo dice una franja amarilla).
  //  Si algo queda mal escrito, la franja es roja y dice qué corregir.
  //
  //  Hay tres opciones. Se elige una en "proveedor":
  //
  //  OPCIÓN 1: "formsubmit"  (la recomendada: es gratis y no hay que crear cuenta)
  //    1. Escribe tu correo en "correo". Ejemplo:  correo: "tucorreo@ejemplo.com",
  //       Lo mejor es uno creado solo para la tienda: aquí cualquiera puede verlo.
  //    2. Con la tienda ya publicada en internet, haz un pedido de prueba.
  //    3. FormSubmit te manda un correo (en inglés) con un botón que dice
  //       "Activate Form". Haz clic en ese botón una sola vez.
  //       Si no ves el correo, búscalo en Spam o correo no deseado.
  //    4. Ese primer pedido solo sirve para activar el servicio: la tienda avisa
  //       que no se pudo enviar (es normal). Repite el pedido de prueba: ese ya
  //       te llega, igual que todos los pedidos de ahí en adelante.
  //    5. Opcional: después de activar, FormSubmit te manda un código (una serie
  //       de letras y números). Puedes escribirlo en "correo" en lugar de tu
  //       dirección: tu correo deja de verse en la página, pero no en el
  //       historial de cambios de GitHub. Si lo usas, pon también tu WhatsApp en
  //       CONTACTO y haz otro pedido de prueba para confirmar que te llega.
  //    Si más adelante cambias de correo o de dirección web, repite estos pasos.
  //
  //  OPCIÓN 2: "web3forms"  (otra alternativa gratis)
  //    1. Entra a web3forms.com, escribe tu correo y crea tu clave de acceso
  //       ("Access Key"). Te la mandan a tu correo.
  //    2. Pega la clave en "web3formsClave" y cambia proveedor a "web3forms".
  //       (Esa clave no es una contraseña: está hecha para ir en páginas web.)
  //    3. Haz un pedido de prueba y revisa que te llegue.
  //
  //  OPCIÓN 3: "personalizado"  (avanzada: solo si tienes tu propio servidor)
  //    Escribe en "urlPersonalizada" la dirección que recibirá los pedidos (debe
  //    empezar con https://) y cambia proveedor a "personalizado". Tu servidor
  //    debe contestar {"ok": true} cuando reciba bien un pedido.
  // ==========================================================================
  pedidos: {

    // Servicio que usas: "formsubmit", "web3forms" o "personalizado".
    proveedor: "formsubmit",

    // Con formsubmit: tu correo, donde llegan los pedidos
    // (o el código que FormSubmit te manda después de activar).
    correo: "",

    // Con web3forms: tu clave de acceso ("Access Key").
    web3formsClave: "",

    // Con personalizado: la dirección de tu servidor (https://...).
    urlPersonalizada: "",
  },

  // Letras con las que empieza el número de cada pedido.
  // Con "KB", los pedidos se numeran así: KB-261226-X7Q4
  // Usa solo letras y números (6 como máximo).
  prefijoPedido: "KB",

  // Cuántas unidades de un mismo producto se pueden pedir, como máximo, en un
  // solo pedido. Si tiene tallas o colores, el límite es para cada talla o color.
  // Es un número: va sin comillas.
  maximoPorProducto: 20,

  // ==========================================================================
  //  CONTACTO  (opcional: lo que dejes vacío no se muestra en la tienda)
  // ==========================================================================
  contacto: {

    // Tu WhatsApp: 503 (el código de El Salvador) y luego los 8 dígitos.
    // Ejemplo: "50371234567"
    whatsapp: "",

    // Tu Instagram: tu usuario o el enlace completo.
    // Ejemplo: "@tu_usuario" o "https://www.instagram.com/tu_usuario"
    instagram: "",

    // Tu página de Facebook, con el enlace completo.
    // Ejemplo: "https://www.facebook.com/tu_pagina"
    facebook: "",

    // Tu TikTok: tu usuario o el enlace completo.
    // Ejemplo: "@tu_usuario" o "https://www.tiktok.com/@tu_usuario"
    tiktok: "",
  },
};
