/*
 * La CALIDAD GRÁFICA (punto 5 del plan de pulido, decisión 106): Auto, Baja,
 * Media y Alta, en Ajustes. Cada nivel dice cuánto se dibuja: la resolución,
 * las sombras, las vistas lejanas, las partículas y hasta dónde se ven los
 * murciélagos y con cuánto detalle (niveles de detalle, LOD).
 *
 * «Auto» empieza en Media en el ordenador: si va sobrado (58 fps o más
 * durante 10 s) sube a Alta, y si va a menos de 40 fps BAJA un nivel. A un
 * nivel del que tuvo que bajar solo lo vuelve a intentar tras un minuto
 * entero yendo sobrado, y como mucho 3 veces: así se recupera si el
 * ordenador estaba ocupado con otra cosa (decisión 129), pero no se queda
 * subiendo y bajando. En el móvil se queda en Baja (decisión 069: el iPhone
 * se quedaba sin memoria con las sombras).
 *
 * LÓGICA PURA (sin Three.js ni DOM), con pruebas en calidad.test.ts.
 */

export type Nivel = 'baja' | 'media' | 'alta';
export type Calidad = 'auto' | Nivel;
export const CALIDADES: readonly Calidad[] = ['auto', 'baja', 'media', 'alta'];
const NIVELES: readonly Nivel[] = ['baja', 'media', 'alta'];

export interface Perfil {
  /** Tope de píxeles por punto de la pantalla (un iPhone tiene 3; dibujar a 3 es 9 veces más que a 1). */
  resolucion: number;
  /** Fracción de esa resolución que se dibuja (menos de 1: algo más borroso, mucho más rápido). */
  escala: number;
  /** El sol proyecta sombras (sin ellas queda la mancha redonda bajo los pies). */
  sombras: boolean;
  /** Píxeles de lado del mapa de sombras: más, sombras más nítidas. */
  mapaSombras: number;
  /** También proyectan sombra los murciélagos (pequeños y lejos de la pared: casi no se nota). */
  sombrasPequenas: boolean;
  /** Los monumentos lejanos de cada ciudad (el Sena, el Big Ben, la Estatua de la Libertad…) también en el móvil. En el ordenador se ven siempre (decisión 129). */
  vistasLejanas: boolean;
  /** Parte de las partículas de cada efecto, de la nieve y de la lluvia (0-1). */
  particulas: number;
  /** Metros: más lejos, los murciélagos no se dibujan (la niebla de la cueva ya casi los tapa). */
  murcielagosHasta: number;
  /** Parte de la gente que pasea por las ciudades (0-1; decisión 148). */
  gente: number;
  /** Metros: hasta aquí, el murciélago con todo su detalle; más lejos, uno más sencillo. */
  detalleHasta: number;
  /** Suavizado de los bordes (antialias): solo cambia al volver a abrir el juego. */
  suavizado: boolean;
}

export const PERFILES: Readonly<Record<Nivel, Readonly<Perfil>>> = {
  baja: { resolucion: 1.25, escala: 0.8, sombras: false, mapaSombras: 512, sombrasPequenas: false, vistasLejanas: false, particulas: 0.4, murcielagosHasta: 35, gente: 0.6, detalleHasta: 8, suavizado: false },
  media: { resolucion: 1.5, escala: 1, sombras: true, mapaSombras: 1024, sombrasPequenas: false, vistasLejanas: true, particulas: 0.7, murcielagosHasta: 50, gente: 1, detalleHasta: 14, suavizado: true },
  alta: { resolucion: 2, escala: 1, sombras: true, mapaSombras: 2048, sombrasPequenas: true, vistasLejanas: true, particulas: 1, murcielagosHasta: 70, gente: 1, detalleHasta: 20, suavizado: true },
};

/** Los píxeles por punto con los que se dibuja: el de la pantalla, con el tope y la escala del perfil. */
export function pixelesPorPunto(perfil: Perfil, deLaPantalla: number): number {
  return Math.min(deLaPantalla, perfil.resolucion) * perfil.escala;
}

