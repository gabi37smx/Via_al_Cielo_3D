/*
 * El «service worker» de la app instalable (decisión 120), LÓGICA PURA: qué
 * archivos se guardan en el ordenador al instalar y el código del trabajador,
 * que `vite.config.ts` escribe como `dist/sw.js` al compilar.
 *
 * - Al instalarse guarda lo que hace falta para arrancar (la página, el código,
 *   los modelos y los iconos): así el juego abre aunque titan no conteste o el
 *   ordenador no tenga red (jugando solo; la carrera necesita internet igual).
 * - La música (~20 MB) no se guarda de golpe: cada canción, la primera vez que
 *   suena. Con 30 ordenadores instalándolo a la vez en clase, son 600 MB menos.
 *   El tráiler (decisión 139), tampoco: se ve con red.
 * - La página va primero por la red (para ver la versión nueva en cuanto se
 *   publica) y, sin red, la guardada. Lo demás, primero lo guardado (los
 *   archivos de `assets/` llevan su huella en el nombre: no cambian nunca).
 * - Lo de otros sitios (Supabase, la API del ranking) no lo toca: siempre a la red.
 * - Se busca en lo guardado sin mirar `Vary`: los servidores marcan los
 *   archivos con «Vary: Origin» (o Accept-Encoding) y los <script crossorigin>
 *   mandan Origin; sin `ignoreVary`, sin red el juego no arrancaba.
 * - Cada versión usa su propio almacén y borra los de las anteriores. No se
 *   cambia con la página abierta: la nueva manda la próxima vez que se abre.
 *   La primera vez sí toma la página ya abierta (`clients.claim`): si no, la
 *   música que suena en esa primera partida no se guardaría.
 */

export const PREFIJO_ALMACEN = 'via-al-cielo-3d-';

/** De todos los archivos publicados, los que se guardan al instalar (sin la música, el tráiler ni el propio trabajador). */
export function archivosParaGuardar(archivos: readonly string[]): string[] {
  const limpios = archivos.map((a) => a.replace(/\\/g, '/').replace(/^\.?\//, ''));
  const elegidos = limpios.filter((a) => !a.startsWith('musica/') && !a.startsWith('trailer/') && a !== 'sw.js' && !a.endsWith('.map'));
  // La página siempre, con sus dos nombres («./» es como la pide el navegador al abrir la app).
  return [...new Set(['./', 'index.html', ...elegidos])].sort((a, b) => (a === './' ? -1 : b === './' ? 1 : a.localeCompare(b)));
}

/** Una huella corta de la lista (cambia si cambia cualquier archivo con huella o se añade uno). */
export function huella(texto: string): string {
  let h = 5381;
  for (let i = 0; i < texto.length; i++) h = ((h << 5) + h + texto.charCodeAt(i)) >>> 0;
  return h.toString(36);
}

/** El nombre del almacén de esta versión. */
export function nombreAlmacen(version: string, archivos: readonly string[]): string {
  return `${PREFIJO_ALMACEN}${version}-${huella(archivos.join('|'))}`;
}

/** El código del trabajador (`sw.js`), con la lista de archivos ya dentro. */
export function codigoTrabajador(version: string, archivos: readonly string[]): string {
  const guardar = archivosParaGuardar(archivos);
  const almacen = nombreAlmacen(version, guardar);
  return `// Vía al Cielo 3D ${version} · generado por vite.config.ts (decisión 120, src/nucleo/trabajador.ts)
const ALMACEN = ${JSON.stringify(almacen)};
const GUARDAR = ${JSON.stringify(guardar)};

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(ALMACEN).then((c) => c.addAll(GUARDAR)));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((nombres) =>
      Promise.all(nombres.filter((n) => n.startsWith(${JSON.stringify(PREFIJO_ALMACEN)}) && n !== ALMACEN).map((n) => caches.delete(n))),
    ).then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const peticion = e.request;
  if (peticion.method !== 'GET' || peticion.headers.has('range')) return;
  if (new URL(peticion.url).origin !== self.location.origin) return;
  if (peticion.mode === 'navigate') {
    e.respondWith(
      fetch(peticion)
        .then((r) => {
          if (r.ok) {
            const copia = r.clone();
            void caches.open(ALMACEN).then((c) => c.put('./', copia));
          }
          return r;
        })
        .catch(() => caches.match('./', { cacheName: ALMACEN, ignoreVary: true }).then((r) => r || Response.error())),
    );
    return;
  }
  e.respondWith(
    caches.match(peticion, { ignoreSearch: true, ignoreVary: true }).then(
      (guardada) =>
        guardada ||
        fetch(peticion).then((r) => {
          if (r.ok && r.type === 'basic') {
            const copia = r.clone();
            void caches.open(ALMACEN).then((c) => c.put(peticion, copia));
          }
          return r;
        }),
    ),
  );
});
`;
}
