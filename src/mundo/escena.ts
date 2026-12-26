import * as THREE from 'three';
import { pixelesPorPunto, type Perfil } from '../nucleo/calidad.ts';

/**
 * Cómo se ve cada escenario: fondo y niebla, luz de relleno, «sol» y la
 * linterna del casco. Al subir de un tramo a otro se mezclan poco a poco.
 */
interface Ambiente {
  fondo: number;
  niebla: number;
  cielo: number;
  sueloLuz: number;
  relleno: number;
  sol: number;
  intensidadSol: number;
  linterna: number;
}

export const AMBIENTES = {
  /** Cueva oscura: casi todo sombra, se ve poco y la linterna manda. */
  cueva: { fondo: 0x101724, niebla: 0.028, cielo: 0x8fa3c8, sueloLuz: 0x3a2e22, relleno: 0.9, sol: 0xdfe8ff, intensidadSol: 3.2, linterna: 40 },
  /** Grieta (cueva clara): luz cálida que entra por las rendijas, se ve más lejos. */
  grieta: { fondo: 0x7a6f62, niebla: 0.017, cielo: 0xf4ece0, sueloLuz: 0x6a5b4a, relleno: 1.9, sol: 0xfff2e0, intensidadSol: 3.3, linterna: 12 },
  /** Aire libre: cielo azul, nieve que refleja luz, niebla muy fina (se ve muy lejos), sin linterna. */
  exterior: { fondo: 0xcfe3f2, niebla: 0.0032, cielo: 0xcfe8ff, sueloLuz: 0xe6edf4, relleno: 1.5, sol: 0xfff8ec, intensidadSol: 3.4, linterna: 0 },
  /** Valencia: sol mediterráneo más cálido, el suelo devuelve luz verde y crema, y se ve lejos. */
  valencia: { fondo: 0xe9e4d8, niebla: 0.0014, cielo: 0xd4e8fb, sueloLuz: 0xbdb48e, relleno: 1.35, sol: 0xfff0d6, intensidadSol: 3.6, linterna: 0 },
  /** París al atardecer (decisión 055): sol bajo y anaranjado, cielo rosado, la niebla del horizonte cálida. */
  paris: { fondo: 0xf0b896, niebla: 0.0012, cielo: 0xffe0c8, sueloLuz: 0x8a7468, relleno: 1.3, sol: 0xffbd85, intensidadSol: 3.1, linterna: 0 },
  /** Londres bajo la llovizna (decisión 065): todo gris, el sol tapado por las nubes (luz suave, casi sin sombras) y la bruma más cerca. */
  londres: { fondo: 0xaab3bc, niebla: 0.0013, cielo: 0xd3dae0, sueloLuz: 0x6c737a, relleno: 2.1, sol: 0xe6ecf2, intensidadSol: 1.3, linterna: 0 },
  /** Nueva York al atardecer dorado (decisión 073, como el 2D): sol bajo y amarillo, la bruma del horizonte dorada (más que el rosa de París). */
  nuevayork: { fondo: 0xeec48a, niebla: 0.0011, cielo: 0xffe4b4, sueloLuz: 0x7c6a54, relleno: 1.4, sol: 0xffc46e, intensidadSol: 3.3, linterna: 0 },
  /** Roma a mediodía (decisión 077): el sol fuerte y blanco de verano, el cielo azul intenso y la piedra clara (la bruma, lejos). */
  roma: { fondo: 0xbcd8ef, niebla: 0.0007, cielo: 0xcfe6ff, sueloLuz: 0xd8c8a4, relleno: 1.3, sol: 0xfff6e2, intensidadSol: 4, linterna: 0 },
  /** El Cairo en la calima del desierto (decisión 079, como el cielo naranja del 2D): el aire cargado de polvo dorado, el sol blanco y velado, todo en tonos arena; la bruma, más espesa. */
  elcairo: { fondo: 0xe6bf86, niebla: 0.0011, cielo: 0xf6dcae, sueloLuz: 0xc99a5c, relleno: 1.6, sol: 0xfff0d6, intensidadSol: 3, linterna: 0 },
  /** Tokio al amanecer (decisión 128, como el cielo rosa del 2D): el sol recién salido, rosado, el aire limpio y la bruma lejana de color de flor de cerezo. */
  tokio: { fondo: 0xf2bfcb, niebla: 0.0009, cielo: 0xffdfe6, sueloLuz: 0x9a8490, relleno: 1.55, sol: 0xffc9a8, intensidadSol: 2.9, linterna: 0 },
  /** Río al atardecer de carnaval (decisión 130): el sol a punto de ponerse, naranja fuerte; la bruma, de color melocotón, y las sombras, violetas (más vivo que el de París y más rojo que el dorado de Nueva York). */
  rio: { fondo: 0xffa880, niebla: 0.0009, cielo: 0xfbe6e0, sueloLuz: 0x8c86a6, relleno: 1.75, sol: 0xffd0a4, intensidadSol: 2.9, linterna: 0 },
  /** Sídney al atardecer dorado y rosa (decisión 140, como el cielo del 2D): el sol bajo y de oro sobre la bahía, el horizonte rosado y las sombras azuladas; más claro y limpio que el de Río, que las velas se vean blancas. */
  sidney: { fondo: 0xf6c3b0, niebla: 0.0008, cielo: 0xf4ecf6, sueloLuz: 0xa69ab0, relleno: 1.7, sol: 0xffdcaa, intensidadSol: 3, linterna: 0 },
  /** Marrakech al anochecer (decisión 144): el último sol, rojizo, por un lado; el cielo ya violeta y la bruma del horizonte, naranja. */
  marrakech: { fondo: 0xf2a47c, niebla: 0.0008, cielo: 0xd8ccff, sueloLuz: 0xb88a78, relleno: 1.75, sol: 0xffb47a, intensidadSol: 2.1, linterna: 0 },
  /** Machu Picchu por la mañana entre nubes (decisión 145): el sol aún bajo y blanco por el este, la bruma azulada de los valles y la luz verde que rebota de los andenes. */
  machupicchu: { fondo: 0xc4d4e0, niebla: 0.0011, cielo: 0xeef4fa, sueloLuz: 0x7e8e6a, relleno: 1.8, sol: 0xfff0d6, intensidadSol: 2.7, linterna: 0 },
  /** Rusia, una tarde de invierno nevando (decisión 146): el cielo blanco azulado, el sol bajo y pálido, algo dorado; la nieve devuelve mucha luz y la bruma, fría, está más cerca. */
  rusia: { fondo: 0xd4dce6, niebla: 0.0013, cielo: 0xe8eef8, sueloLuz: 0xdfe6ee, relleno: 1.9, sol: 0xffe2c0, intensidadSol: 2.4, linterna: 0 },
  /** Grecia, una mañana azul de verano (decisión 150): el cielo limpio, el sol blanco y alto; el mármol y la caliza devuelven una luz cálida y la bruma, sobre el mar, casi no se nota. */
  grecia: { fondo: 0xb4d8f0, niebla: 0.00055, cielo: 0xd8ecff, sueloLuz: 0xe8d8b8, relleno: 1.7, sol: 0xfff4dc, intensidadSol: 3.2, linterna: 0 },
  /** China, la noche de la Fiesta de los Faroles (decisión 151): el cielo azul oscuro, la luz fría de la luna llena y, desde el suelo, el rojo cálido de los farolillos. Clara para ser de noche: que se vea bien por dónde se sube. */
  china: { fondo: 0x3c4c7c, niebla: 0.0011, cielo: 0xa8bcf0, sueloLuz: 0xb0705c, relleno: 1.75, sol: 0xccdaff, intensidadSol: 1.9, linterna: 0 },
  /** La India, la mañana de Holi (decisión 152): el cielo claro que se dora hacia el horizonte, el sol bajo y cálido y el rosa de las paredes que rebota desde el suelo. */
  india: { fondo: 0xf2d9b4, niebla: 0.0011, cielo: 0xd4e6fa, sueloLuz: 0xd89a80, relleno: 1.45, sol: 0xffe0b0, intensidadSol: 2.5, linterna: 0 },
  /** México, el atardecer del Hanal Pixán (decisión 153): el horizonte naranja que se vuelve violeta, el sol ya bajo y dorado y, desde el suelo, el calor de las velas. */
  mexico: { fondo: 0xf0a07a, niebla: 0.001, cielo: 0xdcc4f0, sueloLuz: 0xc08a5c, relleno: 1.7, sol: 0xffc890, intensidadSol: 2.6, linterna: 0 },
} as const satisfies Record<string, Ambiente>;

