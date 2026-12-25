/*
 * GRECIA que se ve (decisión 150): Atenas, una mañana azul. LA ACRÓPOLIS, de
 * abajo arriba: la roca de caliza, con sus grietas; los PROPILEOS, con sus
 * pórticos de columnas dóricas; el ERECTEIÓN, con el pórtico de las
 * CARIÁTIDES a un lado y el jónico al otro; y el PARTENÓN en obras, con el
 * andamio y la lona (que lleva el templo dibujado) por el medio, que es por
 * donde se sube. Arriba, las esquinas del frontón, las columnas del fondo, la
 * bandera y el PORTAL HACIA CHINA. Abajo, PLAKA: las casas neoclásicas de
 * colores, la Torre de los Vientos, Kapnikarea, el Arco de Adriano, los
 * puestos, las mesas de las tabernas, los olivos y los cipreses.
 *
 * Por código y de diseño propio, inspirado en los sitios de verdad. Todo sale
 * de las medidas de reglas/grecia.ts, y lo dibujado queda por dentro de lo
 * que choca (decisión 126). Lo de color liso va junto en una sola llamada.
 *
 * Marco de Grecia: y = 0 el suelo (2610 m), el origen bajo el Partenón; se sube por −z.
 */
import * as THREE from 'three';
import { crearAzar, entre } from '../reglas/azar.ts';
import {
  ADRIANO,
  ALTO_ACROPOLIS,
  BANCOS_GRECIA,
  BANCO_GRECIA,
  BANDERA_GRECIA,
  BORDES_GRECIA,
  CARIATIDES,
  CENTRO_GRECIA,
  CIPRES,
  CIPRESES,
  COLUMNAS_CUMBRE,
  CUMBRE_GRECIA,
  FAROLAS_GRECIA,
  FONDO_ACROPOLIS,
  FRONTON,
  KAPNIKAREA,
  MEDIO_CENTRO,
  MESA,
  MESAS,
  OLIVO,
  OLIVOS,
  PARTES,
  PORTAL_CHINA,
  PORTAL_LLEGADA_GRECIA,
  PORTICOS,
  PRETIL_GRECIA,
  PUESTOS_GRECIA,
  PUESTO_GRECIA,
  REPISA,
  SITIOS_CARIATIDES,
  SUELO_GRECIA,
  TAMBOR,
  TAMBORES,
  VIENTOS,
  zCaraSalienteAcropolis,
  type Acropolis,
} from '../reglas/grecia.ts';
import { TORRES } from '../reglas/madrid.ts';
import { PORTAL, type FaseApertura } from '../reglas/puerta.ts';
import { barra, caja, cupula, fundir, juntar, lienzo, mate, plano } from './formas.ts';
import { crearSolGrecia, crearVistasGrecia } from './greciaLejos.ts';
import { crearPortal } from './puerta.ts';
import { crearCielo } from './valencia.ts';

const MARMOL = 0xf2e8d4;
const MARMOL_VIEJO = 0xdcccae;
const MIEL = 0xcdb68e;
const TEJA = 0xc4683e;
const MADERA = 0x9a6c3e;
const AZUL = 0x2a66b8;
const TUBO = 0x8f98a4;

const conSombra = <T extends THREE.Mesh>(m: T): T => {
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
};

/** Lo que se dibuja de color liso: se va apuntando y al final es una sola malla. */
interface Lote {
  pon(color: number, ...piezas: THREE.BufferGeometry[]): void;
  mallas: THREE.Mesh[];
}
function crearLote(): Lote {
  const mallas: THREE.Mesh[] = [];
  return { mallas, pon: (color, ...piezas) => void (piezas.length > 0 && mallas.push(new THREE.Mesh(juntar(piezas), mate(color)))) };
}

/** Una pared vertical con textura, de `a` a `b` en planta y de `y0` a `y1`, mirando a la izquierda de quien va de a a b; `mide`: los metros de la textura (ancho y alto). */
function pared(ax: number, az: number, bx: number, bz: number, y0: number, y1: number, mide: readonly [number, number]): THREE.BufferGeometry {
  const largo = Math.hypot(bx - ax, bz - az);
  const g = new THREE.PlaneGeometry(largo, y1 - y0);
  const uv = g.attributes.uv!;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * largo) / mide[0], (y0 + uv.getY(i) * (y1 - y0)) / mide[1]);
  return g.rotateY(Math.atan2(-(bz - az), bx - ax)).translate((ax + bx) / 2, (y0 + y1) / 2, (az + bz) / 2);
}

/** Una pared de vanos pintados (`texturaVano`), todos enteros: de `a` a `b`, el alto entero de la parte. */
function vanos(ax: number, az: number, bx: number, bz: number, y0: number, y1: number, ancho: number): THREE.BufferGeometry {
  const largo = Math.hypot(bx - ax, bz - az);
  const g = pared(ax, az, bx, bz, y0, y1, [largo / Math.max(Math.round(largo / ancho), 1), 1]);
  const uv = g.attributes.uv!;
  for (let i = 0; i < uv.count; i++) uv.setY(i, i < 2 ? 1 : 0);
  return g;
}

/** Un suelo con textura de `mide` m. */
function piso(x0: number, x1: number, z0: number, z1: number, y: number, mide: number): THREE.BufferGeometry {
  const g = plano(x0, x1, z0, z1, y);
  const p = g.attributes.position!;
  const uv = g.attributes.uv!;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / mide, p.getZ(i) / mide);
  return g;
}

/** Junta piezas con textura (conserva las uv). */
function juntarConUv(piezas: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  for (const [nombre, n] of [['position', 3], ['normal', 3], ['uv', 2]] as const) {
    const listas = piezas.map((p) => (p.index ? p.toNonIndexed() : p).attributes[nombre]!.array as Float32Array);
    const todo = new Float32Array(listas.reduce((s, l) => s + l.length, 0));
    let i = 0;
    for (const l of listas) {
      todo.set(l, i);
      i += l.length;
    }
    g.setAttribute(nombre, new THREE.BufferAttribute(todo, n));
  }
  return g;
}

/** Un fuste con ESTRÍAS: `n` acanaladuras, de radio `r0` abajo y `r1` arriba. */
function fuste(x: number, z: number, y0: number, y1: number, r0: number, r1: number, n = 16): THREE.BufferGeometry {
  const g = new THREE.CylinderGeometry(r1, r0, y1 - y0, n * 2, 1, true);
  const p = g.attributes.position!;
  for (let i = 0; i < p.count; i++) {
    const a = Math.round((Math.atan2(p.getX(i), p.getZ(i)) / Math.PI) * n);
    if (a % 2 !== 0) {
      p.setX(i, p.getX(i) * 0.92);
      p.setZ(i, p.getZ(i) * 0.92);
    }
  }
  const plana = g.toNonIndexed();
  plana.computeVertexNormals();
  return plana.translate(x, (y0 + y1) / 2, z);
}

/** Una columna dórica: sin basa, el fuste que se estrecha, el equino y el ábaco. */
function dorica(x: number, z: number, y0: number, y1: number, r: number): THREE.BufferGeometry[] {
  const c = r * 0.55;
  return [fuste(x, z, y0, y1 - c, r * 0.98, r * 0.78, 14), new THREE.CylinderGeometry(r, r * 0.8, c * 0.55, 18).translate(x, y1 - c * 0.72, z), caja(x - r, x + r, y1 - c * 0.45, y1, z - r, z + r)];
}

/** Una columna jónica: la basa redonda, el fuste fino y las dos volutas. */
function jonica(x: number, z: number, y0: number, y1: number, r: number): THREE.BufferGeometry[] {
  return [
    new THREE.CylinderGeometry(r * 0.9, r, 0.5, 18).translate(x, y0 + 0.25, z),
    fuste(x, z, y0 + 0.5, y1 - 1, r * 0.8, r * 0.66, 12),
    ...[-1, 1].map((s) => new THREE.CylinderGeometry(0.42, 0.42, r * 1.7, 12).rotateX(Math.PI / 2).translate(x + s * r * 0.62, y1 - 0.72, z)),
    caja(x - r * 0.98, x + r * 0.98, y1 - 0.4, y1, z - r * 0.95, z + r * 0.95),
  ];
}

/* ---------- Texturas ---------- */

/** Mancha un lienzo de motas (el grano de la piedra). */
function motas(ctx: CanvasRenderingContext2D, azar: () => number, lado: number, cuantas: number, tonos: readonly string[], r: readonly [number, number]): void {
  for (let i = 0; i < cuantas; i++) {
    ctx.fillStyle = tonos[Math.floor(azar() * tonos.length)]!;
    ctx.beginPath();
    ctx.ellipse(azar() * lado, azar() * lado, r[0] + azar() * (r[1] - r[0]), (r[0] + azar() * (r[1] - r[0])) * 0.6, azar() * 3, 0, 7);
    ctx.fill();
  }
}

