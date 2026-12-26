# Kbal — tu tienda en línea

Kbal es un catálogo interactivo: tus clientes ven los productos por categoría, los agregan al carrito y hacen su
pedido llenando un formulario. No hay cuentas ni pagos en línea: **el envío es gratis a los 14 departamentos de
El Salvador y se paga contra entrega**. Cada pedido **te llega a tu correo** con todos los datos del cliente.

La tienda es una página web propia, hecha de archivos sencillos. No necesitas saber programar para usarla: todo lo
que vas a cambiar está en **dos archivos** y **una carpeta**.

| Qué | Para qué sirve |
|---|---|
| `configuracion.js` | El correo donde te llegan los pedidos, tu WhatsApp y tus redes |
| `productos.js` | Tus categorías y productos: nombres, precios, descripciones, ofertas |
| `imagenes/productos/` | Las fotos de tus productos |

Lo demás (`index.html`, la carpeta `recursos/`…) es el motor de la tienda. No hace falta tocarlo.

## Para empezar: 3 pasos

1. [Publica la tienda en internet](#1-publica-la-tienda-en-internet) (se hace una sola vez, 2 minutos).
2. [Activa los pedidos por correo](#2-activa-los-pedidos-por-correo) (una sola vez, 5 minutos).
3. [Pon tus productos](#3-pon-tus-productos) (cuando quieras).

> Los 42 productos que trae la tienda, con sus precios y dibujos, son **ejemplos**. Cámbialos por los tuyos antes de
> compartir el enlace con tus clientes.

---

## 1. Publica la tienda en internet

La tienda se publica gratis con GitHub Pages, desde esta misma página de GitHub. Los botones de GitHub están en inglés.

1. Arriba, en la barra de este repositorio, entra a **Settings** (Configuración).
2. En el menú de la izquierda, entra a **Pages**.
3. En **Build and deployment**, en **Source**, deja elegido **Deploy from a branch**.
4. En **Branch**, elige la rama **main**, deja la carpeta en **/ (root)** y presiona **Save**.
5. Espera uno o dos minutos y recarga la página. Arriba aparecerá el aviso **Your site is live at…** con la dirección
   de tu tienda:

   **https://daniflores2005r-sudo.github.io/kbal-tienda/**

Esa es la dirección que compartes en WhatsApp, Instagram, Facebook o TikTok.

Desde ese momento, cada cambio que guardes en los archivos se publica solo. Tarda entre 1 y 10 minutos en verse.
Si no ves un cambio, espera unos minutos y recarga la página (o ábrela en una ventana privada).

## 2. Activa los pedidos por correo

Mientras no hagas este paso, la tienda está en **modo demostración**: se puede ver y probar, pero no envía pedidos.
Lo notarás porque muestra un aviso arriba.

La tienda usa un servicio gratuito llamado **FormSubmit**, que recibe cada pedido y lo reenvía a tu correo. No hay
que crear ninguna cuenta.

1. Abre el archivo [`configuracion.js`](configuracion.js) y presiona el lápiz (**Edit this file**), arriba a la derecha.
2. Busca la línea `correo: "",` y escribe tu correo entre las comillas. Ejemplo: `correo: "tucorreo@ejemplo.com",`
3. Presiona el botón verde **Commit changes…** y luego **Commit changes** para guardar.
4. Espera unos minutos, abre tu tienda y **haz un pedido de prueba** con tus propios datos.
5. Te llegará un correo de FormSubmit (en inglés) con un botón **Activate Form**. Presiónalo una sola vez.
   Si no lo ves, búscalo en la carpeta de spam o correo no deseado.
6. Ese primer pedido solo sirve para activar el servicio: no te llega, y la tienda avisa que no se pudo enviar.
   Es normal. **Repite el pedido de prueba**: ese ya te llega, igual que todos los que vengan después.

Qué recibes en cada pedido: un correo con el asunto `Nuevo pedido KB-261226-X7Q4 · Nombre Apellido · $32.98` y una
tabla con el número de pedido, la fecha, nombre, apellido, teléfono, correo, departamento, ciudad, dirección, punto
de referencia, indicaciones, los productos con sus cantidades y el total a cobrar. Si respondes ese correo, la
respuesta le llega al cliente.

**Tu correo queda a la vista.** Lo que escribes en `configuracion.js` es público: cualquiera que revise el código de
la página puede verlo. Si prefieres ocultarlo, después de activar FormSubmit te envía un código (una serie de letras
y números): escríbelo en `correo` en lugar de tu dirección y haz otro pedido de prueba para confirmar que te sigue
llegando.

Si cambias de correo o cambias la dirección de tu tienda, repite estos pasos.

¿Prefieres otro servicio? En `configuracion.js` están explicadas dos alternativas: Web3Forms y un servidor propio.

## 3. Pon tus productos

Todo está en el archivo [`productos.js`](productos.js). Arriba del archivo hay una explicación de cada dato y de
cómo hacer lo más común. Para editarlo: ábrelo, presiona el lápiz, cambia lo que necesites y guarda con
**Commit changes**.

- **Cambiar un precio:** cambia solo el número. Ejemplo: `precio: 19.99,`
- **Ponerlo en oferta:** agrega la línea `precioAnterior: 29.99,` con el precio de antes.
- **Marcarlo agotado:** agrega la línea `disponible: false,`
- **Agregar un producto:** copia un bloque completo, desde su `{` hasta su `},`, pégalo debajo de otro y cambia
  los valores. Ponle un `id` nuevo, que no se repita.
- **Quitar un producto:** borra su bloque completo.
- **Tallas o colores:** `opciones: [{ nombre: "Talla", valores: ["S", "M", "L"] }],`

### Tus fotos

1. Usa fotos **cuadradas** (lo ideal: 800 × 800 píxeles), en formato `.jpg` o `.webp`. Nombres de archivo en
   minúsculas, sin espacios ni tildes: `gorra-negra.jpg`.
2. Entra a la carpeta [`imagenes/productos`](imagenes/productos), presiona **Add file → Upload files**, arrastra tus
   fotos y guarda con **Commit changes**.
3. En `productos.js`, escribe la ruta en el producto: `imagen: "imagenes/productos/gorra-negra.jpg",`

Si un producto todavía no tiene foto, deja `imagen: "",` y la tienda muestra un recuadro con el nombre de la categoría.

### Si la tienda deja de mostrar los productos

Casi siempre es una coma o una comilla que se borró en el último cambio. Revisa los «3 errores más comunes» que
están explicados arriba de `productos.js`. Para volver atrás: abre el archivo, presiona **History** y recupera la
versión anterior. Consejo: haz un cambio a la vez y revisa tu tienda después de guardar.

## 4. Tu contacto

En [`configuracion.js`](configuracion.js), en la sección **CONTACTO**, puedes poner tu WhatsApp y los enlaces de tu
Instagram, Facebook y TikTok. Lo que dejes vacío no se muestra.

Vale la pena poner el **WhatsApp**: aparece en la tienda y, si algún día un pedido no se puede enviar por correo, el
cliente puede mandártelo por WhatsApp con un toque.

## Cuando te llega un pedido

1. Revisa el correo «Nuevo pedido…» (cada pedido trae su número, por ejemplo `KB-261226-X7Q4`).
2. Contacta al cliente por teléfono o WhatsApp para confirmar los productos, la dirección y el día de entrega.
3. Entrega el pedido y cobra en efectivo el **total a cobrar** que indica el correo.

La tienda no lleva inventario ni cobra en línea: es tu vitrina y tu libreta de pedidos. Si un producto se te acaba,
márcalo como agotado en `productos.js`.

## Preguntas frecuentes

**No me llegan los pedidos.**
Revisa, en este orden: 1) la carpeta de spam; 2) que hayas presionado **Activate Form** en el correo de FormSubmit;
3) que tu correo esté bien escrito en `configuracion.js`; 4) que la tienda ya no muestre el aviso de modo
demostración. Si un pedido no se puede enviar, el cliente ve un aviso y puede reintentarlo, enviártelo por WhatsApp o
por correo, o copiarlo.

