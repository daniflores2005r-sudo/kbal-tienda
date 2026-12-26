'use strict';
/*
 * Servidor local para ver y probar la tienda en esta computadora. No se usa en el sitio publicado.
 *
 *   node pruebas/servidor.js          → http://127.0.0.1:8080/kbal-tienda/
 *   node pruebas/servidor.js 3000     → lo mismo en otro puerto
 *
 * Sirve la carpeta del repositorio dentro de /kbal-tienda/, igual que GitHub Pages, para
 * comprobar que todas las rutas del sitio son relativas. Solo acepta conexiones de esta
 * computadora y no tiene dependencias.
 */
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const TIPOS = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff'
};

function responderTexto(respuesta, estado, texto, cabeceras) {
  const cuerpo = Buffer.from(texto, 'utf8');
  respuesta.writeHead(estado, Object.assign({
    'Content-Type': 'text/plain; charset=utf-8',
    'Content-Length': cuerpo.length,
    'Cache-Control': 'no-store'
  }, cabeceras || {}));
  respuesta.end(cuerpo);
}

function enviarArchivo(peticion, respuesta, archivo, estado) {
  fs.stat(archivo, function (error, info) {
    if (error || !info.isFile()) {
      responderTexto(respuesta, 404, 'No encontrado');
      return;
    }
    const tipo = TIPOS[path.extname(archivo).toLowerCase()] || 'application/octet-stream';
    respuesta.writeHead(estado, {
      'Content-Type': tipo,
      'Content-Length': info.size,
      'Cache-Control': 'no-store'
    });
    if (peticion.method === 'HEAD') {
      respuesta.end();
      return;
    }
    const flujo = fs.createReadStream(archivo);
    flujo.on('error', function () { respuesta.destroy(); });
    flujo.pipe(respuesta);
  });
}

/**
 * Arranca el servidor.
 * @param {{ raiz?: string, prefijo?: string, puerto?: number, anfitrion?: string }} [opciones]
 *   raiz: carpeta del sitio (por defecto, la del repositorio)
 *   prefijo: subcarpeta bajo la que se sirve (por defecto '/kbal-tienda/')
 *   puerto: 0 = uno libre cualquiera
 * @returns {Promise<{ url: string, puerto: number, cerrar: () => Promise<void> }>}
 */
function iniciarServidor(opciones) {
  const o = opciones || {};
  const raiz = path.resolve(o.raiz || path.join(__dirname, '..'));
  let prefijo = typeof o.prefijo === 'string' ? o.prefijo : '/kbal-tienda/';
  if (prefijo.charAt(0) !== '/') prefijo = '/' + prefijo;
  if (prefijo.charAt(prefijo.length - 1) !== '/') prefijo += '/';
  const anfitrion = o.anfitrion || '127.0.0.1';
  const puerto = typeof o.puerto === 'number' ? o.puerto : 0;

  const servidor = http.createServer(function (peticion, respuesta) {
    if (peticion.method !== 'GET' && peticion.method !== 'HEAD') {
      responderTexto(respuesta, 405, 'Método no permitido', { Allow: 'GET, HEAD' });
      return;
    }
    let ruta;
    try {
      ruta = decodeURIComponent(new URL(peticion.url, 'http://local').pathname);
    } catch (error) {
      responderTexto(respuesta, 400, 'Dirección no válida');
      return;
    }
    if (ruta === '/' && prefijo !== '/') {
      respuesta.writeHead(302, { Location: prefijo, 'Cache-Control': 'no-store' });
      respuesta.end();
      return;
    }
    if (ruta + '/' === prefijo) {
      respuesta.writeHead(301, { Location: prefijo, 'Cache-Control': 'no-store' });
      respuesta.end();
      return;
    }
    if (ruta.indexOf(prefijo) !== 0) {
      responderTexto(respuesta, 404, 'No encontrado');
      return;
    }
    let relativa = ruta.slice(prefijo.length);
    if (relativa === '' || relativa.charAt(relativa.length - 1) === '/') relativa += 'index.html';
    const partes = relativa.split('/');
    // Como en GitHub Pages: nada que empiece por punto (.git, .gitignore…) ni rutas que suban de carpeta.
    const prohibida = relativa.indexOf('\0') !== -1 || relativa.indexOf('\\') !== -1 || partes.some(function (parte) {
      return parte === '' || parte.charAt(0) === '.';
    });
    const archivo = path.join(raiz, relativa);
    if (prohibida || (archivo !== raiz && archivo.indexOf(raiz + path.sep) !== 0)) {
      enviarArchivo(peticion, respuesta, path.join(raiz, '404.html'), 404);
      return;
    }
    fs.stat(archivo, function (error, info) {
      if (!error && info.isDirectory()) {
        respuesta.writeHead(301, { Location: prefijo + relativa + '/', 'Cache-Control': 'no-store' });
        respuesta.end();
        return;
      }
      if (error || !info.isFile()) {
        enviarArchivo(peticion, respuesta, path.join(raiz, '404.html'), 404);
        return;
      }
      enviarArchivo(peticion, respuesta, archivo, 200);
    });
  });

  return new Promise(function (resolver, rechazar) {
    servidor.once('error', rechazar);
    servidor.listen(puerto, anfitrion, function () {
      servidor.removeListener('error', rechazar);
      const real = servidor.address().port;
      resolver({
        url: 'http://' + anfitrion + ':' + real + prefijo,
        puerto: real,
        cerrar: function () {
          return new Promise(function (listo) {
            servidor.close(function () { listo(); });
            if (typeof servidor.closeAllConnections === 'function') servidor.closeAllConnections();
          });
        }
      });
    });
  });
}

module.exports = { iniciarServidor: iniciarServidor };

if (require.main === module) {
  const pedido = Number(process.argv[2] || process.env.PUERTO || 8080);
  const puerto = Number.isInteger(pedido) && pedido > 0 && pedido < 65536 ? pedido : 8080;
  iniciarServidor({ puerto: puerto }).then(function (servidor) {
    console.log('Tienda Kbal disponible en ' + servidor.url);
    console.log('Para detener el servidor: Ctrl + C');
  }).catch(function (error) {
    console.error('No se pudo iniciar el servidor: ' + error.message);
    process.exit(1);
  });
}
