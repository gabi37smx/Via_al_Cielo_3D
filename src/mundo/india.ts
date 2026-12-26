/*
 * La INDIA que se ve (decisión 152): el HAWA MAHAL de Jaipur, el Palacio de
 * los Vientos, la mañana dorada de Holi. De abajo arriba: el ZÓCALO de grandes
 * arcos; la planta de los ARCOS; la de los MIRADORES; y la CORONA. Todo de
 * arenisca rosa, con cientos de ventanitas de celosía perfiladas de blanco y,
 * a los lados, los balcones cerrados (jharokhas) con su cupulita. Donde sopla
 * el viento, a los lados, cintas de seda que enseñan hacia dónde empuja.
 * Arriba, el mástil con su bandera, el templete y el PORTAL HACIA MÉXICO.
 * Abajo, el BAZAR: la puerta rosa, el estanque de escalones, el templete, el
 * elefante pintado, la vaca, los tuk-tuks, los puestos de telas y especias y
 * las mesas con montones de polvos de colores.
 *
 * Por código y de diseño propio, inspirado en los sitios de verdad. Todo sale
 * de las medidas de reglas/india.ts, y lo dibujado queda por dentro de lo que
 * choca (decisión 126); solo lo blando (cintas, banderas) sale un poco.
 *
 * Marco de la India: y = 0 el suelo (2910 m), el origen bajo el palacio; se sube por −z.
 */
import * as THREE from 'three';
import { crearAzar, entre } from '../reglas/azar.ts';
import {
  ALTO_HAWA,
  ANTEPECHO,
  BANCOS_INDIA,
  BANCO_INDIA,
  BANIANO,
  BORDES_INDIA,
  CENTRO_INDIA,
  ELEFANTE,
  ESTANQUE_INDIA,
  FAROLES_INDIA,
  FONDO_HAWA,
  MASTIL,
  MESAS_GULAL,
  MESA_GULAL,
  MIRADOR,
  MIRADORES,
  MURETES,
  PALMERAS_INDIA,
  PALMERA_INDIA,
  PARTES_HAWA,
  PORTAL_LLEGADA_INDIA,
  PORTAL_MEXICO,
  PUERTA_ROSA,
  PUESTOS_INDIA,
  PUESTO_INDIA,
  REPISA_INDIA,
  SUELO_INDIA,
  TEMPLETE_CUMBRE,
  TEMPLETE_INDIA,
  TUKTUK,
  TUKTUKS,
  VACA,
  caraHawa,
  zCaraSalienteHawa,
  type HawaMahal,
} from '../reglas/india.ts';
import { TORRES } from '../reglas/madrid.ts';
import { PORTAL, type FaseApertura } from '../reglas/puerta.ts';
import type { Racha } from '../reglas/vientoCiudad.ts';
import { crearSolIndia, crearVistasIndia } from './indiaLejos.ts';
import { barra, caja, cupula, fundir, juntar, lienzo, mate, plano } from './formas.ts';
import { conSombra, crearLote, juntarConUv, motas, pared, piso, texturaLosas, type Lote } from './muros.ts';
import { crearPortal } from './puerta.ts';
import { crearCielo } from './valencia.ts';

const ROSA = 0xd98a70;
const ROSA_CLARO = 0xf0b89c;
const TERRACOTA = 0xb4583f;
const CREMA = 0xfaecd4;
const HUECO = 0x4e2420;
const ORO = 0xe8b23c;
const PIEDRA = 0xd8b490;
const MADERA = 0x7a4a2c;
const LATON = 0xc8963a;
/** Los colores de Holi: los de los polvos, las telas y los banderines. */
export const HOLI = [0xf0308a, 0xffc21a, 0x22b8c8, 0x7a3ad0, 0x4cc040, 0xff6a1e] as const;

/** Un hueco de ARCO indio (acabado en punta, con su curva), en la cara que mira a −z: de x ± `m`, de `y0` a `y0 + alto`. */
export function arcoIndio(x: number, y0: number, m: number, alto: number, z: number): THREE.BufferGeometry {
  const f = new THREE.Shape();
  const hombro = alto - m * 1.15;
  f.moveTo(-m, 0);
  f.lineTo(m, 0);
  f.lineTo(m, hombro);
  f.bezierCurveTo(m, hombro + m * 0.6, m * 0.45, hombro + m * 0.75, 0, alto);
  f.bezierCurveTo(-m * 0.45, hombro + m * 0.75, -m, hombro + m * 0.6, -m, hombro);
  return new THREE.ShapeGeometry(f, 6).rotateY(Math.PI).translate(x, y0, z);
}

/** Una CÚPULA de bulbo con su remate dorado: radio `r`, de `y` hacia arriba `alto` (con el remate). */
export function bulbo(l: Lote, color: number, x: number, y: number, z: number, r: number, alto: number, lados = 14): void {
  const h = alto * 0.8;
  l.pon(color, new THREE.LatheGeometry([[0, 0], [0.86, 0], [1, 0.2], [0.98, 0.38], [0.8, 0.62], [0.45, 0.84], [0.12, 0.97], [0, 1]].map(([a, b]) => new THREE.Vector2(a! * r, b! * h)), lados).translate(x, y, z));
  l.pon(ORO, new THREE.SphereGeometry(alto * 0.055, 6, 5).translate(x, y + h + alto * 0.04, z), new THREE.ConeGeometry(alto * 0.03, alto * 0.14, 6).translate(x, y + alto * 0.93, z));
}

/* ---------- Texturas ---------- */

/** Traza un arco indio en un lienzo (abajo, en `y`): para rellenar o perfilar. */
function trazaArco(ctx: CanvasRenderingContext2D, x: number, y: number, m: number, alto: number): void {
  const hombro = y - alto + m * 1.15;
  ctx.beginPath();
  ctx.moveTo(x - m, y);
  ctx.lineTo(x - m, hombro);
  ctx.bezierCurveTo(x - m, hombro - m * 0.6, x - m * 0.45, hombro - m * 0.75, x, y - alto);
  ctx.bezierCurveTo(x + m * 0.45, hombro - m * 0.75, x + m, hombro - m * 0.6, x + m, hombro);
  ctx.lineTo(x + m, y);
  ctx.closePath();
}

/** El fondo de arenisca rosa, con su grano y sus chorretones suaves. */
function arenisca(ctx: CanvasRenderingContext2D, w: number, h: number, semilla: number, tono = '#d98a70'): void {
  const azar = crearAzar(semilla);
  ctx.fillStyle = tono;
  ctx.fillRect(0, 0, w, h);
  motas(ctx, azar, Math.max(w, h), 70, ['rgba(250,196,164,0.16)', 'rgba(150,70,54,0.1)'], [10, 60]);
  motas(ctx, azar, Math.max(w, h), 300, ['rgba(120,52,40,0.18)', 'rgba(255,220,196,0.22)'], [1, 3]);
}

/** Una celosía (jaali): el hueco oscuro con su reja de piedra en rombos. */
function celosia(ctx: CanvasRenderingContext2D, x: number, y: number, m: number, alto: number): void {
  ctx.save();
  trazaArco(ctx, x, y, m, alto);
  ctx.fillStyle = '#5a2a24';
  ctx.fill();
  ctx.clip();
  ctx.strokeStyle = '#e2a084';
  ctx.lineWidth = 2.4;
  for (let q = -alto; q < m * 2 + alto; q += 11) {
    ctx.beginPath();
    ctx.moveTo(x - m + q, y);
    ctx.lineTo(x - m + q + alto, y - alto);
    ctx.moveTo(x - m + q, y);
    ctx.lineTo(x - m + q - alto, y - alto);
    ctx.stroke();
  }
  ctx.restore();
  trazaArco(ctx, x, y, m, alto);
  ctx.strokeStyle = '#fbeeda';
  ctx.lineWidth = 6;
  ctx.stroke();
}

