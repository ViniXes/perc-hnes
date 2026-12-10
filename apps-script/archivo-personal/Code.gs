/**
 * =============================================================================
 *  ARCHIVO DIGITAL DEL PERSONAL · ESDOMED · Hospital Nacional El Salvador
 *  Google Apps Script (web app + API para PULSO)
 * -----------------------------------------------------------------------------
 *  - Los archivos viven en Google Drive (una carpeta por persona), NO en PULSO.
 *  - Los datos (personal y fichas de documentos) viven en una hoja de cálculo.
 *  - La pantalla propia (Index.html) pide la CLAVE DE ACCESO.
 *  - La API (doPost) exige el TOKEN de API. Solo el servidor de PULSO lo conoce:
 *    nunca va en el navegador ni en el repositorio.
 *
 *  Instalación: ver INSTALACION.md. Primer paso: ejecutar `configurar()` una vez.
 * =============================================================================
 */

var CATEGORIAS = [
  'Títulos y diplomas',
  'Certificados y capacitaciones',
  'Documentos de identidad',
  'Nombramiento y contrato',
  'Evaluación del desempeño',
  'Constancias y permisos',
  'Otros'
];

var MAX_BYTES = 15 * 1024 * 1024; // 15 MB por archivo
var TIPOS_PERMITIDOS = [
  'application/pdf', 'image/jpeg', 'image/png', 'image/webp',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
];
var HOJA_PERSONAL = 'Personal';
var HOJA_DOCS = 'Documentos';
var HOJA_BITACORA = 'Bitacora';
var COLS_PERSONAL = ['id', 'nombre', 'dui', 'cargo', 'area', 'carpetaId', 'activo', 'creado', 'actualizado'];
var COLS_DOCS = ['id', 'personaId', 'categoria', 'titulo', 'fecha', 'vence', 'archivoId', 'nombre', 'mime', 'tamano', 'notas', 'subidoPor', 'subido'];
var ZONA = 'America/El_Salvador';

// -----------------------------------------------------------------------------
// CONFIGURACIÓN (ejecutar una sola vez desde el editor)
// -----------------------------------------------------------------------------

/**
 * Crea la carpeta raíz en Drive, la hoja de datos, el token de API y la clave
 * de acceso. Si ya existen, NO los cambia. Revise el resultado en «Registro de ejecución».
 */
function configurar() {
  var p = PropertiesService.getScriptProperties();
  if (!p.getProperty('CARPETA_RAIZ')) {
    var raiz = DriveApp.createFolder('PULSO · Archivo digital del personal ESDOMED');
    raiz.createFolder('Personal');
    raiz.createFolder('_temporales');
    p.setProperty('CARPETA_RAIZ', raiz.getId());
  }
  if (!p.getProperty('HOJA_ID')) {
    var ss = SpreadsheetApp.create('PULSO · Archivo digital del personal (datos)');
    var h1 = ss.getSheets()[0];
    h1.setName(HOJA_PERSONAL);
    h1.appendRow(COLS_PERSONAL);
    ss.insertSheet(HOJA_DOCS).appendRow(COLS_DOCS);
    ss.insertSheet(HOJA_BITACORA).appendRow(['fecha', 'usuario', 'accion', 'detalle']);
    [HOJA_PERSONAL, HOJA_DOCS, HOJA_BITACORA].forEach(function (n) { ss.getSheetByName(n).setFrozenRows(1); });
    DriveApp.getFileById(ss.getId()).moveTo(DriveApp.getFolderById(p.getProperty('CARPETA_RAIZ')));
    p.setProperty('HOJA_ID', ss.getId());
  }
  if (!p.getProperty('API_TOKEN')) p.setProperty('API_TOKEN', claveAleatoria_(48));
  if (!p.getProperty('CLAVE_ACCESO')) p.setProperty('CLAVE_ACCESO', claveAleatoria_(12));
  Logger.log('Listo. Carpeta raíz: https://drive.google.com/drive/folders/' + p.getProperty('CARPETA_RAIZ'));
  Logger.log('CLAVE DE ACCESO (pantalla del archivo): ' + p.getProperty('CLAVE_ACCESO'));
  Logger.log('TOKEN DE API (solo para Vercel, variable ARCHIVO_PERSONAL_TOKEN): ' + p.getProperty('API_TOKEN'));
}

