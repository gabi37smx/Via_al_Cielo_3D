/*
 * El MÉXICO que se ve (decisión 153): CHICHÉN ITZÁ la tarde del Hanal Pixán, el
 * Día de Muertos maya. La PIRÁMIDE DE KUKULCÁN, de caliza clara, con sus
 * cuerpos de tableros hundidos y grecas en relieve, la gran escalera entre las
 * dos alfardas, por las que baja la serpiente de luz (los triángulos de sol
 * del equinoccio) hasta las dos cabezas de piedra del pie; las terrazas con
 * velas y braseros encendidos; y, arriba, el templo y el PORTAL HACIA CANADÁ.
 * Abajo, la EXPLANADA: la calzada blanca con sus caminos de cempasúchil, los
 * altares, el papel picado, el mercado, el Templo de los Guerreros con sus
 * columnas, el juego de pelota, el muro de las calaveras, la ceiba y el cenote,
 * con la selva alrededor.
 *
 * Por código y de diseño propio, inspirado en los sitios de verdad. Todo sale
 * de las medidas de reglas/mexico.ts, y lo dibujado queda por dentro de lo que
 * choca (decisión 126); solo lo blando y menudo (cintas, papel, flores) sale un
 * poco.
 *
 * Marco de México: y = 0 el suelo (3060 m), el origen bajo la pirámide; se sube por −z.
 */
import * as THREE from 'three';
import { crearAzar, entre } from '../reglas/azar.ts';
import { TORRES } from '../reglas/madrid.ts';
import {
  ALFARDA,
  ALTAR,
  ALTARES,
  ALTO_KUKULCAN,
  BANCOS_MEXICO,
  BANCO_MEXICO,
  BORDES_MEXICO,
  BRASERO,
  BRASEROS,
  CALAVERAS,
  CEIBA,
  CENOTE,
  CENTRO_MEXICO,
  CHAC_MOOL,
  COLUMNAS_GUERREROS,
  COLUMNAS_TEMPLO,
  COLUMNA_GUERRERO,
  COLUMNA_TEMPLO,
  FILAS_PAPEL,
  GUERREROS,
  PALMERAS_MEXICO,
  PALMERA_MEXICO,
  PARTES_KUKULCAN,
  PELOTA,
  PILARES_GUERREROS,
  PORTAL_CANADA,
  PORTAL_LLEGADA_MEXICO,
  POSTE_PAPEL,
  PUESTOS_MEXICO,
  PUESTO_MEXICO,
  SERPIENTE,
  SUELO_MEXICO,
  TEMPLO_KUKULCAN,
  caraKukulcan,
  zCaraSalienteKukulcan,
  type Kukulcan,
} from '../reglas/mexico.ts';
import { PORTAL, type FaseApertura } from '../reglas/puerta.ts';
import type { Racha } from '../reglas/vientoCiudad.ts';
import { barra, caja, encimaDe, fundir, juntar, lienzo, mate } from './formas.ts';
import { VERDES_SELVA, crearCieloDeTarde, crearVistasMexico, geoCopa } from './mexicoLejos.ts';
import { conSombra, crearLote, juntarConUv, motas, pared, piso, texturaLosas, type Lote } from './muros.ts';
import { crearPortal } from './puerta.ts';
import { crearCielo } from './valencia.ts';
import { crearCintas } from './vientoCiudad.ts';

const PIEDRA = 0xd8caa6;
const PIEDRA_CLARA = 0xeadfc2;
const PIEDRA_OSCURA = 0xa8987a;
const ROJO = 0xa83a28;
const JADE = 0x2fb89a;
const HUECO = 0x2e211c;
const MADERA = 0x7a5030;
const CERA = 0xfff2d4;
/** Los colores de la fiesta: el papel picado, las telas y las flores. */
export const FIESTA = [0xe8308a, 0xffa81e, 0x24b8c0, 0x8a3ad0, 0x5cc040, 0xf0502a] as const;
const CEMPASUCHIL = [0xff8a14, 0xffa826, 0xffc22e] as const;

/* ---------- La luz de las velas ---------- */

/** Las velas y los fuegos: la cera va en el lote; las llamas, que no necesitan luz, en otra malla; y un resplandor en cada una. */
interface Fuegos {
  /** Una vela de `alto` m, de pie en (x, y, z). `r`: su grueso; `brillo`: lo que mide su resplandor (m; 0, sin él). */
  vela(x: number, y: number, z: number, alto?: number, r?: number, brillo?: number): void;
  /** Una llama grande (la de un brasero). */
  hoguera(x: number, y: number, z: number, r: number): void;
  llamas: THREE.BufferGeometry[];
  brillos: [number, number, number, number][];
}
function crearFuegos(l: Lote): Fuegos {
  const llamas: THREE.BufferGeometry[] = [];
  const brillos: [number, number, number, number][] = [];
  const llama = (x: number, y: number, z: number, r: number, h: number) => llamas.push(new THREE.OctahedronGeometry(1, 0).scale(r, h / 2, r).translate(x, y + h / 2, z));
  return {
    llamas,
    brillos,
    vela(x, y, z, alto = 0.2, r = 0.035, brillo = 0.9) {
      l.pon(CERA, new THREE.CylinderGeometry(r, r * 1.05, alto, 6, 1, true).translate(x, y + alto / 2, z), new THREE.CircleGeometry(r, 6).rotateX(-Math.PI / 2).translate(x, y + alto, z));
      llama(x, y + alto + 0.01, z, r * 0.55, 0.1);
      if (brillo > 0) brillos.push([x, y + alto + 0.06, z, brillo]);
    },
    hoguera(x, y, z, r) {
      for (let k = 0; k < 5; k++) llama(x + Math.cos(k * 1.257) * r * 0.45, y, z + Math.sin(k * 1.257) * r * 0.45, r * 0.34, r * (1.3 + (k % 2) * 0.5));
      llama(x, y, z, r * 0.42, r * 2.4);
      brillos.push([x, y + r, z, 4.6]);
    },
  };
}

/** Las llamas y sus resplandores, que tiemblan. */
function pintarFuegos(f: Fuegos): { grupo: THREE.Group; actualizar(tiempo: number): void } {
  const grupo = new THREE.Group();
  const llamas = new THREE.Mesh(juntar(f.llamas), new THREE.MeshBasicMaterial({ color: 0xffd060 }));
  const halo = lienzo(
    64,
    64,
    (ctx) => {
      const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, 'rgba(255,214,130,0.85)');
      g.addColorStop(0.25, 'rgba(255,164,66,0.34)');
      g.addColorStop(1, 'rgba(255,130,40,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 64, 64);
    },
    false,
  );
  grupo.add(llamas);
  // Los pequeños y los grandes, en dos nubes de puntos (el tamaño es del material).
  const pintas = [false, true].map((grande) => {
    const suyos = f.brillos.filter((b) => b[3] > 2 === grande);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(suyos.flatMap(([x, y, z]) => [x, y, z]), 3));
    const p = new THREE.PointsMaterial({ map: halo, size: grande ? 4.6 : 1, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: true });
    grupo.add(new THREE.Points(g, p));
    return p;
  });
  return {
    grupo,
    actualizar(tiempo) {
      const t = 0.86 + Math.sin(tiempo * 9.1) * 0.07 + Math.sin(tiempo * 5.3 + 1) * 0.07;
      pintas.forEach((p) => (p.opacity = t));
      (llamas.material as THREE.MeshBasicMaterial).color.setRGB(1, 0.62 + t * 0.12, 0.22 + t * 0.06);
    },
  };
}

/* ---------- Texturas ---------- */

/** Sillares de caliza: hiladas de `alto` píxeles, con piezas de anchos distintos. */
function sillares(ctx: CanvasRenderingContext2D, azar: () => number, w: number, y0: number, y1: number, alto: number, tono: number): void {
  for (let y = y0, f = 0; y < y1 - 1; y += alto, f++) {
    let x = 0;
    while (x < w) {
      const q = Math.min(alto * (1.1 + azar() * 1.3), w - x);
      const ancho = w - x - q < alto * 0.7 ? w - x : q;
      ctx.fillStyle = `hsl(${38 + azar() * 8} ${22 + azar() * 16}% ${tono + (azar() - 0.5) * 13}%)`;
      ctx.beginPath();
      ctx.roundRect(x + 1, y + 1, ancho - 2, Math.min(alto, y1 - y) - 2, 4);
      ctx.fill();
      x += ancho;
    }
  }
}

/** Una GRECA maya (el escalón y la voluta), en un cuadro de `s` píxeles. */
function greca(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, izquierda: boolean): void {
  ctx.save();
  ctx.translate(x + (izquierda ? s : 0), y);
  ctx.scale(izquierda ? -s / 8 : s / 8, s / 8);
  // La escalera de abajo y la voluta cuadrada de arriba.
  for (const [a, b, w, h] of [[0, 7, 8, 1], [1, 6, 7, 1], [2, 5, 6, 1], [3, 4, 5, 1], [7, 1, 1, 4], [2, 0, 6, 1], [2, 0, 1, 3], [2, 2, 4, 1]] as const) ctx.fillRect(a, b, w, h);
  ctx.restore();
}

