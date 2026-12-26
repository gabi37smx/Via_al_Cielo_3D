/*
 * CHINA que se ve (decisión 151): la GRAN MURALLA la noche de la Fiesta de
 * los Faroles. De abajo arriba: la roca de la montaña; la PUERTA fortificada,
 * con su portón rojo y un baluarte a cada lado; la MURALLA empinada, con los
 * adarves que suben a los lados; y la TORRE DE VIGÍA más alta, con las
 * ventanas encendidas. Arriba, la almenara con su fuego, el pabellón y el
 * PORTAL HACIA LA INDIA. Abajo, el PUEBLO: el arco de madera, el estanque de
 * los lotos con su puente, el pabellón de té, la Torre del Tambor, los leones,
 * los puestos y farolillos rojos por todas partes.
 *
 * Por código y de diseño propio, inspirado en los sitios de verdad. Todo sale
 * de las medidas de reglas/china.ts, y lo dibujado queda por dentro de lo
 * que choca (decisión 126). Lo de color liso va junto en una sola llamada, y
 * lo que brilla, en otra.
 *
 * Marco de China: y = 0 el suelo (2760 m), el origen bajo la torre; se sube por −z.
 */
import * as THREE from 'three';
import { crearAzar, entre } from '../reglas/azar.ts';
import {
  ALMENARA,
  ALMENAS,
  ALTO_MURALLA,
  BALUARTE,
  BAMBU,
  BAMBUES,
  BANCOS_CHINA,
  BANCO_CHINA,
  BORDES_CHINA,
  CENTRO_CHINA,
  ESCALONES_PUENTE,
  ESTANQUE_CHINA,
  FAROLES_CHINA,
  FONDO_MURALLA,
  INCENSARIO,
  LEON,
  LEONES,
  MESAS_TE,
  MESA_TE,
  MURETES,
  PABELLON_CHINA,
  PABELLON_CUMBRE,
  PAIFANG,
  PARTES_MURALLA,
  PINOS_CHINA,
  PINO_CHINA,
  PORTAL_INDIA,
  PORTAL_LLEGADA_CHINA,
  PUENTE_CHINA,
  PUESTOS_CHINA,
  PUESTO_CHINA,
  SUELO_CHINA,
  TORRE_TAMBOR,
  dientes,
  zCaraSalienteMuralla,
  type Muralla,
} from '../reglas/china.ts';
import { TORRES } from '../reglas/madrid.ts';
import { PORTAL, type FaseApertura } from '../reglas/puerta.ts';
import { crearCieloDeNoche, crearVistasChina } from './chinaLejos.ts';
import { barra, caja, fundir, juntar, lienzo, mate, plano } from './formas.ts';
import { conSombra, crearLote, juntarConUv, motas, panoDeRoca, pared, piso, texturaLosas, texturaRoca, type Lote } from './muros.ts';
import { crearPortal } from './puerta.ts';

const LADRILLO = 0x8e8c8a;
const LADRILLO_CLARO = 0xb2aca2;
const ROJO = 0xb8261e;
const ROJO_OSCURO = 0x7c1a16;
const ORO = 0xe8b040;
const TEJA = 0x3c5a52;
const TEJA_DORADA = 0xc8892c;
const MADERA = 0x7a4a2c;
const PIEDRA = 0xa8a498;
const VERDE = 0x2f7a5a;
/** Lo que brilla: el farolillo rojo, el dorado y la luz de las ventanas. */
const FAROL = 0xff4a26;
const FAROL_ORO = 0xffb648;
const VENTANA = 0xffc870;

/** Lo que brilla solo: todo en una llamada, cada cosa de su color. */
const luces = (l: Lote): THREE.Mesh => new THREE.Mesh(fundir(l.mallas).geometry, new THREE.MeshBasicMaterial({ vertexColors: true }));

/**
 * Un TEJADO chino a cuatro aguas: `w` × `d` de alero a alero, de `y` hacia
 * arriba `h`, con la caída curva y las esquinas levantadas.
 */
export function tejado(x: number, z: number, w: number, d: number, y: number, h: number): THREE.BufferGeometry {
  const [N, L] = [6, 5];
  const corto = Math.min(w, d) / 2;
  const alza = Math.min(corto * 0.16, 0.9);
  const punto = (i: number, k: number): [number, number, number] => {
    const t = i / L;
    const j = ((k % (4 * N)) + 4 * N) % (4 * N);
    const u = ((j % N) / N) * 2 - 1;
    const [sx, sz] = [[u, -1], [1, u], [-u, 1], [-1, -u]][Math.floor(j / N)] as [number, number];
    const mete = t * corto * 0.96;
    const esquina = Math.min(Math.abs(sx), Math.abs(sz)) ** 4;
    return [x + sx * (w / 2 - mete), y + (h - alza) * t ** 1.55 + alza * esquina * (1 - t) ** 2 * 1.2, z + sz * (d / 2 - mete)];
  };
  const pos: number[] = [];
  for (let i = 0; i < L; i++)
    for (let k = 0; k < 4 * N; k++) for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 0], [1, 1], [0, 1]] as const) pos.push(...punto(i + a, k + b));
  // Lo de arriba, que queda abierto, y el alero por debajo.
  const arriba = Array.from({ length: 4 * N }, (_, k) => punto(L, k));
  for (let k = 1; k < 4 * N - 1; k++) pos.push(...arriba[0]!, ...arriba[k + 1]!, ...arriba[k]!);
  const abajo = Array.from({ length: 4 * N }, (_, k) => punto(0, k));
  for (let k = 0; k < 4 * N; k++) pos.push(x, y + 0.05, z, ...abajo[k]!, ...abajo[(k + 1) % (4 * N)]!);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

/** La cumbrera de un tejado, con sus remates en las puntas (a lo largo de x si es más ancho que hondo). */
function cumbrera(x: number, z: number, w: number, d: number, y: number): THREE.BufferGeometry[] {
  const medio = Math.max(Math.abs(w - d) / 2, 0.25);
  const g = [caja(-medio, medio, y - 0.2, y + 0.12, -0.14, 0.14), ...[-1, 1].map((s) => new THREE.ConeGeometry(0.16, 0.5, 5).rotateZ(-s * 0.5).translate(s * medio, y + 0.25, 0))];
  return g.map((p) => (w >= d ? p : p.rotateY(Math.PI / 2)).translate(x, 0, z));
}

/** Un FAROLILLO redondo colgado, con el centro en (x, y, z), con sus remates y el fleco: todo con lo que brilla (sin sombra: son cientos). */
function farolillo(b: Lote, x: number, y: number, z: number, r: number, color = FAROL): void {
  const tapa = (dy: number) => new THREE.CylinderGeometry(r * 0.42, r * 0.42, r * 0.22, 6, 1, true).translate(x, y + dy, z);
  b.pon(color, new THREE.SphereGeometry(r, 8, 5).scale(1, 0.82, 1).translate(x, y, z));
  b.pon(0xd89a34, tapa(r * 0.82), tapa(-r * 0.82));
  b.pon(0xa82018, new THREE.CylinderGeometry(r * 0.12, r * 0.2, r * 0.9, 4, 1, true).translate(x, y - r * 1.4, z));
}

/* ---------- Texturas ---------- */

/** El ladrillo gris de la Muralla (6 × 6 m, dieciséis hiladas): cada uno de su tono, con la junta clara y manchas de humedad. */
function texturaLadrillo(): THREE.CanvasTexture {
  return lienzo(512, 512, (ctx) => {
    const azar = crearAzar(1801);
    ctx.fillStyle = '#b6b2a8';
    ctx.fillRect(0, 0, 512, 512);
    for (let f = 0; f < 16; f++) {
      const tonos = Array.from({ length: 6 }, () => [48 + azar() * 15, azar() * 10] as const);
      for (let c = -1; c < 6; c++) {
        const [claro, tinte] = tonos[(c + 6) % 6]!;
        ctx.fillStyle = `hsl(${28 + tinte * 2} ${5 + tinte * 0.6}% ${claro}%)`;
        ctx.fillRect((c + (f % 2) * 0.5) * (512 / 6) + 1.5, f * 32 + 1.5, 512 / 6 - 3, 29);
      }
    }
    motas(ctx, azar, 512, 80, ['rgba(60,66,60,0.13)', 'rgba(230,226,214,0.12)'], [8, 44]);
    motas(ctx, azar, 512, 90, ['rgba(40,40,40,0.3)'], [1, 3]);
  });
}

