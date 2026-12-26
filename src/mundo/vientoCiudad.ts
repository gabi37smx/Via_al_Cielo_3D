/*
 * El VIENTO de las ciudades que se ve (decisión 152): rayas claras y
 * finas que cruzan la fachada hacia donde empuja, alrededor de quien sube. En
 * el aviso, pocas y despacio; al soplar, muchas y deprisa. (Los polvos de
 * Holi y las cintas también se van hacia ese lado.) Una llamada de dibujo.
 */
import * as THREE from 'three';
import type { Racha } from '../reglas/vientoCiudad.ts';
import { barra, juntar, mate } from './formas.ts';

const CUANTAS = 46;
/** La zona por la que cruzan, alrededor de quien sube (m): a los lados, arriba y abajo, y por delante de la pared. */
const ZONA = { ancho: 26, alto: 13, fondo: 5 } as const;

export function crearRayasDeViento() {
  const g = new THREE.PlaneGeometry(1, 1);
  const pinta = new THREE.MeshBasicMaterial({ color: 0xfffaf0, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const malla = new THREE.InstancedMesh(g, pinta, CUANTAS);
  malla.name = 'rayas-viento';
  malla.frustumCulled = false;
  malla.visible = false;
  const rayas = Array.from({ length: CUANTAS }, () => ({ x: Math.random(), y: Math.random(), z: Math.random(), l: 1.4 + Math.random() * 2.6, v: 0.75 + Math.random() * 0.5 }));
  const m = new THREE.Matrix4();
  let hay = 0;
  return {
    objeto: malla as THREE.Object3D,
    /** `racha`: la de donde está `yo` (null: aquí no sopla). */
    actualizar(dt: number, racha: Racha | null, yo: { x: number; y: number; z: number }) {
      const quiere = !racha || racha.fase === 'calma' ? 0 : racha.fase === 'avisa' ? 0.3 * racha.q : 0.75;
      hay += (quiere - hay) * (1 - Math.exp(-dt * 6));
      malla.visible = hay > 0.02;
      if (!malla.visible) return;
      pinta.opacity = hay;
      const rapidez = racha && racha.fase !== 'calma' ? racha.sentido * (racha.fase === 'avisa' ? 5 : 19) : 0;
      rayas.forEach((r, i) => {
        r.x = (((r.x + (rapidez * r.v * dt) / ZONA.ancho) % 1) + 1) % 1;
        // Se afinan al entrar y al salir.
        const q = Math.sin(Math.PI * r.x);
        m.makeScale(r.l * (0.4 + q * 0.6), 0.035 * q, 1).setPosition(yo.x + (r.x - 0.5) * ZONA.ancho, yo.y + 1 + (r.y - 0.5) * ZONA.alto, yo.z - 0.2 - r.z * ZONA.fondo);
        malla.setMatrixAt(i, m);
      });
      malla.instanceMatrix.needsUpdate = true;
    },
  };
}

/** Las CINTAS de los lados del tramo del viento: cuelgan en calma; en la racha, se van hacia donde empuja (y ya un poco en el aviso). `sinPalo`: las primeras, que cuelgan de otra cosa. */
export function crearCintas(sitios: readonly { x: number; y: number; z: number; tam: number }[], colores: readonly number[], colorPalo: number, sinPalo = 0): { grupo: THREE.Group; actualizar(tiempo: number, racha: Racha | null): void } {
  const TROZOS = 7;
  const LARGO = 0.36;
  const cinta = new THREE.PlaneGeometry(0.5, LARGO + 0.02).translate(0, -LARGO / 2, 0);
  const malla = new THREE.InstancedMesh(cinta, new THREE.MeshStandardMaterial({ roughness: 0.7, side: THREE.DoubleSide }), sitios.length * TROZOS);
  malla.frustumCulled = false;
  const c = new THREE.Color();
  sitios.forEach((_, i) => {
    for (let k = 0; k < TROZOS; k++) malla.setColorAt(i * TROZOS + k, c.setHex(colores[(i + (k > 4 ? 1 : 0)) % colores.length]!));
  });
  // El palo de cada cinta.
  const palos = sitios.slice(sinPalo).map((s) => barra([s.x, s.y, s.z + 0.45], [s.x, s.y, s.z - 0.25], 0.035));
  const grupo = new THREE.Group();
  grupo.add(malla);
  if (palos.length > 0) grupo.add(new THREE.Mesh(juntar(palos), mate(colorPalo)));
  const m = new THREE.Matrix4();
  const pos = new THREE.Vector3();
  const giro = new THREE.Quaternion();
  const euler = new THREE.Euler();
  const tam = new THREE.Vector3();
  let va = 0;
  let antes = 0;
  return {
    grupo,
    actualizar(tiempo, racha) {
      const quiere = !racha || racha.fase === 'calma' ? 0 : racha.sentido * (racha.fase === 'avisa' ? 0.55 * racha.q : 1.42);
      const dt = Math.min(Math.max(tiempo - antes, 0), 0.1);
      antes = tiempo;
      va += (quiere - va) * (1 - Math.exp(-dt * 7));
      const fuerza = Math.abs(va);
      sitios.forEach((s, i) => {
        pos.set(s.x, s.y, s.z);
        for (let k = 0; k < TROZOS; k++) {
          const a = va * (0.75 + 0.25 * Math.min(k / 3, 1)) + Math.sin(tiempo * (3 + fuerza * 9) - k * 0.9 + i) * (0.07 + fuerza * 0.16);
          giro.setFromEuler(euler.set(0, 0, a));
          malla.setMatrixAt(i * TROZOS + k, m.compose(pos, giro, tam.setScalar(s.tam)));
          pos.x += Math.sin(a) * LARGO * s.tam;
          pos.y -= Math.cos(a) * LARGO * s.tam;
        }
      });
      malla.instanceMatrix.needsUpdate = true;
    },
  };
}