/** Las plantas de ventanitas (8 × 9,5 m, dos filas de tres): cada una con su celosía, su perfil blanco y los dibujos pintados de alrededor. */
function texturaVentanitas(): THREE.CanvasTexture {
  return lienzo(768, 912, (ctx) => {
    arenisca(ctx, 768, 912, 1901);
    for (let f = 0; f < 2; f++) {
      const y = f * 456;
      // La cornisa de cada fila, con su greca blanca.
      ctx.fillStyle = '#b9604a';
      ctx.fillRect(0, y + 424, 768, 32);
      ctx.fillStyle = '#fbeeda';
      ctx.fillRect(0, y + 420, 768, 6);
      for (let k = 0; k < 24; k++) {
        ctx.beginPath();
        ctx.arc(k * 32 + 16, y + 441, 7, Math.PI, 0);
        ctx.fill();
      }
      for (let k = 0; k < 3; k++) {
        const x = k * 256 + 128;
        ctx.fillStyle = '#e8a488';
        ctx.fillRect(x - 100, y + 30, 200, 384);
        ctx.strokeStyle = '#fbeeda';
        ctx.lineWidth = 4;
        ctx.strokeRect(x - 100, y + 30, 200, 384);
        celosia(ctx, x, y + 370, 62, 270);
        // La repisa de la ventana y la flor pintada de encima.
        ctx.fillStyle = '#fbeeda';
        ctx.fillRect(x - 78, y + 372, 156, 12);
        for (const s of [-1, 1])
          for (let p = 0; p < 6; p++) {
            ctx.beginPath();
            ctx.ellipse(x + s * 74 + Math.cos(p * 1.05) * 10, y + 74 + Math.sin(p * 1.05) * 10, 7, 4, p * 1.05, 0, 7);
            ctx.fill();
          }
      }
    }
  });
}

/** El zócalo (12 × 12,67 m): un gran arco ciego con otro dentro, y las enjutas pintadas. */
function texturaZocalo(): THREE.CanvasTexture {
  return lienzo(768, 811, (ctx) => {
    arenisca(ctx, 768, 811, 1902, '#cf7c62');
    ctx.fillStyle = '#b9604a';
    ctx.fillRect(0, 770, 768, 41);
    ctx.fillStyle = '#fbeeda';
    ctx.fillRect(0, 764, 768, 7);
    for (let k = 0; k < 2; k++) {
      const x = k * 384 + 192;
      ctx.fillStyle = '#e09a7e';
      ctx.fillRect(x - 170, 40, 340, 712);
      ctx.strokeStyle = '#fbeeda';
      ctx.lineWidth = 6;
      ctx.strokeRect(x - 170, 40, 340, 712);
      trazaArco(ctx, x, 750, 140, 640);
      ctx.fillStyle = '#c06a52';
      ctx.fill();
      ctx.stroke();
      celosia(ctx, x, 700, 88, 420);
      ctx.fillStyle = '#fbeeda';
      for (const s of [-1, 1])
        for (let p = 0; p < 8; p++) {
          ctx.beginPath();
          ctx.ellipse(x + s * 122 + Math.cos(p * 0.785) * 18, 96 + Math.sin(p * 0.785) * 18, 13, 6, p * 0.785, 0, 7);
          ctx.fill();
        }
    }
  });
}

/** Las casas del bazar (tres de 11 × 8 m): rosas, con sus arcos, ventanas de colores y toldos. */
function texturaCasas(): THREE.CanvasTexture {
  return lienzo(768, 280, (ctx) => {
    const muros = ['#dc8f76', '#e8b08c', '#cf7860'];
    const puertas = ['#1f7a86', '#2a5aa0', '#2f8a5a'];
    const toldos = ['#f0a020', '#e0307a', '#f4ecd8'];
    muros.forEach((m, i) => {
      const x = i * 256;
      ctx.save();
      ctx.translate(x, 0);
      ctx.beginPath();
      ctx.rect(0, 0, 256, 280);
      ctx.clip();
      arenisca(ctx, 256, 280, 1910 + i, m);
      ctx.fillStyle = '#fbeeda';
      for (const y of [6, 118, 124]) ctx.fillRect(0, y, 256, 4);
      for (const q of [2, 250]) ctx.fillRect(q, 0, 4, 280);
      for (let k = 0; k < 3; k++) {
        celosia(ctx, 48 + k * 80, 104, 22, 80);
        ctx.fillStyle = puertas[i]!;
        ctx.fillRect(48 + k * 80 - 16, 66, 7, 34);
        ctx.fillRect(48 + k * 80 + 9, 66, 7, 34);
      }
      // Abajo: la tienda con su toldo y la puerta de color.
      trazaArco(ctx, 84, 268, 52, 118);
      ctx.fillStyle = '#48221e';
      ctx.fill();
      ctx.strokeStyle = '#fbeeda';
      ctx.lineWidth = 5;
      ctx.stroke();
      ['#f0308a', '#ffc21a', '#22b8c8', '#7a3ad0', '#ff6a1e'].forEach((c, k) => {
        ctx.fillStyle = c;
        ctx.fillRect(42 + k * 18, 200, 13, 56);
      });
      for (let k = 0; k < 8; k++) {
        ctx.fillStyle = k % 2 ? '#fff6e4' : toldos[i]!;
        ctx.fillRect(22 + k * 15.5, 146, 15.5, 30);
      }
      trazaArco(ctx, 198, 268, 30, 108);
      ctx.fillStyle = puertas[i]!;
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.fillRect(196.5, 170, 3, 98);
      ctx.fillStyle = '#a85540';
      ctx.fillRect(0, 268, 256, 12);
      ctx.restore();
    });
  });
}

/* ---------- El palacio ---------- */

/** Las paredes con sus ventanitas y los suelos de las terrazas. */
function crearMuros(): THREE.Object3D[] {
  const [zocalo, plantas, suelos]: THREE.BufferGeometry[][] = [[], [], []];
  const F = FONDO_HAWA;
  const M = 0.1; // lo que se mete lo dibujado de lo que choca
  for (const [i, p] of PARTES_HAWA.entries()) {
    const encima = PARTES_HAWA[i + 1];
    if (encima) suelos!.push(piso(-p.w, p.w, p.z, encima.z + 0.4, p.h1, 6), piso(-p.w, -encima.w + 0.2, encima.z + 0.4, F, p.h1, 6), piso(encima.w - 0.2, p.w, encima.z + 0.4, F, p.h1, 6));
    else suelos!.push(piso(-p.w, p.w, p.z, F, p.h1, 6));
    const alto = p.h1 - p.h0;
    const mide = i === 0 ? ([12, alto / 3] as const) : ([8, alto / 4] as const);
    // Desde y = 0 (las filas, enteras) y luego a su altura.
    const cara = (ax: number, az: number, bx: number, bz: number) => (i === 0 ? zocalo! : plantas!).push(pared(ax, az, bx, bz, 0, alto, mide).translate(0, p.h0, 0));
    cara(p.w, p.z + M, -p.w, p.z + M);
    cara(p.w - M, F, p.w - M, p.z);
    cara(-p.w + M, p.z, -p.w + M, F);
    cara(-p.w, F - M, p.w, F - M);
  }
  return [
    conSombra(new THREE.Mesh(juntarConUv(zocalo!), new THREE.MeshStandardMaterial({ map: texturaZocalo(), roughness: 0.9 }))),
    conSombra(new THREE.Mesh(juntarConUv(plantas!), new THREE.MeshStandardMaterial({ map: texturaVentanitas(), roughness: 0.9 }))),
    conSombra(new THREE.Mesh(juntarConUv(suelos!), new THREE.MeshStandardMaterial({ map: texturaLosas(), roughness: 0.9, color: 0xf0c4a8 }))),
  ];
}