/** Las fachadas del pueblo (tres casas de 11 × 7 m, una al lado de otra): madera roja o blanca, celosías encendidas y puertas de dos hojas. */
function texturaCasas(): THREE.CanvasTexture {
  return lienzo(768, 256, (ctx) => {
    const azar = crearAzar(1804);
    const casas = [
      { muro: '#8a8f9a', viga: '#5a1f18', puerta: '#8f221a' },
      { muro: '#6e2a20', viga: '#3a1410', puerta: '#a8301e' },
      { muro: '#a39a8c', viga: '#4a2c1c', puerta: '#5c3420' },
    ];
    casas.forEach((c, i) => {
      const x = i * 256;
      ctx.fillStyle = c.muro;
      ctx.fillRect(x, 0, 256, 256);
      for (let k = 0; k < 60; k++) {
        ctx.fillStyle = `rgba(${azar() < 0.5 ? '255,250,235' : '30,24,30'},0.06)`;
        ctx.fillRect(x + azar() * 230, azar() * 240, 8 + azar() * 24, 4 + azar() * 26);
      }
      ctx.fillStyle = '#50545c';
      ctx.fillRect(x, 226, 256, 30);
      // Las columnas y las vigas, con su friso de colores.
      ctx.fillStyle = c.viga;
      for (const p of [0, 60, 184, 244]) ctx.fillRect(x + p, 0, 12, 230);
      ctx.fillRect(x, 0, 256, 30);
      for (let k = 0; k < 8; k++) {
        ctx.fillStyle = k % 2 ? '#2f7a6a' : '#2a4a8a';
        ctx.fillRect(x + k * 32 + 4, 6, 24, 16);
        ctx.fillStyle = '#d8a43c';
        ctx.fillRect(x + k * 32 + 13, 10, 6, 8);
      }
      // Una celosía encendida: la luz y los listones.
      const celosia = (vx: number, vy: number, w: number, h: number) => {
        const g = ctx.createLinearGradient(0, vy, 0, vy + h);
        g.addColorStop(0, '#ffd88a');
        g.addColorStop(1, '#ff9e3e');
        ctx.fillStyle = g;
        ctx.fillRect(x + vx, vy, w, h);
        ctx.fillStyle = c.viga;
        for (let q = 0; q <= w; q += 10) ctx.fillRect(x + vx + q - 1, vy, 2.4, h);
        for (let q = 0; q <= h; q += 12) ctx.fillRect(x + vx, vy + q - 1, w, 2.4);
        ctx.lineWidth = 4;
        ctx.strokeStyle = c.viga;
        ctx.strokeRect(x + vx, vy, w, h);
      };
      celosia(16, 96, 42, 74);
      celosia(198, 96, 42, 74);
      celosia(74, 48, 108, 34);
      // La puerta de dos hojas, con sus aldabas y el papel rojo de la suerte a cada lado.
      ctx.fillStyle = c.puerta;
      ctx.fillRect(x + 84, 98, 88, 130);
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fillRect(x + 127, 98, 3, 130);
      ctx.fillStyle = '#e8b040';
      for (const p of [118, 138]) {
        ctx.beginPath();
        ctx.arc(x + p, 166, 5, 0, 7);
        ctx.fill();
      }
      ctx.fillStyle = '#d8281c';
      for (const p of [73, 174]) ctx.fillRect(x + p, 104, 9, 82);
      ctx.fillStyle = '#ffd24a';
      for (const p of [75.5, 176.5]) for (let q = 0; q < 4; q++) ctx.fillRect(x + p, 110 + q * 19, 4, 11);
    });
  });
}

/** Un letrero con caracteres dorados sobre fondo azul noche (o rojo). */
function letrero(texto: string, ancho: number, alto: number, fondo: string): THREE.CanvasTexture {
  return lienzo(
    ancho,
    alto,
    (ctx) => {
      ctx.fillStyle = fondo;
      ctx.fillRect(0, 0, ancho, alto);
      ctx.strokeStyle = '#e8b040';
      ctx.lineWidth = 8;
      ctx.strokeRect(6, 6, ancho - 12, alto - 12);
      ctx.fillStyle = '#ffd25a';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const vertical = alto > ancho;
      const letras = [...texto];
      const lado = (vertical ? alto : ancho) / (letras.length + 0.5);
      ctx.font = `bold ${Math.min(lado, (vertical ? ancho : alto) * 0.78)}px "Microsoft YaHei", "PingFang SC", "Noto Sans SC", serif`;
      letras.forEach((c, i) => {
        const p = lado * (i + 0.75);
        ctx.fillText(c, vertical ? ancho / 2 : p, vertical ? p : alto / 2 + 4);
      });
    },
    false,
  );
}
/** Un cartel plano que mira a −z (hacia quien llega), con el centro en (x, y, z). */
function cartel(mapa: THREE.Texture, w: number, h: number, x: number, y: number, z: number): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h).rotateY(Math.PI).translate(x, y, z), new THREE.MeshStandardMaterial({ map: mapa, roughness: 0.7, emissive: 0xffffff, emissiveMap: mapa, emissiveIntensity: 0.35 }));
  return m;
}

/* ---------- La Muralla ---------- */

/** La roca, los muros de ladrillo y los suelos de los adarves. */
function crearMuros(): THREE.Object3D[] {
  const roca = PARTES_MURALLA[0]!;
  const F = FONDO_MURALLA;
  const rocas = [
    panoDeRoca(1811, roca.w * 2, roca.h1, (u, y, d) => [roca.w - u, y, roca.z + d]),
    panoDeRoca(1812, F - roca.z, roca.h1, (u, y, d) => [roca.w - d, y, F - u]),
    panoDeRoca(1813, F - roca.z, roca.h1, (u, y, d) => [-roca.w + d, y, roca.z + u]),
  ];
  const muros: THREE.BufferGeometry[] = [];
  const suelos: THREE.BufferGeometry[] = [];
  const mide = [6, 6] as const;
  const M = 0.1; // lo que se mete lo dibujado de lo que choca
  for (const p of PARTES_MURALLA) {
    const encima = PARTES_MURALLA.find((q) => q.h0 === p.h1);
    if (encima) suelos.push(piso(-p.w, p.w, p.z, encima.z + 0.4, p.h1, 6), piso(-p.w, -encima.w + 0.2, encima.z + 0.4, F, p.h1, 6), piso(encima.w - 0.2, p.w, encima.z + 0.4, F, p.h1, 6));
    else suelos.push(piso(-p.w, p.w, p.z, F, p.h1, 6));
    if (p === roca) continue;
    muros.push(pared(p.w, p.z + M, -p.w, p.z + M, p.h0, p.h1, mide), pared(p.w - M, F, p.w - M, p.z, p.h0, p.h1, mide), pared(-p.w + M, p.z, -p.w + M, F, p.h0, p.h1, mide), pared(-p.w, F - M, p.w, F - M, p.h0, p.h1, mide));
  }
  // Los baluartes.
  const B = BALUARTE;
  const z1 = PARTES_MURALLA[1]!.z;
  for (const s of [-1, 1]) {
    const [x0, x1] = [Math.min(s * B.x0, s * B.x1) + 0.05, Math.max(s * B.x0, s * B.x1) - 0.05];
    muros.push(pared(x1, B.z0 + 0.05, x0, B.z0 + 0.05, B.h0, B.h1, mide), pared(x1, z1 + 0.1, x1, B.z0, B.h0, B.h1, mide), pared(x0, B.z0, x0, z1 + 0.1, B.h0, B.h1, mide));
    suelos.push(piso(x0, x1, B.z0, z1 + 0.1, B.h1, 6));
  }
  return [
    conSombra(new THREE.Mesh(juntarConUv(rocas), new THREE.MeshStandardMaterial({ map: texturaRoca(), roughness: 0.95, color: 0x9aa4b0 }))),
    conSombra(new THREE.Mesh(juntarConUv(muros), new THREE.MeshStandardMaterial({ map: texturaLadrillo(), roughness: 0.9 }))),
    conSombra(new THREE.Mesh(juntarConUv(suelos), new THREE.MeshStandardMaterial({ map: texturaLosas(), roughness: 0.9, color: 0xb4b8bc }))),
  ];
}

