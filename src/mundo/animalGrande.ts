/*
 * El ANIMAL GRANDE que se ve (decisión 141): el halcón, la grulla, el tucán,
 * el canguro, el mono, el cóndor, el tigre, el Minotauro, el dragón, la cobra o el alebrije de su ciudad, enorme y con un halo rojo detrás (como el mini-jefe
 * del 2D). Los dibujos son los de siempre (aire, grullas, tucanes, canguros, monos; el cóndor, condor.ts; el tigre, tigre.ts; el Minotauro, minotauro.ts; el dragón, dragon.ts; la cobra, cobra.ts; el alebrije, alebrije.ts),
 * con uno solo puesto aquí. Mientras te persigue va a tu lado, por delante de la
 * pared y siempre a la vista: cuanto menos le falta para alcanzarte, más encima
 * de ti está. Lo que le falta lo dice reglas/animalGrande.ts.
 */
import * as THREE from 'three';
import { GRANDE, type EspecieGrande, type EstadoGrande } from '../reglas/animalGrande.ts';
import type { PosicionCanguro } from '../reglas/canguros.ts';
import type { PosicionMono } from '../reglas/monos.ts';
import { crearAguilas } from './aire.ts';
import { crearCanguros } from './canguros.ts';
import { crearCondor } from './condor.ts';
import { crearMonos } from './monos.ts';
import { crearGrullas } from './grullas.ts';
import { crearTucanes } from './tucanes.ts';
import { crearTigre, type SitioTigre } from './tigre.ts';
import { crearMinotauro } from './minotauro.ts';
import { crearDragon } from './dragon.ts';
import { crearCobra } from './cobra.ts';
import { crearAlebrije } from './alebrije.ts';

