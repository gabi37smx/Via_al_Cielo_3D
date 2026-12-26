/*
 * Lo que CAE del cielo alrededor de la cámara: los PÉTALOS DE CEREZO de Tokio
 * (decisión 128), el CONFETI de carnaval de Río (decisión 130) las flores de
 * JACARANDA de Sídney (decisión 140), el AZAHAR de Marrakech (decisión 144), la NIEVE de Moscú (decisión 146) y los POLVOS de Holi de la India (decisión 152) y los pétalos de CEMPASÚCHIL de México (decisión 153). Motas que
 * bajan despacio, meciéndose de lado a lado, en una caja que va con la cámara
 * (como la lluvia de Londres: las que salen por un lado vuelven a entrar por
 * el otro). Una sola llamada de dibujo. Solo se ven.
 */
import * as THREE from 'three';

/** Lo que mide la caja alrededor de la cámara (m). */
const CAJA = { ancho: 44, alto: 30 } as const;

interface Caida {
  nombre: string;
  cuantos: number;
  colores: readonly number[];
  /** Lo que mide cada mota (m). */
  tam: number;
  /** Su forma, en blanco, en un lienzo de 32 × 32. */
  forma: (ctx: CanvasRenderingContext2D) => void;
  /** Cómo caen (m/s): hacia abajo y llevadas por la brisa; y cuánto se mecen (m/s). */
  abajo: number;
  lado: number;
  vaiven: number;
}