/** Un hueco de arco (una ventana o una tronera), en la cara que mira a −z: de x ± `m`, de `y0` a lo alto de su medio punto. */
function arco(x: number, y0: number, m: number, alto: number, z: number): THREE.BufferGeometry {
  const f = new THREE.Shape();
  f.moveTo(-m, 0);
  f.lineTo(m, 0);
  f.lineTo(m, alto - m);
  f.absarc(0, alto - m, m, 0, Math.PI, false);
  return new THREE.ShapeGeometry(f, 8).rotateY(Math.PI).translate(x, y0, z);
}

/** Las almenas, las cornisas, las ventanas encendidas, el portón, los estandartes y lo de la cumbre. */
function vestirMuralla(l: Lote, b: Lote): THREE.Object3D[] {
  const A = ALMENAS;
  // Los muretes y sus dientes, cada uno con su albardilla clara.
  for (const m of MURETES) {
    l.pon(LADRILLO, caja(m.x0, m.x1, m.h - 0.02, m.h + A.murete - 0.1, m.z0, m.z1));
    l.pon(LADRILLO_CLARO, caja(m.x0, m.x1, m.h + A.murete - 0.1, m.h + A.murete, m.z0, m.z1));
    for (const [k, d] of dientes(m).entries()) {
      l.pon(k % 3 ? LADRILLO : 0x9a958e, caja(d.x0, d.x1, m.h + A.murete, m.h + A.alto - 0.1, d.z0 + 0.02, d.z1 - 0.02));
      l.pon(LADRILLO_CLARO, caja(d.x0, d.x1, m.h + A.alto - 0.1, m.h + A.alto, d.z0, d.z1));
    }
  }
  for (const [i, p] of PARTES_MURALLA.entries()) {
    if (i === 0) continue;
    // Las cornisas de piedra: arriba, en el medio y abajo.
    for (const [h, g] of [[p.h1 - 1.3, 0.5], [p.h0 + 0.02, 0.8], [(p.h0 + p.h1) / 2, 0.35]] as const) l.pon(LADRILLO_CLARO, caja(-p.w, p.w, h, h + g, p.z, p.z + 0.2), caja(p.w - 0.2, p.w, h, h + g, p.z, FONDO_MURALLA), caja(-p.w, -p.w + 0.2, h, h + g, p.z, FONDO_MURALLA));
    // Los contrafuertes de las esquinas.
    for (const s of [-1, 1]) l.pon(LADRILLO_CLARO, caja(s * p.w - (s > 0 ? 1.1 : 0), s * p.w + (s > 0 ? 0 : 1.1), p.h0, p.h1 - 1.3, p.z + 0.02, p.z + 0.2));
    // Los farolillos, colgados de la cornisa a los lados (por el medio se sube).
    for (let x = A.desde + 1.4; x < p.w - 1; x += 3.4) for (const s of [-1, 1]) farolillo(b, s * x, p.h1 - 2.1, p.z - 0.32, 0.34, Math.round(x) % 2 ? FAROL : FAROL_ORO);
  }
  for (let x = A.desde + 1.4; x < PARTES_MURALLA[0]!.w - 1; x += 4.2) for (const s of [-1, 1]) farolillo(b, s * x, PARTES_MURALLA[0]!.h1 - 0.6, PARTES_MURALLA[0]!.z - 0.34, 0.36);
  const [, puerta, empinada, torre] = PARTES_MURALLA as readonly [ParteM, ParteM, ParteM, ParteM];
  // LA PUERTA: el gran arco con su portón rojo de clavos dorados y, a los lados, troneras.
  {
    const z = puerta.z;
    l.pon(LADRILLO_CLARO, arco(0, puerta.h0 + 0.8, 6.6, 18.6, z + 0.09));
    l.pon(0x2a1412, arco(0, puerta.h0 + 0.8, 5.5, 17.2, z + 0.07));
    l.pon(ROJO, arco(0, puerta.h0 + 0.8, 5.2, 16.8, z + 0.05));
    l.pon(0x3a100c, caja(-0.09, 0.09, puerta.h0 + 0.8, puerta.h0 + 17.4, z + 0.03, z + 0.05));
    const clavos: THREE.BufferGeometry[] = [];
    for (let f = 0; f < 9; f++) for (let c = 0; c < 4; c++) for (const s of [-1, 1]) clavos.push(new THREE.SphereGeometry(0.17, 5, 3).scale(1, 1, 0.25).translate(s * (0.8 + c * 1.15), puerta.h0 + 2.1 + f * 1.3, z + 0.045));
    l.pon(ORO, ...clavos, ...[-1, 1].map((s) => new THREE.TorusGeometry(0.42, 0.08, 6, 14).scale(1, 1, 0.3).translate(s * 0.75, puerta.h0 + 7.6, z + 0.035)));
    for (const x of [9.5, 13, 16.5]) for (const s of [-1, 1]) for (const h of [6, 24]) l.pon(LADRILLO_CLARO, arco(s * x, puerta.h0 + h - 0.3, 0.85, 3.2, z + 0.09)), b.pon(VENTANA, arco(s * x, puerta.h0 + h, 0.5, 2.5, z + 0.07));
  }
  // Los BALUARTES: sus troneras y sus almenas.
  const B = BALUARTE;
  for (const s of [-1, 1]) {
    const [x0, x1] = [Math.min(s * B.x0, s * B.x1), Math.max(s * B.x0, s * B.x1)];
    const z1 = puerta.z;
    for (const h of [B.h0, B.h1 - 1]) l.pon(LADRILLO_CLARO, caja(x0, x1, h, h + 0.6, B.z0, z1 + 0.1));
    for (let k = 0; k < 4; k++) l.pon(LADRILLO, caja(x0 + k * 3.1, x0 + k * 3.1 + 1.7, B.h1, B.h1 + B.almenas, B.z0, B.z0 + 0.5));
    for (const x of [x0 + 2.8, x1 - 2.8]) for (const h of [5, 13]) l.pon(LADRILLO_CLARO, arco(x, B.h0 + h - 0.3, 1.05, 4, B.z0 + 0.04)), b.pon(VENTANA, arco(x, B.h0 + h, 0.7, 3.3, B.z0 + 0.02));
  }
  // LA MURALLA EMPINADA: en relieve, a cada lado, un adarve que sube hacia el medio, con sus dientes.
  for (const s of [-1, 1]) {
    const z = empinada.z;
    const [xa, ya, xb, yb] = [empinada.w - 1.2, empinada.h0 + 4, 11.5, empinada.h0 + 29];
    const f = new THREE.Shape([new THREE.Vector2(-s * xa, ya), new THREE.Vector2(-s * xb, yb), new THREE.Vector2(-s * xb, yb + 3.2), new THREE.Vector2(-s * xa, ya + 3.2)]);
    const cara = new THREE.ShapeGeometry(f).rotateY(Math.PI).translate(0, 0, z + 0.07);
    l.pon(LADRILLO_CLARO, cara);
    for (let k = 0; k < 11; k++) {
      const q = (k + 0.3) / 11;
      const [x, y] = [xa + (xb - xa) * q, ya + (yb - ya) * q + 3.2];
      l.pon(LADRILLO_CLARO, caja(s * x - 0.5, s * x + 0.5, y - 0.6, y + 1.5, z + 0.05, z + 0.12));
      if (k % 2) b.pon(FAROL_ORO, new THREE.SphereGeometry(0.2, 6, 5).translate(s * x, y - 1.6, z - 0.1));
    }
    for (const [x, h] of [[15, 5], [20, 3.2], [24, 20], [18, 28.5]] as const) l.pon(LADRILLO_CLARO, arco(s * x, empinada.h0 + h - 0.3, 0.8, 2.9, z + 0.09)), b.pon(VENTANA, arco(s * x, empinada.h0 + h, 0.45, 2.2, z + 0.03));
  }
  // LA TORRE DE VIGÍA: dos filas de ventanas de arco encendidas.
  for (const h of [6.5, 21.5]) for (const x of [-20.5, -16.5, -12.5, -4.2, 0, 4.2, 12.5, 16.5, 20.5]) l.pon(LADRILLO_CLARO, arco(x, torre.h0 + h - 0.35, 1.35, 5.4, torre.z + 0.09)), b.pon(VENTANA, arco(x, torre.h0 + h, 0.95, 4.6, torre.z + 0.05)), l.pon(ROJO_OSCURO, caja(x - 0.05, x + 0.05, torre.h0 + h, torre.h0 + h + 4.5, torre.z + 0.02, torre.z + 0.05), caja(x - 0.95, x + 0.95, torre.h0 + h + 2.2, torre.h0 + h + 2.32, torre.z + 0.02, torre.z + 0.05));
  for (const s of [-1, 1]) for (const z of [-17, -9, -1, 7]) b.pon(VENTANA, caja(s * torre.w - (s > 0 ? 0.06 : 0), s * torre.w + (s > 0 ? 0 : 0.06), torre.h0 + 8, torre.h0 + 12, z - 0.9, z + 0.9));

  // LA CUMBRE. La almenara: el pedestal, el brasero y la leña (el fuego, aparte: se mueve).
  const a = ALTO_MURALLA;
  const K = ALMENARA;
  l.pon(LADRILLO, new THREE.CylinderGeometry(K.r - 0.25, K.r - 0.05, K.alto - 0.5, 8).translate(K.x, a + (K.alto - 0.5) / 2, K.z));
  l.pon(0x4a3a2a, new THREE.CylinderGeometry(K.r - 0.05, K.r * 0.55, 0.6, 14).translate(K.x, a + K.alto - 0.25, K.z));
  l.pon(MADERA, ...[0, 1, 2, 3].map((k) => barra([K.x + Math.cos(k * 1.57) * 0.9, a + K.alto, K.z + Math.sin(k * 1.57) * 0.9], [K.x - Math.cos(k * 1.57) * 0.2, a + K.alto + 1.1, K.z - Math.sin(k * 1.57) * 0.2], 0.1)));
  // El pabellón, con sus columnas rojas y dos tejados.
  const P = PABELLON_CUMBRE;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) l.pon(ROJO, new THREE.CylinderGeometry(P.r - 0.03, P.r - 0.03, P.techo, 10).translate(P.x + sx * (P.medio - 0.6), a + P.techo / 2, P.z + sz * (P.medio - 0.6))), l.pon(PIEDRA, caja(P.x + sx * (P.medio - 0.6) - P.r, P.x + sx * (P.medio - 0.6) + P.r, a, a + 0.25, P.z + sz * (P.medio - 0.6) - P.r, P.z + sz * (P.medio - 0.6) + P.r));
  const q = P.medio;
  l.pon(VERDE, caja(P.x - q + 0.3, P.x + q - 0.3, a + P.techo, a + P.techo + 0.5, P.z - q + 0.3, P.z + q - 0.3));
  l.pon(TEJA_DORADA, tejado(P.x, P.z, q * 2, q * 2, a + P.techo + 0.45, 1.6), tejado(P.x, P.z, q * 1.35, q * 1.35, a + P.techo + 2.2, 1.7));
  l.pon(ROJO, caja(P.x - q * 0.5, P.x + q * 0.5, a + P.techo + 1.3, a + P.techo + 2.3, P.z - q * 0.5, P.z + q * 0.5));
  l.pon(ORO, new THREE.SphereGeometry(0.24, 8, 6).translate(P.x, a + P.alto - 0.24, P.z));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) farolillo(b, P.x + sx * (q - 0.35), a + P.techo - 0.15, P.z + sz * (q - 0.35), 0.24);

  // Los estandartes de seda, a los lados de la Puerta y de la Torre: rojos, con su letra de la suerte.
  const seda = letrero('福', 128, 256, '#a81c16');
  const telas: THREE.BufferGeometry[] = [];
  const tela = (x: number, y: number, z: number, w: number, h: number) => telas.push(new THREE.PlaneGeometry(w, h).rotateY(Math.PI).translate(x, y, z));
  for (const s of [-1, 1]) tela(s * 34.6, puerta.h0 + 20, puerta.z + 0.01, 3.6, 13), tela(s * 9.6, torre.h0 + 18, torre.z + 0.01, 2.2, 13);
  const estandartes = new THREE.Mesh(juntarConUv(telas), new THREE.MeshStandardMaterial({ map: seda, roughness: 0.8, emissive: 0xffffff, emissiveMap: seda, emissiveIntensity: 0.25 }));
  return [estandartes, cartel(letrero('长城', 256, 128, '#1c2f5c'), 8, 4, 0, puerta.h0 + 23.4, puerta.z + 0.02)];
}
type ParteM = (typeof PARTES_MURALLA)[number];

