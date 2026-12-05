/*
 * Las PARTÍCULAS (decisión 063; Gabi: «sí que quedará más chulo»): polvo al
 * aterrizar y al agarrarse, destellos al coger fragmentos y estrellas,
 * chispas en los golpes, confeti en la meta y al acabar la carrera (o al
 * llegar a una cima jugando solo) y brillos alrededor de los Portales
 * abiertos. Solo se ven: no cambian nada del juego.
 *
 * Un solo ENJAMBRE con sitio para `MAX` partículas, que se reutilizan (cuando
 * no cabe una nueva, sustituye a la más antigua). Arriba, el núcleo sin
 * Three.js (cómo nace cada una según su RECETA, cómo se mueve con su gravedad
 * y su frenado y cómo se apaga), con pruebas; abajo, el dibujo: unos puntos
 * redondos y difuminados (o cuadrados, el confeti) en una sola llamada de dibujo.
 */
import * as THREE from 'three';

/** Lo que cabe en el enjambre (las de más se comen a las más viejas). */
export const MAX_PARTICULAS = 900;

export interface Receta {
  /** Cuántas salen de golpe. */
  cuantas: number;
  /** Rapidez al salir (m/s) y cuánto más hacia arriba que hacia los lados (0 = igual en todas direcciones). */
  rapidez: readonly [number, number];
  arriba: number;
  /** Lo que tardan en apagarse (s) y su tamaño (m). */
  vida: readonly [number, number];
  tam: readonly [number, number];
  colores: readonly number[];
  /** Gravedad (m/s², hacia abajo; negativa: suben) y frenado del aire (por segundo, 0-1). */
  gravedad: number;
  frenado: number;
  /** 0: redonda y difuminada; 1: cuadrada (el confeti). */
  forma: 0 | 1;
  /** Lo que se reparten al nacer alrededor del punto (m). */
  reparto: number;
}

/** Las recetas de cada efecto. */
export const RECETAS = {
  /** Polvo al aterrizar: se abre a ras de suelo y se queda flotando. `colores` lo pone quien la usa (según el sitio). */
  polvo: { cuantas: 14, rapidez: [1, 3], arriba: 0.25, vida: [0.5, 0.9], tam: [0.35, 0.7], colores: [0xb8a890], gravedad: -0.4, frenado: 2.5, forma: 0, reparto: 0.3 },
  /** Una nubecilla al agarrarse a un borde. */
  agarre: { cuantas: 6, rapidez: [0.4, 1.2], arriba: 0.3, vida: [0.35, 0.6], tam: [0.2, 0.4], colores: [0xc8bca8], gravedad: 0.5, frenado: 3, forma: 0, reparto: 0.15 },
  /** Destellos al coger un fragmento: chispitas que suben y se apagan. */
  destello: { cuantas: 22, rapidez: [1.5, 4], arriba: 1.2, vida: [0.5, 1], tam: [0.12, 0.26], colores: [0x7dffd0, 0xbfffe8, 0xffffff], gravedad: 1.5, frenado: 1.6, forma: 0, reparto: 0.2 },
  /** Con los 3 fragmentos (+vida): más y más grandes, verdes. */
  vida: { cuantas: 45, rapidez: [2, 5], arriba: 1.5, vida: [0.8, 1.4], tam: [0.15, 0.32], colores: [0x6cff7a, 0xc8ffb0, 0xffffff], gravedad: 1, frenado: 1.2, forma: 0, reparto: 0.4 },
  /** Destellos dorados de una estrella de cima. */
  estrella: { cuantas: 36, rapidez: [2, 5.5], arriba: 0.8, vida: [0.6, 1.2], tam: [0.15, 0.3], colores: [0xffd94a, 0xfff2a8, 0xffffff], gravedad: 1.2, frenado: 1.4, forma: 0, reparto: 0.2 },
  /** Chispas de un golpe: rápidas, naranjas y rojas, que caen. */
  chispa: { cuantas: 18, rapidez: [3, 7], arriba: 0.4, vida: [0.25, 0.5], tam: [0.08, 0.16], colores: [0xff5a2a, 0xffb040, 0xffe080], gravedad: 9, frenado: 0.8, forma: 0, reparto: 0.15 },
  /** Confeti: papelitos de colores que suben y caen despacio. */
  confeti: { cuantas: 80, rapidez: [4, 8], arriba: 2.2, vida: [2.2, 3.4], tam: [0.12, 0.2], colores: [0xff4d6d, 0xffd23f, 0x3bceac, 0x4d8bff, 0xc77dff, 0xffffff], gravedad: 3.2, frenado: 1.8, forma: 1, reparto: 0.5 },
  /** Brillo de un Portal abierto: chispitas azules que se desprenden del anillo. */
  brillo: { cuantas: 1, rapidez: [0.2, 0.8], arriba: 0.6, vida: [0.8, 1.6], tam: [0.12, 0.24], colores: [0x9fe6ff, 0xd8f6ff, 0xffffff], gravedad: -0.5, frenado: 0.8, forma: 0, reparto: 0.1 },
} as const satisfies Record<string, Receta>;