/** Los antepechos, las cornisas, los miradores y lo de la cumbre. */
function vestirPalacio(l: Lote): void {
  const A = ANTEPECHO;
  for (const m of MURETES) {
    l.pon(ROSA, caja(m.x0, m.x1, m.h - 0.02, m.h + A.murete - 0.1, m.z0, m.z1));
    l.pon(CREMA, caja(m.x0, m.x1, m.h + A.murete - 0.1, m.h + A.murete, m.z0, m.z1));
    // Por fuera y por dentro, paneles de celosía hundidos (de color: no salen del murete).
    const alLargo = m.x1 - m.x0 > m.z1 - m.z0;
    const [a0, a1] = alLargo ? [m.x0, m.x1] : [m.z0, m.z1];
    const n = Math.max(Math.round((a1 - a0) / 2.4), 1);
    for (let k = 0; k < n; k++) {
      const [a, b] = [a0 + ((k + 0.12) * (a1 - a0)) / n, a0 + ((k + 0.88) * (a1 - a0)) / n];
      const g = alLargo ? caja(a, b, m.h + 0.22, m.h + A.murete - 0.24, m.z0 - 0.015, m.z1 + 0.015) : caja(m.x0 - 0.015, m.x1 + 0.015, m.h + 0.22, m.h + A.murete - 0.24, a, b);
      l.pon(TERRACOTA, g);
    }
  }
  for (const p of PARTES_HAWA) {
    // Las cornisas: arriba, dos; abajo, el rodapié. Y las esquinas, de piedra clara.
    for (const [h, g, c] of [[p.h1 - 0.9, 0.5, CREMA], [p.h1 - 1.6, 0.35, TERRACOTA], [p.h0 + 0.02, 0.6, TERRACOTA]] as const) l.pon(c, caja(-p.w, p.w, h, h + g, p.z, p.z + 0.2), caja(p.w - 0.2, p.w, h, h + g, p.z, FONDO_HAWA), caja(-p.w, -p.w + 0.2, h, h + g, p.z, FONDO_HAWA));
    for (const s of [-1, 1]) l.pon(ROSA_CLARO, caja(s * p.w - (s > 0 ? 0.8 : 0), s * p.w + (s > 0 ? 0 : 0.8), p.h0, p.h1 - 1.6, p.z + 0.02, p.z + 0.2));
  }
  // LOS MIRADORES: la ménsula, el balcón, tres ventanas con sus columnitas, el alero y la cupulita.
  const M = MIRADOR;
  for (const m of MIRADORES) {
    const [x0, x1, z0] = [m.x - M.medio, m.x + M.medio, m.z - M.sale];
    const z1 = m.z + 0.12;
    l.pon(TERRACOTA, caja(x0 + 0.5, x1 - 0.5, m.h, m.h + 0.35, z0 + 0.5, z1), caja(x0 + 0.2, x1 - 0.2, m.h + 0.35, m.h + 0.7, z0 + 0.2, z1));
    l.pon(ROSA_CLARO, caja(x0 + 0.05, x1 - 0.05, m.h + 0.7, m.h + 1.7, z0 + 0.05, z1));
    l.pon(CREMA, caja(x0, x1, m.h + 1.7, m.h + 1.82, z0, z1), caja(x0, x1, m.h + M.alto - 0.3, m.h + M.alto - 0.12, z0, z1));
    l.pon(ROSA, caja(x0 + 0.1, x1 - 0.1, m.h + 1.82, m.h + M.alto - 0.3, z0 + 0.12, z1), caja(x0 + 0.1, x1 - 0.1, m.h + M.alto - 0.12, m.h + M.alto, z0 + 0.1, z1));
    for (const dx of [-0.95, 0, 0.95]) l.pon(CREMA, arcoIndio(m.x + dx, m.h + 1.86, 0.43, 2.86, z0 + 0.1)), l.pon(HUECO, arcoIndio(m.x + dx, m.h + 1.9, 0.34, 2.62, z0 + 0.08));
    for (const dx of [-1.44, -0.475, 0.475, 1.44]) l.pon(CREMA, new THREE.CylinderGeometry(0.06, 0.07, 3, 5, 1, true).translate(m.x + dx, m.h + 3.3, z0 + 0.08));
    l.pon(ROSA_CLARO, cupula(m.x, m.h + M.alto, m.z, M.medio - 0.1, M.cupula - 0.4, 12).scale(1, 1, 1).translate(0, 0, -m.z).scale(1, 1, (M.sale - 0.06) / (M.medio - 0.1)).translate(0, 0, m.z));
    l.pon(ORO, new THREE.ConeGeometry(0.09, 0.5, 6).translate(m.x, m.h + M.alto + M.cupula - 0.25, m.z - 0.12));
  }
  const a = ALTO_HAWA;
  // El mástil.
  l.pon(TERRACOTA, new THREE.CylinderGeometry(MASTIL.r, MASTIL.r, 0.5, 10).translate(MASTIL.x, a + 0.25, MASTIL.z));
  l.pon(LATON, new THREE.CylinderGeometry(0.07, 0.11, MASTIL.alto - 0.3, 8).translate(MASTIL.x, a + (MASTIL.alto - 0.3) / 2, MASTIL.z), new THREE.SphereGeometry(0.2, 8, 6).translate(MASTIL.x, a + MASTIL.alto - 0.2, MASTIL.z));
  // El templete.
  const P = TEMPLETE_CUMBRE;
  l.pon(PIEDRA, caja(P.x - P.medio, P.x + P.medio, a, a + 0.04, P.z - P.medio, P.z + P.medio));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) l.pon(CREMA, new THREE.CylinderGeometry(P.r - 0.06, P.r - 0.02, P.techo, 8).translate(P.x + sx * (P.medio - 0.6), a + P.techo / 2, P.z + sz * (P.medio - 0.6)));
  l.pon(ROSA_CLARO, caja(P.x - P.medio, P.x + P.medio, a + P.techo, a + P.techo + 0.25, P.z - P.medio, P.z + P.medio));
  l.pon(ROSA, caja(P.x - P.medio + 0.4, P.x + P.medio - 0.4, a + P.techo + 0.25, a + P.techo + 0.8, P.z - P.medio + 0.4, P.z + P.medio - 0.4));
  bulbo(l, CREMA, P.x, a + P.techo + 0.8, P.z, P.medio - 0.7, P.alto - P.techo - 0.8, 16);
}

/** Cómo son los salientes: de arenisca rosa en el zócalo y los arcos, y de mármol crema arriba. */
export function colorSalienteIndia(h: number): { cuerpo: number; chapa: number } {
  if (h < PARTES_HAWA[1]!.h1) return { cuerpo: 0x8a3f30, chapa: 0xffe2b8 };
  return { cuerpo: 0x9a4a5a, chapa: 0xfff0d8 };
}

/** Los salientes, con el canto turquesa para que se distingan bien de la fachada rosa; y las repisas de los pavos reales. */
function crearSalientes(t: HawaMahal, seCaen: ReadonlySet<number>): THREE.Object3D[] {
  const l = crearLote();
  const cantos: THREE.BufferGeometry[] = [];
  for (const [i, v] of t.salientes.entries()) {
    if (seCaen.has(i)) continue; // los que se caen los dibuja bloques.ts (decisión 141)
    const h = v.y - SUELO_INDIA;
    const zc = zCaraSalienteHawa(v) + 0.2;
    const z0 = zCaraSalienteHawa(v) - v.fondo;
    const [x0, x1] = [v.u - v.ancho / 2, v.u + v.ancho / 2];
    const c = colorSalienteIndia(h);
    l.pon(c.cuerpo, caja(x0, x1, h - v.grosor, h - 0.22, z0, zc), caja(x0, x1, h - 0.22, h - 0.07, z0 + 0.14, zc));
    l.pon(c.chapa, caja(x0, x1, h - 0.07, h, z0 + 0.14, zc));
    cantos.push(caja(x0, x1, h - 0.22, h, z0, z0 + 0.14));
  }
  const R = REPISA_INDIA;
  for (const r of t.repisas) {
    const h = r.y - SUELO_INDIA;
    l.pon(CREMA, caja(r.x - R.medio, r.x + R.medio, h - 0.12, h, r.z - R.sale, r.z + 0.12));
    l.pon(TERRACOTA, caja(r.x - R.medio + 0.15, r.x + R.medio - 0.15, h - R.grosor, h - 0.12, r.z - R.sale + 0.2, r.z + 0.12));
  }
  return [conSombra(fundir(l.mallas)), conSombra(new THREE.Mesh(juntar(cantos), mate(0x18a0a0, { emissive: 0x0a4a4c })))];
}

/* ---------- El bazar ---------- */