/** Genera un token de API nuevo (el anterior deja de servir). Actualícelo en Vercel. */
function cambiarTokenApi() {
  var t = claveAleatoria_(48);
  PropertiesService.getScriptProperties().setProperty('API_TOKEN', t);
  Logger.log('TOKEN DE API NUEVO: ' + t);
}

/** Genera una clave de acceso nueva para la pantalla del archivo. */
function cambiarClaveAcceso() {
  var t = claveAleatoria_(12);
  PropertiesService.getScriptProperties().setProperty('CLAVE_ACCESO', t);
  Logger.log('CLAVE DE ACCESO NUEVA: ' + t);
}

// -----------------------------------------------------------------------------
// WEB APP: pantalla propia (GET) y API para PULSO (POST)
// -----------------------------------------------------------------------------

function doGet() {
  return HtmlService.createTemplateFromFile('Index')
    .evaluate()
    .setTitle('Archivo digital del personal · ESDOMED')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.DEFAULT);
}

/**
 * API para PULSO. Cuerpo JSON: { token, accion, usuario, ...datos }.
 * El token va en el CUERPO (no en la URL) para que no quede en registros.
 */
function doPost(e) {
  var body = {};
  try { body = JSON.parse((e && e.postData && e.postData.contents) || '{}'); } catch (err) { return json_({ ok: false, error: 'JSON inválido.' }); }
  var token = PropertiesService.getScriptProperties().getProperty('API_TOKEN') || '';
  if (!token || !igualSeguro_(String(body.token || ''), token)) {
    Utilities.sleep(800); // frena intentos a ciegas
    return json_({ ok: false, error: 'No autorizado.' });
  }
  var usuario = String(body.usuario || 'PULSO').slice(0, 120);
  try {
    return json_(ejecutar_(String(body.accion || ''), body, 'PULSO · ' + usuario));
  } catch (err) {
    return json_({ ok: false, error: traducirError_(err) });
  }
}

function traducirError_(err) {
  var m = String(err && err.message || err);
  if (/Service invoked too many times|demasiadas veces|Límite|quota/i.test(m)) return 'Google alcanzó un límite diario del Apps Script (' + m + '). Intente de nuevo más tarde o mañana.';
  if (/storage|almacenamiento|insufficient/i.test(m)) return 'La cuenta de Google del archivo no tiene espacio (' + m + ').';
  return m;
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

/** Acciones comunes a la pantalla propia y a la API. */
function ejecutar_(accion, d, por) {
  switch (accion) {
    case 'resumen': return { ok: true, datos: resumen_() };
    case 'personal': return { ok: true, datos: listarPersonal_() };
    case 'documentos': return { ok: true, datos: listarDocumentos_(d.personaId || '') };
    case 'crearPersona': return { ok: true, datos: crearPersona_(d.persona || {}, por) };
    case 'editarPersona': return { ok: true, datos: editarPersona_(d.persona || {}, por) };
    case 'subir': return { ok: true, datos: guardarArchivo_(d.ficha || {}, String(d.datos || ''), por) };
    case 'subirParte': return { ok: true, datos: subirParte_(d.subidaId, d.n, d.datos) };
    case 'subirFin': return { ok: true, datos: subirFin_(d.subidaId, d.partes, d.ficha || {}, por, d.ids) };
    case 'borrarDocumento': return { ok: true, datos: borrarDocumento_(d.documentoId, por) };
    case 'archivoParte': return { ok: true, datos: archivoParte_(d.documentoId, d.inicio, d.largo) };
    default: return { ok: false, error: 'Acción desconocida.' };
  }
}

// -----------------------------------------------------------------------------
// PANTALLA PROPIA: sesión con clave de acceso (google.script.run)
// -----------------------------------------------------------------------------

function uiEntrar(clave) {
  var cache = CacheService.getScriptCache();
  var fallos = Number(cache.get('fallos') || 0);
  if (fallos >= 5) throw new Error('Demasiados intentos. Espere 15 minutos.');
  var real = PropertiesService.getScriptProperties().getProperty('CLAVE_ACCESO') || '';
  if (!real || !igualSeguro_(String(clave || ''), real)) {
    cache.put('fallos', String(fallos + 1), 900);
    Utilities.sleep(800);
    throw new Error('Clave incorrecta.');
  }
  cache.remove('fallos');
  var ses = claveAleatoria_(32);
  cache.put('ses_' + ses, '1', 21600); // 6 horas
  return { sesion: ses, categorias: CATEGORIAS, maxBytes: MAX_BYTES };
}

function uiSalir(ses) { CacheService.getScriptCache().remove('ses_' + ses); return true; }

/** Llamada única desde Index.html: valida la sesión y ejecuta la acción. */
function uiAccion(ses, accion, datos) {
  if (!ses || !CacheService.getScriptCache().get('ses_' + ses)) throw new Error('SESION');
  CacheService.getScriptCache().put('ses_' + ses, '1', 21600);
  var r = ejecutar_(accion, datos || {}, 'Archivo digital');
  if (!r.ok) throw new Error(r.error);
  return r.datos;
}

// -----------------------------------------------------------------------------
// DATOS
// -----------------------------------------------------------------------------

function hoja_(nombre) {
  return SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('HOJA_ID')).getSheetByName(nombre);
}

