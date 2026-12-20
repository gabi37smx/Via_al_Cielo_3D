/*
 * El ANIMAL GRANDE que se ve (decisión 141): el halcón, la grulla, el tucán o
 * el canguro de su ciudad, enorme y con un halo rojo detrás (como el mini-jefe
 * del 2D). Los dibujos son los de siempre (aire, grullas, tucanes, canguros),
 * con uno solo puesto aquí. Las aves vuelan por delante de la pared, algo
 * separadas, y se arriman al alcanzarte; el canguro sube a saltos por los
 * mismos bloques que tú. Dónde va lo dice reglas/animalGrande.ts; esto solo lo
 * suaviza.
 */
import * as THREE from 'three';
import { GRANDE, trechoGrande, type EspecieGrande, type EstadoGrande } from '../reglas/animalGrande.ts';
import type { PosicionCanguro } from '../reglas/canguros.ts';
import { crearAguilas } from './aire.ts';
import { crearCanguros } from './canguros.ts';
import { crearGrullas } from './grullas.ts';
import { crearTucanes } from './tucanes.ts';

const TAMANO: Readonly<Record<EspecieGrande, number>> = { halconGigante: 2.6, grullaGigante: 2.3, tucanGigante: 4.2, canguroGigante: 1.6 };
/** Lo que las aves se separan de la pared (m) y lo alto que va su cuerpo sobre los pies de quien persiguen. */
const FUERA = 2.1;
const ALTO = 1.1;
/** En su entrada, lo que se pone a un lado de ti (m). */
const LADO = 3.6;

const suavizar = (v: number) => {
  const q = Math.min(Math.max(v, 0), 1);
  return q * q * (3 - 2 * q);
};