export type Efecto = keyof typeof RECETAS;

/** El enjambre: los datos de todas las partículas, en filas (posición, velocidad, vida…). */
export interface Enjambre {
  max: number;
  /** Dónde va la próxima (vuelve al principio al llegar al final: sustituye a la más vieja). */
  siguiente: number;
  pos: Float32Array;
  vel: Float32Array;
  color: Float32Array;
  /** Lo que le queda de vida (s; ≤ 0: apagada) y la que tenía al nacer. */
  vida: Float32Array;
  vidaTotal: Float32Array;
  tam: Float32Array;
  gravedad: Float32Array;
  frenado: Float32Array;
  forma: Float32Array;
}

export function crearEnjambre(max = MAX_PARTICULAS): Enjambre {
  return {
    max,
    siguiente: 0,
    pos: new Float32Array(max * 3),
    vel: new Float32Array(max * 3),
    color: new Float32Array(max * 3),
    vida: new Float32Array(max),
    vidaTotal: new Float32Array(max).fill(1),
    tam: new Float32Array(max),
    gravedad: new Float32Array(max),
    frenado: new Float32Array(max),
    forma: new Float32Array(max),
  };
}

const entre = (azar: () => number, [a, b]: readonly [number, number]) => a + (b - a) * azar();

/**
 * Suelta `receta.cuantas` partículas (o `cuantas`) en (x, y, z). `colores`
 * cambia los de la receta (p. ej. el polvo, según el sitio).
 */
export function emitir(e: Enjambre, receta: Receta, x: number, y: number, z: number, azar: () => number = Math.random, cuantas = receta.cuantas, colores?: readonly number[]): void {
  const paleta = colores ?? receta.colores;
  const c = new THREE.Color();
  for (let k = 0; k < cuantas; k++) {
    const i = e.siguiente;
    e.siguiente = (e.siguiente + 1) % e.max;
    // Una dirección al azar (más hacia arriba según `arriba`).
    const a = azar() * Math.PI * 2;
    const h = azar() * 2 - 1;
    const r = Math.sqrt(1 - h * h);
    const rap = entre(azar, receta.rapidez);
    const dx = Math.cos(a) * r;
    const dz = Math.sin(a) * r;
    const dy = Math.abs(h) * receta.arriba + (1 - receta.arriba) * h;
    e.pos.set([x + dx * receta.reparto * azar(), y + Math.abs(dy) * receta.reparto * azar(), z + dz * receta.reparto * azar()], i * 3);
    e.vel.set([dx * rap, dy * rap, dz * rap], i * 3);
    c.setHex(paleta[Math.floor(azar() * paleta.length)]!);
    e.color.set([c.r, c.g, c.b], i * 3);
    const v = entre(azar, receta.vida);
    e.vida[i] = v;
    e.vidaTotal[i] = v;
    e.tam[i] = entre(azar, receta.tam);
    e.gravedad[i] = receta.gravedad;
    e.frenado[i] = receta.frenado;
    e.forma[i] = receta.forma;
  }
}

/** Mueve el enjambre `dt` s: gravedad, frenado del aire y la vida que se acaba. */
export function pasoEnjambre(e: Enjambre, dt: number): void {
  for (let i = 0; i < e.max; i++) {
    if (e.vida[i]! <= 0) continue;
    e.vida[i] = e.vida[i]! - dt;
    const f = Math.max(1 - e.frenado[i]! * dt, 0);
    const j = i * 3;
    e.vel[j] = e.vel[j]! * f;
    e.vel[j + 1] = e.vel[j + 1]! * f - e.gravedad[i]! * dt;
    e.vel[j + 2] = e.vel[j + 2]! * f;
    e.pos[j] = e.pos[j]! + e.vel[j]! * dt;
    e.pos[j + 1] = e.pos[j + 1]! + e.vel[j + 1]! * dt;
    e.pos[j + 2] = e.pos[j + 2]! + e.vel[j + 2]! * dt;
  }
}