function filas_(nombre, cols) {
  var h = hoja_(nombre);
  var n = h.getLastRow();
  if (n < 2) return [];
  return h.getRange(2, 1, n - 1, cols.length).getValues().map(function (v, i) {
    var o = { _fila: i + 2 };
    cols.forEach(function (c, j) {
      var x = v[j];
      o[c] = x instanceof Date ? Utilities.formatDate(x, ZONA, c === 'fecha' || c === 'vence' ? 'yyyy-MM-dd' : "yyyy-MM-dd'T'HH:mm") : x;
    });
    return o;
  });
}

function limpiar_(o) { var c = {}; for (var k in o) if (k !== '_fila') c[k] = o[k]; return c; }

function texto_(v, max) { return String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max || 200); }

function fechaValida_(v) { var s = texto_(v, 10); return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : ''; }

function ahora_() { return Utilities.formatDate(new Date(), ZONA, "yyyy-MM-dd'T'HH:mm"); }

function bitacora_(por, accion, detalle) {
  try { hoja_(HOJA_BITACORA).appendRow([ahora_(), por, accion, texto_(detalle, 300)]); } catch (e) {}
}

function listarPersonal_() {
  var docs = filas_(HOJA_DOCS, COLS_DOCS);
  var cuenta = {};
  docs.forEach(function (d) { cuenta[d.personaId] = (cuenta[d.personaId] || 0) + 1; });
  return filas_(HOJA_PERSONAL, COLS_PERSONAL)
    .map(function (p) { var o = limpiar_(p); delete o.carpetaId; o.documentos = cuenta[p.id] || 0; o.activo = p.activo !== false && p.activo !== 'FALSE'; return o; })
    .sort(function (a, b) { return String(a.nombre).localeCompare(String(b.nombre), 'es'); });
}

function listarDocumentos_(personaId) {
  return filas_(HOJA_DOCS, COLS_DOCS)
    .filter(function (d) { return !personaId || d.personaId === personaId; })
    .map(function (d) { var o = limpiar_(d); delete o.archivoId; return o; })
    .sort(function (a, b) { return String(b.fecha || b.subido).localeCompare(String(a.fecha || a.subido)); });
}