/** La caliza de la roca (24 × 24 m): gris dorada, en paños grandes, con los chorretones de la lluvia y grietas de arriba abajo. */
function texturaRoca(): THREE.CanvasTexture {
  return lienzo(1024, 1024, (ctx) => {
    const azar = crearAzar(1701);
    ctx.fillStyle = '#cdbb9a';
    ctx.fillRect(0, 0, 1024, 1024);
    // Paños de otro tono, más altos que anchos.
    for (let i = 0; i < 90; i++) {
      const [x, y, w, h] = [azar() * 1024, azar() * 1024, 40 + azar() * 110, 90 + azar() * 220];
      ctx.fillStyle = ['rgba(238,226,196,0.22)', 'rgba(168,146,112,0.18)', 'rgba(196,160,112,0.16)'][i % 3]!;
      for (const dx of [0, -1024]) {
        ctx.beginPath();
        ctx.moveTo(x + dx, y);
        ctx.lineTo(x + dx + w, y + h * 0.15);
        ctx.lineTo(x + dx + w * 0.85, y + h);
        ctx.lineTo(x + dx - w * 0.1, y + h * 0.8);
        ctx.fill();
      }
    }
    // Los chorretones oscuros.
    for (let i = 0; i < 40; i++) {
      const [x, y, h] = [azar() * 1000, azar() * 700, 120 + azar() * 260];
      const g = ctx.createLinearGradient(0, y, 0, y + h);
      g.addColorStop(0, 'rgba(110,92,66,0.3)');
      g.addColorStop(1, 'rgba(110,92,66,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x, y, 6 + azar() * 22, h);
    }
    motas(ctx, azar, 1024, 700, ['rgba(110,94,70,0.22)', 'rgba(250,240,216,0.3)'], [1, 5]);
    // Las grietas.
    for (let i = 0; i < 26; i++) {
      let x = 60 + azar() * 900;
      let y = azar() * 1024;
      ctx.strokeStyle = `rgba(84,68,48,${0.3 + azar() * 0.35})`;
      ctx.lineWidth = 1.5 + azar() * 3;
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let k = 0; k < 8; k++) ctx.lineTo((x += (azar() - 0.5) * 38), (y += 14 + azar() * 40));
      ctx.stroke();
    }
    // Matas de alcaparra en alguna grieta.
    for (let i = 0; i < 16; i++) {
      const [x, y] = [40 + azar() * 940, 40 + azar() * 940];
      for (let k = 0; k < 9; k++) {
        ctx.fillStyle = k % 2 ? 'rgba(110,130,70,0.85)' : 'rgba(140,156,88,0.85)';
        ctx.beginPath();
        ctx.arc(x + (azar() - 0.5) * 26, y + azar() * 22, 4 + azar() * 6, 0, 7);
        ctx.fill();
      }
    }
  });
}

/**
 * Un VANO de un templo (una columna de ancho y todo el alto de la parte), pintado con sus
 * sombras: las gradas, la pared de sillares al fondo, el hueco (una puerta, una ventana con su
 * celosía o nada), media columna a cada lado y, encima, el arquitrabe, el friso y la cornisa.
 */
function texturaVano(alto: number, ancho: number, orden: 'dorico' | 'jonico', hueco: 'puerta' | 'ventana' | 'nada'): THREE.CanvasTexture {
  const [W, H] = [256, 1024];
  return lienzo(W, H, (ctx) => {
    const azar = crearAzar(1706 + ancho * 10);
    const mx = W / ancho;
    const my = H / alto;
    const y = (h: number) => H - h * my;
    // La pared del fondo, en sombra suave por arriba y por los lados.
    for (let f = 0; f * 1.1 < alto; f++)
      for (let k = -1; k < 4; k++) {
        ctx.fillStyle = `hsl(38 30% ${70 + ((f * 5 + k * 3 + 9) % 6) * 1.6}%)`;
        ctx.fillRect(((k + (f % 2) * 0.5) * W) / 3, y((f + 1) * 1.1), W / 3 - 1.5, 1.1 * my - 1.5);
      }
    const base = 2.1;
    const techo = alto * 0.8;
    const sombra = ctx.createLinearGradient(0, y(techo), 0, y(techo - 7));
    sombra.addColorStop(0, 'rgba(70,50,30,0.6)');
    sombra.addColorStop(1, 'rgba(70,50,30,0)');
    ctx.fillStyle = sombra;
    ctx.fillRect(0, y(techo), W, 7 * my);
    if (hueco !== 'nada') {
      const [w, h0, h1] = hueco === 'puerta' ? [2.7, base, techo * 0.62] : [2.3, techo * 0.36, techo * 0.72];
      const [a, b] = [W / 2 - (w / 2) * mx, W / 2 + (w / 2) * mx];
      ctx.fillStyle = '#efe4ca';
      ctx.fillRect(a - 0.45 * mx, y(h1 + 0.7), b - a + 0.9 * mx, (h1 - h0 + 0.7) * my);
      ctx.fillRect(a - 0.8 * mx, y(h1 + 1.2), b - a + 1.6 * mx, 0.6 * my);
      const g = ctx.createLinearGradient(a, 0, b, 0);
      g.addColorStop(0, '#2c2218');
      g.addColorStop(1, '#5a4832');
      ctx.fillStyle = g;
      ctx.fillRect(a, y(h1), b - a, (h1 - h0) * my);
      ctx.strokeStyle = hueco === 'puerta' ? '#8a6a34' : '#b8a27a';
      ctx.lineWidth = hueco === 'puerta' ? 3 : 4;
      const filas = hueco === 'puerta' ? 5 : 6;
      for (let k = 0; k <= filas; k++) ctx.strokeRect(a + 2, y(h1) + (k * (h1 - h0) * my) / (filas + 1), b - a - 4, ((h1 - h0) * my) / (filas + 1));
      ctx.fillStyle = ctx.strokeStyle;
      ctx.fillRect(W / 2 - 2, y(h1), 4, (h1 - h0) * my);
    }
    // Las gradas.
    for (let k = 0; k < 3; k++) {
      ctx.fillStyle = ['#c9b996', '#dccdaa', '#efe3c6'][k]!;
      ctx.fillRect(0, y((k + 1) * 0.7), W, 0.7 * my);
      ctx.fillStyle = 'rgba(80,60,36,0.35)';
      ctx.fillRect(0, y(k * 0.7) - 2, W, 2);
    }
    // Media columna a cada lado: el lienzo se repite, y juntas son una.
    const r0 = orden === 'dorico' ? 1.45 : 1.05;
    const r1 = r0 * 0.8;
    const cap = orden === 'dorico' ? 1.5 : 1.7;
    for (const cx of [0, W]) {
      const g = ctx.createLinearGradient(cx - r0 * mx, 0, cx + r0 * mx, 0);
      for (const [q, c] of [[0, '#a8946c'], [0.18, '#e4d6b4'], [0.42, '#fffaea'], [0.7, '#e2d2ae'], [1, '#8a744e']] as const) g.addColorStop(q, c);
      ctx.fillStyle = 'rgba(60,44,26,0.35)';
      ctx.fillRect(cx + r0 * mx * 0.6, y(techo), r0 * mx, (techo - base) * my);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(cx - r0 * mx, y(base));
      ctx.lineTo(cx - r1 * mx, y(techo - cap));
      ctx.lineTo(cx + r1 * mx, y(techo - cap));
      ctx.lineTo(cx + r0 * mx, y(base));
      ctx.fill();
      for (let k = -4; k <= 4; k++) {
        ctx.strokeStyle = 'rgba(120,98,62,0.42)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx + (Math.sin((k / 5) * 1.5) * r0 * mx) / 1.02, y(base));
        ctx.lineTo(cx + (Math.sin((k / 5) * 1.5) * r1 * mx) / 1.02, y(techo - cap));
        ctx.stroke();
      }
      ctx.fillStyle = '#f4ead0';
      if (orden === 'dorico') {
        ctx.beginPath();
        ctx.moveTo(cx - r1 * mx, y(techo - cap));
        ctx.lineTo(cx - r0 * 1.15 * mx, y(techo - cap * 0.45));
        ctx.lineTo(cx + r0 * 1.15 * mx, y(techo - cap * 0.45));
        ctx.lineTo(cx + r1 * mx, y(techo - cap));
        ctx.fill();
        ctx.fillRect(cx - r0 * 1.2 * mx, y(techo), r0 * 2.4 * mx, cap * 0.45 * my);
      } else {
        ctx.fillRect(cx - r0 * 1.2 * mx, y(techo), r0 * 2.4 * mx, cap * 0.4 * my);
        for (const s of [-1, 1]) {
          ctx.beginPath();
          ctx.arc(cx + s * r0 * mx * 1.05, y(techo - cap * 0.6), 0.55 * mx, 0, 7);
          ctx.fill();
          ctx.strokeStyle = '#9a845a';
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(cx + s * r0 * mx * 1.05, y(techo - cap * 0.6), 0.25 * mx, 0, 7);
          ctx.stroke();
        }
        ctx.fillRect(cx - r0 * 1.15 * mx, y(base + 0.6), r0 * 2.3 * mx, 0.6 * my);
      }
    }
    // El arquitrabe, el friso y la cornisa, con su sombra.
    const [f0, f1] = [techo + (alto - techo) * 0.36, techo + (alto - techo) * 0.74];
    ctx.fillStyle = '#eadfc4';
    ctx.fillRect(0, y(f0), W, (f0 - techo) * my);
    ctx.fillStyle = orden === 'dorico' ? '#dccba4' : '#8d98a4';
    ctx.fillRect(0, y(f1), W, (f1 - f0) * my);
    if (orden === 'dorico')
      for (const c of [0, W / 2, W])
        for (const d of [-0.62, -0.05, 0.52]) {
          ctx.fillStyle = '#f2e8d0';
          ctx.fillRect(c + (d - 0.14) * mx, y(f1), 0.44 * mx, (f1 - f0) * my);
          ctx.fillStyle = 'rgba(110,88,54,0.55)';
          ctx.fillRect(c + (d + 0.3) * mx, y(f1), 0.12 * mx, (f1 - f0) * my);
        }
    else
      for (let k = 0; k < 4; k++) {
        // Las figuras de mármol blanco, sobre la piedra azul de Eleusis.
        const x = ((k + 0.5) * W) / 4;
        ctx.fillStyle = '#f0e8d6';
        ctx.beginPath();
        ctx.arc(x, y(f1 - 0.7), 0.28 * mx, 0, 7);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(x - 0.3 * mx, y(f1 - 1));
        ctx.lineTo(x + 0.3 * mx, y(f1 - 1));
        ctx.lineTo(x + (0.5 + azar() * 0.2) * mx, y(f0 + 0.15));
        ctx.lineTo(x - 0.45 * mx, y(f0 + 0.15));
        ctx.fill();
      }
    ctx.fillStyle = '#fbf4e2';
    ctx.fillRect(0, y(f0 + 0.3), W, 0.35 * my);
    ctx.fillRect(0, 0, W, y(f1));
    ctx.fillStyle = 'rgba(80,60,34,0.45)';
    ctx.fillRect(0, y(f1), W, 0.45 * my);
    ctx.fillStyle = 'rgba(120,98,62,0.35)';
    ctx.fillRect(0, y(f1 + (alto - f1) * 0.5), W, 2);
  });
}

