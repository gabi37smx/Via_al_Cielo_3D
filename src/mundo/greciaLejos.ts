/*
 * Las VISTAS DE ATENAS (decisión 150). Solo se ven: no se pisan ni chocan. Por
 * código, de diseño propio e inspirado en la ciudad de verdad, más cerca y
 * más apretado de lo que está. Mirando a la Acrópolis se mira al sur (+z); el
 * este queda a la izquierda (+x) y el oeste a la derecha (−x):
 *
 * - En la falda de la roca (al suroeste), el ODEÓN DE HERODES ÁTICO: la gran
 *   fachada de arcos, las gradas en media luna y el escenario.
 * - Al sureste, las columnas que quedan en pie del TEMPLO DE ZEUS OLÍMPICO.
 * - Al este, el PANATHINAIKÓ, el estadio todo de mármol, en forma de U.
 * - Al nordeste, el LICABETO, el monte con los pinos y la capilla blanca arriba.
 * - Alrededor, la CIUDAD: miles de casas blancas y bajas, y los parques de pinos.
 * - Al fondo, el MAR, con sus islas y sus barcos; y a los otros lados, los montes.
 * - El SOL de la mañana, al este.
 *
 * Marco de Grecia: y = 0 el suelo (2610 m), el origen bajo el Partenón.
 */
import * as THREE from 'three';
import { crearAzar, entre } from '../reglas/azar.ts';
import { arboles, barra, caja, encimaDe, fundir, juntar, lienzo, mate, plano } from './formas.ts';

/** Lo que pinta mundo/grecia.ts: las vistas, alrededor y sin pisarlo (con las casas de los dos lados). */
const PLAKA = { x0: -60, x1: 60, z0: -259, z1: -38 } as const;
const ROCA = { x0: -48, x1: 48, z0: -40, z1: 20 } as const;
/** Hasta dónde llega el suelo (m) y desde dónde es mar (z). */
const LEJOS = 1000;
const COSTA = 560;

const HERODES = { x: -128, z: 128, r: 34 } as const;
const ZEUS = { x: 235, z: 150 } as const;
const PANATHINAIKO = { x: 420, z: -40, medio: 26, largo: 120 } as const;
const LICABETO = { x: 330, z: -400, r: 170, alto: 135 } as const;

/** Hacia dónde está el sol de la mañana. */
const LEVANTE = new THREE.Vector3(0.45, 0.6, -0.68).normalize();

/** El sol de la mañana: un disco blanco con su halo. Va con el cielo. */
export function crearSolGrecia(): THREE.Mesh {
  const halo = lienzo(
    128,
    128,
    (ctx) => {
      const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
      g.addColorStop(0, 'rgba(255,255,250,1)');
      g.addColorStop(0.13, 'rgba(255,252,236,1)');
      g.addColorStop(0.18, 'rgba(255,246,214,0.5)');
      g.addColorStop(0.5, 'rgba(255,246,220,0.13)');
      g.addColorStop(1, 'rgba(255,250,230,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 128, 128);
    },
    false,
  );
  const sol = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), new THREE.MeshBasicMaterial({ map: halo, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide }));
  sol.position.copy(LEVANTE).multiplyScalar(770);
  sol.lookAt(0, 0, 0);
  sol.renderOrder = -1;
  sol.frustumCulled = false;
  return sol;
}

const pinta = (color: number, ...piezas: THREE.BufferGeometry[]) => new THREE.Mesh(juntar(piezas), mate(color));

/** Un monte: un cono con bultos (`r` en la base, `alto`), con la ladera en facetas. */
function monte(semilla: number, x: number, z: number, r: number, alto: number, largo = 1, y = 0): THREE.BufferGeometry {
  const azar = crearAzar(semilla);
  const g = new THREE.ConeGeometry(r, alto, 18, 6, true);
  const p = g.attributes.position!;
  const mueve = Array.from({ length: 19 * 7 }, () => 0.8 + azar() * 0.34);
  for (let i = 0; i < p.count; i++) {
    const v = mueve[i % 19 === 18 ? i - 18 : i]!;
    const arriba = p.getY(i) + alto / 2;
    if (arriba > 1 && arriba < alto - 1) p.setY(i, (arriba * (0.86 + (v - 0.8) * 0.7)) - alto / 2);
    p.setX(i, p.getX(i) * v * largo);
    p.setZ(i, p.getZ(i) * v);
  }
  const plana = g.toNonIndexed();
  plana.computeVertexNormals();
  return plana.translate(x, y + alto / 2, z);
}