/** Cómo son los salientes de cada parte: de granito en la roca, de ladrillo en los muros y de madera roja en la torre. */
export function colorSalienteChina(h: number): { cuerpo: number; chapa: number } {
  if (h < PARTES_MURALLA[0]!.h1) return { cuerpo: 0x5c6470, chapa: 0xc4ccd2 };
  if (h < PARTES_MURALLA[3]!.h0) return { cuerpo: 0x6c625c, chapa: 0xe0d6c4 };
  return { cuerpo: 0x6e1c16, chapa: 0xd84a34 };
}

/** Los salientes, con el canto dorado encendido, para que se vean de noche. */
function crearSalientes(t: Muralla, seCaen: ReadonlySet<number>): THREE.Object3D[] {
  const l = crearLote();
  const cantos: THREE.BufferGeometry[] = [];
  for (const [i, v] of t.salientes.entries()) {
    if (seCaen.has(i)) continue; // los que se caen los dibuja bloques.ts (decisión 141)
    const h = v.y - SUELO_CHINA;
    // En la roca se meten más, hasta el fondo de sus huecos.
    const zc = zCaraSalienteMuralla(v) + (h < PARTES_MURALLA[0]!.h1 ? 1.1 : 0.2);
    const z0 = zCaraSalienteMuralla(v) - v.fondo;
    const [x0, x1] = [v.u - v.ancho / 2, v.u + v.ancho / 2];
    const c = colorSalienteChina(h);
    l.pon(c.cuerpo, caja(x0, x1, h - v.grosor, h - 0.22, z0, zc), caja(x0, x1, h - 0.22, h - 0.07, z0 + 0.14, zc));
    l.pon(c.chapa, caja(x0, x1, h - 0.07, h, z0 + 0.14, zc));
    cantos.push(caja(x0, x1, h - 0.22, h, z0, z0 + 0.14));
  }
  return [conSombra(fundir(l.mallas)), conSombra(new THREE.Mesh(juntar(cantos), mate(0xffd27a, { emissive: 0xa87420 })))];
}

/* ---------- El pueblo ---------- */