/** Metros por debajo y por encima del rellano de los 220 m en los que la cueva se convierte en grieta. */
export const TRANSICION = 12;

/**
 * Cuánto de grieta hay a la altura `y`: 0 en la cueva, 1 en la grieta y una
 * curva suave alrededor del rellano de los 220 m (no un cambio de golpe).
 */
export function mezclaEscenario(y: number, rellano = 220): number {
  const t = Math.min(Math.max((y - (rellano - TRANSICION)) / (2 * TRANSICION), 0), 1);
  return t * t * (3 - 2 * t);
}

/**
 * Cuánto de aire libre hay: 0 en el pozo, 1 fuera. Cambia a lo largo del
 * pasillo de la ladera (`d` = distancia hacia fuera desde el eje del pozo),
 * solo a la altura de la ladera (`y` ≥ `base` − 2).
 */
export function mezclaExterior(d: number, y: number, base: number, desde = 14, hasta = 24): number {
  if (y < base - 2) return 0;
  const t = Math.min(Math.max((d - desde) / (hasta - desde), 0), 1);
  return t * t * (3 - 2 * t);
}

/** 1 unidad de Three.js = 1 metro (ver docs/diseno.md). */
export interface Escena {
  renderer: THREE.WebGLRenderer;
  escena: THREE.Scene;
  camara: THREE.PerspectiveCamera;
  /** Ajusta el tamaño del dibujo y la proporción de la cámara a la ventana. */
  redimensionar(): void;
  /** Pinta. `foco`: dónde está el escalador (las luces le siguen). */
  pintar(foco: THREE.Vector3Like): void;
  /**
   * Mezcla la cueva (0) con la grieta (1), encima con el aire libre
   * (`exterior`, 0-1) y encima con Valencia (`ciudad`, 0-1): fondo, niebla y luces.
   */
  ambientar(mezcla: number, exterior?: number, ciudad?: number, atardecer?: number, lluvia?: number, dorado?: number, mediodia?: number, calima?: number, amanecer?: number, carnaval?: number, rosado?: number, anochecer?: number, manana?: number, invierno?: number, azul?: number, noche?: number, holi?: number, velas?: number): void;
  /** Fuera, el sol viene desde detrás de quien mira a la montaña: (nx, nz) = hacia la montaña. */
  /** `alto`: lo alto que viene el sol (m sobre el foco, a unos 17 m de lado): bajo, al atardecer. */
  orientarSol(nx: number, nz: number, alto?: number): void;
  /**
   * La calidad gráfica (decisión 106): la resolución, las sombras y lo nítidas que salen. Se puede
   * cambiar jugando; el suavizado de los bordes no (se elige al crear la escena).
   */
  aplicarCalidad(perfil: Perfil): void;
}

