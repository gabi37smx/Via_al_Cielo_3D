/*
 * Los PÉTALOS DE CEREZO de Tokio (decisión 128): motas rosas que caen despacio,
 * meciéndose de lado a lado, alrededor de la cámara, en una caja que va con
 * ella (como la lluvia de Londres: las que salen por un lado vuelven a entrar
 * por el otro). Una sola llamada de dibujo. Solo se ven.
 */
import * as THREE from 'three';

/** Lo que mide la caja alrededor de la cámara (m) y cuántos pétalos hay. */
const CAJA = { ancho: 44, alto: 30 } as const;
const PETALOS = 420;
/** Cómo caen (m/s): hacia abajo y llevados por la brisa; y cuánto se mecen (m/s). */
const CAIDA = { abajo: 0.9, lado: 0.7, vaiven: 0.8 } as const;

/** La forma de un pétalo: una gota redondeada con su muesca. */
function texturaPetalo(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(16, 30);
  ctx.bezierCurveTo(2, 22, 3, 5, 12, 3);
  ctx.lineTo(16, 8);
  ctx.lineTo(20, 3);
  ctx.bezierCurveTo(29, 5, 30, 22, 16, 30);
  ctx.fill();
  return new THREE.CanvasTexture(c);
}

export function crearPetalos() {
  const pos = new Float32Array(PETALOS * 3);
  const color = new Float32Array(PETALOS * 3);
  const fase = new Float32Array(PETALOS);
  const tonos = [0xffd0dc, 0xf8a8c0, 0xffe6ec].map((c) => new THREE.Color(c));
  for (let i = 0; i < PETALOS; i++) {
    pos[i * 3] = (Math.random() - 0.5) * CAJA.ancho;
    pos[i * 3 + 1] = (Math.random() - 0.5) * CAJA.alto;
    pos[i * 3 + 2] = (Math.random() - 0.5) * CAJA.ancho;
    fase[i] = Math.random() * Math.PI * 2;
    tonos[i % tonos.length]!.toArray(color, i * 3);
  }
  const g = new THREE.BufferGeometry();
  const atr = new THREE.BufferAttribute(pos, 3);
  atr.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('position', atr);
  g.setAttribute('color', new THREE.BufferAttribute(color, 3));
  const puntos = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.17, map: texturaPetalo(), vertexColors: true, transparent: true, opacity: 0.95, alphaTest: 0.3, depthWrite: false }));
  puntos.name = 'petalos';
  puntos.frustumCulled = false;
  puntos.visible = false;
  /** Lo deja dentro de la caja centrada en `c` (lo que sale por un lado entra por el otro). */
  const envolver = (x: number, c: number, lado: number) => x - lado * Math.floor((x - c) / lado + 0.5);
  /** Cuántos se mueven y se dibujan (la calidad gráfica, decisión 106). */
  let n = PETALOS;
  let t = 0;

  return {
    objeto: puntos as THREE.Object3D,
    /** Cada fotograma: caen y se quedan alrededor de la cámara. `cuanto` 0: no caen (no se ven ni gastan). */
    actualizar(dt: number, camara: THREE.Vector3, cuanto: number) {
      puntos.visible = cuanto > 0.01;
      if (!puntos.visible) return;
      const paso = Math.min(dt, 0.1);
      t += paso;
      for (let i = 0; i < n; i++) {
        const f = fase[i]!;
        const mece = Math.sin(t * 1.6 + f) * CAIDA.vaiven;
        pos[i * 3] = envolver(pos[i * 3]! + (CAIDA.lado + mece) * paso, camara.x, CAJA.ancho);
        pos[i * 3 + 1] = envolver(pos[i * 3 + 1]! - (CAIDA.abajo + Math.cos(t * 2.1 + f) * 0.35) * paso, camara.y, CAJA.alto);
        pos[i * 3 + 2] = envolver(pos[i * 3 + 2]! + Math.cos(t * 1.3 + f * 2) * CAIDA.vaiven * 0.6 * paso, camara.z, CAJA.ancho);
      }
      atr.needsUpdate = true;
    },
    /** Qué parte de los pétalos cae (0-1; la calidad gráfica, decisión 106). */
    cantidad(f: number) {
      n = Math.round(PETALOS * Math.min(Math.max(f, 0), 1));
      g.setDrawRange(0, n);
    },
  };
}
