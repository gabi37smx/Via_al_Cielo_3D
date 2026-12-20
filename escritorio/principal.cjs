/*
 * Vía al Cielo 3D para Windows (decisión 120): Electron abre una ventana con
 * el juego compilado (`dist/`), que va DENTRO del programa. No hace falta
 * titan ni la red del instituto: se juega en cualquier ordenador. La carrera
 * sigue yendo por internet (Supabase y los enlaces directos, como en la web).
 *
 *   npm run escritorio   compila y abre el juego en su ventana (para probar)
 *   npm run exe          compila y deja el .exe en instalables/
 *
 * El juego se sirve con su propio esquema, app://via-al-cielo/, y no con
 * file://: con file:// el navegador no deja leer los modelos ni la música con
 * fetch, y cada carpeta contaría como un sitio distinto (lo guardado, como la
 * cartera o el progreso, se perdería al mover el .exe).
 */
const { app, BrowserWindow, net, protocol, shell } = require('electron');
const fs = require('node:fs');
const { Readable } = require('node:stream');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const ESQUEMA = 'app';
const SITIO = 'via-al-cielo';
const RAIZ = path.join(__dirname, '..', 'dist');

protocol.registerSchemesAsPrivileged([
  // standard + secure: se comporta como https (guardar en el navegador, WebRTC, pantalla completa…)
  { scheme: ESQUEMA, privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } },
]);

/**
 * El vídeo del tráiler se pide a trozos («bytes=1000-»): sin esto, al mover la barra volvía al principio
 * (decisión 139). null: no es el vídeo o no piden un trozo que se entienda; se manda entero.
 */
function trozoDe(archivo, rango) {
  const m = path.extname(archivo) === '.mp4' && /^bytes=(\d+)-(\d*)$/.exec(rango ?? '');
  if (!m) return null;
  const total = fs.statSync(archivo).size;
  const desde = Number(m[1]);
  const hasta = Math.min(m[2] ? Number(m[2]) : total - 1, total - 1);
  if (desde > hasta) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${total}` } });
  return new Response(Readable.toWeb(fs.createReadStream(archivo, { start: desde, end: hasta })), {
    status: 206,
    headers: { 'Content-Type': 'video/mp4', 'Accept-Ranges': 'bytes', 'Content-Length': String(hasta - desde + 1), 'Content-Range': `bytes ${desde}-${hasta}/${total}` },
  });
}

/** El archivo de dist/ que corresponde a una dirección app://via-al-cielo/…, o null si se sale de dist/. */
function archivoDe(direccion) {
  const { host, pathname } = new URL(direccion);
  if (host !== SITIO) return null;
  const relativo = decodeURIComponent(pathname).replace(/^\/+/, '') || 'index.html';
  const archivo = path.join(RAIZ, relativo);
  return archivo.startsWith(RAIZ + path.sep) ? archivo : null;
}

function crearVentana() {
  const ventana = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 640,
    minHeight: 400,
    show: false,
    backgroundColor: '#0d1117',
    title: 'Vía al Cielo 3D',
    icon: path.join(__dirname, 'icono.png'),
    autoHideMenuBar: true,
    webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false },
  });
  ventana.removeMenu();
  ventana.once('ready-to-show', () => {
    ventana.maximize();
    ventana.show();
  });
  // Los enlaces de fuera (créditos, GitHub…) se abren en el navegador, no dentro del juego.
  ventana.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://')) void shell.openExternal(url);
    return { action: 'deny' };
  });
  ventana.webContents.on('will-navigate', (e, url) => {
    if (new URL(url).protocol === `${ESQUEMA}:`) return;
    e.preventDefault();
    if (url.startsWith('https://')) void shell.openExternal(url);
  });
  // F11: pantalla completa de la ventana (la F del juego también vale).
  ventana.webContents.on('before-input-event', (e, tecla) => {
    if (tecla.type === 'keyDown' && tecla.key === 'F11') {
      ventana.setFullScreen(!ventana.isFullScreen());
      e.preventDefault();
    }
  });
  void ventana.loadURL(`${ESQUEMA}://${SITIO}/index.html`);
  return ventana;
}

app.whenReady().then(() => {
  protocol.handle(ESQUEMA, (peticion) => {
    const archivo = archivoDe(peticion.url);
    if (!archivo || !fs.existsSync(archivo)) return new Response('No existe', { status: 404 });
    return trozoDe(archivo, peticion.headers.get('range')) ?? net.fetch(pathToFileURL(archivo).toString());
  });
  crearVentana();
});

app.on('window-all-closed', () => app.quit());