/** Los SILLARES de mármol (8 × 8 m, ocho hiladas): bien cortados, cada uno de su tono, con la junta fina y algún desconchón. */
function texturaSillares(): THREE.CanvasTexture {
  return lienzo(512, 512, (ctx) => {
    const azar = crearAzar(1702);
    for (let f = 0; f < 8; f++)
      for (let c = -1; c < 4; c++) {
        const x = c * 128 + (f % 2) * 64;
        const l = 78 + azar() * 12;
        // (el bloque que se sale por un lado es el mismo que entra por el otro)
        ctx.fillStyle = c === -1 || c === 3 ? `hsl(39 40% ${80 + (f % 3) * 2}%)` : `hsl(${36 + azar() * 6} ${32 + azar() * 16}% ${l}%)`;
        ctx.fillRect(x, f * 64, 128, 64);
        ctx.strokeStyle = 'rgba(110,88,56,0.55)';
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 1, f * 64 + 1, 126, 62);
        ctx.fillStyle = 'rgba(255,252,240,0.5)';
        ctx.fillRect(x + 3, f * 64 + 3, 122, 2);
      }
    motas(ctx, azar, 512, 160, ['rgba(160,124,74,0.12)', 'rgba(255,250,236,0.2)'], [6, 34]);
    motas(ctx, azar, 512, 70, ['rgba(120,96,64,0.35)'], [1, 4]);
  });
}

/** El suelo de Plaka (8 × 8 m): losas de mármol gastado, de varios tamaños, con sus juntas de tierra. */
function texturaLosas(): THREE.CanvasTexture {
  return lienzo(1024, 1024, (ctx) => {
    const azar = crearAzar(1703);
    ctx.fillStyle = '#a08e70';
    ctx.fillRect(0, 0, 1024, 1024);
    for (let f = 0; f < 8; f++) {
      let x = 0;
      while (x < 1024) {
        const w = Math.min(90 + azar() * 130, 1024 - x);
        const ancho = 1024 - (x + w) < 70 ? 1024 - x : w;
        ctx.fillStyle = `hsl(${36 + azar() * 8} ${16 + azar() * 16}% ${70 + azar() * 14}%)`;
        ctx.beginPath();
        ctx.roundRect(x + 3, f * 128 + 3, ancho - 6, 122, 8);
        ctx.fill();
        x += ancho;
      }
    }
    motas(ctx, azar, 1024, 380, ['rgba(120,100,70,0.13)', 'rgba(255,252,240,0.2)'], [4, 46]);
    motas(ctx, azar, 1024, 420, ['rgba(84,70,50,0.3)'], [1, 3]);
  });
}

/** La LONA del andamio (25 × 36 m, entera): el Partenón dibujado, a línea, como en las obras de los monumentos. */
function texturaLona(): THREE.CanvasTexture {
  return lienzo(
    720,
    1024,
    (ctx) => {
      const m = 1024 / 36;
      const y = (h: number) => 1024 - h * m;
      ctx.fillStyle = '#e4e2d8';
      ctx.fillRect(0, 0, 720, 1024);
      // El cielo del dibujo, entre las columnas.
      const cielo = ctx.createLinearGradient(0, y(26), 0, y(3));
      cielo.addColorStop(0, '#9ec4e2');
      cielo.addColorStop(1, '#cfe2ee');
      ctx.fillStyle = cielo;
      ctx.fillRect(0, y(26), 720, 23 * m);
      ctx.strokeStyle = '#8a7a5e';
      ctx.lineWidth = 2;
      // Tres columnas dóricas con sus estrías, donde irían las del medio.
      for (const cx of [2.1, 9.3, 15.7, 22.9]) {
        const [a, b] = [(cx - 1.5) * m, (cx + 1.5) * m];
        ctx.fillStyle = '#efe3c8';
        ctx.beginPath();
        ctx.moveTo(a, y(3));
        ctx.lineTo(a + 9, y(25));
        ctx.lineTo(b - 9, y(25));
        ctx.lineTo(b, y(3));
        ctx.fill();
        for (let k = 0; k <= 8; k++) {
          ctx.strokeStyle = k === 0 || k === 8 ? '#8a7a5e' : 'rgba(150,130,96,0.6)';
          ctx.beginPath();
          ctx.moveTo(a + ((b - a) * k) / 8, y(3));
          ctx.lineTo(a + 9 + ((b - a - 18) * k) / 8, y(25));
          ctx.stroke();
        }
        ctx.fillStyle = '#f4ead2';
        ctx.fillRect(a - 3, y(26), b - a + 6, m);
        ctx.strokeRect(a - 3, y(26), b - a + 6, m);
      }
      // El arquitrabe, el friso (triglifos y metopas) y la cornisa.
      ctx.fillStyle = '#f0e6cc';
      ctx.fillRect(0, y(36), 720, 10 * m);
      ctx.strokeStyle = '#8a7a5e';
      for (const h of [29, 33.4, 34]) {
        ctx.beginPath();
        ctx.moveTo(0, y(h));
        ctx.lineTo(720, y(h));
        ctx.stroke();
      }
      for (let x = 0.3; x < 25; x += 3.45)
        for (const k of [0, 0.45, 0.9]) {
          ctx.fillStyle = '#b8a680';
          ctx.fillRect((x + k) * m, y(33.2), 0.28 * m, 4 * m);
        }
      ctx.fillStyle = '#d8ccae';
      ctx.fillRect(0, y(3), 720, 3 * m);
      for (const h of [1, 2, 3]) {
        ctx.beginPath();
        ctx.moveTo(0, y(h));
        ctx.lineTo(720, y(h));
        ctx.stroke();
      }
      // Los dobleces de la tela.
      for (let h = 0; h < 36; h += 4) {
        ctx.fillStyle = 'rgba(70,70,80,0.1)';
        ctx.fillRect(0, y(h), 720, 4);
        ctx.fillStyle = 'rgba(255,255,255,0.25)';
        ctx.fillRect(0, y(h) + 4, 720, 3);
      }
    },
    false,
  );
}

/** Las fachadas de Plaka (cuatro casas de 11 × 9 m, una al lado de otra): neoclásicas, de colores, con sus contraventanas, su balcón y su puerta. */
function texturaCasas(): THREE.CanvasTexture {
  return lienzo(1024, 256, (ctx) => {
    const azar = crearAzar(1704);
    const casas = [
      { muro: '#e8b45c', puerta: '#2a5a8a', zocalo: '#b88a44' },
      { muro: '#f2ede0', puerta: '#2468b0', zocalo: '#c8c0ac' },
      { muro: '#d88a6a', puerta: '#2f6a4a', zocalo: '#a8604a' },
      { muro: '#f0d8a8', puerta: '#7a3a2a', zocalo: '#c0a878' },
    ];
    casas.forEach((c, i) => {
      const x = i * 256;
      ctx.fillStyle = c.muro;
      ctx.fillRect(x, 0, 256, 256);
      for (let k = 0; k < 90; k++) {
        ctx.fillStyle = `rgba(${azar() < 0.5 ? '255,250,235' : '120,90,60'},0.07)`;
        ctx.fillRect(x + azar() * 240, azar() * 240, 8 + azar() * 30, 4 + azar() * 20);
      }
      ctx.fillStyle = c.zocalo;
      ctx.fillRect(x, 234, 256, 22);
      ctx.fillStyle = '#fbf6ea';
      ctx.fillRect(x, 0, 256, 12); // la cornisa
      ctx.fillRect(x, 118, 256, 6);
      for (const p of [x, x + 246]) ctx.fillRect(p, 0, 10, 256);
      const ventana = (vx: number, vy: number, w: number, h: number) => {
        ctx.fillStyle = '#fbf6ea';
        ctx.fillRect(vx - 5, vy - 7, w + 10, h + 11);
        ctx.fillStyle = '#33485a';
        ctx.fillRect(vx, vy, w, h);
        ctx.fillStyle = c.puerta;
        ctx.fillRect(vx - 14, vy, 13, h);
        ctx.fillRect(vx + w + 1, vy, 13, h);
        ctx.fillStyle = 'rgba(0,0,0,0.22)';
        for (let q = vy + 4; q < vy + h; q += 6) {
          ctx.fillRect(vx - 13, q, 11, 2);
          ctx.fillRect(vx + w + 2, q, 11, 2);
        }
      };
      for (const vx of [38, 114, 190]) ventana(x + vx, 34, 28, 66);
      ventana(x + 38, 148, 28, 56);
      ventana(x + 190, 148, 28, 56);
      // El balcón del medio, con su barandilla de hierro.
      ctx.fillStyle = '#fbf6ea';
      ctx.fillRect(x + 90, 102, 76, 7);
      ctx.fillStyle = '#2a2a30';
      ctx.fillRect(x + 92, 78, 72, 3);
      for (let q = 92; q < 164; q += 6) ctx.fillRect(x + q, 80, 2, 23);
      // La puerta, con su frontoncito.
      ctx.fillStyle = '#fbf6ea';
      ctx.fillRect(x + 104, 146, 48, 110);
      ctx.beginPath();
      ctx.moveTo(x + 98, 146);
      ctx.lineTo(x + 128, 130);
      ctx.lineTo(x + 158, 146);
      ctx.fill();
      ctx.fillStyle = c.puerta;
      ctx.fillRect(x + 110, 154, 36, 102);
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.fillRect(x + 127, 154, 2, 102);
    });
  });
}