/** El suelo con las manchas de colores y las casas de los dos lados y del fondo. */
function crearCasas(l: Lote): THREE.Object3D[] {
  const B = BORDES_INDIA;
  const pie = PARTES_HAWA[0]!.z;
  const suelo = new THREE.Mesh(piso(B.x0 - 1, B.x1 + 1, B.z0 - 1, pie + 1.2, 0, 8), new THREE.MeshStandardMaterial({ map: texturaLosas(), roughness: 0.9, color: 0xecc4a4 }));
  suelo.receiveShadow = true;
  suelo.name = 'suelo-india';
  // Las manchas de los polvos de Holi por el suelo: salpicaduras de colores.
  const azar = crearAzar(1930);
  const mancha = lienzo(
    128,
    128,
    (ctx) => {
      const a = crearAzar(1931);
      for (let k = 0; k < 90; k++) {
        const [g, r] = [a() * 7, 46 * a() ** 0.7];
        const [x, y, m] = [64 + Math.cos(g) * r, 64 + Math.sin(g) * r, 4 + a() * 15 * (1 - r / 60)];
        const q = ctx.createRadialGradient(x, y, 0, x, y, m);
        q.addColorStop(0, 'rgba(255,255,255,0.4)');
        q.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = q;
        ctx.fillRect(0, 0, 128, 128);
      }
    },
    false,
  );
  const manchas: THREE.BufferGeometry[] = [];
  const tintes: number[] = [];
  const mancharEn = (x: number, z: number, r: number, c: number) => {
    const g = new THREE.PlaneGeometry(r * 2, r * 2).rotateX(-Math.PI / 2).rotateY(azar() * 6).translate(x, 0.02 + manchas.length * 0.0004, z).toNonIndexed();
    const k = new THREE.Color(c);
    for (let i = 0; i < 6; i++) tintes.push(k.r, k.g, k.b);
    manchas.push(g);
  };
  for (const [n, [x, z]] of MESAS_GULAL.entries()) for (let k = 0; k < 4; k++) mancharEn(x + entre(azar, -3, 3), z + entre(azar, -3, 3), entre(azar, 1.4, 2.6), HOLI[(n + k) % 6]!);
  for (let k = 0; k < 46; k++) mancharEn(entre(azar, -40, 40), entre(azar, -205, -46), entre(azar, 1.2, 3.4), HOLI[k % 6]!);
  const g = juntarConUv(manchas);
  g.setAttribute('color', new THREE.Float32BufferAttribute(tintes, 3));
  const polvos = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: mancha, vertexColors: true, transparent: true, depthWrite: false, roughness: 1, opacity: 0.85 }));
  polvos.receiveShadow = true;
  polvos.renderOrder = 1;

  const fachadas: THREE.BufferGeometry[] = [];
  /** Una casa con la fachada de (ax, az) a (bx, bz), mirando a la calle; `hx`, `hz`: hacia dónde queda por detrás. */
  const casa = (ax: number, az: number, bx: number, bz: number, hx: number, hz: number) => {
    const alto = entre(azar, 7.4, 9.4);
    const cual = Math.floor(azar() * 3);
    const f = new THREE.PlaneGeometry(Math.hypot(bx - ax, bz - az), alto);
    const uv = f.attributes.uv!;
    for (let i = 0; i < uv.count; i++) uv.setX(i, (cual + uv.getX(i)) / 3);
    fachadas.push(f.rotateY(Math.atan2(-(bz - az), bx - ax)).translate((ax + bx) / 2, alto / 2, (az + bz) / 2));
    const [x0, x1] = [Math.min(ax, bx, ax + hx, bx + hx), Math.max(ax, bx, ax + hx, bx + hx)];
    const [z0, z1] = [Math.min(az, bz, az + hz, bz + hz), Math.max(az, bz, az + hz, bz + hz)];
    const m = 0.04;
    l.pon([0xd4886e, 0xe0a886, 0xc67058][cual]!, caja(x0 + (hx > 0 ? m : 0), x1 - (hx < 0 ? m : 0), 0, alto, z0 + (hz > 0 ? m : 0), z1 - (hz < 0 ? m : 0)));
    // El pretil, con su remate claro y, en muchas, un templete en la azotea.
    l.pon(CREMA, caja(x0, x1, alto, alto + 0.3, z0, z1));
    const [cx, cz] = [(x0 + x1) / 2, (z0 + z1) / 2];
    if (azar() < 0.55) {
      const r = entre(azar, 1.3, 1.9);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) l.pon(CREMA, new THREE.CylinderGeometry(0.13, 0.13, 2.4, 5).translate(cx + sx * r * 0.75, alto + 1.5, cz + sz * r * 0.75));
      l.pon(ROSA_CLARO, caja(cx - r, cx + r, alto + 2.6, alto + 2.85, cz - r, cz + r));
      bulbo(l, azar() < 0.5 ? CREMA : ROSA, cx, alto + 2.85, cz, r * 0.85, r * 1.5, 10);
    } else {
      // O la ropa tendida, de colores.
      for (let k = 0; k < 4; k++) l.pon(HOLI[Math.floor(azar() * 6)]!, caja(cx - 1.9 + k, cx - 1.2 + k, alto + 0.9, alto + 2, cz - 0.02, cz + 0.02));
      l.pon(MADERA, barra([cx - 2.2, alto + 2, cz], [cx + 2.2, alto + 2, cz], 0.03), ...[-1, 1].map((s) => barra([cx + s * 2.2, alto, cz], [cx + s * 2.2, alto + 2.1, cz], 0.05)));
    }
  };
  for (const s of [1, -1]) {
    const x = s * (B.x1 + 0.75);
    let z = B.z0;
    while (z < pie - 5) {
      const w = Math.min(entre(azar, 10, 13), pie - z);
      if (s > 0) casa(x, z, x, z + w - 0.5, 10, 0);
      else casa(x, z + w - 0.5, x, z, -10, 0);
      z += w;
    }
  }
  for (let x = B.x0 - 0.5; x < B.x1; x += 12) casa(x, B.z0 - 0.75, x + 11.5, B.z0 - 0.75, 0, -10);
  return [suelo, polvos, conSombra(new THREE.Mesh(juntarConUv(fachadas), new THREE.MeshStandardMaterial({ map: texturaCasas(), roughness: 0.9 })))];
}

