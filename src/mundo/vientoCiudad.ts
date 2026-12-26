/*
 * El VIENTO de las ciudades que se ve (decisión 152): rayas claras y
 * finas que cruzan la fachada hacia donde empuja, alrededor de quien sube. En
 * el aviso, pocas y despacio; al soplar, muchas y deprisa. (Los polvos de
 * Holi y las cintas también se van hacia ese lado.) Una llamada de dibujo.
 */
import * as THREE from 'three';
import type { Racha } from '../reglas/vientoCiudad.ts';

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