/** El suelo de losas, las casas de los dos lados y del fondo, con sus tejados. */
function crearCasas(l: Lote, b: Lote): THREE.Object3D[] {
  const B = BORDES_CHINA;
  const pie = PARTES_MURALLA[0]!.z;
  const suelo = new THREE.Mesh(piso(B.x0 - 1, B.x1 + 1, B.z0 - 1, pie + 1.2, 0, 8), new THREE.MeshStandardMaterial({ map: texturaLosas(), roughness: 0.8, color: 0xa4a6ac }));
  suelo.receiveShadow = true;
  suelo.name = 'suelo-china';
  const azar = crearAzar(1830);
  const fachadas: THREE.BufferGeometry[] = [];
  /** Una casa con la fachada de (ax, az) a (bx, bz), mirando a la calle; `hx`, `hz`: hacia dónde queda por detrás. */
  const casa = (ax: number, az: number, bx: number, bz: number, hx: number, hz: number) => {
    const dosPisos = azar() < 0.35;
    const alto = dosPisos ? 7.4 : entre(azar, 5.4, 6.4);
    const cual = Math.floor(azar() * 3);
    const g = new THREE.PlaneGeometry(Math.hypot(bx - ax, bz - az), alto);
    const uv = g.attributes.uv!;
    for (let i = 0; i < uv.count; i++) uv.setX(i, (cual + uv.getX(i)) / 3);
    fachadas.push(g.rotateY(Math.atan2(-(bz - az), bx - ax)).translate((ax + bx) / 2, alto / 2, (az + bz) / 2));
    const [x0, x1] = [Math.min(ax, bx, ax + hx, bx + hx), Math.max(ax, bx, ax + hx, bx + hx)];
    const [z0, z1] = [Math.min(az, bz, az + hz, bz + hz), Math.max(az, bz, az + hz, bz + hz)];
    const m = 0.04;
    l.pon([0x7a808c, 0x5a241c, 0x8c8478][cual]!, caja(x0 + (hx > 0 ? m : 0), x1 - (hx < 0 ? m : 0), 0, alto, z0 + (hz > 0 ? m : 0), z1 - (hz < 0 ? m : 0)));
    const [cx, cz, w, d] = [(x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0];
    l.pon(TEJA, tejado(cx, cz, w + 1.6, d + 1.2, alto - 0.1, 3.4));
    l.pon(0x243a36, ...cumbrera(cx, cz, w, d, alto + 3));
    if (dosPisos) l.pon(cual === 1 ? 0x5a241c : 0x7a808c, caja(cx - w * 0.22, cx + w * 0.22, alto + 1, alto + 4.4, cz - d * 0.28, cz + d * 0.28)), l.pon(TEJA, tejado(cx, cz, w * 0.7, d * 0.8, alto + 4.2, 2.6)), b.pon(VENTANA, caja(cx - w * 0.225, cx + w * 0.225, alto + 2.4, alto + 3.9, cz - d * 0.16, cz + d * 0.16));
    // Dos farolillos bajo el alero, sobre la puerta.
    for (const q of [0.24, 0.76]) farolillo(b, ax + (bx - ax) * q - Math.sign(hx) * 0.36, alto - 1, az + (bz - az) * q - Math.sign(hz) * 0.36, 0.3);
  };
  for (const s of [1, -1]) {
    const x = s * (B.x1 + 0.75);
    let z = B.z0;
    while (z < pie - 5) {
      const w = Math.min(entre(azar, 10, 13), pie - z);
      if (s > 0) casa(x, z, x, z + w - 0.7, 10, 0);
      else casa(x, z + w - 0.7, x, z, -10, 0);
      z += w;
    }
  }
  for (let x = B.x0 - 0.5; x < B.x1; x += 12) casa(x, B.z0 - 0.75, x + 11.3, B.z0 - 0.75, 0, -10);
  const mapa = texturaCasas();
  // La misma imagen, también como luz: las celosías (lo más claro) parecen encendidas.
  return [suelo, conSombra(new THREE.Mesh(juntarConUv(fachadas), new THREE.MeshStandardMaterial({ map: mapa, roughness: 0.9, emissive: 0xffffff, emissiveMap: mapa, emissiveIntensity: 0.42 })))];
}

/** El arco de madera, el estanque con su puente, el pabellón de té y la Torre del Tambor. */
function crearMonumentos(l: Lote, b: Lote): THREE.Object3D[] {
  // EL PAIFANG: cuatro postes rojos en sus dados de piedra, las vigas pintadas y tres tejados.
  const F = PAIFANG;
  for (const x of F.postes) l.pon(ROJO, new THREE.CylinderGeometry(F.r - 0.06, F.r - 0.04, F.viga, 12).translate(x, F.viga / 2, F.z)), l.pon(PIEDRA, new THREE.CylinderGeometry(F.r, F.r, 1.1, 8).translate(x, 0.55, F.z));
  const viga = (x0: number, x1: number, y: number, h: number, color: number, d = 0.35) => l.pon(color, caja(x0, x1, y, y + h, F.z - d, F.z + d));
  viga(-F.medio + 0.6, F.medio - 0.6, F.viga, 0.5, 0x24508a);
  viga(-F.medio + 0.6, F.medio - 0.6, F.viga + 0.5, 0.12, ORO, 0.4);
  viga(-4.4, 4.4, F.viga + 0.6, 1.9, VERDE);
  for (const s of [-1, 1]) viga(Math.min(s * 4.4, s * 10), Math.max(s * 4.4, s * 10), F.viga + 0.6, 0.7, VERDE);
  for (let x = -9.6; x < 9.8; x += 0.8) l.pon(ORO, caja(x - 0.09, x + 0.09, F.viga + 0.1, F.viga + 0.4, F.z - 0.38, F.z + 0.38));
  l.pon(TEJA_DORADA, tejado(0, F.z, 10.4, F.fondo * 2, F.viga + 2.5, 2.2), ...[-1, 1].map((s) => tejado(s * 7.6, F.z, 5.9, F.fondo * 2, F.viga + 1.3, 1.5)));
  l.pon(ORO, caja(-4.4, 4.4, F.viga + 4.4, F.viga + 4.7, F.z - 0.12, F.z + 0.12), ...[-1, 1].map((s) => new THREE.ConeGeometry(0.2, 0.6, 5).translate(s * 4.3, F.viga + 4.8, F.z)));
  for (const x of [-6.8, -2.2, 2.2, 6.8]) farolillo(b, x, F.viga - 0.75, F.z, 0.42);
  const nombre = cartel(letrero('元宵节', 384, 128, '#8f1a14'), 4.6, 1.5, 0, F.viga + 1.55, F.z - 0.38);

  // EL ESTANQUE: el bordillo, el agua oscura con hojas de loto, flores y velitas que flotan.
  const E = ESTANQUE_CHINA;
  const g = E.bordillo;
  l.pon(PIEDRA, caja(E.x0, E.x1, 0, E.alto, E.z0, E.z0 + g), caja(E.x0, E.x1, 0, E.alto, E.z1 - g, E.z1), caja(E.x0, E.x0 + g, 0, E.alto, E.z0 + g, E.z1 - g), caja(E.x1 - g, E.x1, 0, E.alto, E.z0 + g, E.z1 - g));
  const agua = new THREE.Mesh(plano(E.x0 + g, E.x1 - g, E.z0 + g, E.z1 - g, E.agua), new THREE.MeshStandardMaterial({ color: 0x1c3c58, roughness: 0.12, metalness: 0.35, emissive: 0x0c1c30 }));
  agua.receiveShadow = true;
  const azar = crearAzar(1840);
  for (let k = 0; k < 90; k++) {
    const [x, z, r] = [entre(azar, E.x0 + 1.2, E.x1 - 1.2), entre(azar, E.z0 + 1.2, E.z1 - 1.2), entre(azar, 0.28, 0.6)];
    if (Math.abs(x) < PUENTE_CHINA.medio + 0.7) continue;
    l.pon(k % 3 ? 0x3c7a4c : 0x58945a, new THREE.CircleGeometry(r, 9, 0.3, 5.8).rotateX(-Math.PI / 2).rotateY(azar() * 6).translate(x, E.agua + 0.012 + k * 0.0001, z));
    if (k % 5 === 0) for (let p = 0; p < 6; p++) l.pon(p % 2 ? 0xf4a0c0 : 0xfcd0e0, new THREE.SphereGeometry(0.13, 4, 3).scale(0.6, 1.2, 0.35).rotateX(0.5).translate(0, E.agua + 0.16, 0.1).rotateY(p * 1.05).translate(x + r * 0.4, 0, z));
    else if (k % 7 === 0) b.pon(FAROL_ORO, new THREE.CylinderGeometry(0.13, 0.1, 0.18, 6).translate(x - r, E.agua + 0.1, z)), l.pon(0xe86a8a, new THREE.CylinderGeometry(0.24, 0.14, 0.07, 8).translate(x - r, E.agua + 0.03, z));
  }
  // EL PUENTE de piedra: los escalones, el pretil y, a los lados, el ojo del arco.
  const P = PUENTE_CHINA;
  ESCALONES_PUENTE.forEach((e, k) => {
    const abajo = k * P.sube;
    l.pon(0xb4b0a4, caja(-P.medio, P.medio, abajo, e.h, e.z0, e.z1));
    l.pon(0xd0ccc0, caja(-P.medio + P.grueso, P.medio - P.grueso, e.h - 0.06, e.h + 0.004, e.z0, e.z0 + 0.12), caja(-P.medio + P.grueso, P.medio - P.grueso, e.h - 0.06, e.h + 0.004, e.z1 - 0.12, e.z1));
    const ultimo = k === ESCALONES_PUENTE.length - 1;
    for (const s of [-1, 1])
      for (const [z0, z1] of ultimo ? [[e.z0, e.z1]] : [[e.z0, e.z0 + P.huella], [e.z1 - P.huella, e.z1]]) {
        const [xa, xb] = [Math.min(s * P.medio, s * (P.medio - P.grueso)), Math.max(s * P.medio, s * (P.medio - P.grueso))];
        l.pon(PIEDRA, caja(xa, xb, e.h, e.h + P.pretil - 0.12, z0!, z1!));
        l.pon(0xd0ccc0, caja(xa, xb, e.h + P.pretil - 0.12, e.h + P.pretil, z0!, z1!));
      }
  });
  const medio = (P.z0 + P.z1) / 2;
  for (const s of [-1, 1]) {
    l.pon(0xd0ccc0, new THREE.CircleGeometry(1.75, 20, 0, Math.PI).rotateY((s * Math.PI) / 2).translate(s * (P.medio + 0.008), 0.1, medio));
    l.pon(0x0e1826, new THREE.CircleGeometry(1.45, 20, 0, Math.PI).rotateY((s * Math.PI) / 2).translate(s * (P.medio + 0.016), 0.1, medio));
  }

  // EL PABELLÓN de té: seis columnas, el tejado de seis picos con sus farolillos y la mesita del medio (dibujada en el suelo, un tablero).
  const Q = PABELLON_CHINA;
  l.pon(PIEDRA, new THREE.CylinderGeometry(Q.r, Q.r, 0.04, 6).translate(Q.x, 0.02, Q.z));
  for (let k = 0; k < 6; k++) {
    const [x, z] = [Q.x + Math.cos((k * Math.PI) / 3) * Q.columnas, Q.z + Math.sin((k * Math.PI) / 3) * Q.columnas];
    l.pon(ROJO, new THREE.CylinderGeometry(Q.gordo - 0.03, Q.gordo - 0.03, Q.techo, 10).translate(x, Q.techo / 2, z));
    farolillo(b, x, Q.techo - 0.5, z, 0.27);
  }
  l.pon(VERDE, new THREE.CylinderGeometry(Q.r - 0.4, Q.r - 0.4, 0.35, 6, 1).rotateY(Math.PI / 6).translate(Q.x, Q.techo + 0.18, Q.z));
  l.pon(TEJA_DORADA, new THREE.LatheGeometry([[Q.r - 0.02, 0.45], [Q.r - 0.05, 0.3], [Q.r * 0.7, 0.75], [Q.r * 0.38, 1.7], [0.3, 3.3], [0, 3.4]].map(([r, h]) => new THREE.Vector2(r!, Q.techo + h!)).reverse(), 6).rotateY(Math.PI / 6).translate(Q.x, 0, Q.z));
  l.pon(ORO, new THREE.SphereGeometry(0.3, 8, 6).translate(Q.x, Q.techo + 3.6, Q.z), new THREE.ConeGeometry(0.12, 0.5, 6).translate(Q.x, Q.alto - 0.25, Q.z));

  // LA TORRE DEL TAMBOR: el cuerpo de ladrillo rojo con su arco, la sala de madera con las celosías encendidas y el gran tambor.
  const T = TORRE_TAMBOR;
  const [cx, cz, w, d] = [(T.x0 + T.x1) / 2, (T.z0 + T.z1) / 2, T.x1 - T.x0, T.z1 - T.z0];
  l.pon(0x8a3a30, caja(T.x0 + 0.1, T.x1 - 0.1, 0, T.cuerpo - 0.5, T.z0 + 0.1, T.z1 - 0.1));
  l.pon(PIEDRA, caja(T.x0, T.x1, 0, 0.7, T.z0, T.z1), caja(T.x0, T.x1, T.cuerpo - 0.5, T.cuerpo, T.z0, T.z1));
  l.pon(LADRILLO_CLARO, arco(cx, 0.7, 2.1, 4.9, T.z0 + 0.08));
  l.pon(0x1c100e, arco(cx, 0.7, 1.7, 4.4, T.z0 + 0.06));
  const m = T.mete;
  l.pon(ROJO_OSCURO, caja(T.x0 + m + 0.4, T.x1 - m - 0.4, T.cuerpo, T.cuerpo + 4.4, T.z0 + m + 0.4, T.z1 - m - 0.4));
  for (const x of [T.x0 + m, cx - 1.9, cx + 1.9, T.x1 - m]) for (const z of [T.z0 + m, T.z1 - m]) l.pon(ROJO, new THREE.CylinderGeometry(0.2, 0.2, 4.4, 8).translate(x, T.cuerpo + 2.2, z));
  for (const x of [cx - 3.1, cx + 3.1]) b.pon(VENTANA, caja(x - 0.8, x + 0.8, T.cuerpo + 1.2, T.cuerpo + 3.4, T.z0 + m + 0.34, T.z0 + m + 0.42));
  b.pon(VENTANA, caja(T.x1 - m - 0.42, T.x1 - m - 0.34, T.cuerpo + 1.2, T.cuerpo + 3.4, cz - 2.6, cz + 2.6));
  for (const z of [cz - 1.3, cz, cz + 1.3]) l.pon(ROJO_OSCURO, caja(T.x1 - m - 0.36, T.x1 - m - 0.3, T.cuerpo + 1.2, T.cuerpo + 3.4, z - 0.06, z + 0.06));
  l.pon(TEJA, tejado(cx, cz, w - 0.05, d - 0.05, T.cuerpo + 4.3, 1.5), tejado(cx, cz, w * 0.72, d * 0.72, T.cuerpo + 5.9, 2));
  l.pon(ROJO_OSCURO, caja(cx - w * 0.28, cx + w * 0.28, T.cuerpo + 5, T.cuerpo + 6, cz - d * 0.28, cz + d * 0.28));
  l.pon(0xe8d8b0, new THREE.CylinderGeometry(1.25, 1.25, 0.05, 20).rotateX(Math.PI / 2).translate(cx, T.cuerpo + 2.2, T.z0 + m - 0.3));
  l.pon(0xc02418, new THREE.CylinderGeometry(1.4, 1.4, 0.7, 20).rotateX(Math.PI / 2).translate(cx, T.cuerpo + 2.2, T.z0 + m + 0.08));
  for (const s of [-1, 1]) farolillo(b, cx + s * 4.6, T.cuerpo + 3.6, T.z0 + 0.5, 0.36);
  return [agua, nombre];
}

/** Los leones, el incensario, los puestos, las mesas, los bambúes, los pinos, los faroles, los bancos y las guirnaldas. */
function vestirPueblo(l: Lote, b: Lote): void {
  const azar = crearAzar(1850);
  // LOS LEONES: el pedestal, el león sentado con su melena de rizos y la bola bajo la pata.
  for (const [x, z] of LEONES) {
    const L = LEON;
    l.pon(0x7c7a74, caja(x - L.mx, x + L.mx, 0, 0.9, z - L.mz, z + L.mz));
    l.pon(PIEDRA, caja(x - L.mx + 0.06, x + L.mx - 0.06, 0.9, 1, z - L.mz + 0.06, z + L.mz - 0.06));
    const bola = (r: number, dx: number, y: number, dz: number, ex = 1, ey = 1, ez = 1) => new THREE.SphereGeometry(r, r > 0.3 ? 9 : 6, r > 0.3 ? 7 : 5).scale(ex, ey, ez).translate(x + dx, y, z + dz);
    l.pon(0xc4c0b2, bola(0.52, 0, 1.4, 0.42, 1, 0.95, 1.15), bola(0.42, 0, 1.75, -0.1, 1, 1.35, 0.9), bola(0.36, 0, 2.2, -0.42), bola(0.2, 0, 2.08, -0.72, 1.2, 0.8, 0.9), ...[-1, 1].flatMap((s) => [barra([x + s * 0.26, 1, z - 0.55], [x + s * 0.28, 1.8, z - 0.35], 0.14), bola(0.1, s * 0.24, 2.5, -0.38), bola(0.2, s * 0.42, 1.12, 0.3, 0.8, 0.7, 1.5)]), bola(0.17, 0, 1.75, 0.92, 0.8, 1.7, 0.7));
    for (let k = 0; k < 11; k++) l.pon(0xa8a496, bola(0.14, Math.cos(k * 0.57) * 0.38, 2.12 + Math.sin(k * 0.57) * 0.36, -0.2));
    l.pon(0x3a3630, ...[-1, 1].map((s) => bola(0.05, s * 0.15, 2.3, -0.73)));
    l.pon(ROJO, new THREE.TorusGeometry(0.4, 0.07, 6, 14).rotateX(1.2).translate(x, 1.9, z - 0.22));
  }
  // EL INCENSARIO de bronce: tres patas, la panza, las asas y las varillas encendidas.
  {
    const I = INCENSARIO;
    const c = 0x9a7434;
    l.pon(c, ...[0, 1, 2].map((k) => barra([I.x + Math.cos(k * 2.09) * 0.72, 0, I.z + Math.sin(k * 2.09) * 0.72], [I.x + Math.cos(k * 2.09) * 0.55, 0.9, I.z + Math.sin(k * 2.09) * 0.55], 0.13)), new THREE.LatheGeometry([[0, 0.7], [0.7, 0.75], [0.98, 1.15], [0.9, 1.5], [1, 1.65], [0.85, 1.65], [0.8, 1.5], [0, 1.48]].map(([r, h]) => new THREE.Vector2(r!, h!)), 16).translate(I.x, 0, I.z), ...[-1, 1].map((s) => new THREE.TorusGeometry(0.24, 0.06, 6, 10, Math.PI).translate(I.x + s * 0.72, 1.65, I.z)));
    for (let k = 0; k < 9; k++) {
      const [x, z] = [I.x + Math.cos(k * 2.4) * 0.5 * Math.sqrt(k / 9), I.z + Math.sin(k * 2.4) * 0.5 * Math.sqrt(k / 9)];
      l.pon(0xc83a2a, barra([x, 1.5, z], [x, 2.25, z], 0.018));
      b.pon(0xff7a3a, new THREE.SphereGeometry(0.035, 5, 4).translate(x, 2.27, z));
    }
  }
  // LOS PUESTOS: el mostrador, los palos, el toldo y lo que venden (faroles de colores, brochetas de fruta caramelizada, molinillos).
  const S = PUESTO_CHINA;
  PUESTOS_CHINA.forEach(([x, z], n) => {
    const s = Math.sign(x); // el mostrador, hacia el medio de la calle
    const [a, c] = [x - s * S.mx, x + s * S.mx];
    const cx = (p: number, q: number) => [Math.min(p, q), Math.max(p, q)] as const;
    const [f0, f1] = cx(a + s * 0.05, a + s * 0.75);
    l.pon(n % 2 ? ROJO_OSCURO : 0x6a4a2c, caja(f0, f1, 0, S.mostrador - 0.08, z - S.mz + 0.08, z + S.mz - 0.08));
    l.pon(ORO, caja(f0, f1, S.mostrador - 0.08, S.mostrador, z - S.mz + 0.04, z + S.mz - 0.04));
    for (const px of [a + s * 0.1, c - s * 0.1]) for (const pz of [z - S.mz + 0.1, z + S.mz - 0.1]) l.pon(ROJO, new THREE.CylinderGeometry(0.05, 0.05, 2.4, 6).translate(px, 1.2, pz));
    l.pon([TEJA_DORADA, ROJO, VERDE][n % 3]!, tejado(x, z, S.mx * 2, S.mz * 2, 2.3, S.alto - 2.3));
    for (let k = 0; k < 4; k++) farolillo(b, a + s * 0.2, 1.95, z - 1.2 + k * 0.8, 0.2, [FAROL, FAROL_ORO, 0xff6aa8, 0x6ad8ff][(k + n) % 4]!);
    for (let k = 0; k < 7; k++) {
      const pz = z - 1.25 + k * 0.42;
      if (n % 2) for (let q = 0; q < 4; q++) l.pon(0xd8281c, new THREE.SphereGeometry(0.055, 6, 5).translate(a + s * 0.4, S.mostrador + 0.1 + q * 0.1, pz));
      else l.pon([0xe84a3a, 0xffc83a, 0x3a9ad8, 0x5ab84a][k % 4]!, new THREE.ConeGeometry(0.13, 0.2, 5).translate(a + s * 0.4, S.mostrador + 0.1, pz));
    }
  });
  // LAS MESAS de té, con la tetera, los vasitos y los taburetes.
  const M = MESA_TE;
  for (const [x, z] of MESAS_TE) {
    l.pon(MADERA, caja(x - M.m, x + M.m, M.alto - 0.08, M.alto, z - M.m, z + M.m), ...[-1, 1].flatMap((sx) => [-1, 1].map((sz) => caja(x + sx * (M.m - 0.1) - 0.05, x + sx * (M.m - 0.1) + 0.05, 0, M.alto - 0.08, z + sz * (M.m - 0.1) - 0.05, z + sz * (M.m - 0.1) + 0.05))));
    const t = M.taburete;
    for (const s of [-1, 1]) l.pon(ROJO_OSCURO, caja(x - t.m, x + t.m, t.alto - 0.08, t.alto, z + s * t.lejos - t.m, z + s * t.lejos + t.m), caja(x - t.m + 0.05, x + t.m - 0.05, 0, t.alto - 0.08, z + s * t.lejos - t.m + 0.05, z + s * t.lejos + t.m - 0.05));
    l.pon(0xe8eef4, new THREE.SphereGeometry(0.12, 8, 6).translate(x, M.alto + 0.1, z), new THREE.ConeGeometry(0.03, 0.14, 5).rotateZ(-1).translate(x + 0.15, M.alto + 0.13, z), ...[-1, 1].map((s) => new THREE.CylinderGeometry(0.05, 0.035, 0.07, 7).translate(x - 0.12, M.alto + 0.035, z + s * 0.3)));
  }
  // LOS BAMBÚES: cañas con sus nudos y las hojas arriba, por encima de la cabeza.
  for (const [x, z] of BAMBUES) {
    for (let k = 0; k < 9; k++) {
      const [ang, r] = [k * 2.4, 0.72 * Math.sqrt((k + 0.4) / 9)];
      const [px, pz, h] = [x + Math.cos(ang) * r, z + Math.sin(ang) * r, entre(azar, 5.6, BAMBU.alto - 0.4)];
      const inclina = [Math.cos(ang) * 0.12, Math.sin(ang) * 0.12] as const;
      for (let y = 0; y < h; y += 1.4) l.pon(k % 2 ? 0x6e9a3e : 0x558a3c, new THREE.CylinderGeometry(0.052, 0.058, Math.min(1.36, h - y), 5, 1, true).translate(px + (inclina[0] * y) / h, y + Math.min(1.36, h - y) / 2, pz + (inclina[1] * y) / h));
      for (let q = 0; q < 5; q++) {
        const y = h - q * 0.75;
        if (y < 2.8) continue;
        const v = azar() * 6;
        l.pon(q % 2 ? 0x4c8a40 : 0x76a84c, new THREE.ConeGeometry(0.13, 1.1, 3).scale(1, 1, 0.25).rotateZ(1.9).translate(0.5, 0, 0).rotateY(v).translate(px, y, pz));
      }
    }
  }
  // LOS PINOS: el tronco retorcido y las hojas en nubes planas.
  for (const [x, z] of PINOS_CHINA) {
    const D = PINO_CHINA.desde;
    l.pon(0x5a4436, new THREE.CylinderGeometry(0.26, PINO_CHINA.r - 0.04, 1.6, 7).translate(x, 0.8, z), barra([x, 1.4, z], [x + 0.25, D, z + 0.1], 0.2), barra([x + 0.25, D - 0.1, z + 0.1], [x - 0.7, D + 2.2, z - 0.2], 0.17), barra([x + 0.1, D + 0.3, z], [x + 1.7, D + 1.1, z + 0.4], 0.11));
    for (const [dx, dy, dz, r] of [[1.9, 1.3, 0.4, 1.2], [-1.1, 2.3, -0.4, 1.5], [0.3, 3.2, 0.2, 1.2], [-1.9, 1.1, 0.5, 0.9]] as const) l.pon(dy > 2 ? 0x2f6248 : 0x27523e, new THREE.IcosahedronGeometry(r, 1).scale(1, 0.34, 0.9).translate(x + dx, D + dy, z + dz));
  }
  // LOS FAROLES de la calle: el poste rojo, el brazo y su farolillo.
  for (const [x, z] of FAROLES_CHINA) {
    l.pon(ROJO_OSCURO, new THREE.CylinderGeometry(0.07, 0.1, 4, 8).translate(x, 2, z), new THREE.CylinderGeometry(0.17, 0.18, 0.4, 8).translate(x, 0.2, z));
    l.pon(TEJA, new THREE.ConeGeometry(0.5, 0.34, 6).translate(x, 4.6, z));
    b.pon(FAROL_ORO, new THREE.CylinderGeometry(0.24, 0.2, 0.5, 6).translate(x, 4.18, z));
  }
  const B = BANCO_CHINA;
  for (const [x, z] of BANCOS_CHINA) l.pon(PIEDRA, caja(x - B.mx, x + B.mx, B.alto - 0.12, B.alto, z - B.mz, z + B.mz), ...[-1, 1].map((s) => caja(x - B.mx + 0.06, x + B.mx - 0.06, 0, B.alto - 0.12, z + s * 0.75 - 0.13, z + s * 0.75 + 0.13)));
  // LAS GUIRNALDAS de farolillos, de casa a casa, por encima de todo.
  for (const z of [-184, -171, -150, -139, -103, -90, -74, -62]) {
    const [xa, xb] = [BORDES_CHINA.x0 - 0.6, BORDES_CHINA.x1 + 0.6];
    const y = (q: number) => 8 - 1.7 * Math.sin(Math.PI * q);
    const N = 16;
    for (let k = 0; k < N; k++) {
      const [q0, q1] = [k / N, (k + 1) / N];
      b.pon(0x2a2420, barra([xa + (xb - xa) * q0, y(q0), z], [xa + (xb - xa) * q1, y(q1), z], 0.02));
      if (k > 0) farolillo(b, xa + (xb - xa) * q0, y(q0) - 0.5, z, 0.36, k % 4 === 2 ? FAROL_ORO : FAROL);
    }
  }
}

/** Los CHARCOS DE LUZ del suelo, debajo de los faroles y de las guirnaldas: una mancha cálida que se suma, sin luces de verdad (caras). */
function crearCharcos(): THREE.Mesh {
  const mancha = lienzo(
    64,
    64,
    (ctx) => {
      const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, 'rgba(255,170,84,0.55)');
      g.addColorStop(0.5, 'rgba(255,120,50,0.2)');
      g.addColorStop(1, 'rgba(255,90,30,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 64, 64);
    },
    false,
  );
  const suelo: THREE.BufferGeometry[] = [];
  const pon = (x: number, z: number, r: number, y = 0.03) => suelo.push(new THREE.PlaneGeometry(r * 2, r * 2).rotateX(-Math.PI / 2).translate(x, y + suelo.length * 0.0004, z));
  for (const [x, z] of FAROLES_CHINA) pon(x, z, 5);
  for (const [x, z] of PUESTOS_CHINA) pon(x - Math.sign(x) * 1.5, z, 4.5);
  for (const z of [-184, -171, -150, -139, -90, -74, -62]) for (const x of [-34, -17, 0, 17, 34]) pon(x, z, 6.5);
  for (const s of [-1, 1]) for (let z = -236; z < -46; z += 11.5) pon(s * 44, z, 5);
  pon(0, PAIFANG.z, 8);
  pon(PABELLON_CHINA.x, PABELLON_CHINA.z, 6);
  // Y en los adarves, bajo las almenas, y alrededor de la almenara.
  for (const p of PARTES_MURALLA.slice(0, 3)) for (const s of [-1, 1]) for (let x = 5; x < p.w - 2; x += 8) pon(s * x, p.z + 2.4, 2.4, p.h1 + 0.02);
  pon(ALMENARA.x, ALMENARA.z, 7, ALTO_MURALLA + 0.02);
  pon(PABELLON_CUMBRE.x, PABELLON_CUMBRE.z, 6, ALTO_MURALLA + 0.02);
  const m = new THREE.Mesh(juntarConUv(suelo), new THREE.MeshBasicMaterial({ map: mancha, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  m.renderOrder = 1;
  return m;
}

/** El FUEGO de la almenara: tres llamas que bailan. */
function crearFuego(): { grupo: THREE.Group; actualizar(t: number): void } {
  const grupo = new THREE.Group();
  const K = ALMENARA;
  grupo.position.set(K.x, ALTO_MURALLA + K.alto, K.z);
  const llamas = ([[1.05, 2.2, 0xff5a1c], [0.72, 1.7, 0xff9a2c], [0.4, 1.1, 0xffe27a]] as const).map(([r, h, c]) => {
    const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 9, 3).translate(0, h / 2, 0), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.85, depthWrite: false }));
    grupo.add(m);
    return m;
  });
  return {
    grupo,
    actualizar(t) {
      llamas.forEach((m, i) => {
        m.scale.set(1 + Math.sin(t * 9 + i * 2) * 0.1, 0.92 + Math.sin(t * 13 + i * 1.7) * 0.14, 1 + Math.cos(t * 11 + i) * 0.1);
        m.rotation.set(Math.sin(t * 5 + i) * 0.09, t * (1.4 + i), Math.cos(t * 6 + i * 2) * 0.09);
      });
    },
  };
}