/** La puerta rosa, el estanque de escalones y el templete. */
function crearMonumentos(l: Lote): THREE.Object3D[] {
  // LA PUERTA ROSA: las dos torres con sus arcos, el gran arco del medio y los templetes de encima.
  const P = PUERTA_ROSA;
  const [z0, z1] = [P.z - P.medio, P.z + P.medio];
  const cuerpo = P.alto - 3;
  for (const s of [-1, 1]) {
    const [x0, x1] = [Math.min(s * P.x0, s * P.x1), Math.max(s * P.x0, s * P.x1)];
    const cx = (x0 + x1) / 2;
    l.pon(ROSA, caja(x0 + 0.08, x1 - 0.08, 0, cuerpo, z0 + 0.08, z1 - 0.08));
    l.pon(TERRACOTA, caja(x0, x1, 0, 0.8, z0, z1));
    l.pon(CREMA, caja(x0, x1, cuerpo - 0.3, cuerpo, z0, z1), caja(x0, x1, 5, 5.2, z0, z1));
    for (const [zz, giro] of [[z0 + 0.06, 0], [z1 - 0.06, Math.PI]] as const)
      for (const [y, m, h] of [[1.1, 1.1, 3.5], [5.6, 0.8, 2.9]] as const) {
        const pon = (c: number, mm: number, hh: number, mas: number) => l.pon(c, arcoIndio(0, y, mm, hh, 0).rotateY(giro).translate(cx, 0, zz + (giro ? mas : -mas)));
        pon(CREMA, m, h, 0);
        pon(HUECO, m - 0.16, h - 0.24, 0.02);
      }
    for (const dx of [-1.4, 1.4]) for (const dz of [-1.1, 1.1]) l.pon(CREMA, new THREE.CylinderGeometry(0.1, 0.1, 1.3, 6).translate(cx + dx, cuerpo + 0.65, P.z + dz));
    l.pon(ROSA_CLARO, caja(cx - 1.7, cx + 1.7, cuerpo + 1.3, cuerpo + 1.45, P.z - 1.4, P.z + 1.4));
    bulbo(l, CREMA, cx, cuerpo + 1.45, P.z, 1.2, 1.55, 12);
  }
  // El arco: la pieza de encima con el hueco en punta (el hueco queda por debajo de `hueco`: se pasa andando).
  {
    const f = new THREE.Shape();
    const m = P.x0;
    f.moveTo(-m, P.hueco);
    f.bezierCurveTo(-m, P.hueco + 1, -m * 0.4, P.hueco + 1.1, 0, P.hueco + 1.7);
    f.bezierCurveTo(m * 0.4, P.hueco + 1.1, m, P.hueco + 1, m, P.hueco);
    f.lineTo(m, cuerpo);
    f.lineTo(-m, cuerpo);
    l.pon(ROSA_CLARO, new THREE.ExtrudeGeometry(f, { depth: P.medio * 2 - 0.3, bevelEnabled: false, curveSegments: 8 }).translate(0, 0, z0 + 0.15));
    l.pon(CREMA, caja(-m, m, cuerpo - 0.3, cuerpo, z0, z1));
    for (let k = -2; k <= 2; k++) {
      for (const dz of [-0.9, 0.9]) l.pon(CREMA, new THREE.CylinderGeometry(0.07, 0.07, 1, 5).translate(k * 1.7, cuerpo + 0.5, P.z + dz));
      l.pon(ROSA_CLARO, caja(k * 1.7 - 0.75, k * 1.7 + 0.75, cuerpo + 1, cuerpo + 1.12, P.z - 1.1, P.z + 1.1));
      bulbo(l, k % 2 ? ROSA : CREMA, k * 1.7, cuerpo + 1.12, P.z, 0.62, 1.2, 9);
    }
    // La guirnalda de caléndulas del arco.
    for (let k = 0; k <= 24; k++) {
      const q = k / 24;
      l.pon(k % 2 ? 0xff9a1a : 0xffc42a, new THREE.IcosahedronGeometry(0.17, 0).translate(-m + 0.2 + (m * 2 - 0.4) * q, P.hueco + 0.75 - Math.abs(Math.sin(q * Math.PI * 3)) * 0.5, z0 + 0.08));
    }
  }

  // EL ESTANQUE: los dos escalones de piedra alrededor y el agua, con flores que flotan.
  const E = ESTANQUE_INDIA;
  const marco = (mete: number, alto: number, color: number) => {
    const [a, b, c, d, g] = [E.x0 + mete, E.x1 - mete, E.z0 + mete, E.z1 - mete, E.huella];
    l.pon(color, caja(a, b, 0, alto, c, c + g), caja(a, b, 0, alto, d - g, d), caja(a, a + g, 0, alto, c + g, d - g), caja(b - g, b, 0, alto, c + g, d - g));
  };
  marco(0, E.bajo, PIEDRA);
  marco(E.huella, E.alto, 0xe8c8a4);
  const m2 = E.huella * 2;
  const agua = new THREE.Mesh(plano(E.x0 + m2, E.x1 - m2, E.z0 + m2, E.z1 - m2, E.agua), new THREE.MeshStandardMaterial({ color: 0x3a9a9c, roughness: 0.1, metalness: 0.2, emissive: 0x0c3a3c }));
  agua.receiveShadow = true;
  const azar = crearAzar(1940);
  for (let k = 0; k < 70; k++) {
    const [x, z] = [entre(azar, E.x0 + 2.6, E.x1 - 2.6), entre(azar, E.z0 + 2.6, E.z1 - 2.6)];
    if (k % 3) l.pon(k % 2 ? 0xff9a1a : 0xf0308a, new THREE.IcosahedronGeometry(0.12, 0).scale(1, 0.5, 1).translate(x, E.agua + 0.03, z));
    else {
      l.pon(0x3f8a4c, new THREE.CircleGeometry(0.4, 8, 0.3, 5.8).rotateX(-Math.PI / 2).rotateY(azar() * 6).translate(x, E.agua + 0.012 + k * 0.0002, z));
      for (let p = 0; p < 6; p++) l.pon(0xf8b0d0, new THREE.SphereGeometry(0.12, 4, 3).scale(0.6, 1.2, 0.35).rotateX(0.5).translate(0, E.agua + 0.16, 0.1).rotateY(p * 1.05).translate(x, 0, z));
    }
  }

  // EL TEMPLETE: seis columnas crema, el alero y la cúpula.
  const Q = TEMPLETE_INDIA;
  l.pon(PIEDRA, new THREE.CylinderGeometry(Q.r, Q.r, 0.04, 6).translate(Q.x, 0.02, Q.z));
  for (let k = 0; k < 6; k++) l.pon(CREMA, new THREE.CylinderGeometry(Q.gordo - 0.06, Q.gordo - 0.02, Q.techo, 10).translate(Q.x + Math.cos((k * Math.PI) / 3) * Q.columnas, Q.techo / 2, Q.z + Math.sin((k * Math.PI) / 3) * Q.columnas));
  l.pon(ROSA_CLARO, new THREE.CylinderGeometry(Q.r - 0.02, Q.r - 0.1, 0.3, 6).rotateY(Math.PI / 6).translate(Q.x, Q.techo + 0.15, Q.z));
  l.pon(ROSA, new THREE.CylinderGeometry(Q.r - 0.8, Q.r - 0.7, 0.6, 6).rotateY(Math.PI / 6).translate(Q.x, Q.techo + 0.6, Q.z));
  bulbo(l, CREMA, Q.x, Q.techo + 0.9, Q.z, Q.r - 1.1, Q.alto - Q.techo - 0.9, 18);
  return [agua];
}

/** El ELEFANTE pintado, de cara a quien llega (−z), dentro de su caja: con su manta bordada, el howdah no (se vería montado), las orejas y la frente de colores. */
function elefante(l: Lote): void {
  const { x, z } = ELEFANTE;
  const bola = (rx: number, ry: number, rz: number, dx: number, y: number, dz: number, n = 12) => new THREE.SphereGeometry(1, n, Math.round(n * 0.7)).scale(rx, ry, rz).translate(x + dx, y, z + dz);
  const gris = 0x8a8684;
  l.pon(gris, bola(1.12, 1.05, 1.65, 0, 2, 0.75, 16), bola(0.75, 0.82, 0.72, 0, 2.45, -1.2, 14));
  for (const s of [-1, 1]) {
    for (const dz of [-0.35, 1.75]) l.pon(gris, new THREE.CylinderGeometry(0.33, 0.36, 1.5, 9).translate(x + s * 0.62, 0.75, z + dz)), l.pon(0xe8dcc8, new THREE.CylinderGeometry(0.37, 0.37, 0.1, 9).translate(x + s * 0.62, 0.05, z + dz)), l.pon(ORO, new THREE.TorusGeometry(0.36, 0.05, 5, 12).rotateX(Math.PI / 2).translate(x + s * 0.62, 0.42, z + dz));
    // Las orejas, con su dibujo rosa.
    l.pon(gris, bola(0.42, 0.66, 0.08, s * 0.88, 2.3, -1, 10));
    l.pon(0xf0308a, bola(0.3, 0.5, 0.04, s * 0.88, 2.28, -1.07, 10));
    l.pon(0xffc21a, bola(0.15, 0.28, 0.03, s * 0.88, 2.26, -1.11, 8));
    l.pon(0xf8f0dc, barra([x + s * 0.34, 2.05, z - 1.75], [x + s * 0.4, 1.75, z - 2.4], 0.075));
    l.pon(0x1c1614, bola(0.06, 0.07, 0.05, s * 0.5, 2.62, -1.72, 6));
    // La cenefa turquesa de los ojos.
    l.pon(0x22b8c8, new THREE.TorusGeometry(0.13, 0.03, 4, 10).translate(x + s * 0.5, 2.62, z - 1.72));
  }
  // La trompa, en curva hacia arriba al final.
  const trompa: [number, number, number][] = [[0, 2.2, -1.75], [0, 1.5, -2.05], [0, 0.85, -2.1], [0, 0.5, -2.25], [0.05, 0.55, -2.45]];
  trompa.slice(1).forEach((p, k) => {
    const a = trompa[k]!;
    l.pon(gris, barra([x + a[0], a[1], z + a[2]], [x + p[0], p[1], z + p[2]], 0.24 - k * 0.04), bola(0.24 - k * 0.04, 0.24 - k * 0.04, 0.24 - k * 0.04, p[0], p[1], p[2], 7));
    l.pon(HOLI[k % 6]!, new THREE.TorusGeometry(0.23 - k * 0.035, 0.03, 4, 10).rotateX(Math.PI / 2 - 0.2).translate(x + (a[0] + p[0]) / 2, (a[1] + p[1]) / 2, z + (a[2] + p[2]) / 2));
  });
  // La frente: el rombo dorado con sus puntos.
  l.pon(ORO, bola(0.34, 0.42, 0.05, 0, 2.75, -1.84, 4));
  l.pon(0xe0246a, bola(0.2, 0.26, 0.05, 0, 2.74, -1.88, 4));
  // La manta, con su borde de flecos.
  l.pon(0xc8186a, new THREE.CylinderGeometry(1.17, 1.17, 1.9, 18, 1, true, -1.25, 2.5).rotateX(-Math.PI / 2).scale(1, 0.94, 1).translate(x, 2.05, z + 0.85));
  for (const dz of [-0.1, 1.75]) l.pon(ORO, new THREE.TorusGeometry(1.18, 0.05, 5, 18, 2.5).rotateZ(Math.PI / 2 - 1.25).scale(1, 0.94, 1).translate(x, 2.05, z + dz));
  l.pon(0xffc21a, new THREE.CylinderGeometry(1.2, 1.2, 0.5, 14, 1, true, -0.5, 1).rotateX(-Math.PI / 2).scale(1, 0.94, 1).translate(x, 2.05, z + 0.85));
  for (const s of [-1, 1]) for (let k = 0; k < 8; k++) l.pon(ORO, new THREE.ConeGeometry(0.06, 0.18, 4).rotateX(Math.PI).translate(x + s * 1.12, 1.6, z + 0.02 + k * 0.24));
  l.pon(gris, barra([x, 2, z + 2.35], [x + 0.08, 1.05, z + 2.52], 0.045));
}