function texturaHalo(): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,90,50,0.9)');
  g.addColorStop(0.45, 'rgba(255,50,30,0.42)');
  g.addColorStop(1, 'rgba(255,30,20,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** El giro más corto de `a` a `b` (rad). */
function giroCorto(a: number, b: number): number {
  const d = (((b - a) % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2);
  return d - Math.PI;
}

export function crearAnimalGrande() {
  const matriz = new THREE.Matrix4();
  const brinca: PosicionCanguro & { tamano: number } = { x: 0, y: 0, z: 0, rumbo: 0, salto: 0, brinco: -1, tamano: TAMANO.canguroGigante };
  // Cada dibujo pide los datos de los suyos; aquí solo cuenta el sitio, que es `matriz` (o `brinca`).
  const vuelo = { id: 0, y: 0, z: 0, u0: 0, u1: 1, rapidez: 1, fase: 0.3, vaiven: 0 };
  const vistas = {
    halconGigante: crearAguilas(1, matriz),
    grullaGigante: crearGrullas([vuelo], matriz),
    tucanGigante: crearTucanes([{ ...vuelo, grupo: 0, puesto: 0 }], matriz),
    canguroGigante: crearCanguros([{ id: 0, y: 0, desde: { x: 0, z: 0 }, hasta: { x: 1, z: 0 }, fase: 0 }], brinca),
  } as const;
  const grupo = new THREE.Group();
  grupo.name = 'animal-grande';
  const pintaHalo = new THREE.SpriteMaterial({ map: texturaHalo(), transparent: true, depthWrite: false });
  const halo = new THREE.Sprite(pintaHalo);
  halo.scale.setScalar(6.2);
  for (const v of Object.values(vistas)) grupo.add(v.grupo);
  grupo.add(halo);
  grupo.visible = false;

  const pos = new THREE.Vector3();
  const va = new THREE.Vector3();
  const bajo = new THREE.Vector3();
  const giro = new THREE.Quaternion();
  const euler = new THREE.Euler();
  const tam = new THREE.Vector3();
  let rumbo = 0;
  let cabeceo = 0;
  let nuevo = true;

  return {
    grupo,
    /** `presa`: a quien persigue (el jugador). `tiempo` (s): para el aleteo. */
    actualizar(dt: number, tiempo: number, g: EstadoGrande, presa: { x: number; y: number; z: number }) {
      const especie = g.fase === 'espera' ? undefined : g.tramo?.especie;
      grupo.visible = especie !== undefined;
      if (!especie) {
        nuevo = true;
        return;
      }
      for (const [k, v] of Object.entries(vistas)) v.grupo.visible = k === especie;
      const ave = especie !== 'canguroGigante';
      let rumboVa = Math.atan2(presa.x - pos.x, presa.z - pos.z);
      let cabeceoVa = -0.55;
      let sigue = 9;
      brinca.salto = 0;
      brinca.brinco = -1;
      if (g.fase === 'avisa') {
        // Su entrada: sube por un lado hasta tu altura, se planta delante para que lo veas y se deja caer hasta donde empieza.
        const u = Math.min(g.t / GRANDE.aviso, 1);
        const sube = suavizar(u / 0.3);
        const baja = suavizar((u - 0.68) / 0.32);
        const alto = presa.y + (ave ? 2.2 : 0.9) + Math.sin(tiempo * 3) * 0.2;
        va.set(presa.x + LADO, alto - 9 * (1 - sube), presa.z - FUERA - 5 * (1 - sube));
        va.lerp(bajo.set(g.x, g.y + (ave ? ALTO : 0), g.z - FUERA), baja);
        cabeceoVa = baja > 0 ? 0.6 : -0.15;
        brinca.brinco = u < 0.3 ? u / 0.3 : baja > 0 ? 0.6 : 0.45;
      } else if (g.fase === 'persigue' && ave) {
        // Cuanto más cerca, más se arrima (al alcanzarte está encima de ti).
        const cerca = Math.hypot(g.x - presa.x, g.y - presa.y, g.z - presa.z);
        va.set(g.x, g.y + ALTO, g.z - FUERA * Math.min(Math.max((cerca - 1) / 3, 0.25), 1));
      } else if (g.fase === 'persigue') {
        // De bloque en bloque: se agazapa y brinca al siguiente por un arco (algo por fuera, para no meterse en el de arriba).
        const { f, largo } = trechoGrande(g, presa);
        const b = largo > 0.5 ? Math.min(Math.max((f - 0.3) / 0.7, 0), 1) : 0;
        const meta = g.rastro[0] ?? presa;
        const s = b * b * (3 - 2 * b);
        const arco = 4 * b * (1 - b);
        va.set(g.desde.x + (meta.x - g.desde.x) * s, g.desde.y + (meta.y - g.desde.y) * Math.min(b * 1.5, 1), g.desde.z + (meta.z - g.desde.z) * s - 0.35 - 1.1 * arco);
        brinca.salto = arco * 0.5;
        brinca.brinco = b > 0 && b < 1 ? b : -1;
        sigue = 20;
      } else {
        // Se va: hacia fuera y hacia arriba (el canguro, saltando abajo).
        const { t } = g;
        va.set(g.x + 3 * t, g.y + (ave ? ALTO + 3.5 * t : 1.6 * t - 4.5 * t * t), g.z - FUERA - 7 * t);
        rumboVa = Math.PI;
        cabeceoVa = -0.25;
        brinca.brinco = 0.5;
      }
      if (nuevo) {
        pos.copy(va);
        rumbo = 0; // de cara a la pared
        nuevo = false;
      }
      pos.lerp(va, 1 - Math.exp(-dt * sigue));
      const suave = 1 - Math.exp(-dt * 4);
      rumbo += giroCorto(rumbo, rumboVa) * suave;
      cabeceo += (cabeceoVa - cabeceo) * suave;
      if (ave) matriz.compose(pos, giro.setFromEuler(euler.set(cabeceo, rumbo, 0, 'YXZ')), tam.setScalar(TAMANO[especie]));
      else Object.assign(brinca, { x: pos.x, y: pos.y, z: pos.z, rumbo });
      vistas[especie].actualizar(tiempo);
      halo.position.set(pos.x, pos.y + (ave ? 0 : 1.4 + brinca.salto), pos.z + 1.3); // por detrás, sin teñirlo
      pintaHalo.opacity = (g.fase === 'seVa' ? Math.max(1 - g.t, 0) : 1) * (0.5 + 0.18 * Math.sin(tiempo * 7));
    },
  };
}