**Hice un cambio y no se ve.**
GitHub tarda de 1 a 10 minutos en publicar. Recarga la página o ábrela en una ventana privada.

**¿Cuánto cuesta?**
Nada. GitHub Pages y FormSubmit eran gratuitos cuando se creó esta tienda.

**¿Puedo usar mi propia dirección, por ejemplo `www.mitienda.com`?**
Sí. Compra el dominio y escríbelo en **Settings → Pages → Custom domain**. Después, cambia la dirección anterior por
la nueva en las líneas `og:url` y `og:image` de `index.html` (son las que usan WhatsApp y Facebook para mostrar la
vista previa del enlace) y vuelve a activar los pedidos, como en el paso 2.

**¿Puedo publicarla en otro lugar que no sea GitHub?**
Sí. Es una carpeta de archivos normales: funciona en cualquier servicio de páginas web (Netlify, Cloudflare Pages,
Hostinger…). Sube todos los archivos tal como están y vuelve a activar los pedidos, como en el paso 2.

**¿Dónde quedan los datos de mis clientes?**
En tu correo. La tienda no tiene base de datos. El carrito y lo que el cliente escribe en el formulario se guardan
solo en su propio teléfono o computadora. FormSubmit conserva una copia de los envíos durante un tiempo limitado.

**¿Puedo cambiar el nombre, el lema o el logo?**
El nombre y el lema están en `configuracion.js`. El logo y los íconos están en la carpeta `imagenes/marca/`, y los
colores, al inicio de `recursos/estilos.css`.

**¿Puedo probar la tienda sin publicarla?**
Sí: descarga los archivos y abre `index.html` con doble clic. Verás todo en modo demostración. El envío de pedidos
solo funciona con la tienda publicada.

---

## Para quien programa

Sitio estático sin dependencias ni compilación: HTML, CSS y JavaScript clásico. Todas las rutas son relativas, así
que funciona en cualquier carpeta o dominio.

```
index.html                 página única (catálogo, carrito, pago, confirmación), rutas con #
404.html                   página de «no encontrado»
configuracion.js           datos de la tienda            → window.KBAL_CONFIG
productos.js               categorías y productos        → window.KBAL_CATEGORIAS, window.KBAL_PRODUCTOS
recursos/nucleo.js         lógica pura (sin DOM)         → window.KbalNucleo
recursos/departamentos.js  departamentos y distritos     → window.KBAL_DEPARTAMENTOS
recursos/app.js            interfaz
recursos/estilos.css       estilos
recursos/fuentes/          tipografías (licencia OFL)
imagenes/                  productos y marca
pruebas/                   pruebas automáticas (no forman parte del sitio)
```

- El sitio no hace ninguna petición a terceros al cargar. La única salida es el envío del pedido al confirmar
  (FormSubmit, Web3Forms o una URL propia, según `configuracion.js`).
- Estado en el navegador: carrito en `localStorage` (`kbal.carrito.v1`); borrador del formulario y último pedido en
  `sessionStorage`.
- Política de seguridad de contenido (CSP) en `index.html`: sin scripts ni estilos en línea.

Pruebas (Node 18 o superior):

```
npm install                     # instala Playwright, que solo se usa en las pruebas
npx playwright install chromium
npm test                        # unitarias (lógica) + de extremo a extremo (navegador)
npm run servir                  # http://127.0.0.1:8080/kbal-tienda/
```