/** La VACA: un cebú blanco con manchas, su joroba, los cuernos altos, la papada, la manta de fiesta y el collar de flores. De pie, mirando a la calle (+x). */
function vaca(l: Lote): void {
  // Se hace mirando a −z y se gira al ponerla.
  const pon = (color: number, ...gs: THREE.BufferGeometry[]) => l.pon(color, ...gs.map((g) => g.rotateY(-Math.PI / 2).translate(VACA.x, 0, VACA.z)));
  const bola = (rx: number, ry: number, rz: number, x: number, y: number, z: number) => new THREE.SphereGeometry(1, 14, 10).scale(rx, ry, rz).translate(x, y, z);
  const pata = (r0: number, r1: number, y0: number, y1: number, x: number, z: number) => new THREE.CylinderGeometry(r1, r0, y1 - y0, 8).translate(x, (y0 + y1) / 2, z);
  const lados = [-1, 1] as const;
  const [BLANCO, MANCHA, OSCURO, ROSADO] = [0xf6efe4, 0xa8683c, 0x3a2a22, 0xe8b0a0];
  // El cuerpo: el tronco, el pecho, la grupa, la joroba, el cuello y la papada.
  pon(BLANCO, bola(0.42, 0.4, 0.86, 0, 0.98, 0.25), bola(0.38, 0.4, 0.42, 0, 0.98, -0.32), bola(0.39, 0.38, 0.4, 0, 1.03, 0.78), bola(0.19, 0.24, 0.27, 0, 1.4, -0.3), bola(0.2, 0.27, 0.42, 0, 1.18, -0.72), bola(0.07, 0.24, 0.3, 0, 0.84, -0.7));
  // Las patas, con su rodilla y su pezuña.
  for (const s of lados)
    for (const z of [-0.42, 0.86]) {
      pon(BLANCO, pata(0.085, 0.15, 0.4, 0.95, s * 0.24, z), pata(0.075, 0.08, 0.12, 0.42, s * 0.24, z), bola(0.095, 0.09, 0.1, s * 0.24, 0.42, z));
      pon(OSCURO, pata(0.105, 0.085, 0, 0.13, s * 0.24, z));
    }
  // La cabeza: la frente, el hocico rosado con sus ollares, los ojos, las orejas caídas y los cuernos en media luna.
  pon(BLANCO, bola(0.19, 0.2, 0.24, 0, 1.38, -1.06), bola(0.14, 0.14, 0.22, 0, 1.27, -1.24));
  pon(ROSADO, bola(0.145, 0.115, 0.1, 0, 1.22, -1.4), bola(0.15, 0.12, 0.17, 0, 0.62, 0.62));
  pon(ROSADO, ...lados.flatMap((s) => [-0.05, 0.05].map((d) => pata(0.025, 0.03, 0.44, 0.54, s * 0.06, 0.62 + d))));
  pon(MANCHA, ...lados.map((s) => bola(0.17, 0.055, 0.085, 0, 0, 0).rotateZ(-s * 0.4).translate(s * 0.31, 1.38, -0.98)));
  pon(OSCURO, ...lados.flatMap((s) => [bola(0.025, 0.035, 0.035, s * 0.165, 1.42, -1.17), bola(0.022, 0.022, 0.015, s * 0.06, 1.25, -1.49)]));
  pon(0xd8c8a8, ...lados.flatMap((s) => [barra([s * 0.1, 1.53, -1.02], [s * 0.22, 1.63, -1.02], 0.042), barra([s * 0.22, 1.63, -1.02], [s * 0.2, 1.74, -1.05], 0.028)]));
  // Las manchas: en un lado, en el otro y en la frente (casi a ras de la piel).
  pon(MANCHA, bola(0.2, 0.24, 0.3, 0.25, 1.06, 0.72), bola(0.2, 0.2, 0.24, -0.25, 1, 0.8), bola(0.2, 0.17, 0.2, -0.22, 1.0, -0.42), bola(0.2, 0.16, 0.18, 0.21, 0.95, -0.4), bola(0.09, 0.1, 0.12, 0, 1.49, -1.13));
  // La cola, que cuelga, con su mechón.
  pon(BLANCO, barra([0, 1.2, 1.14], [0.03, 0.62, 1.27], 0.03));
  pon(OSCURO, bola(0.06, 0.15, 0.06, 0.035, 0.52, 1.28));
  // De fiesta: la manta con su ribete dorado, y el collar de flores.
  const manta = (r: number, z0: number, z1: number) => new THREE.CylinderGeometry(r, r, z1 - z0, 16, 1, true, -1.25, 2.5).rotateX(-Math.PI / 2).translate(0, 0.99, (z0 + z1) / 2);
  const dobles = (g: THREE.BufferGeometry) => [g, g.clone().scale(0.985, 1, 1)];
  pon(0xd81e6a, ...dobles(manta(0.435, 0.02, 0.52)));
  pon(0xffc81e, ...dobles(manta(0.445, -0.03, 0.04)), ...dobles(manta(0.445, 0.5, 0.57)));
  for (let k = 0; k < 16; k++) {
    const a = (k / 16) * Math.PI * 2;
    pon(k % 2 ? 0xff9a1a : 0xf0308a, new THREE.IcosahedronGeometry(0.075, 0).translate(Math.cos(a) * 0.24, 1.14 + Math.sin(a) * 0.31, -0.74 - Math.sin(a) * 0.08));
  }
}

/** Un TUK-TUK verde y amarillo, de cara a −z, dentro de su caja. */
function tuktuk(l: Lote, x: number, z: number): void {
  const T = TUKTUK;
  const c = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => caja(x + x0, x + x1, y0, y1, z + z0, z + z1);
  l.pon(0x1f8a4c, c(-T.mx, T.mx, 0.3, 0.95, -0.35, T.mz), c(-0.42, 0.42, 0.35, 0.95, -T.mz + 0.08, -0.35));
  l.pon(0xffc81e, c(-T.mx + 0.02, T.mx - 0.02, 1.72, T.alto, -0.95, T.mz - 0.1), c(-T.mx, T.mx, 0.95, 1.02, -0.35, T.mz), c(-T.mx + 0.02, T.mx - 0.02, 1.02, 1.72, T.mz - 0.16, T.mz - 0.08));
  l.pon(0x16181c, ...[[-T.mx + 0.05, -0.9], [T.mx - 0.05, -0.9], [-T.mx + 0.05, T.mz - 0.2], [T.mx - 0.05, T.mz - 0.2], [-T.mx + 0.05, 0.1], [T.mx - 0.05, 0.1]].map(([a, b]) => barra([x + a!, 0.95, z + b!], [x + a!, 1.74, z + b!], 0.03)));
  l.pon(0x2a2a30, ...[-1, 1].map((s) => new THREE.CylinderGeometry(0.28, 0.28, 0.14, 12).rotateZ(Math.PI / 2).translate(x + s * (T.mx - 0.08), 0.28, z + 0.85)), new THREE.CylinderGeometry(0.26, 0.26, 0.13, 12).rotateZ(Math.PI / 2).translate(x, 0.26, z - T.mz + 0.36));
  l.pon(0x7a2a3a, c(-T.mx + 0.1, T.mx - 0.1, 0.95, 1.12, 0.55, 1.15), c(-T.mx + 0.1, T.mx - 0.1, 1.12, 1.55, 1.05, 1.2));
  l.pon(0xb8d8e4, c(-0.62, 0.62, 1.02, 1.68, -0.9, -0.86));
  l.pon(0xfff4c8, new THREE.SphereGeometry(0.12, 8, 6).translate(x, 0.8, z - T.mz + 0.1));
  for (let k = 0; k < 9; k++) l.pon(HOLI[k % 6]!, new THREE.IcosahedronGeometry(0.06, 0).translate(x - 0.6 + k * 0.15, 1.68, z - 0.96));
}