/** Cuántas están encendidas (para las pruebas y el panel). */
export function vivas(e: Enjambre): number {
  let n = 0;
  for (let i = 0; i < e.max; i++) if (e.vida[i]! > 0) n++;
  return n;
}

/* ---------- El dibujo ---------- */

/**
 * Las partículas que se ven: unos puntos (THREE.Points) con su tamaño en
 * metros (más pequeños de lejos), su color y su brillo, que se apagan al
 * final de su vida. Redondos y difuminados o, el confeti, cuadrados.
 */
export function crearParticulas() {
  const e = crearEnjambre();
  const g = new THREE.BufferGeometry();
  const atrPos = new THREE.BufferAttribute(e.pos, 3);
  const atrColor = new THREE.BufferAttribute(e.color, 3);
  const alfa = new Float32Array(e.max);
  const atrAlfa = new THREE.BufferAttribute(alfa, 1);
  const atrTam = new THREE.BufferAttribute(e.tam, 1);
  const atrForma = new THREE.BufferAttribute(e.forma, 1);
  for (const a of [atrPos, atrColor, atrAlfa, atrTam, atrForma]) a.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('position', atrPos);
  g.setAttribute('color', atrColor);
  g.setAttribute('alfa', atrAlfa);
  g.setAttribute('tam', atrTam);
  g.setAttribute('forma', atrForma);
  const escala = { value: 600 };
  const material = new THREE.ShaderMaterial({
    uniforms: { escala },
    transparent: true,
    depthWrite: false,
    vertexShader: /* glsl */ `
      attribute float alfa;
      attribute float tam;
      attribute float forma;
      attribute vec3 color;
      uniform float escala;
      varying vec3 vColor;
      varying float vAlfa;
      varying float vForma;
      void main() {
        vColor = color;
        vAlfa = alfa;
        vForma = forma;
        vec4 p = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = alfa > 0.0 ? tam * escala / max(-p.z, 0.1) : 0.0;
        gl_Position = projectionMatrix * p;
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vColor;
      varying float vAlfa;
      varying float vForma;
      void main() {
        vec2 d = gl_PointCoord - 0.5;
        float r = length(d) * 2.0;
        // Redondas y difuminadas (más brillantes en el medio) o cuadradas (el confeti).
        float a = vForma > 0.5 ? 1.0 : smoothstep(1.0, 0.2, r);
        if (a <= 0.01) discard;
        vec3 c = vForma > 0.5 ? vColor : mix(vColor, vec3(1.0), smoothstep(0.5, 0.0, r) * 0.5);
        gl_FragColor = vec4(c, a * vAlfa);
        #include <colorspace_fragment>
      }`,
  });
  const puntos = new THREE.Points(g, material);
  puntos.name = 'particulas';
  puntos.frustumCulled = false; // van por todo el mundo
  puntos.renderOrder = 2;
  /** Parte de las partículas de cada efecto que se sueltan (la calidad gráfica, decisión 106). */
  let parte = 1;

  return {
    objeto: puntos as THREE.Object3D,
    /** Suelta un efecto en (x, y, z); `colores` cambia los de la receta (el polvo, según el sitio). */
    soltar(efecto: Efecto, x: number, y: number, z: number, cuantas?: number, colores?: readonly number[]) {
      emitir(e, RECETAS[efecto], x, y, z, Math.random, Math.max(1, Math.round((cuantas ?? RECETAS[efecto].cuantas) * parte)), colores);
    },
    /** Qué parte de cada efecto se suelta (0-1; la calidad gráfica, decisión 106). */
    cantidad(f: number) {
      parte = f;
    },
    /** Cada fotograma: las mueve y apaga, y avisa a la tarjeta gráfica. `altoPantalla`: para el tamaño de los puntos. */
    actualizar(dt: number, altoPantalla: number, camara: THREE.PerspectiveCamera) {
      pasoEnjambre(e, Math.min(dt, 0.1));
      for (let i = 0; i < e.max; i++) {
        const v = e.vida[i]!;
        // Se apagan en el último 40 % de su vida.
        alfa[i] = v > 0 ? Math.min(v / (e.vidaTotal[i]! * 0.4), 1) : 0;
      }
      escala.value = altoPantalla / (2 * Math.tan(THREE.MathUtils.degToRad(camara.fov) / 2));
      atrPos.needsUpdate = atrColor.needsUpdate = atrAlfa.needsUpdate = atrTam.needsUpdate = atrForma.needsUpdate = true;
    },
    vivas: () => vivas(e),
  };
}