/** La cara de un cuerpo (19 × 19 m): dos pisos; en cada uno, el talud de sillares, los tableros hundidos con sus grecas y la moldura. */
const texturaCuerpo = () =>
  lienzo(1024, 1024, (ctx) => {
    const azar = crearAzar(2101);
    ctx.fillStyle = '#8f8064';
    ctx.fillRect(0, 0, 1024, 1024);
    for (const y0 of [0, 512]) {
      sillares(ctx, azar, 1024, y0, y0 + 512, 32, 74);
      // La moldura de arriba, que sobresale: clara, con su sombra debajo.
      ctx.fillStyle = '#efe4c6';
      ctx.fillRect(0, y0 + 14, 1024, 34);
      ctx.fillStyle = 'rgba(70,48,30,0.5)';
      ctx.fillRect(0, y0 + 48, 1024, 12);
      // Los tableros: hundidos, así que la sombra cae arriba y a un lado y la luz da en el canto de abajo.
      for (let k = 0; k < 4; k++) {
        const x = 26 + k * 256;
        const [w, h, y] = [204, 210, y0 + 92];
        ctx.fillStyle = '#b9a47e';
        ctx.fillRect(x, y, w, h);
        ctx.fillStyle = 'rgba(66,44,28,0.62)';
        ctx.fillRect(x, y, w, 16);
        ctx.fillRect(x, y, 12, h);
        ctx.fillStyle = '#f4ead0';
        ctx.fillRect(x, y + h - 7, w, 7);
        ctx.fillRect(x + w - 6, y, 6, h);
        // La greca, con su sombra: el relieve.
        const s = 150;
        ctx.fillStyle = 'rgba(80,56,36,0.7)';
        greca(ctx, x + 33, y + 36, s, k % 2 === 1);
        ctx.fillStyle = k % 2 ? '#e6d8b4' : '#dccba2';
        greca(ctx, x + 28, y + 31, s, k % 2 === 1);
      }
      // Un filete de estuco rojo, gastado: lo que queda de la pintura.
      for (let x = 0; x < 1024; x += 8) {
        ctx.fillStyle = `rgba(168,58,40,${0.25 + azar() * 0.4})`;
        ctx.fillRect(x, y0 + 322, 8, 12);
      }
    }
    // Los chorretones de la lluvia y el musgo de las juntas.
    for (let i = 0; i < 46; i++) {
      const [x, y, h] = [azar() * 1010, azar() * 800, 90 + azar() * 200];
      const g = ctx.createLinearGradient(0, y, 0, y + h);
      g.addColorStop(0, 'rgba(74,66,50,0.3)');
      g.addColorStop(1, 'rgba(74,66,50,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x, y, 6 + azar() * 18, h);
    }
    motas(ctx, azar, 1024, 240, ['rgba(110,126,66,0.2)', 'rgba(255,248,224,0.18)'], [3, 16]);
    motas(ctx, azar, 1024, 700, ['rgba(90,74,52,0.25)'], [1, 3]);
  });

/** La gran escalera (8 × 8 m): 16 peldaños, cada uno con la huella clara y la contrahuella en sombra. */
const texturaEscalera = () =>
  lienzo(512, 512, (ctx) => {
    const azar = crearAzar(2102);
    for (let k = 0; k < 16; k++) {
      const y = k * 32;
      sillares(ctx, azar, 512, y, y + 32, 32, 70);
      const g = ctx.createLinearGradient(0, y, 0, y + 32);
      g.addColorStop(0, 'rgba(255,248,224,0.75)');
      g.addColorStop(0.24, 'rgba(255,248,224,0.55)');
      g.addColorStop(0.28, 'rgba(60,40,26,0.55)');
      g.addColorStop(1, 'rgba(60,40,26,0.12)');
      ctx.fillStyle = g;
      ctx.fillRect(0, y, 512, 32);
    }
    motas(ctx, azar, 512, 260, ['rgba(90,74,52,0.25)', 'rgba(110,126,66,0.18)'], [1, 6]);
  });

/** La tierra de la explanada (14 × 14 m): clara, con calvas de hierba. */
const texturaTierra = () =>
  lienzo(512, 512, (ctx) => {
    const azar = crearAzar(2103);
    ctx.fillStyle = '#b8a878';
    ctx.fillRect(0, 0, 512, 512);
    const manchas = (n: number, tonos: readonly string[], r0: number, r1: number) => {
      for (let i = 0; i < n; i++) {
        const [x, y, r] = [azar() * 512, azar() * 512, r0 + azar() * (r1 - r0)];
        ctx.fillStyle = tonos[i % tonos.length]!;
        for (const dx of [0, 512, -512]) for (const dy of [0, 512, -512]) {
          ctx.beginPath();
          ctx.ellipse(x + dx, y + dy, r, r * 0.7, i, 0, 7);
          ctx.fill();
        }
      }
    };
    manchas(60, ['rgba(112,132,66,0.3)', 'rgba(130,144,74,0.26)', 'rgba(214,196,150,0.3)'], 24, 76);
    manchas(900, ['rgba(92,120,54,0.55)', 'rgba(132,150,70,0.5)', 'rgba(222,206,166,0.4)'], 1.5, 5);
  });

/** Los pétalos de los caminos (2 × 2 m), con el fondo transparente. */
const texturaPetalos = () =>
  lienzo(256, 256, (ctx) => {
    const azar = crearAzar(2104);
    for (let i = 0; i < 620; i++) {
      const x = 128 + (azar() + azar() - 1) * 118;
      ctx.fillStyle = ['#ff8a14', '#ffab2a', '#ffc83a', '#f0700e'][i % 4]!;
      ctx.beginPath();
      ctx.ellipse(x, azar() * 256, 9, 5.5, azar() * 6, 0, 7);
      ctx.fill();
    }
  });

/** El papel picado: cuatro banderas con sus recortes (calavera, flor, pájaro y corazón). Blanco: el color lo pone cada una. */
const texturaPapel = () =>
  lienzo(
    512,
    128,
    (ctx) => {
      for (let k = 0; k < 4; k++) {
        ctx.save();
        ctx.translate(k * 128, 0);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(4, 0, 120, 112);
        for (let i = 0; i < 6; i++) {
          ctx.beginPath();
          ctx.arc(14 + i * 20, 112, 10, 0, 7);
          ctx.fill();
        }
        ctx.globalCompositeOperation = 'destination-out';
        const hueco = (x: number, y: number, rx: number, ry: number, a = 0) => {
          ctx.beginPath();
          ctx.ellipse(x, y, rx, ry, a, 0, 7);
          ctx.fill();
        };
        for (let i = 0; i < 6; i++) hueco(14 + i * 20, 104, 4, 5), hueco(14 + i * 20, 10, 5, 3);
        if (k === 0) {
          // La calavera: los ojos, la nariz y los dientes; alrededor, el arco.
          hueco(48, 46, 11, 12), hueco(80, 46, 11, 12), hueco(64, 65, 5, 7);
          for (let i = 0; i < 5; i++) ctx.fillRect(42 + i * 10, 78, 5, 11);
          for (let i = 0; i < 9; i++) hueco(64 + Math.cos(3.3 + i * 0.35) * 46, 56 + Math.sin(3.3 + i * 0.35) * 32, 4, 4);
        } else if (k === 1) {
          for (let i = 0; i < 8; i++) hueco(64 + Math.cos(i * 0.785) * 24, 56 + Math.sin(i * 0.785) * 24, 14, 6, i * 0.785);
          for (const [x, y] of [[20, 30], [108, 30], [20, 84], [108, 84]] as const) hueco(x, y, 8, 8);
        } else if (k === 2) {
          hueco(60, 60, 26, 10, -0.3), hueco(88, 44, 9, 8), hueco(46, 40, 20, 6, 0.9), hueco(28, 74, 16, 4, -0.6);
          for (const [x, y] of [[104, 78], [92, 86], [106, 28], [18, 34]] as const) hueco(x, y, 6, 6);
        } else {
          hueco(50, 50, 15, 14), hueco(78, 50, 15, 14);
          ctx.beginPath();
          ctx.moveTo(37, 57);
          ctx.lineTo(91, 57);
          ctx.lineTo(64, 90);
          ctx.fill();
          for (const x of [18, 110]) for (const y of [30, 56, 82]) hueco(x, y, 6, 8);
        }
        ctx.restore();
      }
    },
    false,
  );

/** El muro de las calaveras (4 × 1,8 m): tres filas en relieve, cada una en su hueco. */
const texturaCalaveras = () =>
  lienzo(512, 230, (ctx) => {
    const azar = crearAzar(2105);
    ctx.fillStyle = '#a89674';
    ctx.fillRect(0, 0, 512, 230);
    for (let f = 0; f < 3; f++)
      for (let c = 0; c < 8; c++) {
        const [x, y] = [c * 64 + 32, 38 + f * 70];
        ctx.fillStyle = 'rgba(60,40,26,0.55)';
        ctx.fillRect(x - 29, y - 32, 58, 64);
        ctx.fillStyle = `hsl(42 34% ${72 + azar() * 9}%)`;
        ctx.beginPath();
        ctx.ellipse(x + 1, y - 6, 24, 22, 0, 0, 7);
        ctx.fill();
        ctx.fillRect(x - 14, y + 8, 30, 20);
        ctx.fillStyle = '#4a3222';
        for (const s of [-1, 1]) {
          ctx.beginPath();
          ctx.ellipse(x + 1 + s * 10, y - 6, 6.5, 7, 0, 0, 7);
          ctx.fill();
        }
        ctx.fillRect(x - 1, y + 4, 5, 6);
        for (let i = 0; i < 4; i++) ctx.fillRect(x - 11 + i * 7, y + 15, 2.5, 12);
      }
    motas(ctx, azar, 512, 160, ['rgba(90,74,52,0.25)'], [1, 4]);
  });

/** El agua del cenote: honda y oscura en el medio, turquesa en la orilla. */
const texturaCenote = () =>
  lienzo(
    256,
    256,
    (ctx) => {
      const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
      for (const [q, c] of [[0, '#063244'], [0.45, '#0b5a68'], [0.8, '#1e9a94'], [1, '#6ad0b8']] as const) g.addColorStop(q, c);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = 'rgba(220,255,240,0.16)';
      ctx.lineWidth = 2;
      for (const r of [34, 62, 88, 108]) {
        ctx.beginPath();
        ctx.arc(128, 128, r, r, r + 4.4);
        ctx.stroke();
      }
    },
    false,
  );

/* ---------- La pirámide ---------- */

/** Las caras de los cuatro cuerpos, la escalera y los suelos de las terrazas. */
function crearCuerpos(): THREE.Object3D[] {
  const caras: THREE.BufferGeometry[] = [];
  const escalera: THREE.BufferGeometry[] = [];
  const suelos: THREE.BufferGeometry[] = [];
  const e = 0.04; // siempre por dentro de lo que choca
  for (const p of PARTES_KUKULCAN) {
    const w = p.w - e;
    // La de delante, en dos: entre medias va la escalera. (Cada pared mira a la izquierda de quien va de a a b.)
    const a = ALFARDA.x0;
    caras.push(pared(w, -w, a, -w, p.h0, p.h1, [19, 19]), pared(-a, -w, -w, -w, p.h0, p.h1, [19, 19]));
    caras.push(pared(-w, -w, -w, w, p.h0, p.h1, [19, 19]), pared(-w, w, w, w, p.h0, p.h1, [19, 19]), pared(w, w, w, -w, p.h0, p.h1, [19, 19]));
    escalera.push(pared(a, -w, -a, -w, p.h0, p.h1, [8, 8]));
    suelos.push(piso(-p.w, p.w, -p.w, p.w, p.h1, 8));
  }
  const de = (g: THREE.BufferGeometry[], m: THREE.MeshStandardMaterialParameters) => conSombra(new THREE.Mesh(juntarConUv(g), new THREE.MeshStandardMaterial({ roughness: 0.95, ...m })));
  const terrazas = de(suelos, { map: texturaLosas(), color: 0xe8dcc0 });
  terrazas.castShadow = false;
  return [de(caras, { map: texturaCuerpo() }), de(escalera, { map: texturaEscalera() }), terrazas];
}

/** Una CABEZA DE SERPIENTE emplumada, de piedra, con la boca abierta hacia −z; cabe en `mx` × `alto` × `mz`. */
function cabezaDeSerpiente(l: Lote, x: number, z: number, mx: number, mz: number, alto: number): void {
  const P = (color: number, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => l.pon(color, caja(x + x0 * mx, x + x1 * mx, y0 * alto, y1 * alto, z + z0 * mz, z + z1 * mz));
  // La mandíbula, la garganta roja, el morro y el cráneo.
  P(PIEDRA, -0.86, 0.86, 0, 0.24, -1, 1);
  P(ROJO, -0.7, 0.7, 0.24, 0.52, -0.3, 0.9);
  P(PIEDRA_CLARA, -0.9, 0.9, 0.52, 0.8, -1, 1);
  P(PIEDRA, -0.96, 0.96, 0.2, 1, -0.1, 1);
  P(PIEDRA_CLARA, -0.62, 0.62, 0.8, 0.9, -0.94, -0.1);
  // La lengua partida, los colmillos y los dientes.
  l.pon(0xc83a2a, caja(x - 0.2 * mx, x + 0.2 * mx, 0.25 * alto, 0.31 * alto, z - 0.96 * mz, z));
  for (const s of [-1, 1]) {
    l.pon(0xfff6e0, new THREE.ConeGeometry(0.1 * mx, 0.24 * alto, 5).rotateX(Math.PI).translate(x + s * 0.7 * mx, 0.42 * alto, z - 0.86 * mz));
    for (let k = 0; k < 4; k++) l.pon(0xfff6e0, caja(x + s * 0.78 * mx - 0.07, x + s * 0.78 * mx + 0.07, 0.42 * alto, 0.52 * alto, z - (0.66 - k * 0.15) * mz, z - (0.58 - k * 0.15) * mz));
    // El ojo de obsidiana, con la ceja, y las volutas de la nariz.
    l.pon(PIEDRA_CLARA, caja(x + s * 0.9 * mx - 0.08, x + s * 0.9 * mx + 0.1, 0.78 * alto, 0.86 * alto, z - 0.62 * mz, z - 0.02 * mz));
    l.pon(0x16120f, new THREE.SphereGeometry(0.12 * alto, 10, 8).scale(0.5, 0.75, 1).translate(x + s * 0.92 * mx, 0.68 * alto, z - 0.4 * mz));
    l.pon(JADE, new THREE.SphereGeometry(0.05 * alto, 8, 6).scale(0.6, 1, 1).translate(x + s * 0.965 * mx, 0.69 * alto, z - 0.42 * mz));
    l.pon(PIEDRA, new THREE.CylinderGeometry(0.1 * alto, 0.1 * alto, 0.3 * mx, 8).rotateZ(Math.PI / 2).translate(x + s * 0.45 * mx, 0.88 * alto, z - 0.86 * mz));
    // Las plumas del cuello.
    for (let k = 0; k < 5; k++) l.pon(k % 2 ? JADE : PIEDRA_CLARA, caja(x + s * 0.96 * mx - 0.04, x + s * 0.96 * mx + 0.04, 0.24 * alto + k * 0.14 * alto, 0.35 * alto + k * 0.14 * alto, z + (0.3 + (k % 2) * 0.08) * mz, z + 0.98 * mz));
  }
}

/** Una columna de serpiente: el fuste con sus anillos de plumas, la cabeza al pie y el cascabel arriba. Cabe en su radio. */
function columnaDeSerpiente(l: Lote, x: number, y: number, z: number, r: number, alto: number): void {
  for (let k = 0; k < 8; k++) l.pon(k % 2 ? 0x8fb09a : PIEDRA_CLARA, new THREE.CylinderGeometry(r * 0.84, r * 0.88, alto / 8, 12).translate(x, y + (alto * (k + 0.5)) / 8, z));
  l.pon(PIEDRA, caja(x - r * 0.68, x + r * 0.68, y, y + 0.7, z - r * 0.7, z + r * 0.7));
  l.pon(ROJO, caja(x - r * 0.5, x + r * 0.5, y + 0.2, y + 0.4, z - r * 0.72, z - r * 0.5));
  l.pon(PIEDRA, caja(x - r * 0.7, x + r * 0.7, y + alto - 0.35, y + alto, z - r * 0.7, z + r * 0.7));
}

/** Las alfardas con la serpiente de luz, las cabezas, los braseros, las velas de las terrazas y el templo. */
function vestirPiramide(l: Lote, f: Fuegos): void {
  const azar = crearAzar(2110);
  const A = ALFARDA;
  for (const p of PARTES_KUKULCAN) {
    const zc = p.z - A.sale;
    for (const s of [-1, 1]) {
      const [x0, x1] = [Math.min(s * A.x0, s * A.x1), Math.max(s * A.x0, s * A.x1)];
      l.pon(0xc8b890, caja(x0 + 0.03, x1 - 0.03, p.h0, p.h1 - 0.5, zc + 0.05, p.z + 0.1));
      l.pon(PIEDRA_CLARA, caja(x0, x1, p.h1 - 0.5, p.h1, zc, p.z + 0.1));
      // La SERPIENTE DE LUZ: los triángulos de sol que bajan por la alfarda, y el filo de plumas.
      const paso = (p.h1 - p.h0 - 0.5) / 7;
      for (let k = 0; k < 7; k++) {
        const y = p.h0 + k * paso;
        const [a, b] = [s * (A.x0 + 0.08), s * (A.x1 - 0.12)];
        const g = new THREE.BufferGeometry();
        const v = [[a, y + 0.15, zc + 0.03], [a, y + paso - 0.15, zc + 0.03], [b, y + paso / 2, zc + 0.03]] as const;
        g.setAttribute('position', new THREE.Float32BufferAttribute(s > 0 ? [...v[0], ...v[1], ...v[2]] : [...v[0], ...v[2], ...v[1]], 3));
        g.computeVertexNormals();
        l.pon(0xffdf9a, g);
        for (let q = 0; q < 4; q++) l.pon(q % 2 ? 0x8fb09a : 0xe0d2ae, caja(x0 + 0.01, x1 - 0.01, y + q * (paso / 4) + 0.08, y + (q + 0.62) * (paso / 4), zc + 0.5, zc + 0.8));
      }
    }
    // Una hilera de velas y flores al pie del cuerpo de encima (o del borde de la escalera), pegadas a la pared.
    const fondo = PARTES_KUKULCAN[PARTES_KUKULCAN.indexOf(p) + 1];
    if (fondo) {
      for (let x = -fondo.w + 2; x <= fondo.w - 2; x += 1.15) {
        const cerca = Math.abs(x);
        if (cerca > A.x0 - 0.4 && cerca < A.x1 + 0.4) continue;
        const z = fondo.z - 0.16;
        if (azar() < 0.62) f.vela(x, p.h1, z, entre(azar, 0.14, 0.34), 0.04);
        l.pon(CEMPASUCHIL[Math.floor(azar() * 3)]!, new THREE.IcosahedronGeometry(0.12, 0).scale(1, 0.75, 1).translate(x + 0.5, p.h1 + 0.08, z));
      }
    }
  }
  for (const s of [-1, 1]) cabezaDeSerpiente(l, s * SERPIENTE.x, SERPIENTE.z, SERPIENTE.mx, SERPIENTE.mz, SERPIENTE.alto);
  // Los braseros encendidos.
  for (const b of BRASEROS) {
    const [r, h] = [BRASERO.r, BRASERO.alto];
    l.pon(PIEDRA_OSCURA, new THREE.CylinderGeometry(r * 0.55, r * 0.8, h * 0.6, 10).translate(b.x, b.h + h * 0.3, b.z));
    l.pon(PIEDRA, new THREE.CylinderGeometry(r * 0.98, r * 0.6, h * 0.4, 12).translate(b.x, b.h + h * 0.8, b.z));
    l.pon(ROJO, new THREE.CylinderGeometry(r * 0.72, r * 0.72, 0.06, 10).translate(b.x, b.h + h * 0.58, b.z));
    f.hoguera(b.x, b.h + h - 0.05, b.z, r * 0.8);
  }
  // EL TEMPLO: el muro bajo inclinado, las puertas en sombra, el friso con máscaras y las almenas.
  const T = TEMPLO_KUKULCAN;
  const y = ALTO_KUKULCAN;
  l.pon(PIEDRA, caja(T.x0 + 0.1, T.x1 - 0.1, y, y + 4.6, T.z0 + 0.1, T.z1 - 0.1));
  l.pon(PIEDRA_OSCURA, caja(T.x0, T.x1, y, y + 0.7, T.z0, T.z1), caja(T.x0, T.x1, y + 4.5, y + 4.8, T.z0, T.z1));
  l.pon(PIEDRA_CLARA, caja(T.x0 + 0.15, T.x1 - 0.15, y + 4.8, y + 6.3, T.z0 + 0.15, T.z1 - 0.15), caja(T.x0, T.x1, y + 6.3, y + 6.6, T.z0, T.z1));
  const cx = (T.x0 + T.x1) / 2;
  for (const [px, m] of [[cx, 1.5], [cx - 4.6, 1], [cx + 4.6, 1]] as const) {
    l.pon(ROJO, caja(px - m - 0.3, px + m + 0.3, y + 0.7, y + 4.1, T.z0 + 0.06, T.z0 + 0.2));
    l.pon(HUECO, caja(px - m, px + m, y + 0.02, y + 3.8, T.z0 + 0.01, T.z0 + 0.2));
  }
  for (const lado of [T.x0, T.x1]) l.pon(HUECO, caja(lado - 0.0 + (lado === T.x0 ? 0.01 : -0.2), lado + (lado === T.x0 ? 0.2 : -0.01), y + 0.02, y + 3.6, (T.z0 + T.z1) / 2 - 1.1, (T.z0 + T.z1) / 2 + 1.1));
  // Las máscaras de Chaac del friso: los ojos, la nariz de gancho y los dientes.
  for (let k = 0; k < 3; k++) {
    const mx = T.x0 + 2.5 + k * 5;
    const z = T.z0 + 0.02;
    l.pon(ROJO, caja(mx - 1.3, mx + 1.3, y + 4.95, y + 6.2, z + 0.06, z + 0.2));
    for (const s of [-1, 1]) l.pon(PIEDRA_CLARA, caja(mx + s * 0.7 - 0.36, mx + s * 0.7 + 0.36, y + 5.5, y + 6.1, z, z + 0.2)), l.pon(HUECO, caja(mx + s * 0.7 - 0.15, mx + s * 0.7 + 0.15, y + 5.62, y + 5.94, z - 0.01, z + 0.1));
    l.pon(JADE, caja(mx - 0.18, mx + 0.18, y + 5.2, y + 6, z - 0.01, z + 0.1));
    for (let q = -2; q <= 2; q++) l.pon(0xfff6e0, caja(mx + q * 0.3 - 0.09, mx + q * 0.3 + 0.09, y + 5, y + 5.24, z, z + 0.12));
  }
  for (let x = T.x0 + 0.5; x < T.x1; x += 1.4) for (const z of [T.z0 + 0.1, T.z1 - 0.4]) l.pon(PIEDRA_CLARA, caja(x - 0.35, x + 0.35, y + 6.6, y + 7.15, z, z + 0.3), caja(x - 0.16, x + 0.16, y + 7.15, y + T.alto, z, z + 0.3));
  for (const [x, z] of COLUMNAS_TEMPLO) columnaDeSerpiente(l, x, y, z, COLUMNA_TEMPLO.r, COLUMNA_TEMPLO.alto);
  for (let x = T.x0 + 0.6; x < T.x1; x += 0.8) if (Math.abs(x - cx) > 1.7) f.vela(x, y, T.z0 - 0.16, entre(azar, 0.14, 0.34), 0.04);
}

/** Cómo son los salientes: de estuco rojo, con la losa de caliza clara. */
export const colorSalienteMexico = { cuerpo: 0x8a3226, chapa: 0xeee2c6 } as const;

/** Los salientes, con el canto de jade para que se distingan bien de la escalera. */
function crearSalientes(t: Kukulcan, seCaen: ReadonlySet<number>): THREE.Object3D[] {
  const l = crearLote();
  const cantos: THREE.BufferGeometry[] = [];
  for (const [i, v] of t.salientes.entries()) {
    if (seCaen.has(i)) continue; // los que se caen los dibuja bloques.ts (decisión 141)
    const h = v.y - SUELO_MEXICO;
    const zc = zCaraSalienteKukulcan(v) + 0.2;
    const z0 = zCaraSalienteKukulcan(v) - v.fondo;
    const [x0, x1] = [v.u - v.ancho / 2, v.u + v.ancho / 2];
    l.pon(colorSalienteMexico.cuerpo, caja(x0, x1, h - v.grosor, h - 0.22, z0 + 0.03, zc), caja(x0, x1, h - 0.22, h - 0.07, z0 + 0.14, zc));
    // La cara, con su greca de puntos claros.
    for (let x = x0 + 0.3; x < x1 - 0.2; x += 0.5) l.pon(0xf0c878, caja(x - 0.1, x + 0.1, h - 0.36 - Math.min(v.grosor * 0.2, 0.2), h - 0.3, z0, z0 + 0.05));
    l.pon(colorSalienteMexico.chapa, caja(x0, x1, h - 0.07, h, z0 + 0.14, zc));
    cantos.push(caja(x0, x1, h - 0.22, h, z0, z0 + 0.14));
  }
  return [conSombra(fundir(l.mallas)), conSombra(new THREE.Mesh(juntar(cantos), mate(JADE, { emissive: 0x0c4a3e })))];
}

/* ---------- La explanada ---------- */

/** El suelo, la calzada blanca (el sacbé) y los caminos de pétalos. */
function crearSuelo(): THREE.Object3D[] {
  const B = BORDES_MEXICO;
  const suelo = new THREE.Mesh(piso(B.x0 - 42, B.x1 + 42, B.z0 - 42, B.z1 + 42, 0, 14), new THREE.MeshStandardMaterial({ map: texturaTierra(), roughness: 1 }));
  suelo.name = 'suelo-mexico';
  const [z0, z1] = [PORTAL_LLEGADA_MEXICO.z + 8, PARTES_KUKULCAN[0]!.z + 0.5];
  const calzada = new THREE.Mesh(juntarConUv([piso(-5, 5, z0, z1, 0.012, 8), piso(-14, 14, -84, z1, 0.013, 8)]), encimaDe(new THREE.MeshStandardMaterial({ map: texturaLosas(), color: 0xfff4dc, roughness: 1 }), 1));
  const camino = (ax: number, az: number, bx: number, bz: number, ancho: number): THREE.BufferGeometry => {
    const largo = Math.hypot(bx - ax, bz - az);
    const g = new THREE.PlaneGeometry(ancho, largo).rotateX(-Math.PI / 2);
    const uv = g.attributes.uv!;
    for (let i = 0; i < uv.count; i++) uv.setY(i, (uv.getY(i) * largo) / 2);
    return g.rotateY(Math.atan2(bx - ax, bz - az)).translate((ax + bx) / 2, 0.026, (az + bz) / 2);
  };
  const petalos = [camino(-5.3, z0, -5.3, -84, 1), camino(5.3, z0, 5.3, -84, 1)];
  for (const [x, z] of ALTARES) petalos.push(camino(Math.sign(x) * 5.4, z - 3.6, x, z - ALTAR.mz - 0.2, 0.9));
  const flores = new THREE.Mesh(juntarConUv(petalos), encimaDe(new THREE.MeshStandardMaterial({ map: texturaPetalos(), alphaTest: 0.4, roughness: 1, emissive: 0x5a2400 }), 3));
  for (const m of [suelo, calzada, flores]) m.receiveShadow = true;
  return [suelo, calzada, flores];
}

/** El Templo de los Guerreros, las mil columnas, el juego de pelota, las calaveras y el cenote. */
function crearMonumentos(l: Lote, f: Fuegos): THREE.Object3D[] {
  const azar = crearAzar(2120);
  const caras: THREE.BufferGeometry[] = [];
  /** Un cuerpo de piedra con sus caras de sillares y la moldura (la de la pirámide, a su medida). */
  const cuerpo = (x0: number, x1: number, z0: number, z1: number, y0: number, y1: number) => {
    const e = 0.03;
    const [a, b, c, d] = [x0 + e, x1 - e, z0 + e, z1 - e];
    const alto = 9.5; // un piso de la textura, encogido a lo alto del cuerpo
    for (const [p, q, r, s] of [[b, c, a, c], [a, c, a, d], [a, d, b, d], [b, d, b, c]] as const) {
      const g = pared(p, q, r, s, 0, alto, [(19 * (y1 - y0)) / alto, 19]); // (a lo ancho, igual: que no salga aplastada)
      const pos = g.attributes.position!;
      for (let i = 0; i < pos.count; i++) pos.setY(i, y0 + (pos.getY(i) / alto) * (y1 - y0));
      caras.push(g);
    }
    l.pon(PIEDRA, new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, y1, (z0 + z1) / 2));
  };
  // LOS GUERREROS.
  const G = GUERREROS;
  for (let k = 0; k < G.cuerpos; k++) {
    cuerpo(G.x0 + k * G.mete, G.x1 - k * G.mete, G.z0 + k * G.mete, G.z1 - k * G.mete, k * G.alto, (k + 1) * G.alto);
    // Velas y flores al pie de cada cuerpo.
    for (let z = G.z0 + k * G.mete + 1; z < G.z1 - k * G.mete - 0.5; z += 1.5) f.vela(G.x0 + k * G.mete - 0.16, k * G.alto, z, entre(azar, 0.14, 0.3), 0.04);
  }
  const alto = G.alto * G.cuerpos;
  for (const [x, z] of PILARES_GUERREROS) columnaDeSerpiente(l, x, alto, z, 0.5, 4);
  // EL CHAC MOOL: recostado sobre los codos, con las rodillas dobladas, la cabeza vuelta hacia la explanada (−x) y el plato en la barriga.
  {
    const C = CHAC_MOOL;
    const P = (c: number, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => l.pon(c, caja(C.x + x0, C.x + x1, alto + y0, alto + y1, C.z + z0, C.z + z1));
    P(PIEDRA_OSCURA, -C.mx, C.mx, 0, 0.16, -C.mz, C.mz);
    P(PIEDRA_CLARA, -0.34, 0.34, 0.16, 0.5, -0.5, 0.45);
    l.pon(PIEDRA_CLARA, caja(-0.36, 0.36, -0.3, 0.3, -0.19, 0.19).rotateX(-0.6).translate(C.x, alto + 0.56, C.z + 0.62));
    for (const s of [-1, 1]) {
      l.pon(PIEDRA_CLARA, barra([C.x + s * 0.24, alto + 0.4, C.z - 0.45], [C.x + s * 0.24, alto + 0.74, C.z - 0.82], 0.15), barra([C.x + s * 0.24, alto + 0.74, C.z - 0.82], [C.x + s * 0.24, alto + 0.2, C.z - 1.06], 0.13), barra([C.x + s * 0.43, alto + 0.76, C.z + 0.6], [C.x + s * 0.46, alto + 0.24, C.z + 0.78], 0.11), barra([C.x + s * 0.46, alto + 0.24, C.z + 0.78], [C.x + s * 0.3, alto + 0.5, C.z + 0.12], 0.09));
    }
    P(PIEDRA_CLARA, -0.24, 0.2, 0.74, 1.08, 0.66, 1.04);
    P(PIEDRA, -0.22, 0.22, 1.04, 1.15, 0.64, 1.06);
    for (const dz of [0.76, 0.94]) P(HUECO, -0.26, -0.22, 0.92, 0.98, dz - 0.04, dz + 0.04);
    P(HUECO, -0.26, -0.22, 0.8, 0.83, 0.79, 0.91);
    l.pon(PIEDRA_OSCURA, new THREE.CylinderGeometry(0.22, 0.2, 0.1, 14).translate(C.x, alto + 0.55, C.z - 0.05));
    l.pon(CEMPASUCHIL[1], new THREE.SphereGeometry(0.16, 8, 5).scale(1, 0.5, 1).translate(C.x, alto + 0.62, C.z - 0.05));
  }
  // LAS MIL COLUMNAS: tambores de piedra con su capitel, unas pintadas con un guerrero en relieve.
  const Q = COLUMNA_GUERRERO;
  COLUMNAS_GUERREROS.forEach(([x, z], i) => {
    const n = 5;
    const h = Q.alto - 0.4;
    for (let k = 0; k < n; k++) l.pon([PIEDRA, 0xcdbd96, PIEDRA_CLARA][(k + i) % 3]!, new THREE.CylinderGeometry(Q.r * 0.86, Q.r * 0.88, h / n - 0.03, 12).translate(x, (h * (k + 0.5)) / n, z));
    l.pon(PIEDRA_OSCURA, new THREE.CylinderGeometry(Q.r * 0.8, Q.r * 0.8, h, 10).translate(x, h / 2, z));
    l.pon(PIEDRA_CLARA, caja(x - Q.r * 0.7, x + Q.r * 0.7, h, Q.alto, z - Q.r * 0.7, z + Q.r * 0.7));
    if (i % 3 === 0) l.pon(ROJO, new THREE.CylinderGeometry(Q.r * 0.9, Q.r * 0.9, 0.12, 12).translate(x, 0.5, z), new THREE.CylinderGeometry(Q.r * 0.9, Q.r * 0.9, 0.12, 12).translate(x, h - 0.4, z));
    for (const a of [i, i + 2.4]) f.vela(x + Math.cos(a) * 0.68, 0, z + Math.sin(a) * 0.68, 0.18 + (i % 3) * 0.05, 0.04);
  });
  // EL JUEGO DE PELOTA: los dos muros, la banqueta con sus relieves y el aro con las dos serpientes.
  const P = PELOTA;
  for (const s of [-1, 1]) {
    const dentro = P.x + s * P.medio;
    const fuera = dentro + s * P.grueso;
    cuerpo(Math.min(dentro, fuera), Math.max(dentro, fuera), P.z - P.largo, P.z + P.largo, 0, P.alto);
    const [b0, b1] = [Math.min(dentro, dentro - s * P.banqueta), Math.max(dentro, dentro - s * P.banqueta)];
    l.pon(PIEDRA, caja(b0 + (s > 0 ? 0.04 : 0), b1 - (s > 0 ? 0 : 0.04), 0, P.altoBanqueta - 0.12, P.z - P.largo + 0.04, P.z + P.largo - 0.04));
    l.pon(PIEDRA_CLARA, caja(b0, b1, P.altoBanqueta - 0.12, P.altoBanqueta, P.z - P.largo, P.z + P.largo));
    const zb = dentro - s * P.banqueta;
    for (let z = P.z - P.largo + 1.2; z < P.z + P.largo - 0.6; z += 2.2) l.pon(z % 4 > 0 ? ROJO : 0xb8a47c, caja(Math.min(zb, zb + s * 0.05), Math.max(zb, zb + s * 0.05), 0.2, 0.74, z - 0.7, z + 0.7));
    // El aro.
    const A = P.aro;
    l.pon(PIEDRA_CLARA, new THREE.TorusGeometry(A.r - 0.17, 0.16, 8, 20).translate(dentro - s * (A.sale - 0.2), A.h, P.z));
    l.pon(JADE, new THREE.TorusGeometry(A.r - 0.17, 0.05, 5, 20).translate(dentro - s * (A.sale - 0.2), A.h, P.z - 0.14));
    l.pon(PIEDRA_OSCURA, caja(Math.min(dentro, dentro - s * 0.2), Math.max(dentro, dentro - s * 0.2), A.h - 0.5, A.h + 0.5, P.z - 0.3, P.z + 0.3));
    for (let z = P.z - P.largo + 1; z < P.z + P.largo; z += 2.6) f.vela(dentro - s * 0.16, P.altoBanqueta, z, entre(azar, 0.14, 0.3), 0.04);
  }
  // LAS CALAVERAS: la plataforma con sus tres filas en relieve.
  const K = CALAVERAS;
  const relieve: THREE.BufferGeometry[] = [];
  const [kx0, kx1, kz0, kz1] = [K.x - K.mx + 0.03, K.x + K.mx - 0.03, K.z - K.mz + 0.03, K.z + K.mz - 0.03];
  for (const [p, q, r, s] of [[kx1, kz0, kx0, kz0], [kx0, kz0, kx0, kz1], [kx0, kz1, kx1, kz1], [kx1, kz1, kx1, kz0]] as const) relieve.push(pared(p, q, r, s, 0, K.alto - 0.12, [4, K.alto - 0.12]));
  l.pon(PIEDRA_CLARA, caja(K.x - K.mx, K.x + K.mx, K.alto - 0.12, K.alto, K.z - K.mz, K.z + K.mz));
  for (let x = kx0 + 0.4; x < kx1; x += 0.9) f.vela(x, 0, kz0 - 0.18, entre(azar, 0.14, 0.32), 0.04), f.vela(x + 0.4, 0, kz1 + 0.18, entre(azar, 0.14, 0.3), 0.04);
  // EL CENOTE: el borde de piedra, las raíces y el agua honda, con velas que flotan.
  const C = CENOTE;
  const aro = (r0: number, r1: number, y: number) => new THREE.RingGeometry(r0, r1, 44).rotateX(-Math.PI / 2).translate(C.x, y, C.z);
  l.pon(PIEDRA, aro(C.r - C.borde, C.r, C.alto), new THREE.CylinderGeometry(C.r, C.r, C.alto, 44, 1, true).translate(C.x, C.alto / 2, C.z));
  l.pon(PIEDRA_OSCURA, new THREE.CylinderGeometry(C.r - C.borde, C.r - C.borde, C.alto, 44, 1, true).scale(-1, 1, 1).translate(C.x, C.alto / 2, C.z));
  for (let k = 0; k < 26; k++) {
    const [a, r] = [azar() * 6.283, (C.r - C.borde - 0.7) * Math.sqrt(azar())];
    const [x, z] = [C.x + Math.cos(a) * r, C.z + Math.sin(a) * r];
    l.pon(k % 2 ? 0xe83a7a : CEMPASUCHIL[k % 3]!, new THREE.CylinderGeometry(0.17, 0.1, 0.07, 8).translate(x, C.agua + 0.04, z));
    f.vela(x, C.agua + 0.05, z, 0.1, 0.035);
  }
  const agua = new THREE.Mesh(new THREE.CircleGeometry(C.r - C.borde, 44).rotateX(-Math.PI / 2).translate(C.x, C.agua, C.z), new THREE.MeshStandardMaterial({ map: texturaCenote(), roughness: 0.12, metalness: 0.15 }));
  agua.receiveShadow = true;
  const mapa = texturaCuerpo();
  return [
    conSombra(new THREE.Mesh(juntarConUv(caras), new THREE.MeshStandardMaterial({ map: mapa, roughness: 0.95 }))),
    conSombra(new THREE.Mesh(juntarConUv(relieve), new THREE.MeshStandardMaterial({ map: texturaCalaveras(), roughness: 0.95 }))),
    agua,
  ];
}

/** Un ALTAR del Hanal Pixán: los tres escalones con sus manteles, las velas, el pan, las calaveras de azúcar, los retratos y el arco de flores. (`d`: el lote de lo menudo.) */
function altar(l: Lote, d: Lote, f: Fuegos, x: number, z: number, n: number): void {
  const A = ALTAR;
  const azar = crearAzar(2130 + n);
  for (let k = 0; k < 3; k++) {
    const [z0, z1] = [z - A.mz + k * 0.8, z + A.mz];
    const y = A.escalon * (k + 1);
    l.pon(0xfaf4e8, caja(x - A.mx + 0.02, x + A.mx - 0.02, A.escalon * k, y, z0 + 0.03, z1 - 0.02));
    // El mantel: la caída de color y su puntilla.
    l.pon(FIESTA[(n + k * 2) % 6]!, caja(x - A.mx, x + A.mx, y - 0.24, y - 0.03, z0, z0 + 0.04));
    for (let q = 0; q < 12; q++) l.pon(FIESTA[(n + k * 2 + 1) % 6]!, new THREE.CircleGeometry(0.1, 6, Math.PI, Math.PI).rotateY(Math.PI).translate(x - A.mx + 0.13 + q * 0.25, y - 0.22, z0 + 0.0));
  }
  const y = (k: number) => A.escalon * (k + 1);
  // Lo de encima, por escalones: abajo velas y flores; en medio, el pan y las jícaras; arriba, los retratos.
  for (let q = 0; q < 7; q++) f.vela(x - 1.25 + q * 0.42, y(0), z - A.mz + 0.24 + (q % 2) * 0.16, 0.2 + (q % 3) * 0.08, 0.04);
  for (let q = 0; q < 9; q++) d.pon(CEMPASUCHIL[q % 3]!, new THREE.IcosahedronGeometry(0.1, 0).translate(x - 1.3 + q * 0.32, y(0) + 0.07, z - A.mz + 0.58));
  for (const [q, dx] of [-0.95, -0.3, 0.35, 1].entries()) {
    const zz = z - A.mz + 1.1;
    if (q % 2 === 0) {
      // El pan de muerto: el bollo con sus huesitos.
      d.pon(0xd08a3c, new THREE.SphereGeometry(0.17, 10, 6, 0, 7, 0, Math.PI / 2).scale(1, 0.75, 1).translate(x + dx, y(1), zz));
      d.pon(0xe8b060, barra([x + dx - 0.13, y(1) + 0.09, zz], [x + dx + 0.13, y(1) + 0.09, zz], 0.03), barra([x + dx, y(1) + 0.09, zz - 0.13], [x + dx, y(1) + 0.09, zz + 0.13], 0.03));
    } else {
      // La calavera de azúcar, con sus colores.
      d.pon(0xffffff, new THREE.SphereGeometry(0.14, 10, 8).scale(0.9, 0.95, 1).translate(x + dx, y(1) + 0.18, zz), caja(x + dx - 0.075, x + dx + 0.075, y(1), y(1) + 0.12, zz - 0.1, zz + 0.06));
      for (const s of [-1, 1]) d.pon(FIESTA[(n + q) % 6]!, new THREE.SphereGeometry(0.036, 6, 5).translate(x + dx + s * 0.055, y(1) + 0.19, zz - 0.122));
      d.pon(FIESTA[(n + q + 2) % 6]!, new THREE.OctahedronGeometry(0.035, 0).translate(x + dx, y(1) + 0.28, zz - 0.08));
    }
  }
  for (const dx of [-0.62, 0.04, 0.7]) f.vela(x + dx, y(1), z - A.mz + 1.35, 0.26, 0.04);
  for (const [q, dx] of [-0.7, 0, 0.7].entries()) {
    const zz = z + A.mz - 0.5;
    const h = q === 1 ? 0.62 : 0.46;
    d.pon(0xc89a3a, caja(x + dx - h * 0.4, x + dx + h * 0.4, y(2), y(2) + h, zz, zz + 0.05));
    d.pon([0xd8c8a8, 0xb8c8c0, 0xd8b8a8][(q + n) % 3]!, caja(x + dx - h * 0.32, x + dx + h * 0.32, y(2) + 0.06, y(2) + h - 0.06, zz - 0.01, zz + 0.02));
    // El retrato: la cara, el pelo y la ropa.
    d.pon(0xb8805a, new THREE.CircleGeometry(h * 0.15, 12).rotateY(Math.PI).translate(x + dx, y(2) + h * 0.58, zz - 0.016));
    d.pon([0x4a3a34, 0xe8e4e0, 0x6a5a54][(q * 2 + n) % 3]!, new THREE.CircleGeometry(h * 0.17, 12, 0, Math.PI).rotateY(Math.PI).translate(x + dx, y(2) + h * 0.6, zz - 0.02));
    d.pon(FIESTA[(q + n + 3) % 6]!, new THREE.CircleGeometry(h * 0.26, 12, 0, Math.PI).rotateY(Math.PI).translate(x + dx, y(2) + 0.07, zz - 0.014));
    f.vela(x + dx + 0.34, y(2), zz - 0.1, 0.24, 0.035);
  }
  // El arco: los dos postes y el travesaño, cubiertos de flores.
  const flor = (px: number, py: number, pz: number, k: number) => d.pon(k % 7 === 3 ? 0xd8246a : CEMPASUCHIL[k % 3]!, new THREE.IcosahedronGeometry(entre(azar, 0.12, 0.17), 0).translate(px, py, pz));
  const za = z + A.mz - 0.2;
  let k = 0;
  for (const s of [-1, 1]) for (let q = 0.1; q < A.arco; q += 0.17) flor(x + s * (A.mx - 0.16) + (azar() - 0.5) * 0.06, q, za + (azar() - 0.5) * 0.08, k++);
  for (let q = -A.mx + 0.1; q <= A.mx - 0.1; q += 0.15) flor(x + q, A.arco + 0.02 + (azar() - 0.5) * 0.12, za, k++);
}

/** Los puestos del mercado, la ceiba, las palmeras, los bancos y los postes del papel picado. */
function vestirExplanada(l: Lote, d: Lote, f: Fuegos): THREE.Object3D[] {
  const azar = crearAzar(2140);
  ALTARES.forEach(([x, z], n) => altar(l, d, f, x, z, n));
  // LOS PUESTOS: el mostrador, los horcones, el techo de palma y lo que venden (flores, máscaras, calaveritas y telas).
  const S = PUESTO_MEXICO;
  PUESTOS_MEXICO.forEach(([x, z], n) => {
    const s = Math.sign(x); // el mostrador, hacia el medio
    const [a, c] = [x - s * S.mx, x + s * S.mx];
    const [f0, f1] = [Math.min(a + s * 0.05, a + s * 0.8), Math.max(a + s * 0.05, a + s * 0.8)];
    const fx = (f0 + f1) / 2;
    l.pon(MADERA, caja(f0, f1, 0, S.mostrador - 0.07, z - S.mz + 0.08, z + S.mz - 0.08));
    l.pon(FIESTA[(n * 2 + 1) % 6]!, caja(f0 - 0.01, f1 + 0.01, 0.3, S.mostrador - 0.07, z - S.mz + 0.06, z + S.mz - 0.06));
    for (let q = 0; q < 8; q++) l.pon(0xfff4dc, new THREE.CircleGeometry(0.13, 4).rotateY((-s * Math.PI) / 2).translate(a + s * 0.03, 0.62, z - 1.4 + q * 0.4));
    l.pon(0xf4e8cc, caja(f0, f1, S.mostrador - 0.07, S.mostrador, z - S.mz + 0.04, z + S.mz - 0.04));
    for (const px of [a + s * 0.1, c - s * 0.1]) for (const pz of [z - S.mz + 0.1, z + S.mz - 0.1]) l.pon(MADERA, new THREE.CylinderGeometry(0.055, 0.065, 2.3, 6).translate(px, 1.15, pz));
    // El techo de palma, a cuatro aguas, en capas.
    for (let k = 0; k < 4; k++) {
      const q = 1 - k * 0.23;
      l.pon(k % 2 ? 0xc0a05a : 0xa88848, new THREE.CylinderGeometry(q * 0.72, q, 0.24, 4, 1).rotateY(Math.PI / 4).scale(S.mx * 1.414, 1, S.mz * 1.414).translate(x, 2.24 + k * 0.17, z));
    }
    if (n % 3 === 0) {
      // Las flores: cubos llenos de cempasúchil y de cresta de gallo.
      for (let k = 0; k < 5; k++) {
        const pz = z - 1.3 + k * 0.65;
        d.pon(0x5a7a9a, new THREE.CylinderGeometry(0.17, 0.13, 0.28, 9).translate(fx, S.mostrador + 0.14, pz));
        for (let q = 0; q < 9; q++) d.pon(k % 2 ? 0xc8205a : CEMPASUCHIL[q % 3]!, new THREE.OctahedronGeometry(0.085, 0).translate(fx + Math.cos(q * 2.4) * 0.028 * q, S.mostrador + 0.36 + (9 - q) * 0.018, pz + Math.sin(q * 2.4) * 0.028 * q));
      }
    } else if (n % 3 === 1) {
      // Las máscaras de jaguar y las calaveritas de azúcar.
      for (let k = 0; k < 7; k++) {
        const pz = z - 1.35 + k * 0.45;
        d.pon(k % 2 ? 0xffe8f0 : 0xffffff, new THREE.SphereGeometry(0.12, 9, 7).scale(1, 0.95, 0.9).translate(fx, S.mostrador + 0.13, pz));
        for (const e of [-1, 1]) d.pon(FIESTA[(k + n) % 6]!, new THREE.SphereGeometry(0.034, 6, 4).translate(fx - s * 0.105, S.mostrador + 0.15, pz + e * 0.05));
      }
      for (let k = 0; k < 4; k++) {
        const [px, py, pz] = [c - s * 0.12, 1.65, z - 1.1 + k * 0.74];
        const cara = [0xf0b030, 0x2a8a6a, 0xd84a3a, 0x3a6ac0][k]!;
        d.pon(cara, new THREE.SphereGeometry(0.23, 10, 8).scale(0.4, 1.1, 1).translate(px, py, pz));
        for (const e of [-1, 1]) d.pon(cara, new THREE.SphereGeometry(0.08, 7, 5).translate(px, py + 0.24, pz + e * 0.15)), d.pon(0x1a1410, new THREE.SphereGeometry(0.045, 6, 5).translate(px - s * 0.08, py + 0.06, pz + e * 0.09));
        d.pon(0xffffff, caja(px - s * 0.09 - 0.02, px - s * 0.09 + 0.02, py - 0.14, py - 0.08, pz - 0.09, pz + 0.09));
      }
    } else {
      // Las telas y los huipiles bordados.
      for (let k = 0; k < 6; k++) d.pon(FIESTA[(k + n) % 6]!, new THREE.CylinderGeometry(0.1, 0.1, 0.64, 8).rotateZ(Math.PI / 2).translate(fx, S.mostrador + 0.1 + (k > 3 ? 0.17 : 0), z - 1.05 + (k % 4) * 0.5 + (k > 3 ? 0.25 : 0)));
      for (let k = 0; k < 3; k++) {
        const pz = z - 0.95 + k * 0.95;
        const px = c - s * 0.1;
        d.pon(0xfaf6ee, caja(px - 0.02, px + 0.02, 0.95, 1.95, pz - 0.32, pz + 0.32), caja(px - 0.02, px + 0.02, 1.62, 1.95, pz - 0.45, pz + 0.45));
        for (let q = 0; q < 7; q++) d.pon(FIESTA[(q + k) % 6]!, new THREE.OctahedronGeometry(0.05, 0).translate(px - s * 0.03, 1.78 - Math.abs(q - 3) * -0.03, pz - 0.27 + q * 0.09), new THREE.IcosahedronGeometry(0.045, 0).translate(px - s * 0.03, 1.02, pz - 0.27 + q * 0.09));
      }
    }
    f.vela(fx - s * 0.2, S.mostrador, z + S.mz - 0.25, 0.2, 0.04);
  });
  // LA CEIBA: el tronco con sus contrafuertes y espinas, y la copa en pisos, por encima de la cabeza; con cintas y velas al pie.
  const C = CEIBA;
  l.pon(0x8a8a6a, new THREE.CylinderGeometry(0.62, 0.95, C.desde + 3, 12).translate(C.x, (C.desde + 3) / 2, C.z));
  for (let k = 0; k < 6; k++) {
    const a = k * 1.047;
    const g = new THREE.BufferGeometry();
    const [cx, sz] = [Math.cos(a), Math.sin(a)];
    const en = (r: number, y: number, d: number) => [C.x + cx * r - sz * d, y, C.z + sz * r + cx * d] as const;
    const v = [en(0.3, 3.4, 0), en(1.33, 0, 0.1), en(0.3, 0, 0.24), en(1.33, 0, -0.1), en(0.3, 0, -0.24)] as const;
    g.setAttribute('position', new THREE.Float32BufferAttribute([...v[0], ...v[1], ...v[2], ...v[0], ...v[2], ...v[1], ...v[0], ...v[3], ...v[4], ...v[0], ...v[4], ...v[3], ...v[0], ...v[1], ...v[3], ...v[0], ...v[3], ...v[1]], 3));
    g.computeVertexNormals();
    l.pon(0x9a9a78, g);
    f.vela(C.x + Math.cos(a + 0.5) * 1.42, 0, C.z + Math.sin(a + 0.5) * 1.42, 0.22, 0.04);
  }
  for (let k = 0; k < 7; k++) {
    const [a, h] = [k * 0.898, C.desde + 0.6 + (k % 3) * 1.5];
    const r = 3.6 + (k % 2) * 1.6;
    l.pon(0x8a8a6a, barra([C.x, h - 0.6, C.z], [C.x + Math.cos(a) * r, h + 1.3, C.z + Math.sin(a) * r], 0.2));
    l.pon([0x4a8a3c, 0x5f9c44, 0x3c7a3a][k % 3]!, new THREE.IcosahedronGeometry(2.7, 1).scale(1.25, 0.55, 1.25).translate(C.x + Math.cos(a) * r, h + 1.9, C.z + Math.sin(a) * r));
  }
  l.pon(0x5f9c44, new THREE.IcosahedronGeometry(3.4, 1).scale(1.3, 0.6, 1.3).translate(C.x, C.desde + 5.6, C.z));
  // LAS PALMERAS: el tronco anillado y las hojas en arco.
  for (const [x, z] of PALMERAS_MEXICO) {
    const [r, h] = [PALMERA_MEXICO.r, PALMERA_MEXICO.alto];
    for (let k = 0; k < 8; k++) l.pon(k % 2 ? 0x9a8464 : 0x86705a, new THREE.CylinderGeometry(r * (0.62 - k * 0.022), r * (0.74 - k * 0.022), h / 8, 7).translate(x, (h * (k + 0.5)) / 8, z));
    for (let k = 0; k < 9; k++) {
      const a = k * 0.698 + x;
      const verdes = k % 2 ? 0x4c8a3a : 0x6a9e40;
      let [px, py]: [number, number] = [0, h];
      for (let q = 0; q < 4; q++) {
        const cae = -0.45 + q * 0.42;
        const [nx, ny] = [px + Math.cos(cae) * 0.85, py - Math.sin(cae) * 0.85];
        l.pon(verdes, new THREE.BoxGeometry(0.88, 0.03, [0.42, 0.62, 0.5, 0.24][q]!).rotateZ(-cae).translate((px + nx) / 2, (py + ny) / 2, 0).rotateY(a).translate(x, 0, z));
        [px, py] = [nx, ny];
      }
    }
    for (let k = 0; k < 4; k++) l.pon(0x7a5a2c, new THREE.SphereGeometry(0.15, 7, 5).translate(x + Math.cos(k * 1.57) * 0.26, h - 0.24, z + Math.sin(k * 1.57) * 0.26));
  }
  for (const [x, z] of BANCOS_MEXICO) {
    const B = BANCO_MEXICO;
    l.pon(PIEDRA_CLARA, caja(x - B.mx, x + B.mx, B.alto - 0.13, B.alto, z - B.mz, z + B.mz));
    for (const s of [-1, 1]) l.pon(PIEDRA_OSCURA, caja(x - B.mx + 0.05, x + B.mx - 0.05, 0, B.alto - 0.13, z + s * (B.mz - 0.35) - 0.16, z + s * (B.mz - 0.35) + 0.16));
  }
  // EL PAPEL PICADO: los postes y las tiras de banderas de colores, por encima de la cabeza.
  const T = POSTE_PAPEL;
  const papeles: THREE.BufferGeometry[] = [];
  const tintes: number[] = [];
  const c = new THREE.Color();
  FILAS_PAPEL.forEach((z, n) => {
    for (const s of [-1, 1]) {
      l.pon(MADERA, new THREE.CylinderGeometry(T.r * 0.7, T.r, T.alto, 7).translate(s * T.x, T.alto / 2, z));
      for (let k = 0; k < 6; k++) l.pon(CEMPASUCHIL[k % 3]!, new THREE.IcosahedronGeometry(0.13, 0).translate(s * T.x + Math.cos(k * 1.05) * 0.1, 1.9 + (k % 2) * 0.14, z + Math.sin(k * 1.05) * 0.1));
      f.vela(s * (T.x + 0.25), 0, z, 0.3, 0.05), f.vela(s * (T.x - 0.22), 0, z + 0.16, 0.2, 0.045);
    }
    const siguiente = FILAS_PAPEL[n + 1];
    // Una tira de lado a lado y, entre postes, dos a lo largo del camino.
    const tiras: [number, number, number, number, number][] = [[-T.x, z, T.x, z, 1]];
    if (siguiente !== undefined) tiras.push([-T.x, z, T.x, siguiente, 1.3]);
    for (const [ax, az, bx, bz, cuelga] of tiras) {
      const largo = Math.hypot(bx - ax, bz - az);
      const N = Math.round(largo / 0.82);
      const giro = Math.atan2(-(bz - az), bx - ax);
      const en = (q: number) => [ax + (bx - ax) * q, T.alto - 0.05 - cuelga * 4 * q * (1 - q), az + (bz - az) * q] as const;
      for (let k = 0; k < N; k++) {
        const [p0, p1, m] = [en(k / N), en((k + 1) / N), en((k + 0.5) / N)];
        d.pon(0xf4ecd8, barra(p0, p1, 0.012));
        const g = new THREE.PlaneGeometry(0.7, 0.62).toNonIndexed();
        const uv = g.attributes.uv!;
        for (let i = 0; i < 6; i++) uv.setX(i, (uv.getX(i) + ((k + n) % 4)) / 4);
        papeles.push(g.rotateX((azar() - 0.5) * 0.5).translate(0, -0.32, 0).rotateY(giro).translate(...m));
        c.setHex(FIESTA[(k + n) % 6]!);
        for (let i = 0; i < 6; i++) tintes.push(c.r, c.g, c.b);
      }
    }
  });
  const g = juntarConUv(papeles);
  g.setAttribute('color', new THREE.Float32BufferAttribute(tintes, 3));
  const papel = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: texturaPapel(), vertexColors: true, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.9, emissive: 0x2a1410 }));
  papel.castShadow = true;
  return [papel];
}