function crearCaida(o: Caida) {
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#ffffff';
  o.forma(ctx);
  const pos = new Float32Array(o.cuantos * 3);
  const color = new Float32Array(o.cuantos * 3);
  const fase = new Float32Array(o.cuantos);
  const tonos = o.colores.map((x) => new THREE.Color(x));
  for (let i = 0; i < o.cuantos; i++) {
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
  const puntos = new THREE.Points(g, new THREE.PointsMaterial({ size: o.tam, map: new THREE.CanvasTexture(c), vertexColors: true, transparent: true, opacity: 0.95, alphaTest: 0.3, depthWrite: false }));
  puntos.name = o.nombre;
  puntos.frustumCulled = false;
  puntos.visible = false;
  /** Lo deja dentro de la caja centrada en `centro` (lo que sale por un lado entra por el otro). */
  const envolver = (x: number, centro: number, lado: number) => x - lado * Math.floor((x - centro) / lado + 0.5);
  /** Cuántos se mueven y se dibujan (la calidad gráfica, decisión 106). */
  let n = o.cuantos;
  let t = 0;

  return {
    objeto: puntos as THREE.Object3D,
    /** Cada fotograma: caen y se quedan alrededor de la cámara. `cuanto` 0: no caen (no se ven ni gastan). `viento`: lo que los lleva de lado (m/s, hacia +x). */
    actualizar(dt: number, camara: THREE.Vector3, cuanto: number, viento = 0) {
      puntos.visible = cuanto > 0.01;
      if (!puntos.visible) return;
      const paso = Math.min(dt, 0.1);
      t += paso;
      for (let i = 0; i < n; i++) {
        const f = fase[i]!;
        const mece = Math.sin(t * 1.6 + f) * o.vaiven;
        pos[i * 3] = envolver(pos[i * 3]! + (o.lado + mece + viento) * paso, camara.x, CAJA.ancho);
        pos[i * 3 + 1] = envolver(pos[i * 3 + 1]! - (o.abajo + Math.cos(t * 2.1 + f) * 0.35) * paso, camara.y, CAJA.alto);
        pos[i * 3 + 2] = envolver(pos[i * 3 + 2]! + Math.cos(t * 1.3 + f * 2) * o.vaiven * 0.6 * paso, camara.z, CAJA.ancho);
      }
      atr.needsUpdate = true;
    },
    /** Qué parte cae (0-1; la calidad gráfica, decisión 106). */
    cantidad(f: number) {
      n = Math.round(o.cuantos * Math.min(Math.max(f, 0), 1));
      g.setDrawRange(0, n);
    },
  };
}

/** Los pétalos de cerezo de Tokio: una gota redondeada con su muesca, en rosas. */
export function crearPetalos() {
  return crearCaida({
    nombre: 'petalos',
    cuantos: 420,
    colores: [0xffd0dc, 0xf8a8c0, 0xffe6ec],
    tam: 0.17,
    forma(ctx) {
      ctx.beginPath();
      ctx.moveTo(16, 30);
      ctx.bezierCurveTo(2, 22, 3, 5, 12, 3);
      ctx.lineTo(16, 8);
      ctx.lineTo(20, 3);
      ctx.bezierCurveTo(29, 5, 30, 22, 16, 30);
      ctx.fill();
    },
    abajo: 0.9,
    lado: 0.7,
    vaiven: 0.8,
  });
}

/** El confeti del carnaval de Río: papelitos inclinados de colores. */
export function crearConfeti() {
  return crearCaida({
    nombre: 'confeti-rio',
    cuantos: 360,
    colores: [0xffd23a, 0x2fc46a, 0x3a8cf0, 0xf0469a, 0xff7a2a, 0xa06af0],
    tam: 0.15,
    forma(ctx) {
      ctx.translate(16, 16);
      ctx.rotate(0.6);
      ctx.fillRect(-12, -7, 24, 14);
    },
    abajo: 1.1,
    lado: 0.5,
    vaiven: 1,
  });
}

/** Las flores moradas de las jacarandas de Sídney: campanitas, pocas y despacio. */
export function crearFloresJacaranda() {
  return crearCaida({
    nombre: 'flores-jacaranda',
    cuantos: 150,
    colores: [0xa884e0, 0x8f6ad2, 0xc4a8ee],
    tam: 0.16,
    forma(ctx) {
      ctx.beginPath();
      ctx.moveTo(13, 3);
      ctx.lineTo(19, 3);
      ctx.bezierCurveTo(20, 14, 22, 20, 30, 27);
      ctx.bezierCurveTo(20, 31, 12, 31, 2, 27);
      ctx.bezierCurveTo(10, 20, 12, 14, 13, 3);
      ctx.fill();
    },
    abajo: 0.8,
    lado: 0.9,
    vaiven: 0.8,
  });
}

/** El azahar de los naranjos de Marrakech: florecitas blancas de cinco pétalos, pocas y despacio. */
export function crearAzahar() {
  return crearCaida({
    nombre: 'azahar',
    cuantos: 130,
    colores: [0xfffaf0, 0xfff0d8, 0xffe4c8],
    tam: 0.14,
    forma(ctx) {
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        ctx.beginPath();
        ctx.ellipse(16 + Math.cos(a) * 8, 16 + Math.sin(a) * 8, 7, 4, a, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    abajo: 0.7,
    lado: 1.1,
    vaiven: 0.9,
  });
}

/** La nieve de Moscú (decisión 146): copos redondos y blandos, blancos y algo azulados, que caen rectos y despacio. */
export function crearNieveMoscu() {
  return crearCaida({
    nombre: 'nieve-moscu',
    cuantos: 220,
    colores: [0xffffff, 0xf0f6ff, 0xe4eefc],
    tam: 0.12,
    forma(ctx) {
      const g = ctx.createRadialGradient(16, 16, 0, 16, 16, 14);
      g.addColorStop(0, 'rgba(255,255,255,1)');
      g.addColorStop(0.6, 'rgba(255,255,255,0.9)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(16, 16, 14, 0, Math.PI * 2);
      ctx.fill();
    },
    abajo: 1.1,
    lado: 0.35,
    vaiven: 0.45,
  });
}

/** Los polvos de colores de Holi (decisión 152): nubecitas blandas de todos los colores que flotan y bajan muy despacio; la racha se las lleva. */
export function crearPolvosHoli() {
  return crearCaida({
    nombre: 'polvos-holi',
    cuantos: 260,
    colores: [0xf0308a, 0xffc21a, 0x22b8c8, 0x8a4ae0, 0x5cd050, 0xff7a2a],
    tam: 0.2,
    forma(ctx) {
      const g = ctx.createRadialGradient(16, 16, 0, 16, 16, 15);
      g.addColorStop(0, 'rgba(255,255,255,0.95)');
      g.addColorStop(0.5, 'rgba(255,255,255,0.6)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 32, 32);
    },
    abajo: 0.4,
    lado: 0.3,
    vaiven: 0.6,
  });
}

/** Los pétalos de cempasúchil de México (decisión 153): naranjas y amarillos, con el borde rizado; la racha se los lleva. */
export function crearPetalosCempasuchil() {
  return crearCaida({
    nombre: 'petalos-cempasuchil',
    cuantos: 240,
    colores: [0xff8a14, 0xffa826, 0xffc83a, 0xf46a10],
    tam: 0.15,
    forma(ctx) {
      ctx.beginPath();
      ctx.moveTo(16, 30);
      ctx.bezierCurveTo(6, 24, 1, 12, 5, 6);
      ctx.lineTo(10, 8);
      ctx.lineTo(16, 3);
      ctx.lineTo(22, 8);
      ctx.lineTo(27, 6);
      ctx.bezierCurveTo(31, 12, 26, 24, 16, 30);
      ctx.fill();
    },
    abajo: 0.7,
    lado: 0.6,
    vaiven: 0.8,
  });
}