/** Con qué nivel se empieza: el elegido o, en Auto, Media en el ordenador y Baja en el móvil. */
export function nivelInicial(calidad: Calidad, tactil: boolean): Nivel {
  if (calidad !== 'auto') return calidad;
  return tactil ? 'baja' : 'media';
}

/** El nivel de detalle de algo a `d` metros: con todo el detalle, sencillo o sin dibujar. */
export function detalleA(d: number, perfil: Pick<Perfil, 'detalleHasta' | 'murcielagosHasta'>): 'cerca' | 'lejos' | 'nada' {
  if (d <= perfil.detalleHasta) return 'cerca';
  if (d <= perfil.murcielagosHasta) return 'lejos';
  return 'nada';
}

/* ---------- Auto ---------- */

export const AUTO = {
  /** Cada cuánto se mira cómo va (s). */
  ventana: 2,
  /** Tras empezar o cambiar de nivel, se espera esto antes de medir (s): al cambiar hay un tirón. */
  espera: 3,
  /** Por debajo de estos fps se baja un nivel. */
  bajarDe: 40,
  /** Con estos fps o más… */
  subirDe: 58,
  /** …durante tantas ventanas seguidas (10 s), se sube uno. */
  ventanasParaSubir: 5,
  /** Yendo sobrado durante tantas ventanas seguidas (1 minuto), se vuelve a intentar el nivel del que se bajó… */
  ventanasParaReintentar: 30,
  /** …como mucho estas veces. */
  reintentos: 3,
  /** Un fotograma más largo que esto (s) no cuenta: la pestaña escondida, una carga. */
  fotogramaRaro: 0.25,
} as const;

export interface EstadoAuto {
  nivel: Nivel;
  /** El más alto al que puede subir solo: Alta en el ordenador, Baja en el móvil; y baja con él al bajar. */
  techo: Nivel;
  esperando: number;
  tiempo: number;
  fotogramas: number;
  sobrado: number;
  /** Cuántas veces puede volver a intentar un nivel del que bajó. */
  reintentos: number;
}

export function empezarAuto(tactil: boolean): EstadoAuto {
  const nivel = nivelInicial('auto', tactil);
  return { nivel, techo: tactil ? 'baja' : 'alta', esperando: AUTO.espera, tiempo: 0, fotogramas: 0, sobrado: 0, reintentos: tactil ? 0 : AUTO.reintentos };
}

/**
 * Cuenta un fotograma pintado que ha durado `dt` segundos. Devuelve el nivel
 * nuevo si toca cambiar (y lo apunta en `e`) o null si se sigue igual.
 */
export function pasoAuto(e: EstadoAuto, dt: number): Nivel | null {
  if (!(dt > 0) || dt > AUTO.fotogramaRaro) return null;
  if (e.esperando > 0) {
    e.esperando -= dt;
    return null;
  }
  e.tiempo += dt;
  e.fotogramas++;
  if (e.tiempo < AUTO.ventana) return null;
  const fps = e.fotogramas / e.tiempo;
  e.tiempo = 0;
  e.fotogramas = 0;
  const i = NIVELES.indexOf(e.nivel);
  if (fps < AUTO.bajarDe && i > 0) {
    // De aquí ya no se sube enseguida: va justo (o el ordenador está ocupado: se reintenta más tarde).
    e.techo = NIVELES[i - 1]!;
    return cambiar(e, e.techo);
  }
  e.sobrado = fps >= AUTO.subirDe ? e.sobrado + 1 : 0;
  if (e.sobrado >= AUTO.ventanasParaSubir && i < NIVELES.indexOf(e.techo)) return cambiar(e, NIVELES[i + 1]!);
  if (e.sobrado >= AUTO.ventanasParaReintentar && i < NIVELES.length - 1 && e.reintentos > 0) {
    e.reintentos--;
    e.techo = NIVELES[i + 1]!;
    return cambiar(e, e.techo);
  }
  return null;
}

function cambiar(e: EstadoAuto, nivel: Nivel): Nivel {
  e.nivel = nivel;
  e.esperando = AUTO.espera;
  e.sobrado = 0;
  return nivel;
}