/** La SELVA del borde: los árboles y las matas que cierran la explanada (fuera de donde se anda), con luces entre los troncos. */
function crearSelva(l: Lote, f: Fuegos): THREE.Object3D[] {
  const azar = crearAzar(2150);
  const B = BORDES_MEXICO;
  const sitios: { x: number; z: number; r: number; h: number; giro: number }[] = [];
  const en = (x: number, z: number, r: number) => sitios.push({ x, z, r, h: entre(azar, 5.5, 11), giro: azar() * 6 });
  for (let k = 0; k < 3; k++) {
    const fuera = 5.4 + k * 9;
    for (let z = B.z0 - 30; z < B.z1 + 32; z += 7.4) for (const s of [-1, 1]) en((s > 0 ? B.x1 : B.x0) + s * (fuera + azar() * 4), z + azar() * 4, entre(azar, 3.6, 4.8));
    for (let x = B.x0; x < B.x1; x += 7.4) {
      en(x + azar() * 4, B.z0 - fuera - azar() * 4, entre(azar, 3.6, 4.8));
      en(x + azar() * 4, B.z1 + fuera + azar() * 4, entre(azar, 3.6, 4.8));
    }
  }
  const copas = new THREE.InstancedMesh(geoCopa(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true }), sitios.length);
  const troncos = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.22, 0.4, 1, 6).translate(0, 0.5, 0), mate(0x6a5a44), sitios.length);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const eje = new THREE.Vector3(0, 1, 0);
  const c = new THREE.Color();
  sitios.forEach(({ x, z, r, h, giro }, i) => {
    q.setFromAxisAngle(eje, giro);
    copas.setMatrixAt(i, m.compose(new THREE.Vector3(x, h, z), q, new THREE.Vector3(r, r * 1.05, r)));
    copas.setColorAt(i, c.setHex(VERDES_SELVA[i % 6]!));
    troncos.setMatrixAt(i, m.compose(new THREE.Vector3(x, 0, z), q, new THREE.Vector3(1, h, 1)));
  });
  // Las matas del borde: hojas anchas en abanico, y farolitos de vela entre ellas.
  const mata = (x: number, z: number) => {
    const n = 5;
    const g = azar() * 6;
    for (let k = 0; k < n; k++) l.pon(k % 2 ? 0x4c8a3a : 0x3a7438, new THREE.ConeGeometry(0.34, 1.7, 4).scale(1, 1, 0.24).translate(0, 0.8, 0).rotateX(0.75).rotateY(g + (k * 6.283) / n).translate(x, 0, z));
  };
  for (let z = B.z0; z < B.z1; z += 4.2) for (const s of [-1, 1]) {
    const x = (s > 0 ? B.x1 : B.x0) + s * entre(azar, 1.6, 2.6);
    mata(x, z + azar() * 2);
    if (azar() < 0.7) f.vela(x - s * 0.9, 0, z + 2, 0.34, 0.06);
  }
  for (let x = B.x0 + 2; x < B.x1; x += 4.2) {
    mata(x, B.z0 - entre(azar, 1.6, 2.6));
    if (azar() < 0.7) f.vela(x + 2, 0, B.z0 - 0.8, 0.34, 0.06);
  }
  return [copas, troncos];
}