/** Los animales, los tuk-tuks, los puestos, las mesas de polvos, los árboles, los faroles, los bancos y las guirnaldas. */
function vestirBazar(l: Lote): void {
  const azar = crearAzar(1950);
  elefante(l);
  vaca(l);
  for (const [x, z] of TUKTUKS) tuktuk(l, x, z);
  // LOS PUESTOS: el mostrador, los palos, el toldo de rayas y lo que venden (telas, montones de especias, pulseras).
  const S = PUESTO_INDIA;
  PUESTOS_INDIA.forEach(([x, z], n) => {
    const s = Math.sign(x); // el mostrador, hacia el medio de la calle
    const [a, c] = [x - s * S.mx, x + s * S.mx];
    const [f0, f1] = [Math.min(a + s * 0.05, a + s * 0.8), Math.max(a + s * 0.05, a + s * 0.8)];
    l.pon(MADERA, caja(f0, f1, 0, S.mostrador - 0.08, z - S.mz + 0.08, z + S.mz - 0.08));
    l.pon(HOLI[(n + 2) % 6]!, caja(f0 - 0.01, f1 + 0.01, 0.35, S.mostrador - 0.08, z - S.mz + 0.06, z + S.mz - 0.06));
    l.pon(CREMA, caja(f0, f1, S.mostrador - 0.08, S.mostrador, z - S.mz + 0.04, z + S.mz - 0.04));
    for (const px of [a + s * 0.1, c - s * 0.1]) for (const pz of [z - S.mz + 0.1, z + S.mz - 0.1]) l.pon(MADERA, new THREE.CylinderGeometry(0.05, 0.05, 2.5, 6).translate(px, 1.25, pz));
    const rayas = 8;
    for (let k = 0; k < rayas; k++) {
      const [q0, q1] = [z - S.mz + (k * 2 * S.mz) / rayas, z - S.mz + ((k + 1) * 2 * S.mz) / rayas];
      const tela = new THREE.BufferGeometry();
      const [ya, yb] = [2.35, S.alto];
      tela.setAttribute('position', new THREE.Float32BufferAttribute([a, ya, q0, a, ya, q1, c, yb, q1, a, ya, q0, c, yb, q1, c, yb, q0, a, ya, q0, c, yb, q1, a, ya, q1, a, ya, q0, c, yb, q0, c, yb, q1], 3));
      tela.computeVertexNormals();
      l.pon(k % 2 ? 0xfff6e4 : HOLI[n % 6]!, tela, caja(Math.min(a, a + s * 0.04), Math.max(a, a + s * 0.04), ya - 0.25, ya, q0, q1));
    }
    if (n % 3 === 0) {
      // Las telas: rollos en el mostrador y saris colgados al fondo.
      for (let k = 0; k < 7; k++) l.pon(HOLI[(k + n) % 6]!, new THREE.CylinderGeometry(0.11, 0.11, 0.66, 8).rotateZ(Math.PI / 2).translate((f0 + f1) / 2, S.mostrador + 0.11 + (k > 3 ? 0.18 : 0), z - 1.1 + (k % 4) * 0.5 + (k > 3 ? 0.25 : 0)));
      for (let k = 0; k < 6; k++) l.pon(HOLI[(k * 5 + n) % 6]!, caja(c - 0.05 - (s > 0 ? 0.03 : 0), c - 0.02 + (s > 0 ? 0 : 0.1), 0.6, 2.3, z - 1.45 + k * 0.49, z - 1.02 + k * 0.49));
    } else if (n % 3 === 1) {
      // Las especias: cuencos de latón con su montón.
      for (let k = 0; k < 8; k++) {
        const [px, pz] = [(f0 + f1) / 2 + (k % 2 ? 0.18 : -0.18), z - 1.3 + Math.floor(k / 2) * 0.85 + (k % 2) * 0.2];
        l.pon(LATON, new THREE.CylinderGeometry(0.2, 0.14, 0.12, 10).translate(px, S.mostrador + 0.06, pz));
        l.pon([0xe8a020, 0xc8381e, 0x8a5a2a, 0xd8c040, 0x5a7a30, 0xf07a1e, 0xa82a1e, 0xe8d8b0][k]!, new THREE.ConeGeometry(0.18, 0.2, 10).translate(px, S.mostrador + 0.21, pz));
      }
    } else {
      // Las pulseras, en palos, y las lámparas de latón.
      for (let k = 0; k < 4; k++) {
        const pz = z - 1.15 + k * 0.76;
        l.pon(MADERA, new THREE.CylinderGeometry(0.02, 0.02, 0.6, 5).rotateX(Math.PI / 2).translate((f0 + f1) / 2 - s * 0.15, S.mostrador + 0.2, pz));
        for (let q = 0; q < 7; q++) l.pon(HOLI[(q + k) % 6]!, new THREE.TorusGeometry(0.1, 0.018, 4, 10).translate((f0 + f1) / 2 - s * 0.15, S.mostrador + 0.13, pz - 0.27 + q * 0.09));
        l.pon(LATON, new THREE.SphereGeometry(0.1, 8, 6).translate((f0 + f1) / 2 + s * 0.2, S.mostrador + 0.1, pz), new THREE.ConeGeometry(0.05, 0.14, 6).translate((f0 + f1) / 2 + s * 0.2, S.mostrador + 0.25, pz));
      }
    }
  });
  // LAS MESAS DE POLVOS: el mantel blanco y los montones de colores en sus bandejas.
  const G = MESA_GULAL;
  for (const [n, [x, z]] of MESAS_GULAL.entries()) {
    l.pon(0xfff8ec, caja(x - G.mx, x + G.mx, G.alto - 0.3, G.alto, z - G.mz, z + G.mz));
    l.pon(MADERA, ...[-1, 1].flatMap((sx) => [-1, 1].map((sz) => caja(x + sx * (G.mx - 0.12) - 0.05, x + sx * (G.mx - 0.12) + 0.05, 0, G.alto - 0.3, z + sz * (G.mz - 0.12) - 0.05, z + sz * (G.mz - 0.12) + 0.05))));
    for (let k = 0; k < 5; k++) {
      const px = x - 1.02 + k * 0.51;
      l.pon(LATON, new THREE.CylinderGeometry(0.24, 0.22, 0.04, 12).translate(px, G.alto + 0.02, z + (k % 2 ? 0.16 : -0.16)));
      l.pon(HOLI[(k + n) % 6]!, new THREE.ConeGeometry(0.22, G.monton - 0.05, 12).translate(px, G.alto + 0.04 + (G.monton - 0.05) / 2, z + (k % 2 ? 0.16 : -0.16)));
    }
  }
  // EL BANIANO: el tronco de varios pies, las ramas, la copa ancha y las raíces que cuelgan (por encima de la cabeza).
  {
    const { x, z, r, desde } = BANIANO;
    for (let k = 0; k < 7; k++) l.pon(k % 2 ? 0x7a6452 : 0x8c7662, new THREE.CylinderGeometry(0.34, 0.42, desde, 7).translate(x + Math.cos(k * 0.9) * (r - 0.45), desde / 2, z + Math.sin(k * 0.9) * (r - 0.45)));
    l.pon(0x7a6452, new THREE.CylinderGeometry(r - 0.35, r - 0.2, desde, 9).translate(x, desde / 2, z));
    for (let k = 0; k < 7; k++) {
      const a = k * 0.9;
      const [px, pz] = [x + Math.cos(a) * 3.8, z + Math.sin(a) * 3.8];
      l.pon(0x7a6452, barra([x, desde - 0.3, z], [px, desde + 1.9, pz], 0.24));
      l.pon([0x4c8a3c, 0x3c7434, 0x5a9a44][k % 3]!, new THREE.IcosahedronGeometry(2.4, 1).scale(1, 0.62, 1).translate(px, desde + 2.7, pz));
      for (let q = 0; q < 3; q++) l.pon(0x9a8268, barra([px + (q - 1) * 0.6, desde + 1.9, pz + (q - 1) * 0.4], [px + (q - 1) * 0.6, desde - 0.9, pz + (q - 1) * 0.4], 0.03));
    }
    l.pon(0x4c8a3c, new THREE.IcosahedronGeometry(3.2, 1).scale(1, 0.6, 1).translate(x, desde + 4, z));
  }
  // LAS PALMERAS.
  for (const [x, z] of PALMERAS_INDIA) {
    const h = PALMERA_INDIA.alto;
    for (let k = 0; k < 6; k++) l.pon(k % 2 ? 0x8a6a48 : 0x7a5c3e, new THREE.CylinderGeometry(0.2 - k * 0.008, 0.26 - k * 0.012, h / 6, 7).translate(x, (h / 6) * (k + 0.5), z));
    for (let k = 0; k < 11; k++) {
      const a = k * 0.571 + azar();
      const hoja = new THREE.PlaneGeometry(0.62, 3.2, 1, 5).rotateX(-Math.PI / 2).translate(0, 0, 1.7);
      const p = hoja.attributes.position!;
      for (let i = 0; i < p.count; i++) {
        const d = p.getZ(i);
        p.setY(i, 0.55 * Math.sin(d * 0.9) - d * d * 0.16);
        p.setX(i, p.getX(i) * (1.1 - d / 3.4));
      }
      hoja.computeVertexNormals();
      const atras = hoja.clone();
      atras.setIndex([...(hoja.index!.array as Uint16Array)].reverse());
      atras.computeVertexNormals();
      for (const g of [hoja, atras]) l.pon(k % 2 ? 0x4f9440 : 0x3f7f3a, g.rotateY(a).translate(x, h - 0.05, z));
    }
  }
  // LOS FAROLES de latón y los bancos.
  for (const [x, z] of FAROLES_INDIA) {
    l.pon(LATON, new THREE.CylinderGeometry(0.06, 0.09, 3.7, 8).translate(x, 1.85, z), new THREE.CylinderGeometry(0.17, 0.18, 0.35, 8).translate(x, 0.18, z), new THREE.ConeGeometry(0.18, 0.3, 6).translate(x, 4.25, z));
    l.pon(0xfff0c0, new THREE.CylinderGeometry(0.16, 0.12, 0.42, 6).translate(x, 3.9, z));
  }
  const B = BANCO_INDIA;
  for (const [x, z] of BANCOS_INDIA) l.pon(PIEDRA, caja(x - B.mx, x + B.mx, B.alto - 0.12, B.alto, z - B.mz, z + B.mz), ...[-1, 1].map((s) => caja(x - B.mx + 0.06, x + B.mx - 0.06, 0, B.alto - 0.12, z + s * 0.75 - 0.13, z + s * 0.75 + 0.13)));
  // LAS GUIRNALDAS de banderines, de casa a casa, por encima de todo.
  for (const z of [-186, -172, -150, -138, -104, -92, -78, -60]) {
    const [xa, xb] = [BORDES_INDIA.x0 - 0.6, BORDES_INDIA.x1 + 0.6];
    const y = (q: number) => 8.2 - 1.8 * Math.sin(Math.PI * q);
    const N = 44;
    for (let k = 0; k < N; k++) {
      const [q0, q1] = [k / N, (k + 1) / N];
      const [ax, bx] = [xa + (xb - xa) * q0, xa + (xb - xa) * q1];
      if (k % 4 === 0) l.pon(0xf4e8d0, barra([ax, y(q0), z], [xa + ((xb - xa) * (k + 4)) / N, y((k + 4) / N), z], 0.02));
      const t = new THREE.BufferGeometry();
      const [p, q, r] = [[ax + 0.25, y(q0), z], [bx - 0.25, y(q1), z], [(ax + bx) / 2, y(q0) - 1.05, z]] as const;
      t.setAttribute('position', new THREE.Float32BufferAttribute([...p, ...r, ...q, ...p, ...q, ...r], 3));
      t.computeVertexNormals();
      l.pon(HOLI[k % 6]!, t);
    }
  }
}