const TAMANO: Readonly<Record<EspecieGrande, number>> = { halconGigante: 2.6, grullaGigante: 2.3, tucanGigante: 4.2, canguroGigante: 1.6, monoGigante: 2.5, condorGigante: 2.5, tigreGigante: 2, minotauroGigante: 1.6, dragonGigante: 1.35, alebrijeGigante: 1.5, cobraGigante: 1.35 };
/** Lo que las aves se separan de la pared (m) y lo alto que va su cuerpo sobre los pies de quien persiguen. */
const FUERA = 2.1;
const ALTO = 1.1;
/** Lo que se pone a un lado de ti (m): los de pico o cuello largo, más lejos. */
const LADO: Readonly<Record<EspecieGrande, number>> = { halconGigante: 3.8, grullaGigante: 4.4, tucanGigante: 5, canguroGigante: 3.8, monoGigante: 3.6, condorGigante: 4.8, tigreGigante: 4.2, minotauroGigante: 4, dragonGigante: 4.6, alebrijeGigante: 4.4, cobraGigante: 4 };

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
  const mono: PosicionMono & { tamano: number; salta: number } = { x: 0, y: 0, z: 0, rumbo: 0, carrera: -1, tamano: TAMANO.monoGigante, salta: -1 };
  const tigre: SitioTigre = { x: 0, y: 0, z: 0, rumbo: 0, salta: -1, tamano: TAMANO.tigreGigante };
  const minotauro: SitioTigre = { x: 0, y: 0, z: 0, rumbo: 0, salta: -1, tamano: TAMANO.minotauroGigante };
  const cobra = { capucha: 0 };
  // Cada dibujo pide los datos de los suyos; aquí solo cuenta el sitio, que es `matriz` (o `brinca`, o `mono`).
  const vuelo = { id: 0, y: 0, z: 0, u0: 0, u1: 1, rapidez: 1, fase: 0.3, vaiven: 0 };
  const vistas = {
    halconGigante: crearAguilas(1, matriz),
    grullaGigante: crearGrullas([vuelo], matriz),
    tucanGigante: crearTucanes([{ ...vuelo, grupo: 0, puesto: 0 }], matriz),
    canguroGigante: crearCanguros([{ id: 0, y: 0, desde: { x: 0, z: 0 }, hasta: { x: 1, z: 0 }, fase: 0 }], brinca),
    condorGigante: crearCondor(matriz),
    monoGigante: crearMonos([{ id: 1, y: 0, desde: { x: 0, z: 0 }, hasta: { x: 1, z: 0 }, fase: 0 }], mono),
    tigreGigante: crearTigre(tigre),
    minotauroGigante: crearMinotauro(minotauro),
    dragonGigante: crearDragon(matriz),
    cobraGigante: crearCobra(matriz, cobra),
    alebrijeGigante: crearAlebrije(matriz),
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
  const desde = new THREE.Vector3();
  /** A qué lado va (+1 o −1) y dónde estabas la última vez que cambiaste de bloque. */
  let lado = 1;
  let antesX = 0;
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
      const ave = especie !== 'canguroGigante' && especie !== 'monoGigante' && especie !== 'tigreGigante' && especie !== 'minotauroGigante';
      let rumboVa = Math.atan2(presa.x - pos.x, presa.z - pos.z);
      let cabeceoVa = -0.55;
      let sigue = 9;
      brinca.salto = 0;
      brinca.brinco = -1;
      if (g.fase === 'avisa') {
        // Su entrada: sube por un lado hasta tu altura, se planta ahí para que lo veas y, al acabar, va a por ti.
        const u = Math.min(g.t / GRANDE.aviso, 1);
        const sube = suavizar(u / 0.3);
        lado = 1;
        va.set(presa.x + LADO[especie], presa.y + (ave ? 2.2 : 0.9) + Math.sin(tiempo * 3) * 0.2 - 9 * (1 - sube), presa.z - FUERA - 5 * (1 - sube));
        cabeceoVa = -0.15;
        cobra.capucha = suavizar((u - 0.3) / 0.25); // la capucha, abierta antes de atacar
        brinca.brinco = u < 0.3 ? u / 0.3 : 0.45;
      } else if (g.fase === 'persigue') {
        // A tu lado, por detrás según subes y siempre a la vista: cuanto menos le falta para alcanzarte, más encima de ti está.
        const lejos = Math.min(g.hueco / GRANDE.atras, 1);
        if (Math.abs(presa.x - antesX) > 1.2) {
          lado = Math.sign(antesX - presa.x);
          antesX = presa.x;
        }
        const amaga = Math.sin(tiempo * 2.3) * 0.35 * lejos;
        va.set(presa.x + lado * LADO[especie] * lejos + amaga, presa.y + (ave ? ALTO : 0.1) - 1.5 * lejos + Math.sin(tiempo * 3.1) * 0.25 * lejos, presa.z - 0.7 - (FUERA - 0.7) * lejos);
        cabeceoVa = -0.35;
        if (!ave) {
          // El canguro, el mono, el tigre y el Minotauro, a brincos: se agachan y saltan hacia ti una y otra vez.
          const b = (tiempo * 1.15) % 1;
          brinca.brinco = b > 0.22 ? (b - 0.22) / 0.78 : -1;
          brinca.salto = b > 0.22 ? 4 * brinca.brinco * (1 - brinca.brinco) * 1.3 : 0;
        }
        sigue = 5.5;
      } else {
        // Desiste: se va hacia fuera y hacia arriba (el canguro y el mono, saltando abajo).
        const { t } = g;
        if (t < 0.05 || nuevo) desde.copy(pos);
        va.set(desde.x + 3 * t, desde.y + (ave ? 3.5 * t : 1.6 * t - 4.5 * t * t), desde.z - 7 * t);
        rumboVa = Math.PI;
        cabeceoVa = -0.25;
        brinca.brinco = 0.5;
      }
      if (nuevo) {
        pos.copy(va);
        rumbo = 0; // de cara a la pared
        antesX = presa.x;
        nuevo = false;
      }
      pos.lerp(va, 1 - Math.exp(-dt * sigue));
      const suave = 1 - Math.exp(-dt * 4);
      rumbo += giroCorto(rumbo, rumboVa) * suave;
      cabeceo += (cabeceoVa - cabeceo) * suave;
      if (ave) matriz.compose(pos, giro.setFromEuler(euler.set(cabeceo, rumbo, 0, 'YXZ')), tam.setScalar(TAMANO[especie]));
      else if (especie === 'monoGigante') Object.assign(mono, { x: pos.x, y: pos.y + brinca.salto, z: pos.z, rumbo, salta: brinca.brinco });
      else if (especie === 'tigreGigante') Object.assign(tigre, { x: pos.x, y: pos.y + brinca.salto, z: pos.z, rumbo, salta: brinca.brinco });
      else if (especie === 'minotauroGigante') Object.assign(minotauro, { x: pos.x, y: pos.y + brinca.salto, z: pos.z, rumbo, salta: brinca.brinco });
      else Object.assign(brinca, { x: pos.x, y: pos.y, z: pos.z, rumbo });
      vistas[especie].actualizar(tiempo);
      halo.position.set(pos.x, pos.y + (ave ? 0 : 1.4 + brinca.salto), pos.z + 1.3); // por detrás, sin teñirlo
      pintaHalo.opacity = (g.fase === 'seVa' ? Math.max(1 - g.t, 0) : 1) * (0.5 + 0.18 * Math.sin(tiempo * 7));
    },
  };
}