/** Las cintas de los lados del tramo del viento. */
function crearCintasMexico(t: Kukulcan) {
  const sitios: { x: number; y: number; z: number; tam: number }[] = [];
  if (t.viento) for (let y = t.viento.y0 + 3; y < t.viento.y1; y += 3.6) for (const s of [-1, 1]) sitios.push({ x: s * 13.2, y: y - SUELO_MEXICO, z: caraKukulcan(y).z - 0.4, tam: 1 });
  return crearCintas(sitios, FIESTA, 0xd8b060);
}

/* ---------- Todo junto ---------- */

export interface EscenarioMexico {
  grupo: THREE.Group;
  /** `llegada`: el Portal de la explanada; `canada`: el de la cumbre; `racha`: el viento de la pirámide en este momento. */
  actualizar(camara: THREE.Vector3, t: number, llegada: FaseApertura, canada: FaseApertura, racha: Racha | null): void;
}

/** `seCaen`: los salientes que se caen (no se dibujan aquí, decisión 141). */
export function crearMexico(t: Kukulcan, seCaen: ReadonlySet<number>): EscenarioMexico {
  const grupo = new THREE.Group();
  grupo.name = 'mexico';
  // En su sitio del mundo: lejos de todo y con el suelo a 3060 m.
  grupo.position.set(CENTRO_MEXICO.x, SUELO_MEXICO, CENTRO_MEXICO.z);
  const cielo = crearCielo(0x4a4a9a, 0xffa468);
  cielo.add(crearCieloDeTarde());
  // El Portal de llegada: el de Madrid, girado media vuelta y bajado al suelo.
  const llegada = crearPortal(17);
  const giro = new THREE.Group();
  giro.position.set(PORTAL_LLEGADA_MEXICO.x, 0, PORTAL_LLEGADA_MEXICO.z);
  giro.rotation.y = Math.PI;
  llegada.grupo.position.set(-PORTAL.x, -TORRES.alto, -PORTAL.z);
  giro.add(llegada.grupo);
  // El Portal hacia Canadá, en la cumbre.
  const canada = crearPortal(17);
  canada.grupo.position.set(PORTAL_CANADA.x - PORTAL.x, ALTO_KUKULCAN - TORRES.alto, PORTAL_CANADA.z - PORTAL.z);

  const piramide = crearLote();
  // Lo menudo (las velas, las matas y las florecitas del pie de los muros), aparte: no hace sombra.
  const menudo = crearLote();
  const fuegos = crearFuegos(menudo);
  vestirPiramide(piramide, fuegos);
  const plaza = crearLote();
  const monumentos = crearMonumentos(plaza, fuegos);
  const papel = vestirExplanada(plaza, menudo, fuegos);
  const selva = crearSelva(menudo, fuegos);
  const velas = pintarFuegos(fuegos);
  const cintas = crearCintasMexico(t);
  grupo.add(cielo, ...crearCuerpos(), conSombra(fundir(piramide.mallas)), ...crearSalientes(t, seCaen), ...crearSuelo(), ...monumentos, ...papel, ...selva, conSombra(fundir(plaza.mallas)), fundir(menudo.mallas), velas.grupo, cintas.grupo, crearVistasMexico(), giro, canada.grupo);
  return {
    grupo,
    actualizar(camara, tiempo, faseLlegada, faseCanada, racha) {
      if (!grupo.visible) return;
      cielo.position.set(camara.x - grupo.position.x, camara.y - grupo.position.y, camara.z - grupo.position.z);
      velas.actualizar(tiempo);
      cintas.actualizar(tiempo, racha);
      llegada.animar(tiempo, faseLlegada);
      canada.animar(tiempo, faseCanada);
    },
  };
}