/* ---------- Lo que mueve el viento ---------- */

/** Las CINTAS de seda de los lados del tramo del viento y la bandera del mástil: cuelgan en calma; en la racha, se van hacia donde empuja (y ya un poco en el aviso). */
function crearCintas(t: HawaMahal): { grupo: THREE.Group; actualizar(tiempo: number, racha: Racha | null): void } {
  const TROZOS = 7;
  const LARGO = 0.36;
  const sitios: { x: number; y: number; z: number; tam: number }[] = [{ x: MASTIL.x, y: ALTO_HAWA + MASTIL.alto - 0.7, z: MASTIL.z, tam: 1.9 }];
  if (t.viento) for (let y = t.viento.y0 + 3; y < t.viento.y1; y += 3.6) for (const s of [-1, 1]) sitios.push({ x: s * 14, y: y - SUELO_INDIA, z: caraHawa(y).z - 0.4, tam: 1 });
  const cinta = new THREE.PlaneGeometry(0.5, LARGO + 0.02).translate(0, -LARGO / 2, 0);
  const malla = new THREE.InstancedMesh(cinta, new THREE.MeshStandardMaterial({ roughness: 0.7, side: THREE.DoubleSide }), sitios.length * TROZOS);
  malla.frustumCulled = false;
  const c = new THREE.Color();
  sitios.forEach((_, i) => {
    for (let k = 0; k < TROZOS; k++) malla.setColorAt(i * TROZOS + k, c.setHex(HOLI[(i + (k > 4 ? 1 : 0)) % 6]!));
  });
  // El palo de cada cinta.
  const palos = sitios.slice(1).map((s) => barra([s.x, s.y, s.z + 0.45], [s.x, s.y, s.z - 0.25], 0.035));
  const grupo = new THREE.Group();
  grupo.add(malla);
  if (palos.length > 0) grupo.add(new THREE.Mesh(juntar(palos), mate(LATON)));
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

/* ---------- Todo junto ---------- */

export interface EscenarioIndia {
  grupo: THREE.Group;
  /** `llegada`: el Portal del bazar; `mexico`: el de la cumbre; `racha`: el viento del palacio en este momento. */
  actualizar(camara: THREE.Vector3, t: number, llegada: FaseApertura, mexico: FaseApertura, racha: Racha | null): void;
}

/** `seCaen`: los salientes que se caen (no se dibujan aquí, decisión 141). */
export function crearIndia(t: HawaMahal, seCaen: ReadonlySet<number>): EscenarioIndia {
  const grupo = new THREE.Group();
  grupo.name = 'india';
  // En su sitio del mundo: lejos de todo y con el suelo a 2910 m.
  grupo.position.set(CENTRO_INDIA.x, SUELO_INDIA, CENTRO_INDIA.z);
  const cielo = crearCielo(0x5aa8e0, 0xffe0b0);
  cielo.add(crearSolIndia());
  // El Portal de llegada: el de Madrid, girado media vuelta y bajado al suelo; con la marca de la India encendida.
  const llegada = crearPortal(16);
  const giro = new THREE.Group();
  giro.position.set(PORTAL_LLEGADA_INDIA.x, 0, PORTAL_LLEGADA_INDIA.z);
  giro.rotation.y = Math.PI;
  llegada.grupo.position.set(-PORTAL.x, -TORRES.alto, -PORTAL.z);
  giro.add(llegada.grupo);
  // El Portal hacia México, en la cumbre.
  const mexico = crearPortal(16);
  mexico.grupo.position.set(PORTAL_MEXICO.x - PORTAL.x, ALTO_HAWA - TORRES.alto, PORTAL_MEXICO.z - PORTAL.z);

  const palacio = crearLote();
  vestirPalacio(palacio);
  const calle = crearLote();
  const casas = crearCasas(calle);
  const monumentos = crearMonumentos(calle);
  vestirBazar(calle);
  const cintas = crearCintas(t);
  grupo.add(cielo, ...crearMuros(), conSombra(fundir(palacio.mallas)), ...crearSalientes(t, seCaen), ...casas, ...monumentos, conSombra(fundir(calle.mallas)), cintas.grupo, crearVistasIndia(), giro, mexico.grupo);
  return {
    grupo,
    actualizar(camara, tiempo, faseLlegada, faseMexico, racha) {
      if (!grupo.visible) return;
      cielo.position.set(camara.x - grupo.position.x, camara.y - grupo.position.y, camara.z - grupo.position.z);
      cintas.actualizar(tiempo, racha);
      llegada.animar(tiempo, faseLlegada);
      mexico.animar(tiempo, faseMexico);
    },
  };
}
