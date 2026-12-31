/*
 * ============================================================================
 *  CONFIGURACIÓN DE TU TIENDA KBAL
 * ============================================================================
 *  Aquí están los datos generales de tu tienda: su nombre, cómo te llegan los
 *  pedidos y tus datos de contacto.
 *
 *  Lo único obligatorio es la clave de la sección "PEDIDOS POR CORREO" (más
 *  abajo), y ya está puesta. Si la borras, la tienda trabaja en MODO
 *  DEMOSTRACIÓN y no envía pedidos.
 *
 *  CÓMO EDITAR ESTE ARCHIVO (no necesitas saber programar)
 *    - Cambia solo lo que está entre comillas "así" (o los números).
 *    - No borres las comillas ni la coma que va al final de cada dato.
 *    - Las comillas van rectas " y no curvas “ ”. Las curvas aparecen al pegar
 *      textos desde WhatsApp, Notas o Word: bórralas y escríbelas aquí.
 *    - Las líneas que empiezan con // son explicaciones: la tienda no las lee.
 *    - Lo que no uses, déjalo vacío, así: ""
 *    - No escribas contraseñas aquí: lo que pongas en este archivo es público.
 *    - Guarda el archivo y publica el cambio (el README dice cómo). Luego abre tu
 *      tienda con /?revisar al final de la dirección: te dice si algo quedó mal
 *      escrito.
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
  //  Si algo queda mal escrito, sale una franja roja o el aviso "No pudimos
  //  cargar la tienda": ahí mismo dice qué corregir.
  //
  //  QUÉ HACER  (la clave ya está puesta: ve directo al paso 3; los dos primeros
  //  te sirven si algún día quieres recibir los pedidos en otro correo)
  //    1. Entra a https://web3forms.com, escribe el correo donde quieres recibir
  //       los pedidos y crea tu clave de acceso ("Access Key"). Es gratis hasta
  //       250 pedidos al mes.
  //    2. Copia la clave que te mandan a ese correo y pégala abajo, entre las
  //       comillas de "web3formsClave". Debe quedar así, en un solo renglón:
  //       web3formsClave: "1a2b3c4d-5e6f-7a8b-9c0d-1e2f3a4b5c6d",
  //       No es una contraseña: está hecha para ir en páginas web. Tu correo no
  //       queda a la vista en ninguna parte.
  //    3. Con la tienda ya publicada en internet, haz un pedido de prueba y
  //       revisa que te llegue. Si no lo ves, búscalo en Spam o correo no deseado.
  //    No compartas la tienda hasta ver ese correo de prueba.
  //
  //  SI ESE SERVICIO NO TE SIRVE, hay otras dos formas. Se eligen en "proveedor":
  //
  //  "formsubmit"  (gratis y sin clave, pero menos confiable: en 2026 varias
  //  páginas web han tenido demoras y envíos bloqueados)
  //    1. Cambia proveedor a "formsubmit" y escribe tu correo en "correo".
  //       Cualquiera podrá verlo: lo mejor es uno creado solo para la tienda.
  //    2. Con la tienda ya publicada, haz un pedido de prueba. La tienda avisará
  //       que no se pudo enviar: es normal, solo sirve para activar el servicio.
  //    3. FormSubmit te manda un correo (en inglés) con un botón que dice
  //       "Activate Form". Haz clic en ese botón una sola vez.
  //    4. Repite el pedido de prueba: ese ya te llega. Si cambias de correo o de
  //       dirección web, repite estos pasos.
  //    Opcional: después de activar, FormSubmit te manda un código (una serie de
  //    letras y números). Puedes escribirlo en "correo" en lugar de tu dirección:
  //    tu correo deja de verse en la página, pero no en el historial de cambios
  //    de GitHub.
  //
  //  "personalizado"  (avanzada: solo si tienes tu propio servidor)
  //    Escribe en "urlPersonalizada" la dirección que recibirá los pedidos (debe
  //    empezar con https://) y cambia proveedor a "personalizado". Tu servidor
  //    debe contestar {"ok": true} cuando reciba bien un pedido.
  // ==========================================================================
  pedidos: {

    // Servicio que usas: "web3forms", "formsubmit" o "personalizado".
    proveedor: "web3forms",

    // Con web3forms: tu clave de acceso ("Access Key").
    web3formsClave: "e608a384-270b-4b20-b242-d6017dda9935",

    // Con formsubmit: tu correo, donde llegan los pedidos
    // (o el código que FormSubmit te manda después de activar).
    correo: "",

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
    instagram: "@kbal.sv",

    // Tu página de Facebook, con el enlace completo.
    // Ejemplo: "https://www.facebook.com/tu_pagina"
    facebook: "",

    // Tu TikTok: tu usuario o el enlace completo.
    // Ejemplo: "@tu_usuario" o "https://www.tiktok.com/@tu_usuario"
    tiktok: "@kbalsv1",
  },
};