/** El suelo de alrededor, los parques y el mar. */
function crearSueloYMar(): { fijo: THREE.Object3D[]; mapa: THREE.Texture } {
  const P = PLAKA;
  const suelo = new THREE.Mesh(juntar([plano(-LEJOS, LEJOS, -LEJOS, P.z0, -0.02), plano(-LEJOS, P.x0, P.z0, P.z1, -0.02), plano(P.x1, LEJOS, P.z0, P.z1, -0.02), plano(-LEJOS, LEJOS, P.z1, COSTA, -0.02)]), mate(0xcfc0a0, { roughness: 0.95 }));
  suelo.receiveShadow = true;
  // La falda de la roca y el parque del templo de Zeus, verdes y secos.
  const verde = new THREE.Mesh(
    juntar([
      new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2).scale(205, 1, 150).translate(-12, 0.012, 88),
      new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2).scale(80, 1, 64).translate(ZEUS.x, 0.05, ZEUS.z),
      new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2).scale(70, 1, 95).translate(PANATHINAIKO.x, 0.05, PANATHINAIKO.z),
    ]),
    encimaDe(mate(0x9aa468, { roughness: 1 }), 1),
  );
  const ondas = lienzo(256, 256, (ctx) => {
    const azar = crearAzar(1751);
    ctx.fillStyle = '#2f7fb8';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 260; i++) {
      ctx.fillStyle = azar() < 0.5 ? 'rgba(130,196,228,0.3)' : 'rgba(18,74,128,0.28)';
      ctx.fillRect(azar() * 240, azar() * 256, 8 + azar() * 26, 1 + azar() * 2);
    }
  });
  ondas.repeat.set(30, 14);
  const mar = new THREE.Mesh(new THREE.PlaneGeometry(LEJOS * 2.4, LEJOS).rotateX(-Math.PI / 2).translate(0, -1.2, COSTA + LEJOS / 2), new THREE.MeshStandardMaterial({ map: ondas, roughness: 0.35, metalness: 0.1 }));
  const orilla = new THREE.Mesh(plano(-LEJOS, LEJOS, COSTA - 14, COSTA, 0.03), mate(0xf0e4c4));
  return { fijo: [suelo, verde, mar, orilla], mapa: ondas };
}

/** Lo alta que es la meseta de la Acrópolis en (x, z): cortada a pico por los bordes, con entrantes, y casi llana arriba. */
function altoMeseta(x: number, z: number): number {
  const borde = 1 + 0.07 * Math.sin(Math.atan2(z - 16, x) * 5) + 0.05 * Math.sin(Math.atan2(z - 16, x) * 11 + 1);
  const lejos = Math.hypot(x / 122, (z - 16) / 78) / borde; // 1: el pie de la pared
  if (lejos >= 1.32) return 0;
  const talud = 9 * Math.min((1.32 - lejos) / 0.32, 1) ** 1.6;
  const pared = Math.min(Math.max((1.02 - lejos) / 0.13, 0), 1);
  // Delante de la roca, hacia Plaka, baja hasta las casas: así queda cerrada por el lado de la calle.
  const calle = z < -38 ? Math.min(Math.max((Math.abs(x) - 48) / 12, 0), 1) : 1;
  return (talud + (28 - 7 * Math.max((Math.abs(x) - 60) / 62, 0)) * pared) * calle;
}