/** La Torre de los Vientos, desplegada (sus ocho caras): los sillares y, arriba, el friso con los ocho vientos volando. */
function texturaVientos(): THREE.CanvasTexture {
  return lienzo(1024, 512, (ctx) => {
    ctx.fillStyle = '#e4d6b8';
    ctx.fillRect(0, 0, 1024, 512);
    const m = 512 / VIENTOS.alto;
    for (let f = 0; f < 11; f++)
      for (let k = 0; k < 16; k++) {
        ctx.strokeStyle = 'rgba(120,98,64,0.45)';
        ctx.lineWidth = 2;
        ctx.strokeRect(k * 64 + (f % 2) * 32, 512 - (f + 1) * 0.86 * m, 64, 0.86 * m);
      }
    ctx.fillStyle = '#c8b48c';
    ctx.fillRect(0, 0, 1024, 2.9 * m);
    ctx.fillStyle = '#f0e4c8';
    ctx.fillRect(0, 0, 1024, 0.4 * m);
    ctx.fillRect(0, 2.6 * m, 1024, 0.35 * m);
    for (let k = 0; k < 8; k++) {
      ctx.save();
      ctx.translate(k * 128 + 64, 1.5 * m);
      if (k % 2) ctx.scale(-1, 1);
      // Un hombre con alas, echado hacia delante, con la túnica al viento.
      for (const [dx, dy, color] of [[2, 3, 'rgba(90,70,40,0.55)'], [0, 0, '#f6ecd4']] as const) {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.ellipse(dx - 4, dy, 26, 9, -0.25, 0, 7);
        ctx.ellipse(dx + 26, dy - 14, 8, 9, 0, 0, 7);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(dx + 8, dy - 6);
        ctx.quadraticCurveTo(dx - 14, dy - 40, dx - 44, dy - 30);
        ctx.quadraticCurveTo(dx - 26, dy - 14, dx - 10, dy + 2);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(dx - 20, dy + 2);
        ctx.quadraticCurveTo(dx - 44, dy + 4, dx - 54, dy + 22);
        ctx.quadraticCurveTo(dx - 30, dy + 18, dx - 8, dy + 10);
        ctx.fill();
        ctx.fillRect(dx + 20, dy - 4, 26, 6);
      }
      ctx.restore();
    }
    // La puerta, en una de las caras.
    ctx.fillStyle = '#6a5436';
    ctx.fillRect(4 * 128 + 44, 512 - 3.6 * m, 40, 3.6 * m);
    ctx.strokeStyle = '#f0e4c8';
    ctx.lineWidth = 7;
    ctx.strokeRect(4 * 128 + 44, 512 - 3.6 * m, 40, 3.8 * m);
  });
}

/** Los muros de Kapnikarea (5 × 5 m): piedra con hiladas de ladrillo rodeando cada sillar, a la bizantina. */
function texturaBizantina(): THREE.CanvasTexture {
  return lienzo(256, 256, (ctx) => {
    const azar = crearAzar(1705);
    ctx.fillStyle = '#a85a3c';
    ctx.fillRect(0, 0, 256, 256);
    for (let f = 0; f < 6; f++)
      for (let c = -1; c < 4; c++) {
        ctx.fillStyle = `hsl(38 26% ${66 + ((f * 7 + c * 5 + 12) % 5) * 3}%)`;
        ctx.fillRect(c * 64 + (f % 2) * 32 + 5, (f * 256) / 6 + 5, 54, 256 / 6 - 10);
      }
    motas(ctx, azar, 256, 60, ['rgba(90,70,46,0.18)', 'rgba(255,248,230,0.18)'], [2, 14]);
  });
}

/** La bandera griega: nueve franjas azules y blancas y la cruz. */
function texturaBandera(): THREE.CanvasTexture {
  return lienzo(
    162,
    108,
    (ctx) => {
      for (let i = 0; i < 9; i++) {
        ctx.fillStyle = i % 2 ? '#ffffff' : '#1c5cb4';
        ctx.fillRect(0, i * 12, 162, 12);
      }
      ctx.fillStyle = '#1c5cb4';
      ctx.fillRect(0, 0, 60, 60);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(24, 0, 12, 60);
      ctx.fillRect(0, 24, 60, 12);
    },
    false,
  );
}

/* ---------- La Acrópolis ---------- */

/** Un paño de roca: una pared con bultos y grietas, siempre por dentro de lo que choca. (u: a lo largo; `poner`: dónde cae cada punto, con lo que se mete.) */
function panoDeRoca(semilla: number, largo: number, alto: number, poner: (u: number, y: number, dentro: number) => [number, number, number]): THREE.BufferGeometry {
  const azar = crearAzar(semilla);
  const nu = Math.round(largo / 2.6);
  const nv = Math.round(alto / 2.6);
  const hondo: number[][] = Array.from({ length: nv + 1 }, (_, j) =>
    Array.from({ length: nu + 1 }, (_, i) => {
      const borde = i === 0 || i === nu || j === nv;
      if (borde) return 0.04;
      const u = (i / nu) * largo;
      const y = (j / nv) * alto;
      // Vetas en diagonal, repisas y el azar de cada punto.
      const veta = Math.sin(u * 0.34 + y * 0.5 + Math.sin(y * 0.23) * 2) * 0.5 + 0.5;
      const capa = Math.sin(y * 0.9 + Math.sin(u * 0.16) * 2.4) * 0.5 + 0.5;
      return 0.06 + 0.95 * (0.42 * veta + 0.28 * capa + 0.3 * azar());
    }),
  );
  const pos: number[] = [];
  const uv: number[] = [];
  const punto = (i: number, j: number) => {
    const [u, y] = [(i / nu) * largo, (j / nv) * alto];
    pos.push(...poner(u, y, hondo[j]![i]!));
    uv.push(u / 24, y / 24);
  };
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) {
      const d = (i + j) % 2 === 0;
      for (const [a, b] of d ? [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]] : [[0, 0], [1, 0], [0, 1], [1, 0], [1, 1], [0, 1]]) punto(i + a!, j + b!);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

/** La roca, los muros de sillares, los suelos de las terrazas y la lona del Partenón. */
function crearMuros(): THREE.Object3D[] {
  const [roca, , , partenon] = PARTES as readonly [typeof PARTES[number], typeof PARTES[number], typeof PARTES[number], typeof PARTES[number]];
  const F = FONDO_ACROPOLIS;
  const rocas = [
    panoDeRoca(1711, roca.w * 2, roca.h1, (u, y, d) => [roca.w - u, y, roca.z + d]),
    panoDeRoca(1712, F - roca.z, roca.h1, (u, y, d) => [roca.w - d, y, F - u]),
    panoDeRoca(1713, F - roca.z, roca.h1, (u, y, d) => [-roca.w + d, y, roca.z + u]),
    panoDeRoca(1714, roca.w * 2, roca.h1, (u, y, d) => [-roca.w + u, y, F - d]),
  ];
  const sillares: THREE.BufferGeometry[] = [];
  const suelos: THREE.BufferGeometry[] = [];
  const mide = [8, 8] as const;
  const M = 0.06; // lo que se mete lo dibujado de lo que choca
  // Los vanos pintados de cada templo: los del muro del medio (con sus puertas o ventanas) y los de los lados.
  const pintados = new Map<THREE.CanvasTexture, THREE.BufferGeometry[]>();
  const vano = (p: (typeof PARTES)[number]) => (p === partenon ? (['dorico', 8] as const) : p === PARTES[1] ? (['dorico', 8.33] as const) : (['jonico', 7.75] as const));
  for (const p of PARTES) {
    // Lo alto de la parte: hasta la cara de la de encima (la cumbre, entera).
    const encima = PARTES.find((q) => q.h0 === p.h1);
    if (encima) suelos.push(piso(-p.w, p.w, p.z, encima.z + 4.8, p.h1, 6), piso(-p.w, -encima.w + 0.1, encima.z + 4.8, F, p.h1, 6), piso(encima.w - 0.1, p.w, encima.z + 4.8, F, p.h1, 6));
    else suelos.push(piso(-p.w, p.w, p.z, F, p.h1, 6));
    if (p === roca) continue;
    const suyos = PORTICOS.filter((q) => q.z0 === p.z);
    const izq = suyos.find((q) => q.x0 < 0);
    const der = suyos.find((q) => q.x0 > 0);
    // Los lados y el fondo: como si las columnas dieran la vuelta al templo.
    const [orden, ancho] = vano(p);
    const hondo = suyos[0]!.z1;
    const lados = [pared(p.w - M, hondo, p.w - M, p.z + 0.1, p.h0, p.h1, mide), pared(-p.w + M, p.z + 0.1, -p.w + M, hondo, p.h0, p.h1, mide)];
    // (del lado del pórtico, el dintel y el podio, que su hueco se ve de lado)
    for (const [k, q] of [der, izq].entries()) {
      if (!q) sillares.push(lados[k]!);
      else for (const [h0, h1] of [[p.h0, q.suelo], [q.techo, p.h1]] as const) sillares.push(k === 0 ? pared(p.w - M, hondo, p.w - M, p.z + 0.1, h0, h1, mide) : pared(-p.w + M, p.z + 0.1, -p.w + M, hondo, h0, h1, mide));
    }
    pintados.set(texturaVano(p.h1 - p.h0, ancho, orden, 'nada'), [vanos(p.w - M, F, p.w - M, hondo, p.h0, p.h1, ancho), vanos(-p.w + M, hondo, -p.w + M, F, p.h0, p.h1, ancho), vanos(p.w, F - M, -p.w, F - M, p.h0, p.h1, ancho).rotateY(Math.PI).translate(0, 0, 2 * (F - M))]);
    // El muro del medio (el del Partenón, tapado por la lona) y los lados sin pórtico.
    if (p !== partenon) pintados.set(texturaVano(p.h1 - p.h0, ancho, orden, p === PARTES[1] ? 'puerta' : 'ventana'), [vanos(der ? MEDIO_CENTRO : p.w, p.z + M, izq ? -MEDIO_CENTRO : -p.w, p.z + M, p.h0, p.h1, ancho)]);
    for (const q of suyos) {
      const s = Math.sign(q.x0 + q.x1);
      // El podio, la pared del fondo, la del lado del medio y el dintel (por delante y por debajo).
      sillares.push(pared(q.x1, q.z0 + M, q.x0, q.z0 + M, p.h0, q.suelo, mide), pared(q.x1, q.z1, q.x0, q.z1, q.suelo, q.techo, mide));
      sillares.push(s > 0 ? pared(MEDIO_CENTRO, q.z0, MEDIO_CENTRO, q.z1, q.suelo, q.techo, mide) : pared(-MEDIO_CENTRO, q.z1, -MEDIO_CENTRO, q.z0, q.suelo, q.techo, mide));
      sillares.push(pared(q.x1, q.z0 + 0.3, q.x0, q.z0 + 0.3, q.techo, p.h1, mide), piso(q.x0, q.x1, q.z0, q.z1, 0, 6).rotateX(Math.PI).translate(0, q.techo, q.z0 + q.z1));
      suelos.push(piso(q.x0, q.x1, q.z0, q.z1, q.suelo, 6));
    }
  }
  const marmol = new THREE.MeshStandardMaterial({ map: texturaSillares(), roughness: 0.75 });
  const lona = new THREE.Mesh(new THREE.PlaneGeometry(MEDIO_CENTRO * 2, partenon.h1 - partenon.h0).rotateY(Math.PI).translate(0, (partenon.h0 + partenon.h1) / 2, partenon.z + 0.12), new THREE.MeshStandardMaterial({ map: texturaLona(), roughness: 0.95 }));
  lona.receiveShadow = true;
  return [
    conSombra(new THREE.Mesh(juntarConUv(rocas), new THREE.MeshStandardMaterial({ map: texturaRoca(), roughness: 0.95 }))),
    conSombra(new THREE.Mesh(juntarConUv(sillares), marmol)),
    conSombra(new THREE.Mesh(juntarConUv(suelos), new THREE.MeshStandardMaterial({ map: texturaLosas(), roughness: 0.85, color: 0xfff4e0 }))),
    ...[...pintados].map(([map, piezas]) => conSombra(new THREE.Mesh(juntarConUv(piezas), new THREE.MeshStandardMaterial({ map, roughness: 0.75 })))),
    lona,
  ];
}

