/*
 * La LLOVIZNA de Londres (decisión 065): rayitas finas y claras que caen un
 * poco inclinadas alrededor de la cámara, en una caja que va con ella (las
 * que salen por un lado vuelven a entrar por el otro). Una sola llamada de
 * dibujo. Solo se ve: no moja ni resbala. Sin sonido (Gabi no quiere ruido
 * de fondo, decisión 056).
 */
import * as THREE from 'three';

/** Lo que mide la caja de la lluvia alrededor de la cámara (m) y cuántas gotas hay. */
const CAJA = { ancho: 60, alto: 36 } as const;
const GOTAS = 1600;
/** Cómo cae (m/s) y lo larga que se ve cada gota (m). */
const CAIDA = { abajo: 12, lado: 1.6, largo: 0.8 } as const;

export function crearLluvia() {
  const pos = new Float32Array(GOTAS * 6);
  const gotas = new Float32Array(GOTAS * 3);
  for (let i = 0; i < GOTAS; i++) {
    gotas[i * 3] = (Math.random() - 0.5) * CAJA.ancho;
    gotas[i * 3 + 1] = (Math.random() - 0.5) * CAJA.alto;
    gotas[i * 3 + 2] = (Math.random() - 0.5) * CAJA.ancho;
  }
  const g = new THREE.BufferGeometry();
  const atr = new THREE.BufferAttribute(pos, 3);
  atr.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('position', atr);
  const lineas = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xd8e0e8, transparent: true, opacity: 0.4, depthWrite: false }));
  lineas.name = 'lluvia';
  lineas.frustumCulled = false;
  lineas.visible = false;
  // La raya de cada gota: hacia arriba y un poco contra el viento (la dirección de la caída).
  const v = Math.hypot(CAIDA.abajo, CAIDA.lado);
  const rx = (CAIDA.lado / v) * CAIDA.largo;
  const ry = (CAIDA.abajo / v) * CAIDA.largo;
  /** Lo deja dentro de la caja centrada en `c` (lo que sale por un lado entra por el otro). */
  const envolver = (x: number, c: number, lado: number) => x - lado * Math.floor((x - c) / lado + 0.5);
  /** Cuántas gotas se mueven y se dibujan (la calidad gráfica, decisión 106). */
  let n = GOTAS;

  return {
    objeto: lineas as THREE.Object3D,
    /** Cada fotograma: cae y se queda alrededor de la cámara. `cuanto` (0-1): 0, no llueve (no se ve ni gasta). */
    actualizar(dt: number, camara: THREE.Vector3, cuanto: number) {
      lineas.visible = cuanto > 0.01;
      if (!lineas.visible) return;
      (lineas.material as THREE.LineBasicMaterial).opacity = 0.4 * cuanto;
      const paso = Math.min(dt, 0.1);
      for (let i = 0; i < n; i++) {
        const x = envolver(gotas[i * 3]! + CAIDA.lado * paso, camara.x, CAJA.ancho);
        const y = envolver(gotas[i * 3 + 1]! - CAIDA.abajo * paso, camara.y, CAJA.alto);
        const z = envolver(gotas[i * 3 + 2]!, camara.z, CAJA.ancho);
        gotas[i * 3] = x;
        gotas[i * 3 + 1] = y;
        gotas[i * 3 + 2] = z;
        pos.set([x, y, z, x - rx, y + ry, z], i * 6);
      }
      atr.needsUpdate = true;
    },
    /** Qué parte de las gotas cae (0-1; la calidad gráfica, decisión 106). */
    cantidad(f: number) {
      n = Math.round(GOTAS * Math.min(Math.max(f, 0), 1));
      g.setDrawRange(0, n * 2);
    },
  };
}