/** La MESETA de la roca, a los lados y por detrás de la que se sube (que va aparte, en grecia.ts), con sus pinos y su muralla. */
function crearMeseta(): THREE.Object3D[] {
  const azar = crearAzar(1755);
  const [x0, x1, z0, z1, L] = [-168, 168, -72, 100, 4];
  const [nx, nz] = [(x1 - x0) / L, (z1 - z0) / L];
  const p: [number, number, number][][] = Array.from({ length: nz + 1 }, (_, j) =>
    Array.from({ length: nx + 1 }, (_, i) => {
      const [x, z] = [x0 + i * L, z0 + j * L];
      const h = altoMeseta(x, z);
      const m = h > 1 ? 1.5 : 0;
      return [x + entre(azar, -m, m), h > 1 ? h + entre(azar, -1.1, 0.5) : 0.03, z + entre(azar, -m, m)];
    }),
  );
  const pos: number[] = [];
  const col: number[] = [];
  const [a, b, n, c] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Color()];
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const [q00, q10, q01, q11] = [p[j]![i]!, p[j]![i + 1]!, p[j + 1]![i]!, p[j + 1]![i + 1]!];
      const alto = Math.max(q00[1], q10[1], q01[1], q11[1]);
      if (alto < 0.2) continue;
      // Ni donde está la roca que se sube ni delante, en Plaka.
      const [mx, mz] = [Math.abs(x0 + (i + 0.5) * L), z0 + (j + 0.5) * L];
      if (mx < 47 && mz < 18 + L / 2) continue;
      for (const tri of [[q00, q01, q10], [q10, q01, q11]] as const) {
        a.set(...tri[1]).sub(b.set(...tri[0]));
        n.set(...tri[2]).sub(b);
        n.copy(a.cross(n)).normalize();
        // Lo llano, con hierba seca; lo empinado, de caliza.
        c.setHex(n.y > 0.8 ? (alto > 20 ? 0xc2b684 : 0x9aa468) : azar() < 0.5 ? 0xc4b292 : 0xb4a080);
        c.multiplyScalar(entre(azar, 0.92, 1.05));
        for (const v of tri) {
          pos.push(...v);
          col.push(c.r, c.g, c.b);
        }
      }
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  const roca = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }));
  roca.castShadow = roca.receiveShadow = true;
  return [roca];
}

/** El Odeón de Herodes Ático: la fachada de tres pisos de arcos, las gradas en media luna y el escenario. */
function crearHerodes(): THREE.Mesh[] {
  const H = HERODES;
  const piedra: THREE.BufferGeometry[] = [];
  const huecos: THREE.BufferGeometry[] = [];
  // Las gradas suben hacia la roca (hacia −z y +x), en anillos; la fachada, del lado de fuera (+z).
  const anillos = Array.from({ length: 9 }, (_, k) => {
    const r0 = 10 + k * 2.7;
    const f = new THREE.Shape();
    f.absarc(0, 0, r0 + 2.7, 0, Math.PI, false);
    f.absarc(0, 0, r0, Math.PI, 0, true);
    return new THREE.ExtrudeGeometry(f, { depth: 1.5 * (k + 1), bevelEnabled: false, curveSegments: 22 }).rotateX(-Math.PI / 2);
  });
  piedra.push(caja(-H.r - 4, H.r + 4, 0, 9, 1, 4), caja(-H.r - 4, -12, 9, 20, 1, 4), caja(12, H.r + 4, 9, 20, 1, 4), caja(-12, 12, 9, 14, 1, 4));
  for (const y of [1, 10.5]) for (let x = -H.r; x <= H.r; x += 5) if (y < 9 || Math.abs(x) > 13) huecos.push(caja(x - 1.3, x + 1.3, y, y + 5.4, 0.9, 4.1), new THREE.CylinderGeometry(1.3, 1.3, 3.2, 12).rotateX(Math.PI / 2).translate(x, y + 5.4, 2.5));
  const poner = (g: THREE.BufferGeometry) => g.rotateY(-0.35).translate(H.x, 0, H.z);
  return [pinta(0xe8dcc0, ...anillos.map(poner)), pinta(0xc0a47c, ...piedra.map(poner)), pinta(0x6a543c, ...huecos.map(poner)), pinta(0xb8bcc0, poner(new THREE.CircleGeometry(10, 24, 0, Math.PI).rotateX(-Math.PI / 2).translate(0, 0.2, 0)))];
}