/** Una CARIÁTIDE: la túnica en pliegues, el talle, los hombros, la trenza y, en la cabeza, el cesto que sostiene el techo. */
function cariatide(x: number, z: number, y0: number, y1: number): THREE.BufferGeometry[] {
  const k = (y1 - y0) / 5.6;
  const y = (h: number) => y0 + h * k;
  return [
    fuste(x, z, y(0), y(3), 0.5, 0.34, 9),
    fuste(x, z, y(2.85), y(3.3), 0.42, 0.36, 9),
    new THREE.CylinderGeometry(0.4, 0.31, 0.95 * k, 12).scale(1, 1, 0.75).translate(x, y(3.75), z),
    new THREE.SphereGeometry(0.4, 12, 8).scale(1.1, 0.5, 0.72).translate(x, y(4.2), z),
    ...[-1, 1].map((s) => new THREE.SphereGeometry(0.15, 8, 6).translate(x + s * 0.15, y(3.95), z - 0.22)),
    ...[-1, 1].map((s) => new THREE.CylinderGeometry(0.09, 0.08, 1.3 * k, 8).translate(x + s * 0.44, y(3.55), z)),
    new THREE.CylinderGeometry(0.12, 0.14, 0.4 * k, 8).translate(x, y(4.5), z),
    new THREE.SphereGeometry(0.22, 12, 10).scale(0.9, 1.15, 1).translate(x, y(4.82), z),
    new THREE.SphereGeometry(0.25, 10, 8).scale(1, 0.9, 0.95).translate(x, y(4.92), z + 0.07),
    new THREE.CylinderGeometry(0.1, 0.07, 0.9 * k, 8).translate(x, y(4.35), z + 0.24),
    new THREE.CylinderGeometry(0.46, 0.24, 0.35 * k, 14).translate(x, y(5.28), z),
    caja(x - 0.5, x + 0.5, y(5.45), y1, z - 0.5, z + 0.5),
  ];
}

/** Las columnas, los frisos y las cornisas, las Cariátides, el andamio y las ruinas de la cumbre. */
function vestirAcropolis(l: Lote): void {
  // Columnas y dinteles de los pórticos.
  for (const q of PORTICOS) {
    const p = PARTES.find((r) => r.z === q.z0)!;
    for (const x of q.columnas) l.pon(MARMOL, ...(q.orden === 'dorico' ? dorica : jonica)(x, q.zc, q.suelo, q.techo, q.r));
    const alto = p.h1 - q.techo;
    const [f0, f1] = [q.techo + alto * 0.36, q.techo + alto * 0.74];
    // El arquitrabe con su listón, el friso y la cornisa (que llega justo a lo que choca).
    l.pon(MARMOL, caja(q.x0, q.x1, f0 - 0.35, f0, q.z0 + 0.12, q.z0 + 0.4), caja(q.x0, q.x1, f1, f1 + 0.45, q.z0 + 0.12, q.z0 + 0.4), caja(q.x0, q.x1, f1 + 0.45, p.h1 - 0.02, q.z0 + 0.02, q.z0 + 0.4));
    if (q.orden === 'dorico') {
      const n = Math.round((q.x1 - q.x0) / 3.6);
      for (let i = 0; i < n; i++) {
        const x = q.x0 + ((i + 0.5) * (q.x1 - q.x0)) / n;
        for (const d of [-0.5, 0, 0.5]) l.pon(MIEL, caja(x + d - 0.17, x + d + 0.17, f0 + 0.1, f1, q.z0 + 0.14, q.z0 + 0.35));
        // En las metopas, entre triglifo y triglifo, un jinete en relieve.
        if (i < n - 1) {
          const cx = x + (q.x1 - q.x0) / n / 2;
          const cy = (f0 + f1) / 2;
          const e = Math.min((f1 - f0) / 3, 1);
          l.pon(MARMOL, new THREE.SphereGeometry(0.62 * e, 8, 6).scale(1.3, 0.7, 0.25).translate(cx, cy - 0.1 * e, q.z0 + 0.28), new THREE.SphereGeometry(0.28 * e, 8, 6).scale(1, 1.5, 0.4).translate(cx + 0.15, cy + 0.62 * e, q.z0 + 0.26), ...[-0.5, -0.25, 0.3, 0.55].map((d) => caja(cx + d * e - 0.07, cx + d * e + 0.07, cy - 1.05 * e, cy - 0.3 * e, q.z0 + 0.2, q.z0 + 0.32)));
        }
      }
    } else l.pon(0x8d98a4, caja(q.x0, q.x1, f0, f1, q.z0 + 0.2, q.z0 + 0.35)); // el friso del Erecteión, de piedra azul de Eleusis
  }
  // El pórtico de las Cariátides.
  const C = CARIATIDES;
  const e = PARTES[2]!.h0;
  l.pon(MARMOL_VIEJO, caja(C.x0 + 0.1, C.x1 - 0.1, e, e + C.podio - 0.3, C.z0 + 0.1, C.z1));
  l.pon(MARMOL, caja(C.x0, C.x1, e + C.podio - 0.3, e + C.podio, C.z0, C.z1), caja(C.x0 + 0.15, C.x1 - 0.15, e + C.techo, e + C.alto - 0.5, C.z0 + 0.15, C.z1), caja(C.x0, C.x1, e + C.alto - 0.5, e + C.alto, C.z0, C.z1));
  for (let x = C.x0 + 0.5; x < C.x1 - 0.2; x += 0.62) l.pon(MARMOL_VIEJO, caja(x, x + 0.3, e + C.alto - 0.8, e + C.alto - 0.5, C.z0 + 0.04, C.z0 + 0.2));
  for (const [x, z] of SITIOS_CARIATIDES) l.pon(MARMOL, ...cariatide(x, z, e + C.podio, e + C.techo));
  // El ANDAMIO del Partenón: los tubos (pegados a la lona) y las riostras.
  const P = PARTES[3]!;
  const z = P.z + 0.09;
  const tubos: THREE.BufferGeometry[] = [];
  const xs = [-12.3, -8.2, -4.1, 0, 4.1, 8.2, 12.3];
  for (const x of xs) tubos.push(barra([x, P.h0, z], [x, P.h1, z], 0.07));
  for (let h = P.h0 + 2; h < P.h1; h += 4) {
    tubos.push(barra([-12.3, h, z], [12.3, h, z], 0.06));
    for (const i of [0, 5]) tubos.push(barra([xs[i]!, h, z], [xs[i + 1]!, Math.min(h + 4, P.h1), z], 0.05));
  }
  l.pon(TUBO, ...tubos);
  // La cumbre: las dos esquinas del frontón, con la cornisa que sube hacia el medio.
  const a = ALTO_ACROPOLIS;
  const z0 = CUMBRE_GRECIA.z0;
  let antes = 0.25;
  for (const t of FRONTON.trozos) {
    for (const s of [-1, 1]) {
      const [xf, xm] = [s * t.x1, s * t.x0]; // el de fuera, más bajo
      const forma = new THREE.Shape([new THREE.Vector2(xf, 0), new THREE.Vector2(xm, 0), new THREE.Vector2(xm, t.alto), new THREE.Vector2(xf, antes)]);
      l.pon(MARMOL_VIEJO, new THREE.ExtrudeGeometry(forma, { depth: FRONTON.fondo - 0.3, bevelEnabled: false }).translate(0, a, z0 + 0.25));
      const largo = Math.hypot(xf - xm, t.alto - antes);
      l.pon(MARMOL, new THREE.BoxGeometry(largo, 0.36, FRONTON.fondo).rotateZ(Math.atan2(antes - t.alto, xf - xm)).translate((xf + xm) / 2, a + (t.alto + antes) / 2 - 0.18, z0 + FRONTON.fondo / 2));
    }
    antes = t.alto;
  }
  // Las figuras que quedan en el frontón: el caballo y el dios tumbado (en relieve).
  for (const s of [-1, 1]) l.pon(MARMOL, new THREE.SphereGeometry(0.55, 10, 8).scale(1.7, 0.75, 0.3).translate(s * 16.6, a + 1.1, z0 + 0.3), new THREE.SphereGeometry(0.32, 8, 6).scale(1, 1.4, 0.5).translate(s * 15.7, a + 1.9, z0 + 0.3), new THREE.SphereGeometry(0.4, 8, 6).scale(2, 0.6, 0.3).translate(s * 20.6, a + 0.7, z0 + 0.3));
  // Las columnas del fondo, con lo que queda del dintel.
  const K = COLUMNAS_CUMBRE;
  for (const x of K.x) l.pon(MARMOL, ...dorica(x, K.z, a, a + K.alto, K.r));
  l.pon(MARMOL_VIEJO, caja(K.x[0]! - K.r, K.x[K.x.length - 1]! + K.r, a + K.alto, a + K.alto + K.dintel - 0.4, K.z - K.r + 0.15, K.z + K.r - 0.15));
  l.pon(MARMOL, caja(K.x[0]! - K.r, K.x[K.x.length - 1]! + K.r, a + K.alto + K.dintel - 0.4, a + K.alto + K.dintel, K.z - K.r, K.z + K.r));
  // El murete: sillares sueltos por los lados y por detrás.
  const U = CUMBRE_GRECIA;
  const azar = crearAzar(1720);
  for (let q = U.z0 + FRONTON.fondo + 0.1; q < U.z1 - 0.6; q += 1.9) for (const s of [-1, 1]) l.pon(azar() < 0.5 ? MARMOL : MARMOL_VIEJO, caja(s * U.x1 - 0.22, s * U.x1 + 0.22, a, a + PRETIL_GRECIA - azar() * 0.18, q, Math.min(q + 1.84, U.z1)));
  for (let q = U.x0 + 0.3; q < U.x1 - 0.4; q += 1.9) l.pon(azar() < 0.5 ? MARMOL : MARMOL_VIEJO, caja(q, Math.min(q + 1.84, U.x1), a, a + PRETIL_GRECIA - azar() * 0.18, U.z1 - 0.45, U.z1));
  l.pon(0xe8ecf0, new THREE.CylinderGeometry(0.08, 0.12, BANDERA_GRECIA.alto, 10).translate(BANDERA_GRECIA.x, a + BANDERA_GRECIA.alto / 2, BANDERA_GRECIA.z), new THREE.SphereGeometry(0.16, 8, 6).translate(BANDERA_GRECIA.x, a + BANDERA_GRECIA.alto, BANDERA_GRECIA.z));
}

