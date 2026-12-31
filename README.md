# Kbal — tu tienda en línea

Kbal es un catálogo interactivo: tus clientes ven los productos por categoría, los agregan al carrito y hacen su
pedido llenando un formulario. No hay cuentas ni pagos en línea: **el envío es gratis a los 14 departamentos de
El Salvador y se paga contra entrega**. Cada pedido **te llega a tu correo** con todos los datos del cliente.

La tienda es una página web propia, hecha de archivos sencillos. No necesitas saber programar para usarla: todo lo
que vas a cambiar está en **dos archivos** y **una carpeta**.

| Qué | Para qué sirve |
|---|---|
| `configuracion.js` | Los pedidos por correo, tu WhatsApp y tus redes |
| `productos.js` | Tus categorías y productos: nombres, precios, descripciones, ofertas |
| `imagenes/productos/` | Las fotos de tus productos |

Lo demás (`index.html`, la carpeta `recursos/`…) es el motor de la tienda. No hace falta tocarlo.

## Para empezar: 3 pasos

Antes de nada, **inicia sesión en GitHub** con la cuenta dueña de este repositorio. Sin sesión no aparecen los botones
para editar.

1. [Abre tu tienda](#1-tu-tienda-en-internet): ya está publicada en <https://kbal-tienda.higgsfield.app>
2. [Prueba los pedidos por correo](#2-prueba-los-pedidos-por-correo) (una sola vez, unos 5 minutos).
3. [Cambia tus productos](#3-tus-productos) (cuando quieras).

> Los productos salen de tu catálogo de **Drop**, con sus fotos. Los precios son los de tu tienda, con el envío ya
> incluido. Este repositorio es público: el precio que te cobra el proveedor no va aquí.

---

## 1. Tu tienda en internet

Ya está publicada, en esta dirección:

**<https://kbal-tienda.higgsfield.app>**

Es la que compartes en WhatsApp, Instagram, Facebook o TikTok. Está alojada gratis en tu cuenta de Higgsfield, y hay dos
cosas que conviene saber:

- **Los cambios no llegan solos.** Lo que guardes en este repositorio aparece en la tienda cuando se vuelve a subir.
  Pídeselo a Claude: «vuelve a subir la tienda».
- Al final de cada página sale un enlace pequeño que dice **Made in Higgsfield**.

### Si prefieres publicarla en Cloudflare

También es gratis y toma unos 10 minutos. No agrega ningún distintivo y **cada cambio que guardes aquí se publica solo**,
casi siempre en uno o dos minutos. La tienda queda en otra dirección, que termina en `.workers.dev`. Los botones están en
inglés y a veces cambian un poco de nombre o de lugar.

1. Crea una cuenta gratis en [Cloudflare](https://dash.cloudflare.com/sign-up) y confirma tu correo.
2. En el menú, entra a **Workers & Pages** y presiona **Create application**.
3. Elige **GitHub** y conecta tu cuenta. Cuando pregunte a qué puede entrar, elige **Only select repositories** y marca
   solo **kbal-tienda**.
4. Selecciona **kbal-tienda** y llena la página así:
   - **Project name:** `kbal`
   - **Build command:** vacío. No escribas ahí la dirección de la tienda: Cloudflare te la da al final.
   - **Deploy command:** deja `npx wrangler deploy`
   - **Protect with Cloudflare Access:** apagado. Si lo enciendes, tus clientes no pueden entrar.
5. Presiona **Deploy**. En uno o dos minutos te muestra la dirección de tu tienda.
6. Haz un pedido de prueba desde esa dirección. Si te llega el correo, ya puedes compartirla en lugar de la otra.

## 2. Prueba los pedidos por correo

La clave que conecta la tienda con tu correo **ya está puesta**. Falta comprobar que los pedidos te llegan:

1. Abre [tu tienda](https://kbal-tienda.higgsfield.app) y **haz un pedido de prueba** con tus propios datos.
2. **Revisa que te llegue el correo.** Si cayó en spam, márcalo como «No es spam» para que los próximos lleguen a tu
   bandeja de entrada.

No compartas la tienda hasta ver ese correo. Si no aparece, mira «No me llegan los pedidos» en las
[preguntas frecuentes](#preguntas-frecuentes).

Qué recibes en cada pedido: un correo con el asunto `Nuevo pedido KB-261226-X7Q4 · Nombre Apellido · $32.98` y el número
de pedido, la fecha, nombre, apellido, teléfono, correo, departamento, ciudad, dirección, punto de referencia,
indicaciones, los productos con sus cantidades y el total a cobrar. Si respondes ese correo, la respuesta le llega al
cliente.

Los pedidos te llegan por medio de un servicio gratuito llamado **Web3Forms**, que alcanza para 250 pedidos al mes. La
clave no es una contraseña: está hecha para ir en páginas web, y solo sirve para mandarte mensajes. Así tu correo no
aparece en la tienda ni en este repositorio, que es público.

**Pon también tu WhatsApp** ([sección 4](#4-tu-contacto)): si algún día un pedido no se puede enviar por correo, es la
salida que le queda al cliente.

### Si quieres recibirlos en otro correo

1. Entra a [web3forms.com](https://web3forms.com) y crea otra clave: presiona **Create Access Key** (también puede decir
   **Get Started**) y escribe **el correo nuevo**. Si pide un nombre, escribe `Kbal`.
2. Abre el correo que te manda Web3Forms (si no lo ves, búscalo en spam o correo no deseado) y copia la clave. Es una
   serie de 36 letras, números y guiones, como `1a2b3c4d-5e6f-7a8b-9c0d-1e2f3a4b5c6d`.
3. Abre el archivo [`configuracion.js`](configuracion.js) y presiona el lápiz (**Edit this file**), arriba a la derecha.
4. Busca el renglón que empieza con `web3formsClave:`, borra la clave anterior y pega la nueva entre las comillas. Debe
   quedar así, en un solo renglón: `web3formsClave: "1a2b3c4d-5e6f-7a8b-9c0d-1e2f3a4b5c6d",`
5. Presiona el botón verde **Commit changes…** y luego **Commit changes** para guardar.
6. [Publica el cambio](#1-tu-tienda-en-internet), abre tu tienda y haz otro pedido de prueba.

Si después de un cambio ves una **franja amarilla**, falta la clave: la tienda está en modo demostración y no envía
pedidos. Si ves una **franja roja** o el aviso «No pudimos cargar la tienda», algo quedó mal escrito: ahí mismo dice qué
corregir.

¿Prefieres otro servicio? En `configuracion.js` están explicadas dos alternativas: FormSubmit y un servidor propio.

## 3. Tus productos

Todo está en el archivo [`productos.js`](productos.js). Arriba del archivo hay una explicación de cada dato y de
cómo hacer lo más común. Para editarlo: ábrelo, presiona el lápiz, cambia lo que necesites, guarda con
**Commit changes** y [publica el cambio](#1-tu-tienda-en-internet).

Si prefieres no tocar archivos, pídeselo a Claude con tus palabras: qué productos, precios y fotos quieres.

- **Cambiar un precio:** cambia solo el número. Ejemplo: `precio: 19.99,`
- **Ponerlo en oferta:** agrega la línea `precioAnterior: 29.99,` con el precio de antes.
- **Marcarlo agotado:** agrega la línea `disponible: false,`
- **Agregar un producto:** copia un bloque completo, desde su `{` hasta su `},`, pégalo debajo de otro y cambia
  los valores. Ponle un `id` nuevo, que no se repita, en minúsculas y sin espacios, tildes ni ñ.
- **Quitar un producto:** borra su bloque completo.
- **Tallas o colores:** `opciones: [{ nombre: "Talla", valores: ["S", "M", "L"] }],`
- **El código de Drop:** `codigo: "ID-910UC",` es opcional. No se ve en la tienda: te llega en el pedido, junto al nombre
  del producto, para que lo encuentres en Drop.
- **Que lo encuentren al buscar:** usa en la `descripcion` los otros nombres con que la gente lo pide (bocina,
  parlante). El buscador lee toda la ficha.

Las categorías están al principio del archivo. La que no tiene productos no se ve en la tienda: aparece sola cuando le
pones el primero. Cada una puede llevar una `imagen`: un producto recortado, sin fondo, que la representa. Son dos
archivos en `imagenes/categorias/`: `cocina.webp`, de unos 180 píxeles, y el mismo en grande con `-g` antes del punto,
`cocina-g.webp`, de unos 460. Si prefieres que salga con su ícono, deja las comillas vacías: `imagen: ""`. No borres el
renglón completo: ahí va también la categoría, y sus productos dejarían de verse.

### La portada

- **Los productos de la mesa**, arriba, están en la lista `id="mesa"` de `index.html`. Cada uno usa el `id` que tiene en
  `productos.js` y una foto recortada, sin fondo, de `imagenes/portada/` (chica, y en grande con `-g`). El que marcas
  agotado o borras de `productos.js` desaparece solo de la mesa. Para poner otro, lo más fácil es pedírselo a Claude,
  porque hay que recortar la foto.
- **«Por menos de $15»** se llena sola: toma productos de todas las categorías que cuesten menos de eso. El tope se cambia
  en `recursos/app.js`, en `TOPE_ESTANTE` (en centavos), y el título lo sigue. Hacen falta al menos 12 productos por debajo
  de ese precio: si no los hay, la franja no sale, y `/?revisar` te lo dice.

### Revisa cada cambio

Cuando el cambio ya esté publicado, abre tu tienda con `/?revisar` al final de la dirección:
<https://kbal-tienda.higgsfield.app/?revisar>

Arriba aparece un recuadro que dice «Todo en orden» o la lista de lo que hay que corregir: un precio mal escrito, un
`id` repetido, una foto que no abre… Si tienes muchas fotos, tarda unos segundos en probarlas. Es solo para ti: a tus
clientes mándales la dirección sin `/?revisar`.

### Tus fotos

1. Usa fotos **cuadradas de 800 × 800 píxeles**, en formato `.jpg` o `.webp`, de **menos de 300 KB**. Una foto recién
   tomada pesa varios MB y tarda mucho en cargar: recórtala y redúcela con el editor de tu celular o con una app para
   cambiar el tamaño de fotos. Si usas iPhone, elige **Ajustes → Cámara → Formatos → Más compatible** antes de tomarlas:
   así quedan en `.jpg` y no en `.heic`, que muchos teléfonos no abren.
2. Ponles un nombre en minúsculas, sin espacios ni tildes: `gorra-negra.jpg`.
3. Entra a la carpeta [`imagenes/productos`](imagenes/productos) y presiona **Add file → Upload files**. Arrastra tus
   fotos o, en el celular, toca **choose your files**. Guarda con **Commit changes**.
4. En `productos.js`, escribe la ruta en el producto: `imagen: "imagenes/productos/gorra-negra.jpg",`

Si un producto todavía no tiene foto, deja `imagen: "",` y la tienda muestra un recuadro con el nombre de la categoría.

### Si la tienda deja de mostrar los productos

Ábrela: el aviso dice en qué archivo y en qué línea está el error (al abrir el archivo en GitHub, el número de línea
sale a la izquierda). Casi siempre es una de estas cuatro cosas:

- Falta una **coma** al final de un dato o de un bloque.
- Falta la **comilla** que cierra un texto.
- Hay **comillas curvas** (“ ”), que aparecen al pegar textos desde WhatsApp, Notas o Word. Deben ser rectas: `"`.
- Un **precio** lleva coma o signo de dólar. Así no: `24,99` ni `$24.99`. Así sí: `24.99`

Si no lo encuentras, vuelve a la última versión que funcionaba:

1. Abre el archivo y presiona **History** (en el celular, el ícono de reloj).
2. En la lista, busca el último cambio que funcionaba (normalmente es el segundo) y presiona su ícono `< >`
   (**View code at this point**).
3. Presiona el ícono de los dos cuadros (**Copy raw file**).
4. Vuelve al archivo actual, presiona el lápiz, selecciona todo el texto, bórralo y pega el que copiaste.
5. Guarda con **Commit changes**.

Consejo: haz un cambio a la vez, publícalo y revisa tu tienda.

## 4. Tu contacto

En [`configuracion.js`](configuracion.js), en la sección **CONTACTO**, puedes poner tu WhatsApp y tus cuentas de
Instagram, Facebook y TikTok. Lo que dejes vacío no se muestra.

Vale la pena poner el **WhatsApp**: aparece en la tienda y, si algún día un pedido no se puede enviar por correo, el
cliente puede mandártelo por WhatsApp con un toque.

## Cuando te llega un pedido

1. Revisa el correo «Nuevo pedido…» (cada pedido trae su número, por ejemplo `KB-261226-X7Q4`).
2. Contacta al cliente por teléfono o WhatsApp para confirmar los productos, la dirección y el día de entrega. Si pidió
   una faja, confirma también la talla.
3. Busca cada producto en Drop con el código que va entre corchetes, por ejemplo `[ID-910UC]`, y revisa que haya.
4. Entrega el pedido y cobra en efectivo el **total a cobrar** que indica el correo.

Dos casos especiales, cuando al cliente se le corta la conexión justo al confirmar:

- **Dos correos con el mismo número** son un solo pedido: se envió otra vez para asegurarse de que llegara.
- **Un correo que dice «Reemplaza al pedido»** y otro número: el cliente volvió a hacer su pedido, quizá con cambios.
  Entrega solo ese, aunque el otro te llegue después: la tienda ya se lo dijo al confirmar. Si algo no te cuadra,
  pregúntale cuando lo contactes.

La tienda no lleva inventario ni cobra en línea: es tu vitrina y tu libreta de pedidos. Si un producto se te acaba,
márcalo como agotado en `productos.js`.

## Preguntas frecuentes

**No me llegan los pedidos.**
Haz un pedido de prueba y mira qué dice la tienda al final.

Si dice «Recibimos tu pedido», el correo salió:

1. Búscalo en la carpeta de spam o correo no deseado.
2. Revisa que la clave sea la del correo que estás mirando.

Si dice «No pudimos enviar tu pedido» o «No sabemos si tu pedido llegó»:

1. Lee el aviso completo: si el servicio de correo rechazó el pedido y dio una razón, ahí aparece.
2. Mira si la tienda muestra arriba una franja roja: algo quedó mal escrito, y ahí mismo dice qué corregir.
3. Prueba con otra conexión, por ejemplo los datos del celular, y sin VPN. Web3Forms rechaza las conexiones que le
   parecen automáticas.
4. Si falla siempre, desde cualquier teléfono, puede ser la dirección de la tienda: Web3Forms no acepta algunas
   direcciones gratuitas. Mándales la tuya desde su
   [página de ayuda](https://docs.web3forms.com/getting-started/troubleshooting) (está en inglés) para que la revisen.
   Quizá te pidan un plan de pago o un dominio propio: mira «¿Puedo usar mi propia dirección?», más abajo.

Si dice «Pedido de prueba: no se envió» y arriba hay una franja amarilla, falta la clave: ponla como se explica en
[«Si quieres recibirlos en otro correo»](#si-quieres-recibirlos-en-otro-correo).

El plan gratuito alcanza para 250 pedidos al mes: si llegas ahí, no recibe más hasta el mes siguiente, a menos que
amplíes tu plan. Web3Forms te avisa por correo antes de que pase.

Si la conexión se corta al enviar un pedido, la tienda lo intenta una segunda vez por su cuenta. Si tampoco sale, o si el
servicio lo rechaza, el cliente ve un aviso y puede reintentarlo, copiarlo o, si pusiste tu WhatsApp, mandártelo por ahí.

**Hice un cambio y no se ve.**
En la dirección de Higgsfield los cambios no llegan solos: pídele a Claude que vuelva a subir la tienda. Después recarga
la página, o ábrela en una ventana privada.

Si la publicaste en Cloudflare, espera unos minutos. Si sigue igual, entra a tu proyecto y mira en **Deployments** si la
última publicación terminó bien.

**¿Cuánto cuesta?**
Nada. El alojamiento, en Higgsfield o en Cloudflare, y Web3Forms (hasta 250 pedidos al mes) eran gratuitos cuando se creó
esta tienda. Solo pagarías si compras un dominio o si recibes más pedidos que esos.

**¿Puedo usar mi propia dirección, por ejemplo `www.mitienda.com`?**
Sí, con la tienda [publicada en Cloudflare](#si-prefieres-publicarla-en-cloudflare). Lo más sencillo es comprar el dominio
ahí mismo. Después, en tu proyecto, entra a **Settings → Domains & Routes → Add → Custom domain** y escribe la dirección.
Si ya lo compraste en otra página, primero agrégalo a tu cuenta de Cloudflare y sigue los pasos que te indica: puede
tardar unas horas. Al final, haz un pedido de prueba desde la dirección nueva.

**¿Puedo publicarla en otro lugar?**
Sí. Es una carpeta de archivos normales: funciona en cualquier servicio de páginas web (Netlify, Hostinger…). Sube
todos los archivos tal como están y haz un pedido de prueba. GitHub también publica páginas y sirve para ver cómo queda
la tienda, pero [sus normas](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits) no
permiten usarlo para vender.

**¿Dónde quedan los datos de mis clientes?**
En tu correo. La tienda no tiene base de datos. El carrito y lo que el cliente escribe en el formulario se guardan
solo en su propio teléfono o computadora. Web3Forms recibe cada pedido para reenviártelo y guarda una copia por un
tiempo.

**¿Puedo cambiar el nombre, los colores o el ícono?**
Sí:

- **Nombre y lema:** en `configuracion.js`. La marca de la tienda es el nombre escrito, no una imagen.
- **Vista previa del enlace** en WhatsApp y Facebook: en `index.html`, los textos de `og:site_name`, `og:title`,
  `og:description` y `og:image:alt`; y la imagen `imagenes/marca/compartir.jpg` (reemplázala por otra de 1200 × 630
  píxeles con el mismo nombre). Esa imagen se toma de este repositorio: si le cambias el nombre al repositorio o lo haces
  privado, la vista previa queda sin imagen.
- **Ícono de la pestaña:** `favicon.svg`, `favicon-32.png` y `apple-touch-icon.png`, en `imagenes/marca/`.
- **Colores:** al inicio de `recursos/estilos.css`, y `theme-color` en `index.html`.
- **Página de «no encontrado»:** en `404.html`, cambia «Kbal» las dos veces que aparece. Sus colores también están ahí.

`logo.svg` y `logo-blanco.svg`, en `imagenes/marca/`, son el nombre Kbal dibujado, para redes sociales o impresos. La
tienda no los usa.

**¿Puedo probar la tienda sin publicarla?**
Sí: en la página principal de este repositorio, presiona **Code → Download ZIP**, descomprime el archivo y abre
`index.html` con doble clic. El envío de pedidos solo funciona con la tienda publicada.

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
imagenes/                  productos, categorías, portada y marca
redes/                     videos e imágenes para las redes (no forman parte del sitio)
wrangler.jsonc             publicación en Cloudflare Workers: solo archivos, sin código de servidor
.assetsignore              lo que Cloudflare Workers no publica
pruebas/                   pruebas automáticas (no forman parte del sitio)
```

- El sitio no hace ninguna petición a terceros al cargar. La única salida es el envío del pedido al confirmar
  (Web3Forms, FormSubmit o una URL propia, según `configuracion.js`).
- A Web3Forms va como JSON, porque en los formularios suele estropear las tildes de los nombres de los campos. Si el
  navegador se queda sin respuesta (se cortó la conexión o algo bloqueó la consulta previa de CORS), va una vez más, con
  el mismo número, como formulario y con los nombres sin tildes. A FormSubmit va siempre como formulario: su servidor
  suele rechazar esa consulta.
- Web3Forms solo recibe pedidos de un navegador común: a curl, a un servidor o a un navegador automatizado les responde
  403. Por eso las pruebas usan un servicio simulado, y que los correos llegan se comprueba a mano, desde la tienda
  publicada.
- Un servidor propio recibe `{ asunto, texto, pedido }` por POST (JSON enviado como `text/plain`) y debe contestar
  `{"ok": true}` con `Access-Control-Allow-Origin`. Con cualquier otra respuesta, el cliente ve que no se envió.
- Estado en el navegador: en `localStorage`, el carrito (`kbal.carrito.v1`) y, durante un día, los números de los pedidos
  que no se sabe si llegaron (`kbal.pedidoEnDuda.v1`); en `sessionStorage`, el borrador del formulario, el último pedido,
  el que falta confirmar y la posición en cada página.
- Política de seguridad de contenido (CSP) en `index.html`: sin scripts ni estilos en línea.
- En Higgsfield la tienda es el sitio `kbal-tienda`: `configuracion.js`, `productos.js`, `recursos/` e `imagenes/` van
  tal cual en `app/public/`; `index.html` y `404.html`, en `app/src/tienda/`, y los responde `app/src/server.ts`. Para
  actualizarla se copian esos archivos y se vuelve a desplegar. Ese alojamiento agrega a cada página su distintivo y unos
  scripts en línea; la CSP bloquea los scripts, y los avisos que eso deja en la consola son normales.

- Redes: `redes/piezas.js` es el plan de publicaciones (qué se publica, con qué productos y con qué texto). De ahí salen
  los videos y las imágenes, con los precios de `productos.js`:

  ```
  node redes/estudio/hacer.js            # todas las piezas → redes/salida/ (no se guarda en el repositorio)
  node redes/estudio/hacer.js 04 12      # solo las que empiezan con 04 y con 12
  node redes/estudio/hacer.js --textos   # solo publicaciones.json, con los textos y precios al día
  ```

  Hace falta `ffmpeg`. Si cambia el precio de un producto que sale en una pieza, hay que volver a hacerla. Lo ya hecho se
  copia en `app/public/redes/` del sitio de Higgsfield, para que las redes lo tomen de `/redes/` en la tienda
  (`bash redes/estudio/al-sitio.sh carpeta-del-sitio` hace las dos cosas).

  `node redes/estudio/calendario.js instagram facebook tiktok` dice qué sigue y qué día. Las de Kbal
  salen por Buffer: con `--buffer` da los datos que pide para programarlas y la lista de archivos que hay que subirle
  antes (el plan gratis son tres redes y diez publicaciones en cola por red, sin tope al mes). Con `--json` da los que
  pide Metricool (el plan gratis publica 20 al mes, contando una por cada red). Lo programado se
  anota con `calendario.js anotar` en `redes/calendario.json`, para no repetir nada en la misma red. **Ese archivo se guarda
  en el repositorio cada vez que se programa algo**: la próxima sesión parte de lo que está guardado. Se publican en el
  orden de `redes/piezas.js`.

  En `redes/hechas.json` queda con qué precios, fotos y letras se hizo lo que ya está en el sitio (se anota con
  `node redes/estudio/hacer.js --hechas 04 12` después de desplegarlo). Si algo cambia o un producto se agota, el calendario
  no programa esa publicación y avisa si ya estaba en cola, para borrarla de ahí y quitarla con `calendario.js quitar`.

Pruebas (Node 18 o superior):

```
npm install                     # instala Playwright, que solo se usa en las pruebas
npx playwright install chromium
npm test                        # unitarias (lógica) + de extremo a extremo (navegador)
npm run servir                  # http://127.0.0.1:8080/kbal-tienda/
```