/** El templo de Zeus Olímpico: las quince columnas que quedan (trece juntas, dos solas y una caída). */
function crearZeus(): THREE.Mesh[] {
  const marmol: THREE.BufferGeometry[] = [];
  const columna = (x: number, z: number) => marmol.push(new THREE.CylinderGeometry(1.15, 1.4, 25, 12).translate(x, 13.5, z), new THREE.CylinderGeometry(1.9, 1.2, 2.4, 10).translate(x, 27, z), caja(x - 1.8, x + 1.8, 0, 1, z - 1.8, z + 1.8));
  for (let i = 0; i < 6; i++) columna(ZEUS.x + 18 + (i % 6) * 6, ZEUS.z - 12);
  for (let i = 0; i < 5; i++) columna(ZEUS.x + 24 + i * 6, ZEUS.z - 5);
  columna(ZEUS.x + 48, ZEUS.z + 2);
  columna(ZEUS.x + 42, ZEUS.z + 2);
  marmol.push(caja(ZEUS.x + 16, ZEUS.x + 50, 28.2, 30.6, ZEUS.z - 13.6, ZEUS.z - 10.4), caja(ZEUS.x + 22, ZEUS.x + 50, 28.2, 30.6, ZEUS.z - 6.6, ZEUS.z - 3.4));
  columna(ZEUS.x - 14, ZEUS.z + 6);
  columna(ZEUS.x - 24, ZEUS.z + 6);
  // La caída: los tambores tumbados en fila, como fichas de dominó.
  for (let k = 0; k < 11; k++) marmol.push(new THREE.CylinderGeometry(1.4, 1.4, 1.5, 12).rotateZ(Math.PI / 2 - 0.35).translate(ZEUS.x - 20 + k * 1.9, 1.3, ZEUS.z + 16));
  return [pinta(0xefe2c6, ...marmol)];
}

/** El Panathinaikó: el estadio de mármol blanco, largo y en forma de U, con su pista. */
function crearPanathinaiko(): THREE.Mesh[] {
  const P = PANATHINAIKO;
  const gradas: THREE.BufferGeometry[] = [];
  for (let k = 0; k < 7; k++) {
    const r = P.medio + k * 4;
    const f = new THREE.Shape();
    f.moveTo(r + 4, -P.largo / 2);
    f.lineTo(r + 4, P.largo / 2);
    f.absarc(0, P.largo / 2, r + 4, 0, Math.PI, false);
    f.lineTo(-r - 4, -P.largo / 2);
    f.lineTo(-r, -P.largo / 2);
    f.lineTo(-r, P.largo / 2);
    f.absarc(0, P.largo / 2, r, Math.PI, 0, true);
    f.lineTo(r, -P.largo / 2);
    gradas.push(new THREE.ExtrudeGeometry(f, { depth: 2.6 * (k + 1), bevelEnabled: false, curveSegments: 14 }).rotateX(-Math.PI / 2));
  }
  const pista = new THREE.PlaneGeometry(P.medio * 2, P.largo).rotateX(-Math.PI / 2).translate(0, 0.3, 0);
  const cesped = new THREE.PlaneGeometry(P.medio * 1.1, P.largo * 0.9).rotateX(-Math.PI / 2).translate(0, 0.5, 0);
  // La boca, hacia la ciudad (−x).
  const poner = (g: THREE.BufferGeometry) => g.rotateY(-Math.PI / 2).translate(P.x, 0, P.z);
  return [pinta(0xfaf6ec, ...gradas.map(poner)), pinta(0x4a4e56, poner(pista)), pinta(0x8aa860, poner(cesped))];
}

/** El Licabeto: el monte, sus pinos (aparte) y, arriba, la capilla blanca de San Jorge con su campanario. */
function crearLicabeto(): THREE.Mesh[] {
  const L = LICABETO;
  const y = L.alto - 8;
  return [
    pinta(0xb4a684, monte(1761, L.x, L.z, L.r, L.alto)),
    pinta(0x7c8c56, monte(1762, L.x, L.z, L.r * 1.02, L.alto * 0.62)),
    pinta(0xffffff, caja(L.x - 9, L.x + 9, y - 6, y + 5, L.z - 6, L.z + 6), caja(L.x + 11, L.x + 15, y - 6, y + 12, L.z - 2, L.z + 2), new THREE.CylinderGeometry(3.4, 3.4, 4, 12).translate(L.x, y + 7, L.z), new THREE.SphereGeometry(3.6, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2).translate(L.x, y + 9, L.z), caja(L.x - 26, L.x + 26, y - 9, y - 6, L.z - 14, L.z + 14)),
  ];
}