/** Cómo son los salientes de cada parte: de caliza en la roca, de mármol en los templos y tablones de madera en el andamio. */
export function colorSalienteGrecia(h: number): { cuerpo: number; chapa: number } {
  if (h < PARTES[0]!.h1) return { cuerpo: 0xa08c6a, chapa: 0xeadcb8 };
  if (h < PARTES[3]!.h0) return { cuerpo: 0xb8a37c, chapa: 0xfbf5e6 };
  return { cuerpo: 0x7a5228, chapa: 0xd8a764 };
}

/** Los salientes (con el canto dorado, para que se distingan) y las repisas de los búhos. */
function crearSalientes(t: Acropolis, seCaen: ReadonlySet<number>): THREE.Object3D[] {
  const l = crearLote();
  const cantos: THREE.BufferGeometry[] = [];
  for (const [i, v] of t.salientes.entries()) {
    if (seCaen.has(i)) continue; // los que se caen los dibuja bloques.ts (decisión 141)
    const h = v.y - SUELO_GRECIA;
    const enRoca = h < PARTES[0]!.h1;
    // En la roca se meten más, hasta el fondo de sus huecos.
    const zc = zCaraSalienteAcropolis(v) + (enRoca ? 1.1 : 0.2);
    const z0 = zCaraSalienteAcropolis(v) - v.fondo;
    const [x0, x1] = [v.u - v.ancho / 2, v.u + v.ancho / 2];
    const c = colorSalienteGrecia(h);
    l.pon(c.cuerpo, caja(x0, x1, h - v.grosor, h - 0.22, z0, zc), caja(x0, x1, h - 0.22, h - 0.07, z0 + 0.14, zc));
    if (h > PARTES[3]!.h0) {
      // En el andamio, los tablones: tres, con su rendija.
      const f = (zc - z0 - 0.14) / 3;
      for (let k = 0; k < 3; k++) l.pon(c.chapa, caja(x0, x1, h - 0.07, h, z0 + 0.14 + k * f + (k ? 0.03 : 0), z0 + 0.14 + (k + 1) * f));
    } else l.pon(c.chapa, caja(x0, x1, h - 0.07, h, z0 + 0.14, zc));
    cantos.push(caja(x0, x1, h - 0.22, h, z0, z0 + 0.14));
  }
  for (const r of t.repisas) {
    const h = r.y - SUELO_GRECIA;
    const hondo = h < PARTES[0]!.h1 ? 1.1 : 0.15;
    l.pon(MARMOL, caja(r.x - REPISA.medio, r.x + REPISA.medio, h - 0.14, h, r.z - REPISA.sale, r.z + hondo), caja(r.x - REPISA.medio + 0.12, r.x + REPISA.medio - 0.12, h - REPISA.grosor, h - 0.14, r.z - REPISA.sale + 0.2, r.z + hondo));
  }
  return [conSombra(fundir(l.mallas)), conSombra(new THREE.Mesh(juntar(cantos), mate(0xffd27a, { emissive: 0x6a5420 })))];
}

/* ---------- Plaka ---------- */

/** El suelo de losas y las casas de los dos lados y del fondo, con sus tejados. */
function crearCasas(l: Lote): THREE.Object3D[] {
  const B = BORDES_GRECIA;
  const suelo = new THREE.Mesh(piso(B.x0 - 1, B.x1 + 1, B.z0 - 1, PARTES[0]!.z + 1.2, 0, 8), new THREE.MeshStandardMaterial({ map: texturaLosas(), roughness: 0.85 }));
  suelo.receiveShadow = true;
  suelo.name = 'suelo-grecia';
  const azar = crearAzar(1730);
  const fachadas: THREE.BufferGeometry[] = [];
  /** Una casa de ancho `w` con la fachada de (ax, az) a (bx, bz), mirando a la calle; `hx`, `hz`: hacia dónde queda por detrás. */
  const casa = (ax: number, az: number, bx: number, bz: number, hx: number, hz: number) => {
    const alto = entre(azar, 7.6, 10.4);
    const cual = Math.floor(azar() * 4);
    const g = new THREE.PlaneGeometry(Math.hypot(bx - ax, bz - az), alto);
    const uv = g.attributes.uv!;
    for (let i = 0; i < uv.count; i++) uv.setX(i, (cual + uv.getX(i)) / 4);
    fachadas.push(g.rotateY(Math.atan2(-(bz - az), bx - ax)).translate((ax + bx) / 2, alto / 2, (az + bz) / 2));
    const [x0, x1] = [Math.min(ax, bx, ax + hx, bx + hx), Math.max(ax, bx, ax + hx, bx + hx)];
    const [z0, z1] = [Math.min(az, bz, az + hz, bz + hz), Math.max(az, bz, az + hz, bz + hz)];
    const m = 0.04;
    l.pon([0xd8a454, 0xe4ddcc, 0xc87c5e, 0xe0c898][cual]!, caja(x0 + (hx > 0 ? m : 0), x1 - (hx < 0 ? m : 0), 0, alto, z0 + (hz > 0 ? m : 0), z1 - (hz < 0 ? m : 0)));
    // El tejado a cuatro aguas, de teja, y las palmetas de las esquinas.
    const tejado = new THREE.CylinderGeometry(0.12, Math.SQRT1_2, 1, 4, 1).rotateY(Math.PI / 4).scale(x1 - x0 + 0.5, 1.9, z1 - z0 + 0.5);
    l.pon(TEJA, tejado.translate((x0 + x1) / 2, alto + 0.95, (z0 + z1) / 2));
    for (const [x, z] of [[ax, az], [bx, bz]] as const) l.pon(0xe8b890, new THREE.ConeGeometry(0.3, 0.8, 5).translate(x + hx * 0.03, alto + 0.4, z + hz * 0.03));
    // A veces, una buganvilla que trepa por la esquina (pegada a la pared, por detrás del borde de la calle).
    if (azar() < 0.45) for (let k = 0; k < 9; k++) l.pon(k % 3 ? 0xc8307a : 0x4a7a34, new THREE.IcosahedronGeometry(entre(azar, 0.4, 0.75), 0).translate(ax + (bx - ax) * 0.06 + hx * 0.02, 1.2 + k * 0.75, az + (bz - az) * 0.06 + hz * 0.02));
  };
  for (const s of [1, -1]) {
    const x = s * (B.x1 + 0.45);
    let z = B.z0;
    while (z < PARTES[0]!.z - 5) {
      const w = Math.min(entre(azar, 10, 13), PARTES[0]!.z - z);
      if (s > 0) casa(x, z, x, z + w, 11, 0);
      else casa(x, z + w, x, z, -11, 0);
      z += w;
    }
  }
  for (let x = B.x0 - 0.5; x < B.x1; x += 12) casa(x, B.z0 - 0.45, x + 12, B.z0 - 0.45, 0, -11);
  const mapa = texturaCasas();
  return [suelo, conSombra(new THREE.Mesh(juntarConUv(fachadas), new THREE.MeshStandardMaterial({ map: mapa, roughness: 0.9 })))];
}