function resumen_() {
  var personal = filas_(HOJA_PERSONAL, COLS_PERSONAL);
  var docs = filas_(HOJA_DOCS, COLS_DOCS);
  var hoy = Utilities.formatDate(new Date(), ZONA, 'yyyy-MM-dd');
  var en60 = Utilities.formatDate(new Date(Date.now() + 60 * 86400000), ZONA, 'yyyy-MM-dd');
  var porCategoria = {}, porArea = {}, porMes = {}, bytes = 0, vencidos = 0, porVencer = [];
  CATEGORIAS.forEach(function (c) { porCategoria[c] = 0; });
  var areaDe = {}, nombreDe = {};
  personal.forEach(function (p) { areaDe[p.id] = p.area || 'Sin área'; nombreDe[p.id] = p.nombre; });
  docs.forEach(function (d) {
    porCategoria[d.categoria] = (porCategoria[d.categoria] || 0) + 1;
    var a = areaDe[d.personaId] || 'Sin área';
    porArea[a] = (porArea[a] || 0) + 1;
    var m = String(d.subido || '').slice(0, 7);
    if (m) porMes[m] = (porMes[m] || 0) + 1;
    bytes += Number(d.tamano) || 0;
    if (d.vence) {
      if (d.vence < hoy) vencidos++;
      else if (d.vence <= en60) porVencer.push({ id: d.id, titulo: d.titulo, persona: nombreDe[d.personaId] || '', vence: d.vence });
    }
  });
  porVencer.sort(function (a, b) { return a.vence.localeCompare(b.vence); });
  var sinDocs = personal.filter(function (p) { return !docs.some(function (d) { return d.personaId === p.id; }); }).length;
  return {
    personas: personal.length, documentos: docs.length, bytes: bytes, vencidos: vencidos,
    sinDocumentos: sinDocs, porVencer: porVencer.slice(0, 10),
    porCategoria: porCategoria, porArea: porArea, porMes: porMes, categorias: CATEGORIAS,
    actualizado: ahora_(),
    cuenta: espacioCuenta_()
  };
}

function espacioCuenta_() {
  try { return { usado: DriveApp.getStorageUsed(), limite: DriveApp.getStorageLimit() }; } catch (e) { return null; }
}

function crearPersona_(p, por) {
  var nombre = texto_(p.nombre, 120);
  if (!nombre) throw new Error('Falta el nombre.');
  var dui = texto_(p.dui, 12);
  if (dui && !/^\d{8}-\d$/.test(dui)) throw new Error('DUI con formato 00000000-0.');
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    if (dui && filas_(HOJA_PERSONAL, COLS_PERSONAL).some(function (x) { return x.dui === dui; })) throw new Error('Ya existe una persona con ese DUI.');
    var raiz = DriveApp.getFolderById(PropertiesService.getScriptProperties().getProperty('CARPETA_RAIZ'));
    var base = raiz.getFoldersByName('Personal').hasNext() ? raiz.getFoldersByName('Personal').next() : raiz.createFolder('Personal');
    var carpeta = base.createFolder(nombre + (dui ? ' · ' + dui : ''));
    var id = Utilities.getUuid();
    var t = ahora_();
    hoja_(HOJA_PERSONAL).appendRow([id, nombre, dui, texto_(p.cargo, 120), texto_(p.area, 120), carpeta.getId(), true, t, t]);
    bitacora_(por, 'crearPersona', nombre);
    return { id: id };
  } finally { lock.releaseLock(); }
}

function editarPersona_(p, por) {
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var x = filas_(HOJA_PERSONAL, COLS_PERSONAL).filter(function (f) { return f.id === p.id; })[0];
    if (!x) throw new Error('No existe esa persona.');
    var nombre = texto_(p.nombre, 120) || x.nombre;
    var dui = p.dui == null ? x.dui : texto_(p.dui, 12);
    if (dui && !/^\d{8}-\d$/.test(dui)) throw new Error('DUI con formato 00000000-0.');
    var fila = [x.id, nombre, dui, p.cargo == null ? x.cargo : texto_(p.cargo, 120), p.area == null ? x.area : texto_(p.area, 120), x.carpetaId, p.activo == null ? x.activo : !!p.activo, x.creado, ahora_()];
    hoja_(HOJA_PERSONAL).getRange(x._fila, 1, 1, fila.length).setValues([fila]);
    try { DriveApp.getFolderById(x.carpetaId).setName(nombre + (dui ? ' · ' + dui : '')); } catch (e) {}
    bitacora_(por, 'editarPersona', nombre);
    return { id: x.id };
  } finally { lock.releaseLock(); }
}