/** La ciudad: casas blancas, bajas y cuadradas, con alguna de color y sus toldos (en copias), y los depósitos del tejado. */
function crearCiudad(): THREE.InstancedMesh[] {
  const azar = crearAzar(1771);
  const colores = [0xf8f4ea, 0xf2ecdc, 0xffffff, 0xece4d2, 0xf4e8d0, 0xe8d4b4, 0xe6dcd0];
  const cae = (x: number, z: number, m: number, cx: number, cz: number, rx: number, rz = rx) => ((x - cx) / (rx + m)) ** 2 + ((z - cz) / (rz + m)) ** 2 < 1;
  const libre = (x: number, z: number, m: number) => {
    if (x > PLAKA.x0 - m && x < PLAKA.x1 + m && z > PLAKA.z0 - m && z < PLAKA.z1 + m) return false;
    if (x > ROCA.x0 - m - 6 && x < ROCA.x1 + m + 6 && z > ROCA.z0 && z < ROCA.z1 + m + 6) return false;
    if (cae(x, z, m, -12, 88, 205, 150) || cae(x, z, m, ZEUS.x, ZEUS.z, 80, 64) || cae(x, z, m, PANATHINAIKO.x, PANATHINAIKO.z, 112, 78) || cae(x, z, m, LICABETO.x, LICABETO.z, LICABETO.r * 0.92)) return false;
    return z < COSTA - 30;
  };
  const sitios: { x: number; z: number; w: number; d: number; h: number; c: number }[] = [];
  for (let i = 0; i < 9000 && sitios.length < 1500; i++) {
    const a = azar() * Math.PI * 2;
    const r = 70 + 860 * Math.sqrt(azar());
    const [x, z] = [Math.cos(a) * r, Math.sin(a) * r];
    const [w, d] = [entre(azar, 13, 28), entre(azar, 12, 26)];
    if (!libre(x, z, Math.max(w, d) / 2)) continue;
    sitios.push({ x, z, w, d, h: entre(azar, 7, r > 320 ? 22 : 14), c: colores[Math.floor(azar() * colores.length)]! });
  }
  const pisos = lienzo(64, 64, (ctx) => {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 64, 64);
    for (let f = 0; f < 4; f++) {
      ctx.fillStyle = 'rgba(70,86,104,0.62)';
      for (let k = 0; k < 4; k++) ctx.fillRect(k * 16 + 4, f * 16 + 5, 8, 8);
      ctx.fillStyle = 'rgba(120,110,90,0.4)';
      ctx.fillRect(0, f * 16 + 14, 64, 1.5);
    }
  });
  const casas = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), [0, 1, 2, 3, 4, 5].map((k) => (k === 2 || k === 3 ? mate(0xffffff) : new THREE.MeshStandardMaterial({ map: pisos, roughness: 0.9 }))), sitios.length);
  const depositos = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), mate(0xc8ccd0), sitios.length);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const p = new THREE.Vector3();
  const e = new THREE.Vector3();
  const c = new THREE.Color();
  sitios.forEach((s, i) => {
    q.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, Math.floor(azar() * 3) * 0.12);
    casas.setMatrixAt(i, m.compose(p.set(s.x, 0, s.z), q, e.set(s.w, s.h, s.d)));
    casas.setColorAt(i, c.setHex(s.c));
    depositos.setMatrixAt(i, m.compose(p.set(s.x + s.w * 0.2, s.h, s.z - s.d * 0.15), q, e.set(3.4, 2.4, 3)));
  });
  return [casas, depositos];
}

/** Los pinos de la falda, del Licabeto y de los parques. */
function crearPinos(): THREE.InstancedMesh[] {
  const azar = crearAzar(1781);
  const sitios: [number, number][] = [];
  for (let i = 0; i < 600 && sitios.length < 130; i++) {
    const [x, z] = [-12 + entre(azar, -196, 196), 88 + entre(azar, -120, 142)];
    if (((x + 12) / 196) ** 2 + ((z - 88) / 142) ** 2 > 1 || altoMeseta(x, z) > 0 || Math.hypot(x - HERODES.x, z - HERODES.z) < HERODES.r + 10 || z < -36) continue;
    sitios.push([x, z]);
  }
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    sitios.push([ZEUS.x + Math.cos(a) * 74, ZEUS.z + Math.sin(a) * 58]);
  }
  return arboles(sitios, 0x5c7a3c, 3.6);
}