/** La Torre de los Vientos, Kapnikarea y el Arco de Adriano. */
function crearMonumentos(l: Lote): THREE.Object3D[] {
  const V = VIENTOS;
  // La torre: el octógono, por dentro de lo que choca (el círculo de sus esquinas).
  const torre = new THREE.Mesh(new THREE.CylinderGeometry(V.r - 0.05, V.r - 0.05, V.alto, 8, 1, true).toNonIndexed().rotateY(Math.PI / 8).translate(V.x, V.alto / 2, V.z), new THREE.MeshStandardMaterial({ map: texturaVientos(), roughness: 0.8 }));
  torre.geometry.computeVertexNormals();
  conSombra(torre);
  l.pon(MARMOL_VIEJO, new THREE.CylinderGeometry(V.r, V.r, 0.35, 8).rotateY(Math.PI / 8).translate(V.x, 0.175, V.z), new THREE.ConeGeometry(V.r, V.tejado, 8).rotateY(Math.PI / 8).translate(V.x, V.alto + V.tejado / 2, V.z));
  l.pon(MARMOL, new THREE.CylinderGeometry(V.r, V.r, 0.3, 8).rotateY(Math.PI / 8).translate(V.x, V.alto - 0.1, V.z));
  // Kapnikarea: el cuerpo, los tejados en cruz y la cúpula de tejas con su tambor de ventanitas.
  const K = KAPNIKAREA;
  const muro = 5.4;
  const mide = [5, 5] as const;
  const cuerpo = new THREE.Mesh(
    juntarConUv([pared(K.x1 - 0.05, K.z0 + 0.05, K.x0 + 0.05, K.z0 + 0.05, 0, muro, mide), pared(K.x0 + 0.05, K.z1 - 0.05, K.x1 - 0.05, K.z1 - 0.05, 0, muro, mide), pared(K.x0 + 0.05, K.z0 + 0.05, K.x0 + 0.05, K.z1 - 0.05, 0, muro, mide), pared(K.x1 - 0.05, K.z1 - 0.05, K.x1 - 0.05, K.z0 + 0.05, 0, muro, mide)]),
    new THREE.MeshStandardMaterial({ map: texturaBizantina(), roughness: 0.9 }),
  );
  conSombra(cuerpo);
  const [cx, cz] = [(K.x0 + K.x1) / 2, (K.z0 + K.z1) / 2];
  const aDosAguas = (ancho: number, largo: number, alto: number) => {
    const f = new THREE.Shape([new THREE.Vector2(-ancho / 2, 0), new THREE.Vector2(ancho / 2, 0), new THREE.Vector2(0, alto)]);
    return new THREE.ExtrudeGeometry(f, { depth: largo, bevelEnabled: false }).translate(0, 0, -largo / 2);
  };
  l.pon(TEJA, aDosAguas(5, K.z1 - K.z0, 1.6).translate(cx, muro, cz), aDosAguas(5, K.x1 - K.x0, 1.6).rotateY(Math.PI / 2).translate(cx, muro, cz));
  l.pon(TEJA, caja(K.x0, K.x1, muro - 0.02, muro + 0.18, K.z0, K.z1));
  const D = K.cupula;
  l.pon(0xc8a47c, new THREE.CylinderGeometry(D.r - 0.15, D.r - 0.15, 3.6, 8).translate(D.x, K.alto + 1.4, D.z));
  l.pon(TEJA, cupula(D.x, K.alto + 3.2, D.z, D.r, 1.9, 16));
  l.pon(0x4a3a2c, ...Array.from({ length: 8 }, (_, k) => caja(-0.28, 0.28, 0, 1.7, -0.06, 0.06).translate(0, K.alto + 1.1, (D.r - 0.15) * Math.cos(Math.PI / 8)).rotateY((k * Math.PI) / 4 + Math.PI / 8).translate(D.x, 0, D.z)));
  l.pon(0xf0e8d8, caja(D.x - 0.05, D.x + 0.05, K.alto + 5, D.alto, D.z - 0.05, D.z + 0.05), caja(D.x - 0.3, D.x + 0.3, D.alto - 0.45, D.alto - 0.35, D.z - 0.05, D.z + 0.05));
  // La puerta, con su mosaico dorado encima, y las ventanas de arco.
  l.pon(0x5a3826, caja(cx - 0.9, cx + 0.9, 0, 2.6, K.z0, K.z0 + 0.06));
  l.pon(MARMOL, caja(cx - 1.15, cx - 0.9, 0, 2.85, K.z0 - 0.01, K.z0 + 0.06), caja(cx + 0.9, cx + 1.15, 0, 2.85, K.z0 - 0.01, K.z0 + 0.06), caja(cx - 1.15, cx + 1.15, 2.6, 2.85, K.z0 - 0.01, K.z0 + 0.06));
  l.pon(0xe0b040, new THREE.CircleGeometry(0.95, 14, 0, Math.PI).rotateY(Math.PI).translate(cx, 2.9, K.z0 + 0.03));
  for (const x of [K.x0 + 1.8, K.x1 - 1.8]) l.pon(0x3a4450, caja(x - 0.4, x + 0.4, 1.8, 3.6, K.z0 + 0.02, K.z0 + 0.06));
  // El Arco de Adriano: los pilares, el arco (redondo por debajo) y el piso de arriba, con sus columnas corintias y el frontoncito.
  const A = ADRIANO;
  const [z0, z1] = [A.z - A.mz, A.z + A.mz];
  const g = (x0: number, x1: number, y0: number, y1: number, d = 0.12) => caja(A.x + x0, A.x + x1, y0, y1, z0 + d, z1 - d);
  l.pon(MARMOL_VIEJO, g(-A.mx + 0.1, -A.hueco, 0, 9.4), g(A.hueco, A.mx - 0.1, 0, 9.4));
  const boca = new THREE.Shape([new THREE.Vector2(-A.hueco, 5.5), new THREE.Vector2(-A.hueco, 9.4), new THREE.Vector2(A.hueco, 9.4), new THREE.Vector2(A.hueco, 5.5)]);
  boca.absarc(0, 5.5, A.hueco, 0, Math.PI, false);
  l.pon(MARMOL_VIEJO, new THREE.ExtrudeGeometry(boca, { depth: 2 * A.mz - 0.24, bevelEnabled: false, curveSegments: 14 }).translate(A.x, 0, z0 + 0.12));
  l.pon(MARMOL, new THREE.TorusGeometry(A.hueco + 0.22, 0.22, 6, 20, Math.PI).translate(A.x, 5.5, z0 + 0.22), new THREE.TorusGeometry(A.hueco + 0.22, 0.22, 6, 20, Math.PI).translate(A.x, 5.5, z1 - 0.22));
  for (const s of [-1, 1]) for (const zz of [z0 + 0.32, z1 - 0.32]) l.pon(MARMOL, fuste(A.x + s * 4.9, zz, 0.3, 8.7, 0.3, 0.26, 8), caja(A.x + s * 4.9 - 0.4, A.x + s * 4.9 + 0.4, 8.7, 9.4, zz - 0.32, zz + 0.32));
  l.pon(MARMOL, g(-A.mx, A.mx, 9.4, 10, 0));
  for (const x of [-6.1, -2.3, 2.3, 6.1]) l.pon(MARMOL_VIEJO, g(x - 0.45, x + 0.45, 10, 15.2, 0.35));
  l.pon(MARMOL, g(-A.mx, A.mx, 15.2, 15.9, 0.1));
  l.pon(0xb8a684, g(-1.85, 1.85, 10, 15.2, 1));
  const punta = new THREE.Shape([new THREE.Vector2(-2.9, 15.9), new THREE.Vector2(2.9, 15.9), new THREE.Vector2(0, A.alto)]);
  l.pon(MARMOL, new THREE.ExtrudeGeometry(punta, { depth: 2 * A.mz - 0.4, bevelEnabled: false }).translate(A.x, 0, z0 + 0.2));
  return [torre, cuerpo];
}