// Subida en partes (base64). PULSO pasa por Vercel, que acepta ~4 MB por
// llamada; por eso el archivo llega en trozos que se guardan como temporales.
function subirParte_(subidaId, n, datos) {
  if (!/^[a-zA-Z0-9_-]{8,64}$/.test(String(subidaId || ''))) throw new Error('Subida inválida.');
  n = Number(n);
  if (!(n >= 0 && n < 40)) throw new Error('Parte inválida.');
  var s = String(datos || '');
  if (!/^[A-Za-z0-9+/=]*$/.test(s)) throw new Error('Datos inválidos.');
  var f = tmp_().createFile(subidaId + '__' + n, s, 'text/plain');
  return { n: n, id: f.getId() };
}

function subirFin_(subidaId, partes, f, por, ids) {
  if (!/^[a-zA-Z0-9_-]{8,64}$/.test(String(subidaId || ''))) throw new Error('Subida inválida.');
  partes = Number(partes);
  var carpetaTmp = tmp_();
  var trozos = [], temporales = [];
  for (var n = 0; n < partes; n++) {
    var file = null;
    // Preferir el id que devolvió subirParte: la búsqueda por nombre de Drive
    // puede tardar en "ver" un archivo recién creado.
    if (ids && ids[n]) { try { file = DriveApp.getFileById(String(ids[n])); } catch (e) { file = null; } }
    for (var intento = 0; !file && intento < 4; intento++) {
      var it = carpetaTmp.getFilesByName(subidaId + '__' + n);
      if (it.hasNext()) file = it.next(); else Utilities.sleep(1500);
    }
    if (!file || file.getName() !== subidaId + '__' + n) throw new Error('Falta la parte ' + (n + 1) + ' de ' + partes + ' del archivo. Intente de nuevo.');
    temporales.push(file);
    trozos.push(file.getBlob().getDataAsString());
  }
  try {
    return guardarArchivo_(f, trozos.join(''), por);
  } finally {
    temporales.forEach(function (t) { try { t.setTrashed(true); } catch (e) {} });
  }
}

