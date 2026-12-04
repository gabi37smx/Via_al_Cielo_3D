/*
 * Los fragmentos de código de la torre. Solo DIBUJA: dónde están y qué pasa
 * al tocarlos lo deciden reglas/partida.ts. Los murciélagos, en murcielagos.ts.
 */
import * as THREE from 'three';
import type { Fragmento } from '../reglas/partida.ts';

/* ---------- Fragmentos de código ---------- */

function texturaCodigo(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#0b2a1a';
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = '#3dff8f';
  ctx.lineWidth = 6;
  ctx.strokeRect(6, 6, 116, 116);
  ctx.fillStyle = '#3dff8f';
  ctx.font = 'bold 64px Consolas, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('{ }', 64, 68);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function crearFragmentos(fragmentos: Fragmento[]) {
  const textura = texturaCodigo();
  const material = new THREE.MeshStandardMaterial({
    map: textura,
    emissiveMap: textura,
    emissive: 0xffffff,
    emissiveIntensity: 1.2,
    roughness: 0.4,
  });
  const geometria = new THREE.BoxGeometry(0.5, 0.5, 0.5);
  const grupo = new THREE.Group();
  grupo.name = 'fragmentos';
  const mallas = new Map<number, THREE.Mesh>();
  for (const f of fragmentos) {
    const m = new THREE.Mesh(geometria, material);
    m.position.set(f.x, f.y, f.z);
    m.castShadow = true;
    grupo.add(m);
    mallas.set(f.id, m);
  }

  return {
    grupo,
    /** Giran y flotan. */
    animar(tiempo: number) {
      for (const [id, m] of mallas) {
        const f = fragmentos.find((x) => x.id === id)!;
        m.rotation.set(0.4, tiempo * 1.8 + id, 0);
        m.position.y = f.y + Math.sin(tiempo * 2.5 + id) * 0.12;
      }
    },
    ocultar(id: number) {
      const m = mallas.get(id);
      if (m) m.visible = false;
    },
    mostrarTodos() {
      for (const m of mallas.values()) m.visible = true;
    },
  };
}