/** Lo de la calle: los puestos de recuerdos, las mesas, los olivos, los cipreses, los tambores de columna, las farolas y los bancos. */
function vestirPlaka(l: Lote): void {
  const azar = crearAzar(1740);
  const P = PUESTO_GRECIA;
  for (const [i, [x, z]] of PUESTOS_GRECIA.entries()) {
    const s = -Math.sign(x); // hacia el medio de la calle
    const [xa, xb] = [x - P.mx, x + P.mx];
    l.pon(i % 2 ? 0xf0ece0 : 0x3a78c0, caja(xa + 0.1, xb - 0.1, 0, P.mostrador - 0.08, z - P.mz + 0.1, z + P.mz - 0.1));
    l.pon(MADERA, caja(xa, xb, P.mostrador - 0.08, P.mostrador, z - P.mz, z + P.mz));
    for (const dx of [-1, 1]) for (const dz of [-1, 1]) l.pon(0xe8e4d8, caja(x + dx * (P.mx - 0.08) - 0.05, x + dx * (P.mx - 0.08) + 0.05, P.mostrador, P.alto - 0.35, z + dz * (P.mz - 0.08) - 0.05, z + dz * (P.mz - 0.08) + 0.05));
    // El toldo, a rayas azules y blancas, inclinado hacia la calle.
    for (let k = 0; k < 8; k++) l.pon(k % 2 ? 0xffffff : AZUL, new THREE.BoxGeometry(P.mx * 2, 0.06, P.mz / 4).rotateZ(-s * 0.13).translate(x, P.alto - 0.2, z - P.mz + ((k + 0.5) * P.mz) / 4));
    // Las vasijas (negras y naranjas), los platos y las figuritas.
    for (let k = 0; k < 7; k++) {
      const [vx, vz] = [x + s * entre(azar, 0.1, 0.8), z - P.mz + 0.4 + (k * (2 * P.mz - 0.8)) / 6];
      const alto = entre(azar, 0.28, 0.5);
      const perfil = [[0.35, 0], [0.4, 0.05], [0.9, 0.4], [1, 0.62], [0.6, 0.84], [0.45, 0.92], [0.62, 1]].map(([r, h]) => new THREE.Vector2(r! * alto * 0.42, h! * alto));
      l.pon([0xc8622c, 0x26201c, 0xe8e0d0, AZUL][k % 4]!, new THREE.LatheGeometry(perfil, 12).translate(vx, P.mostrador, vz));
      if (k % 4 === 0) l.pon(0x26201c, new THREE.CylinderGeometry(alto * 0.4, alto * 0.42, 0.05, 12).translate(vx, P.mostrador + alto * 0.55, vz));
    }
  }
  const M = MESA;
  for (const [i, [x, z]] of MESAS.entries()) {
    l.pon(i % 2 ? 0xffffff : 0x3f86d0, caja(x - M.m, x + M.m, M.alto - 0.2, M.alto, z - M.m, z + M.m));
    l.pon(i % 2 ? 0x3f86d0 : 0xffffff, caja(x - M.m * 0.62, x + M.m * 0.62, M.alto, M.alto + 0.012, z - M.m * 0.62, z + M.m * 0.62));
    l.pon(MADERA, ...[-1, 1].flatMap((a) => [-1, 1].map((b) => caja(x + a * 0.42 - 0.03, x + a * 0.42 + 0.03, 0, M.alto - 0.2, z + b * 0.42 - 0.03, z + b * 0.42 + 0.03))));
    // Un plato con ensalada (la feta, el tomate) y dos vasos.
    l.pon(0xffffff, new THREE.CylinderGeometry(0.13, 0.08, 0.04, 12).translate(x + 0.22, M.alto + 0.03, z + 0.1));
    l.pon(0xd83a2c, new THREE.SphereGeometry(0.05, 7, 5).translate(x + 0.19, M.alto + 0.07, z + 0.12), new THREE.SphereGeometry(0.045, 7, 5).translate(x + 0.26, M.alto + 0.07, z + 0.07));
    l.pon(0x5a9a3a, new THREE.SphereGeometry(0.05, 7, 5).translate(x + 0.24, M.alto + 0.06, z + 0.15));
    l.pon(0xcfe6ee, new THREE.CylinderGeometry(0.035, 0.03, 0.12, 8).translate(x - 0.2, M.alto + 0.07, z - 0.2), new THREE.CylinderGeometry(0.035, 0.03, 0.12, 8).translate(x - 0.24, M.alto + 0.07, z + 0.24));
    const S = M.silla;
    for (const s of [-1, 1]) {
      const zs = z + s * S.lejos;
      l.pon(AZUL, ...[-1, 1].flatMap((a) => [-1, 1].map((b) => caja(x + a * (S.m - 0.03) - 0.025, x + a * (S.m - 0.03) + 0.025, 0, b === s ? S.respaldo : S.asiento, zs + b * (S.m - 0.03) - 0.025, zs + b * (S.m - 0.03) + 0.025))));
      l.pon(AZUL, ...[0.62, 0.82].map((h) => caja(x - S.m, x + S.m, h, h + 0.08, zs + s * (S.m - S.grueso), zs + s * S.m)));
      l.pon(0xe0b868, caja(x - S.m, x + S.m, S.asiento - 0.06, S.asiento, zs - S.m, zs + S.m));
    }
    // La sombrilla, por encima de la cabeza.
    l.pon(0xe8e4d8, new THREE.CylinderGeometry(M.sombrilla.palo, M.sombrilla.palo, M.sombrilla.alto - M.alto, 6).translate(x, (M.sombrilla.alto + M.alto) / 2, z));
    l.pon(i % 3 ? 0xf6f2e6 : 0x3f86d0, new THREE.ConeGeometry(M.sombrilla.r, 0.55, 8).translate(x, M.sombrilla.alto, z));
  }
  // Las guirnaldas de banderitas, de casa a casa y bien altas, por encima de todo.
  for (const z of [-172, -148, -124, -100, -76]) {
    const [xa, xb, y] = [BORDES_GRECIA.x0 - 0.4, BORDES_GRECIA.x1 + 0.4, 7.5];
    const cuelga = (q: number) => y - 1.5 * Math.sin(Math.PI * q);
    const N = 34;
    for (let k = 0; k < N; k++) {
      const [q0, q1] = [k / N, (k + 1) / N];
      const [x0, x1] = [xa + (xb - xa) * q0, xa + (xb - xa) * q1];
      l.pon(0xf4f1e6, barra([x0, cuelga(q0), z], [x1, cuelga(q1), z], 0.02));
      const [cx, cy] = [(x0 + x1) / 2, (cuelga(q0) + cuelga(q1)) / 2];
      l.pon(k % 2 ? 0xffffff : AZUL, new THREE.ConeGeometry(0.34, 0.75, 3).scale(1, 1, 0.08).rotateX(Math.PI).translate(cx, cy - 0.38, z));
    }
  }
  const O = OLIVO;
  for (const [x, z] of OLIVOS) {
    // El tronco, retorcido (dos ramas que se cruzan), y la copa, de bolas grises y verdes.
    l.pon(0x7a6a54, new THREE.CylinderGeometry(0.24, O.tronco - 0.03, 1.5, 7).translate(x, 0.75, z), barra([x, 1.3, z], [x + 0.75, O.desde + 0.7, z + 0.2], 0.16), barra([x, 1.2, z], [x - 0.7, O.desde + 0.7, z - 0.25], 0.17));
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      const r = k < 6 ? 1.25 : 0.3;
      const bola = k < 6 ? entre(azar, 0.8, 1) : 1.2;
      l.pon(k % 2 ? 0x8a9a6a : 0x6e8454, new THREE.IcosahedronGeometry(bola, 1).scale(1, 0.85, 1).translate(x + Math.cos(a) * r, (k < 6 ? O.desde + 1 + (k % 3) * 0.35 : O.alto - 1.15), z + Math.sin(a) * r));
    }
  }
  for (const [x, z] of CIPRESES) l.pon(0x2f5236, new THREE.LatheGeometry([[0, 0.3], [0.75, 0.6], [1, 2.6], [0.8, 6], [0.4, 8.6], [0, CIPRES.alto]].map(([r, h]) => new THREE.Vector2(r! * (CIPRES.r - 0.05), h!)), 9).translate(x, 0, z)), l.pon(0x6a5440, new THREE.CylinderGeometry(0.16, 0.2, 0.7, 6).translate(x, 0.35, z));
  for (const [i, [x, z]] of TAMBORES.entries()) {
    l.pon(MARMOL_VIEJO, fuste(x, z, 0, TAMBOR.alto, TAMBOR.r - 0.03, TAMBOR.r - 0.06, 14));
    l.pon(MARMOL, new THREE.CylinderGeometry(TAMBOR.r - 0.12, TAMBOR.r - 0.12, 0.02, 20).translate(x, TAMBOR.alto - 0.01, z));
    if (i % 2) l.pon(0x7a9a4a, new THREE.ConeGeometry(0.16, 0.4, 5).translate(x + TAMBOR.r - 0.15, 0.2, z));
  }
  for (const [x, z] of FAROLAS_GRECIA) {
    l.pon(0x23302c, new THREE.CylinderGeometry(0.06, 0.13, 3.7, 8).translate(x, 1.85, z), new THREE.CylinderGeometry(0.16, 0.18, 0.4, 8).translate(x, 0.2, z), new THREE.ConeGeometry(0.17, 0.28, 6).translate(x, 4.46, z));
    l.pon(0xfff2cc, new THREE.CylinderGeometry(0.16, 0.1, 0.5, 6).translate(x, 4.07, z));
  }
  const B = BANCO_GRECIA;
  for (const [x, z] of BANCOS_GRECIA) l.pon(MARMOL, caja(x - B.mx, x + B.mx, B.alto - 0.12, B.alto, z - B.mz, z + B.mz)), l.pon(MARMOL_VIEJO, ...[-1, 1].map((s) => caja(x - B.mx + 0.06, x + B.mx - 0.06, 0, B.alto - 0.12, z + s * 0.75 - 0.13, z + s * 0.75 + 0.13)));
}

/* ---------- Todo junto ---------- */

export interface EscenarioGrecia {
  grupo: THREE.Group;
  /** `llegada`: el Portal de Plaka; `china`: el de la cumbre. */
  actualizar(camara: THREE.Vector3, t: number, llegada: FaseApertura, china: FaseApertura): void;
}

/** `seCaen`: los salientes que se caen (no se dibujan aquí, decisión 141). */
export function crearGrecia(t: Acropolis, seCaen: ReadonlySet<number>): EscenarioGrecia {
  const grupo = new THREE.Group();
  grupo.name = 'grecia';
  // En su sitio del mundo: lejos de todo y con el suelo a 2610 m.
  grupo.position.set(CENTRO_GRECIA.x, SUELO_GRECIA, CENTRO_GRECIA.z);
  // El cielo de la mañana: azul limpio, blanco en el horizonte.
  const cielo = crearCielo(0x2478d0, 0xe4f0f6);
  cielo.add(crearSolGrecia());
  const vistas = crearVistasGrecia();
  // El Portal de llegada: el de Madrid, girado media vuelta y bajado al suelo; con la marca de Grecia encendida.
  const llegada = crearPortal(14);
  const giro = new THREE.Group();
  giro.position.set(PORTAL_LLEGADA_GRECIA.x, 0, PORTAL_LLEGADA_GRECIA.z);
  giro.rotation.y = Math.PI;
  llegada.grupo.position.set(-PORTAL.x, -TORRES.alto, -PORTAL.z);
  giro.add(llegada.grupo);
  // El Portal hacia China, en la cumbre.
  const china = crearPortal(14);
  china.grupo.position.set(PORTAL_CHINA.x - PORTAL.x, ALTO_ACROPOLIS - TORRES.alto, PORTAL_CHINA.z - PORTAL.z);
  // La bandera, que ondea.
  const bandera = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 3, 10, 1).translate(2.25, 0, 0), new THREE.MeshStandardMaterial({ map: texturaBandera(), side: THREE.DoubleSide, roughness: 0.9 }));
  bandera.position.set(BANDERA_GRECIA.x + 0.1, ALTO_ACROPOLIS + BANDERA_GRECIA.alto - 1.8, BANDERA_GRECIA.z);
  bandera.rotation.y = 0.35;
  bandera.castShadow = true;
  const tela = bandera.geometry.attributes.position!;
  const quieta = Float32Array.from(tela.array);

  const templos = crearLote();
  vestirAcropolis(templos);
  const calle = crearLote();
  const casas = crearCasas(calle);
  const monumentos = crearMonumentos(calle);
  vestirPlaka(calle);
  grupo.add(cielo, ...crearMuros(), conSombra(fundir(templos.mallas)), ...crearSalientes(t, seCaen), ...casas, ...monumentos, conSombra(fundir(calle.mallas)), bandera, vistas.grupo, giro, china.grupo);
  return {
    grupo,
    actualizar(camara, tiempo, faseLlegada, faseChina) {
      if (!grupo.visible) return;
      cielo.position.set(camara.x - grupo.position.x, camara.y - grupo.position.y, camara.z - grupo.position.z);
      vistas.actualizar(tiempo);
      for (let i = 0; i < tela.count; i++) {
        const x = quieta[i * 3]!;
        tela.setZ(i, Math.sin(x * 1.7 - tiempo * 4) * 0.13 * x);
      }
      tela.needsUpdate = true;
      llegada.animar(tiempo, faseLlegada);
      china.animar(tiempo, faseChina);
    },
  };
}