/** Tipo MIME por extensión cuando el navegador no lo manda (pasa con .docx, .jpg de algunos equipos). */
function mimePorNombre_(nombre, mime) {
  if (mime && TIPOS_PERMITIDOS.indexOf(mime) >= 0) return mime;
  var ext = String(nombre || '').toLowerCase().split('.').pop();
  var mapa = { pdf: 'application/pdf', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp',
    doc: 'application/msword', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' };
  return mapa[ext] || String(mime || '');
}

/** Carpeta de la persona; si la borraron o movieron en Drive, la vuelve a crear. */
function carpetaPersona_(persona) {
  try {
    var c = DriveApp.getFolderById(persona.carpetaId);
    if (!c.isTrashed()) return c;
  } catch (e) {}
  var raiz = DriveApp.getFolderById(PropertiesService.getScriptProperties().getProperty('CARPETA_RAIZ'));
  var base = raiz.getFoldersByName('Personal').hasNext() ? raiz.getFoldersByName('Personal').next() : raiz.createFolder('Personal');
  var nueva = base.createFolder(persona.nombre + (persona.dui ? ' · ' + persona.dui : ''));
  hoja_(HOJA_PERSONAL).getRange(persona._fila, COLS_PERSONAL.indexOf('carpetaId') + 1).setValue(nueva.getId());
  return nueva;
}

function guardarArchivo_(f, base64, por) {
  var persona = filas_(HOJA_PERSONAL, COLS_PERSONAL).filter(function (x) { return x.id === f.personaId; })[0];
  if (!persona) throw new Error('No existe esa persona.');
  var categoria = CATEGORIAS.indexOf(f.categoria) >= 0 ? f.categoria : 'Otros';
  var mime = mimePorNombre_(f.nombre, String(f.mime || ''));
  if (TIPOS_PERMITIDOS.indexOf(mime) < 0) throw new Error('Tipo de archivo no permitido (PDF, imagen o Word).');
  var bytes = Utilities.base64Decode(base64);
  if (!bytes.length) throw new Error('El archivo está vacío.');
  if (bytes.length > MAX_BYTES) throw new Error('El archivo pasa de 15 MB.');
  verificarEspacio_(bytes.length);
  var nombre = texto_(f.nombre, 150).replace(/[\\/:*?"<>|]/g, '_') || 'documento';
  var carpeta = carpetaPersona_(persona);
  var sub = carpeta.getFoldersByName(categoria).hasNext() ? carpeta.getFoldersByName(categoria).next() : carpeta.createFolder(categoria);
  var archivo = sub.createFile(Utilities.newBlob(bytes, mime, nombre));
  var id = Utilities.getUuid();
  var titulo = texto_(f.titulo, 150) || nombre.replace(/\.[^.]+$/, '');
  hoja_(HOJA_DOCS).appendRow([id, persona.id, categoria, titulo, fechaValida_(f.fecha), fechaValida_(f.vence), archivo.getId(), nombre, mime, bytes.length, texto_(f.notas, 400), por, ahora_()]);
  bitacora_(por, 'subirDocumento', persona.nombre + ' · ' + titulo);
  return { id: id };
}

function borrarDocumento_(documentoId, por) {
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var d = filas_(HOJA_DOCS, COLS_DOCS).filter(function (x) { return x.id === documentoId; })[0];
    if (!d) throw new Error('No existe ese documento.');
    try { DriveApp.getFileById(d.archivoId).setTrashed(true); } catch (e) {} // queda 30 días en la papelera de Drive
    hoja_(HOJA_DOCS).deleteRow(d._fila);
    bitacora_(por, 'borrarDocumento', d.titulo);
    return { id: d.id };
  } finally { lock.releaseLock(); }
}

/** Devuelve un tramo del archivo en base64 (para no pasar el límite de Vercel). */
function archivoParte_(documentoId, inicio, largo) {
  var d = filas_(HOJA_DOCS, COLS_DOCS).filter(function (x) { return x.id === documentoId; })[0];
  if (!d) throw new Error('No existe ese documento.');
  var b64 = Utilities.base64Encode(DriveApp.getFileById(d.archivoId).getBlob().getBytes());
  inicio = Math.max(0, Number(inicio) || 0);
  largo = Math.min(Number(largo) || 3000000, 3000000);
  return { nombre: d.nombre, mime: d.mime, total: b64.length, inicio: inicio, datos: b64.substr(inicio, largo) };
}

/** Si la cuenta de Google no tiene espacio, lo dice claro (Drive + Gmail + Fotos comparten los 15 GB). */
function verificarEspacio_(necesita) {
  try {
    var limite = DriveApp.getStorageLimit(), usado = DriveApp.getStorageUsed();
    if (limite > 0 && usado + necesita > limite) {
      throw new Error('La cuenta de Google del archivo está llena (' + (usado / 1073741824).toFixed(2) + ' de ' + (limite / 1073741824).toFixed(0) + ' GB). Vacíe la papelera de Drive o libere espacio.');
    }
  } catch (e) { if (String(e.message).indexOf('está llena') >= 0) throw e; }
}

function tmp_() {
  var raiz = DriveApp.getFolderById(PropertiesService.getScriptProperties().getProperty('CARPETA_RAIZ'));
  var it = raiz.getFoldersByName('_temporales');
  return it.hasNext() ? it.next() : raiz.createFolder('_temporales');
}

/** Limpieza opcional (activador diario): borra temporales de subidas que no terminaron. */
function limpiarTemporales() {
  var it = tmp_().getFiles(), limite = Date.now() - 86400000;
  while (it.hasNext()) { var f = it.next(); if (f.getDateCreated().getTime() < limite) f.setTrashed(true); }
}

// -----------------------------------------------------------------------------
// UTILIDADES DE SEGURIDAD
// -----------------------------------------------------------------------------

function claveAleatoria_(n) {
  var abc = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
  var s = '';
  while (s.length < n) {
    var bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, Utilities.getUuid() + Math.random() + Date.now());
    for (var i = 0; i < bytes.length && s.length < n; i++) s += abc.charAt((bytes[i] + 256) % abc.length);
  }
  return s;
}

/** Comparación en tiempo constante (no revela cuántos caracteres coinciden). */
function igualSeguro_(a, b) {
  if (a.length !== b.length) return false;
  var r = 0;
  for (var i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}