/* ---------- Todo junto ---------- */

export interface EscenarioChina {
  grupo: THREE.Group;
  /** `llegada`: el Portal del pueblo; `india`: el de la cumbre. */
  actualizar(camara: THREE.Vector3, t: number, llegada: FaseApertura, india: FaseApertura): void;
}

/** `seCaen`: los salientes que se caen (no se dibujan aquí, decisión 141). */
export function crearChina(t: Muralla, seCaen: ReadonlySet<number>): EscenarioChina {
  const grupo = new THREE.Group();
  grupo.name = 'china';
  // En su sitio del mundo: lejos de todo y con el suelo a 2760 m.
  grupo.position.set(CENTRO_CHINA.x, SUELO_CHINA, CENTRO_CHINA.z);
  const cielo = crearCieloDeNoche();
  const vistas = crearVistasChina();
  // El Portal de llegada: el de Madrid, girado media vuelta y bajado al suelo; con la marca de China encendida.
  const llegada = crearPortal(15);
  const giro = new THREE.Group();
  giro.position.set(PORTAL_LLEGADA_CHINA.x, 0, PORTAL_LLEGADA_CHINA.z);
  giro.rotation.y = Math.PI;
  llegada.grupo.position.set(-PORTAL.x, -TORRES.alto, -PORTAL.z);
  giro.add(llegada.grupo);
  // El Portal hacia la India, en la cumbre.
  const india = crearPortal(15);
  india.grupo.position.set(PORTAL_INDIA.x - PORTAL.x, ALTO_MURALLA - TORRES.alto, PORTAL_INDIA.z - PORTAL.z);

  const brillaArriba = crearLote();
  const muralla = crearLote();
  const estandartes = vestirMuralla(muralla, brillaArriba);
  const brillaAbajo = crearLote();
  const calle = crearLote();
  const casas = crearCasas(calle, brillaAbajo);
  const monumentos = crearMonumentos(calle, brillaAbajo);
  vestirPueblo(calle, brillaAbajo);
  const fuego = crearFuego();
  grupo.add(cielo, ...crearMuros(), conSombra(fundir(muralla.mallas)), luces(brillaArriba), ...estandartes, ...crearSalientes(t, seCaen), ...casas, ...monumentos, conSombra(fundir(calle.mallas)), luces(brillaAbajo), crearCharcos(), fuego.grupo, vistas.grupo, giro, india.grupo);
  return {
    grupo,
    actualizar(camara, tiempo, faseLlegada, faseIndia) {
      if (!grupo.visible) return;
      cielo.position.set(camara.x - grupo.position.x, camara.y - grupo.position.y, camara.z - grupo.position.z);
      vistas.actualizar(tiempo);
      fuego.actualizar(tiempo);
      llegada.animar(tiempo, faseLlegada);
      india.animar(tiempo, faseIndia);
    },
  };
}