/** Los montes de alrededor (azulados por la distancia), las islas del golfo y los barcos. */
function crearLejanias(): { fijo: THREE.Mesh; ferris: THREE.Mesh } {
  const mallas = [
    // El Himeto, al este; el Pentélico, al nordeste, y el Parnitha, al norte.
    pinta(0xa49cac, monte(1791, 900, 90, 230, 190, 1, -4), monte(1792, 930, 330, 220, 160, 1, -4), monte(1793, 880, -190, 170, 130, 1, -4)),
    pinta(0xa8a8bc, monte(1794, 560, -900, 260, 170, 1.4, -4), monte(1795, -120, -960, 300, 200, 1.5, -4), monte(1796, -700, -820, 260, 170, 1.3, -4)),
    pinta(0xb4a898, monte(1797, -900, -200, 200, 120, 1, -4)),
    // Las islas: Salamina, Egina y una más lejos.
    pinta(0x9ca4b4, monte(1798, -560, 880, 200, 62, 1.6, -5), monte(1799, 60, 960, 170, 78, 1.5, -5), monte(1800, 520, 930, 130, 44, 1.7, -5)),
  ];
  // Los veleros, quietos por el mar.
  const azar = crearAzar(1801);
  const velas: THREE.BufferGeometry[] = [];
  const cascos: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 16; i++) {
    const [x, z] = [entre(azar, -700, 700), entre(azar, COSTA + 30, COSTA + 260)];
    cascos.push(caja(x - 4, x + 4, -1.4, 0.4, z - 1.2, z + 1.2));
    const vela = new THREE.BufferGeometry();
    vela.setAttribute('position', new THREE.Float32BufferAttribute([x - 0.4, 0.8, z, x - 0.4, 12, z, x + 4, 0.8, z, x + 4, 0.8, z, x - 0.4, 12, z, x - 0.4, 0.8, z], 3));
    vela.computeVertexNormals();
    velas.push(vela);
  }
  mallas.push(pinta(0xffffff, ...velas), pinta(0xe8e4dc, ...cascos));
  // Un ferri que va a las islas.
  const ferri = fundir([pinta(0xffffff, caja(-26, 26, 0, 9, -6, 6), caja(-18, 14, 9, 14, -5, 5)), pinta(0x2a66b8, caja(-27, 27, -3, 1.6, -6.4, 6.4), caja(4, 10, 14, 20, -2.4, 2.4)), pinta(0x3a3a44, barra([-14, 14, 0], [-14, 22, 0], 0.4))]);
  return { fijo: fundir(mallas), ferris: ferri };
}

/** Todas las vistas, en el marco de Grecia. `actualizar(t)`: el ferri cruza el golfo y el mar se mueve. */
export function crearVistasGrecia(): { grupo: THREE.Group; actualizar(t: number): void } {
  const grupo = new THREE.Group();
  grupo.name = 'vistas-grecia';
  const suelo = crearSueloYMar();
  const lejos = crearLejanias();
  const monumentos = fundir([...crearHerodes(), ...crearZeus(), ...crearPanathinaiko(), ...crearLicabeto()]);
  monumentos.castShadow = monumentos.receiveShadow = true;
  grupo.add(...suelo.fijo, ...crearMeseta(), monumentos, ...crearCiudad(), ...crearPinos(), lejos.fijo, lejos.ferris);
  return {
    grupo,
    actualizar(t) {
      suelo.mapa.offset.set((t * 0.004) % 1, (t * 0.009) % 1);
      const v = (t * 6) % 2800;
      const ida = v < 1400;
      lejos.ferris.position.set(ida ? -700 + v : 2100 - v, 0, COSTA + 170);
      lejos.ferris.rotation.y = ida ? 0 : Math.PI;
    },
  };
}
