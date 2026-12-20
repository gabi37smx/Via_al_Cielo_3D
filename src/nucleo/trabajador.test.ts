import { describe, expect, it } from 'vitest';
import { PREFIJO_ALMACEN, archivosParaGuardar, codigoTrabajador, nombreAlmacen } from './trabajador.ts';

const PUBLICADOS = [
  'assets/index-Ab12.js',
  'assets/index-Cd34.css',
  'assets/jugarTienda-Ef56.js',
  'modelos/escalador.glb',
  'modelos\\escaladora.glb',
  'musica/cueva.mp3',
  'musica/paris.mp3',
  'trailer/trailer.mp4',
  'iconos/icono-192.png',
  'manifest.webmanifest',
  'sw.js',
  'index.html',
];

describe('archivosParaGuardar', () => {
  it('guarda la página, el código, los modelos y los iconos, pero no la música, el tráiler ni el propio trabajador', () => {
    const g = archivosParaGuardar(PUBLICADOS);
    expect(g[0]).toBe('./');
    expect(g).toContain('index.html');
    expect(g).toContain('assets/index-Ab12.js');
    expect(g).toContain('assets/jugarTienda-Ef56.js');
    expect(g).toContain('modelos/escaladora.glb'); // con la barra de Windows, también
    expect(g).toContain('manifest.webmanifest');
    expect(g.some((a) => a.startsWith('musica/') || a.startsWith('trailer/'))).toBe(false);
    expect(g).not.toContain('sw.js');
  });

  it('no repite nada', () => {
    const g = archivosParaGuardar([...PUBLICADOS, './index.html']);
    expect(new Set(g).size).toBe(g.length);
  });
});

describe('nombreAlmacen', () => {
  it('cambia con la versión y con los archivos (otra compilación, otro almacén)', () => {
    const a = nombreAlmacen('1.2.0', ['assets/index-Ab12.js']);
    expect(a.startsWith(`${PREFIJO_ALMACEN}1.2.0-`)).toBe(true);
    expect(nombreAlmacen('1.2.0', ['assets/index-Ab12.js'])).toBe(a);
    expect(nombreAlmacen('1.2.0', ['assets/index-Zz99.js'])).not.toBe(a);
    expect(nombreAlmacen('1.3.0', ['assets/index-Ab12.js'])).not.toBe(a);
  });
});

describe('codigoTrabajador', () => {
  const codigo = codigoTrabajador('1.2.0', PUBLICADOS);

  it('es JavaScript que se puede leer (sin errores de sintaxis)', () => {
    expect(() => new Function(codigo)).not.toThrow();
  });

  it('lleva la lista de archivos y deja en paz lo de otros sitios (Supabase, la API)', () => {
    expect(codigo).toContain('"assets/index-Ab12.js"');
    expect(codigo).not.toContain('musica/cueva.mp3');
    expect(codigo).toContain('self.location.origin');
  });

  it('busca en lo guardado sin mirar Vary (los <script crossorigin> mandan Origin y el servidor marca «Vary: Origin»)', () => {
    expect(codigo.match(/caches\.match\([^)]*ignoreVary: true/g)?.length).toBe(2);
  });

  it('al instalarse y al activarse se comporta como se espera', async () => {
    // Un navegador de mentira: lo justo para ver qué guarda y qué borra.
    const almacenes = new Map<string, Map<string, unknown>>([
      [`${PREFIJO_ALMACEN}1.1.0-viejo`, new Map()],
      ['otra-app', new Map()],
    ]);
    const oyentes: Record<string, (e: { waitUntil(p: Promise<unknown>): void }) => void> = {};
    const esperas: Promise<unknown>[] = [];
    const evento = { waitUntil: (p: Promise<unknown>) => void esperas.push(p) };
    const caches = {
      open: async (n: string) => {
        if (!almacenes.has(n)) almacenes.set(n, new Map());
        const m = almacenes.get(n)!;
        return { addAll: async (lista: string[]) => lista.forEach((a) => m.set(a, true)) };
      },
      keys: async () => [...almacenes.keys()],
      delete: async (n: string) => almacenes.delete(n),
    };
    let tomadas = false;
    const self = {
      addEventListener: (tipo: string, f: (typeof oyentes)[string]) => (oyentes[tipo] = f),
      location: { origin: 'https://titan' },
      clients: { claim: async () => void (tomadas = true) },
    };
    new Function('self', 'caches', codigo)(self, caches);

    oyentes.install!(evento);
    await Promise.all(esperas);
    const nuevo = [...almacenes.keys()].find((n) => n.startsWith(`${PREFIJO_ALMACEN}1.2.0-`))!;
    expect([...almacenes.get(nuevo)!.keys()]).toEqual(archivosParaGuardar(PUBLICADOS));

    oyentes.activate!(evento);
    await Promise.all(esperas);
    expect([...almacenes.keys()].sort()).toEqual(['otra-app', nuevo].sort()); // el viejo, borrado; el de otra app, no
    expect(tomadas).toBe(true); // la primera vez, toma la página ya abierta
  });
});