export function crearEscena(lienzo: HTMLCanvasElement, perfil: Perfil): Escena {
  // 1 · Renderer: dibuja en el <canvas>, con sombras. Cuánto dibuja lo dice la calidad (decisión 106; antes,
  // decisión 069, solo el móvil iba «ligero»): en Baja, sin suavizado de bordes, a menos resolución (un iPhone
  // tiene 3 píxeles por punto: 9 veces más que pintar) y sin sombras del sol (queda la mancha redonda bajo
  // los pies): gasta mucho menos y el iPhone no se queda sin memoria. El suavizado solo se elige aquí.
  const renderer = new THREE.WebGLRenderer({ canvas: lienzo, antialias: perfil.suavizado, powerPreference: 'high-performance' });
  renderer.shadowMap.type = THREE.PCFShadowMap; // PCFSoftShadowMap ya no existe en three 0.187
  renderer.toneMapping = THREE.ACESFilmicToneMapping;

  const escena = new THREE.Scene();
  // Niebla del color del fondo: lo lejano se funde con él, da profundidad y
  // oculta dónde acaba el pozo. El color y la densidad los pone `ambientar`.
  const fondo = new THREE.Color();
  const niebla = new THREE.FogExp2(0x000000, 0.02);
  escena.background = fondo;
  escena.fog = niebla;

  // 2 · Cámara en perspectiva (la mueve mundo/camara.ts).
  // Hasta 1000 m: fuera se ven las montañas del fondo (en las cuevas, la niebla tapa todo antes).
  const camara = new THREE.PerspectiveCamera(60, 1, 0.1, 1000);

  // 3 · Luz de relleno, baja: en una cueva casi todo es sombra. Si es muy
  //     fuerte, tapa las sombras del sol (tropiezo de la sesión 2 del curso).
  const relleno = new THREE.HemisphereLight(0x8fa3c8, 0x3a2e22, 0.9);
  escena.add(relleno);

  // 4 · «Sol»: la luz que entra por la grieta de arriba. Proyecta sombras,
  //     pero solo en una caja de 28 m alrededor del escalador: la torre mide
  //     220 m y una sombra que la cubriera entera saldría borrosa. Por eso el
  //     sol le SIGUE al subir.
  const sol = new THREE.DirectionalLight(0xdfe8ff, 3.2);
  sol.castShadow = true;
  sol.shadow.camera.left = sol.shadow.camera.bottom = -14;
  sol.shadow.camera.right = sol.shadow.camera.top = 14;
  sol.shadow.camera.near = 1;
  sol.shadow.camera.far = 70;
  sol.shadow.bias = -0.0005;
  sol.shadow.normalBias = 0.03;
  escena.add(sol, sol.target);

  // 5 · La linterna del casco: luz puntual cálida que va con el escalador.
  //     Sin sombras: las puntuales con sombra cuestan 6 pasadas.
  const linterna = new THREE.PointLight(0xffb36b, 40, 18, 2);
  escena.add(linterna);

  /** De dónde viene el sol respecto al escalador: en el pozo, fijo; fuera, desde detrás de la cámara. */
  const solPozo = new THREE.Vector3(16, 24, 12);
  const solFuera = new THREE.Vector3(16, 24, 12);
  const solAhora = new THREE.Vector3(16, 24, 12);
  let exteriorAhora = 0;
  function colocarLuces(f: THREE.Vector3Like) {
    // Inclinado ~45°: si cae vertical solo ilumina las caras de arriba.
    solAhora.lerpVectors(solPozo, solFuera, exteriorAhora);
    sol.position.set(f.x + solAhora.x, f.y + solAhora.y, f.z + solAhora.z);
    sol.target.position.set(f.x, f.y, f.z);
    // Por encima y hacia la cámara, para que ilumine lo que se ve. Justo
    // encima de la cabeza la dejaba quemada de luz.
    linterna.position.set(
      f.x + (camara.position.x - f.x) * 0.4,
      f.y + 3,
      f.z + (camara.position.z - f.z) * 0.4,
    );
  }

  /** El tamaño (px CSS) con el que se ajustaron la imagen y la cámara la última vez. */
  let anchoHecho = 0;
  let altoHecho = 0;
  function redimensionar() {
    const ancho = lienzo.clientWidth;
    const alto = lienzo.clientHeight;
    if (ancho === 0 || alto === 0) return;
    anchoHecho = ancho;
    altoHecho = alto;
    renderer.setSize(ancho, alto, false);
    camara.aspect = ancho / alto; // sin esto la imagen se estira al cambiar la ventana
    camara.updateProjectionMatrix();
  }

  function pintar(foco: THREE.Vector3Like) {
    // Al girar el móvil, el iPhone avisa del cambio (resize) ANTES de dar el
    // tamaño nuevo, o no avisa (abierto desde la pantalla de inicio): la
    // cámara se quedaba con la proporción de antes y el escalador salía
    // achatado (Gabi). Ahora se mira en cada fotograma, y si ha cambiado, se ajusta.
    if (lienzo.clientWidth !== anchoHecho || lienzo.clientHeight !== altoHecho) redimensionar();
    colocarLuces(foco);
    renderer.render(escena, camara);
  }

  const a = new THREE.Color();
  const b = new THREE.Color();
  const mezclar = (desde: number, hasta: number, t: number) => desde + (hasta - desde) * t;
  let ultima = '';
  /** Mezcla los ambientes en fila: cueva → grieta → exterior → Valencia (las ciudades) → París (el atardecer) → Londres (la lluvia) → Nueva York (el atardecer dorado) → Roma (el mediodía) → El Cairo (la calima) → Tokio (el amanecer) → Río (el atardecer de carnaval) → Sídney (el atardecer dorado y rosa) → Marrakech (el anochecer) → Machu Picchu (la mañana entre nubes) → Rusia (la tarde de invierno). */
  function ambientar(mezcla: number, exterior = 0, ciudad = 0, atardecer = 0, lluvia = 0, dorado = 0, mediodia = 0, calima = 0, amanecer = 0, carnaval = 0, rosado = 0, anochecer = 0, manana = 0, invierno = 0, azul = 0, noche = 0, holi = 0, velas = 0) {
    const t = Math.min(Math.max(mezcla, 0), 1);
    const x = Math.min(Math.max(exterior, 0), 1);
    const v = Math.min(Math.max(ciudad, 0), 1);
    const p = Math.min(Math.max(atardecer, 0), 1);
    const l = Math.min(Math.max(lluvia, 0), 1);
    const d = Math.min(Math.max(dorado, 0), 1);
    const md = Math.min(Math.max(mediodia, 0), 1);
    const ca = Math.min(Math.max(calima, 0), 1);
    const am = Math.min(Math.max(amanecer, 0), 1);
    const cv = Math.min(Math.max(carnaval, 0), 1);
    const rs = Math.min(Math.max(rosado, 0), 1);
    const an = Math.min(Math.max(anochecer, 0), 1);
    const mn = Math.min(Math.max(manana, 0), 1);
    const iv = Math.min(Math.max(invierno, 0), 1);
    const az = Math.min(Math.max(azul, 0), 1);
    const no = Math.min(Math.max(noche, 0), 1);
    const ho = Math.min(Math.max(holi, 0), 1);
    const ve = Math.min(Math.max(velas, 0), 1);
    const clave = `${t}|${x}|${v}|${p}|${l}|${d}|${md}|${ca}|${am}|${cv}|${rs}|${an}|${mn}|${iv}|${az}|${no}|${ho}|${ve}`;
    if (clave === ultima) return;
    ultima = clave;
    exteriorAhora = Math.max(x, v, p, l, d, md, ca, am, cv, rs, an, mn, iv, az, no, ho, ve);
    const [c, g, f, val, par, lon, ny, rom, cai, tok, rio, sid, mar, mac, rus, gre, chi, ind, mex] = [AMBIENTES.cueva, AMBIENTES.grieta, AMBIENTES.exterior, AMBIENTES.valencia, AMBIENTES.paris, AMBIENTES.londres, AMBIENTES.nuevayork, AMBIENTES.roma, AMBIENTES.elcairo, AMBIENTES.tokio, AMBIENTES.rio, AMBIENTES.sidney, AMBIENTES.marrakech, AMBIENTES.machupicchu, AMBIENTES.rusia, AMBIENTES.grecia, AMBIENTES.china, AMBIENTES.india, AMBIENTES.mexico];
    const color = (prop: 'fondo' | 'cielo' | 'sueloLuz' | 'sol', destino: THREE.Color) =>
      destino.lerpColors(a.setHex(c[prop]), b.setHex(g[prop]), t).lerp(b.setHex(f[prop]), x).lerp(b.setHex(val[prop]), v).lerp(b.setHex(par[prop]), p).lerp(b.setHex(lon[prop]), l).lerp(b.setHex(ny[prop]), d).lerp(b.setHex(rom[prop]), md).lerp(b.setHex(cai[prop]), ca).lerp(b.setHex(tok[prop]), am).lerp(b.setHex(rio[prop]), cv).lerp(b.setHex(sid[prop]), rs).lerp(b.setHex(mar[prop]), an).lerp(b.setHex(mac[prop]), mn).lerp(b.setHex(rus[prop]), iv).lerp(b.setHex(gre[prop]), az).lerp(b.setHex(chi[prop]), no).lerp(b.setHex(ind[prop]), ho).lerp(b.setHex(mex[prop]), ve);
    const numero = (prop: 'niebla' | 'relleno' | 'intensidadSol' | 'linterna') =>
      mezclar(mezclar(mezclar(mezclar(mezclar(mezclar(mezclar(mezclar(mezclar(mezclar(mezclar(mezclar(mezclar(mezclar(mezclar(mezclar(mezclar(mezclar(c[prop], g[prop], t), f[prop], x), val[prop], v), par[prop], p), lon[prop], l), ny[prop], d), rom[prop], md), cai[prop], ca), tok[prop], am), rio[prop], cv), sid[prop], rs), mar[prop], an), mac[prop], mn), rus[prop], iv), gre[prop], az), chi[prop], no), ind[prop], ho), mex[prop], ve);
    color('fondo', fondo);
    niebla.color.copy(fondo);
    niebla.density = numero('niebla');
    color('cielo', relleno.color);
    color('sueloLuz', relleno.groundColor);
    relleno.intensity = numero('relleno');
    color('sol', sol.color);
    sol.intensity = numero('intensidadSol');
    linterna.intensity = numero('linterna');
  }

  function orientarSol(nx: number, nz: number, alto = 26) {
    // Desde detrás de la cámara (−N), un poco de lado y alto: la cara de la montaña queda iluminada.
    solFuera.set(-nx * 14 - nz * 9, alto, -nz * 14 + nx * 9);
  }

  let perfilAhora: Perfil | null = null;
  function aplicarCalidad(p: Perfil) {
    renderer.setPixelRatio(pixelesPorPunto(p, window.devicePixelRatio));
    if (p.mapaSombras !== sol.shadow.mapSize.x) {
      // Un mapa de sombras de otro tamaño: se tira el de antes y three hace el nuevo al pintar.
      sol.shadow.mapSize.set(p.mapaSombras, p.mapaSombras);
      sol.shadow.map?.dispose();
      sol.shadow.map = null;
    }
    if (perfilAhora && perfilAhora.sombras !== p.sombras) {
      // Encender o apagar las sombras cambia los programas de TODOS los materiales: se rehacen (un tirón, solo al cambiar).
      escena.traverse((o) => {
        const m = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
        for (const x of Array.isArray(m) ? m : m ? [m] : []) x.needsUpdate = true;
      });
    }
    renderer.shadowMap.enabled = p.sombras;
    perfilAhora = p;
    anchoHecho = 0; // que el siguiente fotograma vuelva a ajustar el tamaño con la resolución nueva
  }

  aplicarCalidad(perfil);
  redimensionar();
  ambientar(0);
  return { renderer, escena, camara, redimensionar, pintar, ambientar, orientarSol, aplicarCalidad };
}
