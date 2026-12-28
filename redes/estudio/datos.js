'use strict';
/* Lee los productos y las opciones de la tienda tal como están publicados. */
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const RAIZ = path.join(__dirname, '..', '..');
function lee(archivo) { const c = { window: {} }; vm.runInNewContext(fs.readFileSync(path.join(RAIZ, archivo), 'utf8'), c); return c.window; }
const productos = () => Object.fromEntries(lee('productos.js').KBAL_PRODUCTOS.map(p => [p.id, p]));
const dinero = n => '$' + Number(n).toFixed(2);
module.exports = { RAIZ, productos, dinero, lee };
