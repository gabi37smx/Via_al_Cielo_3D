/*
 * Las VISTAS DE MARRAKECH desde la Koutoubia (decisión 144). Solo se ven: no se
 * pisan ni chocan. Por código, de diseño propio e inspirado en los sitios de
 * verdad, puestos donde se ven bien (subiendo se mira al sur, +z; el este, +x,
 * a la izquierda), mucho más cerca de lo que están.
 *
 * - Al sur, detrás de la torre, el ATLAS, con la nieve rosada por el último sol.
 * - Al oeste, a la derecha de quien sube, el SOL, que ya toca el horizonte, y
 *   los jardines de la MENARA, con su estanque y su pabellón de tejado verde.
 * - Al este, la LUNA, el PALACIO con su patio de naranjos y los zocos.
 * - Al norte (lo que se ve al darse la vuelta), la villa azul y su jardín de
 *   cactus, y el PALMERAL.
 * - Alrededor, la medina de casas ocres, con sus azoteas, sus alminares y la
 *   MURALLA roja; y por el aire, GLOBOS de colores, que se mueven despacio.
 *
 * Todo lo que no se mueve va en una llamada de dibujo (`fundir`), más el Atlas
 * y el palmeral.
 *
 * Marco de Marrakech: y = 0 el suelo (2160 m), el origen en el medio de la torre.
 */
import * as THREE from 'three';
import { crearAzar, entre } from '../reglas/azar.ts';
import { BORDES_MARRAKECH } from '../reglas/marrakech.ts';
import { barra, caja, encimaDe, fundir, juntar, lienzo, marcoDeSuelo, mate, plano } from './formas.ts';

const malla = (color: number, ...piezas: THREE.BufferGeometry[]) => new THREE.Mesh(juntar(piezas), mate(color));

/** El estanque de la Menara (su centro y su medio largo y ancho). */
const MENARA = { x: -330, z: 210, mx: 85, mz: 58 } as const;
const VILLA = { x: 205, z: -330, m: 62 } as const;
const PALACIO = { x: 290, z: 130, mx: 62, mz: 48 } as const;
/** Los alminares de la medina. */
const ALMINARES = [[190, 10, 34], [165, 250, 30], [-190, -60, 32], [-210, -330, 36], [60, -360, 30], [330, -80, 38], [-90, 270, 28], [250, 330, 34]] as const;

/** ¿Está el centro de una casa de la medina en un sitio libre? */
export function libreMedina(x: number, z: number): boolean {
  const B = BORDES_MARRAKECH;
  const lejos = (cx: number, cz: number, mx: number, mz: number) => Math.abs(x - cx) > mx + 24 || Math.abs(z - cz) > mz + 24;
  if (x > B.x0 - 28 && x < B.x1 + 28 && z > B.z0 - 28 && z < B.z1 + 28) return false;
  if (Math.hypot(x, z) > 600) return false;
  if (x < -170 && z > 60) return false; // los jardines de la Menara
  if (Math.abs(x) < 34 && z < 0) return false; // la avenida del paseo
  return lejos(VILLA.x, VILLA.z, VILLA.m, VILLA.m) && lejos(PALACIO.x, PALACIO.z, PALACIO.mx, PALACIO.mz) && ALMINARES.every(([a, b]) => Math.hypot(x - a, z - b) > 30);
}

/* ---------- El cielo ---------- */

/** Hacia dónde están el sol (al oeste, casi puesto) y la luna (al sureste). */
const PONIENTE = new THREE.Vector3(-1, 0.055, 0.3).normalize();
const LUNA = new THREE.Vector3(0.8, 0.5, 0.75).normalize();

/** El último sol, la luna en cuarto y las primeras estrellas: van con el cielo. */
export function crearLunaYSol(): THREE.Group {
  const grupo = new THREE.Group();
  const halo = lienzo(
    256,
    256,
    (ctx) => {
      const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
      g.addColorStop(0, 'rgba(255,246,204,1)');
      g.addColorStop(0.15, 'rgba(255,226,140,1)');
      g.addColorStop(0.175, 'rgba(255,176,90,0.6)');
      g.addColorStop(0.45, 'rgba(255,132,80,0.28)');
      g.addColorStop(1, 'rgba(255,120,90,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 256, 256);
    },
    false,
  );
  const enCielo = (objeto: THREE.Mesh | THREE.Points) => {
    objeto.renderOrder = -1;
    objeto.frustumCulled = false;
    grupo.add(objeto);
  };
  const sol = new THREE.Mesh(new THREE.PlaneGeometry(470, 470), new THREE.MeshBasicMaterial({ map: halo, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide }));
  sol.position.copy(PONIENTE).multiplyScalar(770);
  sol.lookAt(0, 0, 0);
  enCielo(sol);
  // La luna: un círculo menos otro corrido.
  const cuarto = new THREE.Shape();
  cuarto.absarc(0, 0, 20, -Math.PI / 2, Math.PI / 2, false);
  cuarto.quadraticCurveTo(13, 0, 0, -20);
  const luna = new THREE.Mesh(new THREE.ShapeGeometry(cuarto, 24).rotateZ(0.6), new THREE.MeshBasicMaterial({ color: 0xfff4d8, depthWrite: false, fog: false, side: THREE.DoubleSide }));
  luna.position.copy(LUNA).multiplyScalar(760);
  luna.lookAt(0, 0, 0);
  enCielo(luna);
  const azar = crearAzar(1511);
  const pos: number[] = [];
  for (let i = 0; i < 260; i++) {
    const [a, h] = [azar() * Math.PI * 2, entre(azar, 0.3, 0.99)];
    const r = Math.sqrt(1 - h * h);
    pos.push(Math.cos(a) * r * 750, h * 750, Math.sin(a) * r * 750);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  enCielo(new THREE.Points(g, new THREE.PointsMaterial({ color: 0xfff6e4, size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0.8, depthWrite: false, fog: false })));
  return grupo;
}

/* ---------- El Atlas ---------- */

/** Una cordillera en arco, de cara a la torre: la roca, violeta abajo y rosada arriba, y la nieve en lo alto. */
function cordillera(semilla: number, radio: number, desde: number, hasta: number, alto: number, nieve: number): THREE.BufferGeometry {
  const azar = crearAzar(semilla);
  const fases = Array.from({ length: 6 }, () => azar() * 10);
  const onda = (a: number, k: number, i: number) => Math.abs(Math.sin(a * k + fases[i]!));
  const n = 130;
  const filas = 9;
  const [baja, sube, blanca] = [new THREE.Color(0x8a6488), new THREE.Color(0xc98a88), new THREE.Color(0xffeef0)];
  const pos: number[] = [];
  const color: number[] = [];
  const punto = (i: number, j: number) => {
    const a = desde + ((hasta - desde) * i) / n;
    const q = j / filas;
    // Lo alta que es la cresta aquí: picos grandes, medianos y pequeños, y más baja hacia las puntas.
    const borde = Math.min(1, 5 * (i / n), 5 * (1 - i / n));
    const cresta = alto * borde * (0.5 + 0.28 * (1 - onda(a, 5, 0)) + 0.16 * (1 - onda(a, 13, 1)) + 0.08 * (1 - onda(a, 31, 2)));
    const arruga = 16 * Math.sin(a * 46 + q * 3 + fases[3]!) * q * (1 - q) + 9 * Math.sin(a * 90 + fases[4]!) * (1 - q);
    const r = radio - (1 - q) ** 1.3 * 150 + arruga;
    const y = cresta * q ** 1.15;
    return { p: [Math.sin(a) * r, y, Math.cos(a) * r] as const, y };
  };
  const c = new THREE.Color();
  const tri = (...v: ReturnType<typeof punto>[]) => {
    const y = (v[0]!.y + v[1]!.y + v[2]!.y) / 3;
    const corte = nieve + 22 * Math.sin(v[0]!.p[0] * 0.05);
    if (y > corte) c.copy(blanca);
    else c.lerpColors(baja, sube, Math.min(y / nieve, 1));
    for (const q of v) {
      pos.push(...q.p);
      color.push(c.r, c.g, c.b);
    }
  };
  for (let i = 0; i < n; i++)
    for (let j = 0; j < filas; j++) {
      const [a, b, d, e] = [punto(i, j), punto(i + 1, j), punto(i, j + 1), punto(i + 1, j + 1)];
      tri(a, d, b);
      tri(b, d, e);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
  g.computeVertexNormals();
  return g;
}

function crearAtlas(): THREE.Mesh[] {
  // (`a` = 0 es el sur; a la derecha del que sube, donde se pone el sol, no llega)
  const hacer = (g: THREE.BufferGeometry) => new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide, emissive: 0x2a1a2c }));
  return [hacer(cordillera(1512, 860, -1.02, 1.5, 330, 150)), hacer(cordillera(1513, 730, -0.8, 1.35, 120, 400))];
}

/* ---------- La ciudad ---------- */

/** La Menara: el estanque, que refleja el cielo, con su borde, y el pabellón de tejado verde en la orilla. */
function crearMenara(): THREE.Mesh[] {
  const M = MENARA;
  const [x0, x1, z0, z1] = [M.x - M.mx, M.x + M.mx, M.z - M.mz, M.z + M.mz];
  const pz = z1 + 14;
  const tejado = (w: number, y: number, h: number) => new THREE.CylinderGeometry(0.5, w * Math.SQRT1_2, h, 4).rotateY(Math.PI / 4).translate(M.x, y + h / 2, pz);
  return [
    malla(0xe8b48c, caja(x0 - 5, x1 + 5, 0, 1.6, z0 - 5, z0), caja(x0 - 5, x1 + 5, 0, 1.6, z1, z1 + 5), caja(x0 - 5, x0, 0, 1.6, z0, z1), caja(x1, x1 + 5, 0, 1.6, z0, z1), caja(M.x - 14, M.x + 14, 0, 20, pz - 10, pz + 10), caja(M.x - 22, M.x + 22, 0, 6, pz - 8, pz + 8)),
    malla(0xc49ab4, plano(x0, x1, z0, z1, 1)),
    malla(0x2f8a62, tejado(32, 20, 13), caja(M.x - 15, M.x + 15, 19, 20.4, pz - 11, pz + 11)),
    malla(0x7a4438, caja(M.x - 9, M.x - 4, 1, 8, pz - 10.3, pz - 9.9), caja(M.x - 2.5, M.x + 2.5, 1, 9, pz - 10.3, pz - 9.9), caja(M.x + 4, M.x + 9, 1, 8, pz - 10.3, pz - 9.9), caja(M.x - 5, M.x + 5, 11, 16, pz - 10.3, pz - 9.9)),
  ];
}

/** La villa azul, con su estanque y su jardín de cactus. */
function crearVilla(): THREE.Mesh[] {
  const V = VILLA;
  const azar = crearAzar(1514);
  const cactus: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 60; i++) {
    const [x, z] = [V.x + entre(azar, -V.m, V.m), V.z + entre(azar, -V.m, V.m)];
    if (Math.abs(x - V.x) < 24 && Math.abs(z - V.z) < 34) continue;
    const h = entre(azar, 5, 12);
    cactus.push(new THREE.CylinderGeometry(0.9, 1.1, h, 6).translate(x, h / 2, z));
    if (i % 2) cactus.push(new THREE.CylinderGeometry(0.6, 0.6, h * 0.45, 5).translate(x + 2, h * 0.62, z), new THREE.BoxGeometry(2.2, 0.9, 0.9).translate(x + 1, h * 0.42, z));
  }
  return [
    malla(0x2444c8, caja(V.x - 16, V.x + 16, 0, 14, V.z - 12, V.z + 8), caja(V.x - 9, V.x + 9, 14, 22, V.z - 8, V.z + 4), caja(V.x - 7, V.x + 7, 0, 1.4, V.z + 12, V.z + 32)),
    malla(0xf8d03c, caja(V.x - 12, V.x - 7, 3, 10, V.z + 7.8, V.z + 8.3), caja(V.x + 7, V.x + 12, 3, 10, V.z + 7.8, V.z + 8.3), caja(V.x - 2.5, V.x + 2.5, 0, 9, V.z + 7.8, V.z + 8.3)),
    malla(0x58b8c0, plano(V.x - 6, V.x + 6, V.z + 13, V.z + 31, 1.5)),
    malla(0x5a9458, ...cactus),
    malla(0xd88060, caja(V.x - V.m, V.x + V.m, 0, 4, V.z - V.m - 1, V.z - V.m), caja(V.x - V.m, V.x + V.m, 0, 4, V.z + V.m, V.z + V.m + 1), caja(V.x - V.m - 1, V.x - V.m, 0, 4, V.z - V.m, V.z + V.m), caja(V.x + V.m, V.x + V.m + 1, 0, 4, V.z - V.m, V.z + V.m)),
  ];
}

/** El palacio: cuatro alas de tejado verde alrededor de su patio, con naranjos y una alberca. */
function crearPalacio(): THREE.Mesh[] {
  const { x, z, mx, mz } = PALACIO;
  const ala = 14;
  const alas: [number, number, number, number][] = [[x - mx, x + mx, z - mz, z - mz + ala], [x - mx, x + mx, z + mz - ala, z + mz], [x - mx, x - mx + ala, z - mz + ala, z + mz - ala], [x + mx - ala, x + mx, z - mz + ala, z + mz - ala]];
  const copas = Array.from({ length: 24 }, (_, i) => new THREE.IcosahedronGeometry(3.4, 0).translate(x - 37 + (i % 6) * 14.8, 5, z - 24 + Math.floor(i / 6) * 16));
  return [
    malla(0xf2cfa8, ...alas.map(([a, b, c, d]) => caja(a, b, 0, 12, c, d)), plano(x - mx + ala, x + mx - ala, z - mz + ala, z + mz - ala, 0.3)),
    malla(0x2f8a62, ...alas.map(([a, b, c, d]) => caja(a - 1, b + 1, 12, 14.5, c - 1, d + 1))),
    malla(0x4a8a44, ...copas),
    malla(0x4ab0c0, plano(x - 5, x + 5, z - 22, z + 22, 0.6)),
  ];
}

/** Los alminares de la medina, cuadrados, con su linterna y su banda verde; y la muralla roja, con torreones. */
function crearMuralla(): THREE.Mesh[] {
  const rosa: THREE.BufferGeometry[] = [];
  const verde: THREE.BufferGeometry[] = [];
  const roja: THREE.BufferGeometry[] = [];
  for (const [x, z, h] of ALMINARES) {
    rosa.push(caja(x - 4.5, x + 4.5, 0, h, z - 4.5, z + 4.5), caja(x - 2, x + 2, h, h + 8, z - 2, z + 2), new THREE.SphereGeometry(1.9, 8, 5).translate(x, h + 8.4, z));
    verde.push(caja(x - 4.7, x + 4.7, h - 4, h - 1.4, z - 4.7, z + 4.7));
  }
  // La muralla, alrededor de la medina (abierta por los jardines de la Menara).
  const esquinas: [number, number][] = [[-165, 420], [60, 470], [330, 400], [455, 180], [470, -110], [380, -390], [130, -500], [-190, -480], [-420, -300], [-450, -60]];
  for (let i = 0; i + 1 < esquinas.length; i++) {
    const [a, b] = [esquinas[i]!, esquinas[i + 1]!];
    const largo = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const giro = -Math.atan2(b[1] - a[1], b[0] - a[0]);
    roja.push(new THREE.BoxGeometry(largo, 13, 4).rotateY(giro).translate((a[0] + b[0]) / 2, 6.5, (a[1] + b[1]) / 2));
    const n = Math.round(largo / 46);
    for (let k = 0; k < n; k++) roja.push(new THREE.BoxGeometry(10, 18, 10).rotateY(giro).translate(a[0] + ((b[0] - a[0]) * k) / n, 9, a[1] + ((b[1] - a[1]) * k) / n));
  }
  return [malla(0xe8a884, ...rosa), malla(0x1f8f80, ...verde), malla(0xc05a40, ...roja)];
}

/** El palmeral, al norte y alrededor de la Menara: palmeritas de lejos, en dos llamadas. */
function crearPalmeral(): THREE.InstancedMesh {
  const azar = crearAzar(1515);
  const sitios: [number, number, number][] = [];
  const B = BORDES_MARRAKECH;
  for (let i = 0; i < 4000 && sitios.length < 420; i++) {
    const [x, z] = [entre(azar, -760, 700), entre(azar, -780, 520)];
    const enMenara = x < -175 && z > 70 && (Math.abs(x - MENARA.x) > MENARA.mx + 10 || z < MENARA.z - MENARA.mz - 10 || z > MENARA.z + MENARA.mz + 34);
    const alNorte = z < -505 || (x < -455 && z < 60);
    const cerca = Math.abs(x) < B.x1 + 24 && z > B.z0 - 24 && z < B.z1 + 24 && (Math.abs(x) > B.x1 + 5 || z < B.z0 - 5 || z > B.z1 + 5);
    if (Math.hypot(x, z) < 790 && (alNorte || (enMenara && azar() < 0.9) || (cerca && azar() < 0.7))) sitios.push([x, z, entre(azar, 0.8, 1.35)]);
  }
  const hojas = Array.from({ length: 8 }, (_, k) => {
    const g = new THREE.BufferGeometry();
    const b = k % 2 ? 1.4 : 0.2;
    g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 2.4, b, 0.9, 2.4, b, -0.9, 2.4, b, 0.9, 5, b - 2.6, 0, 2.4, b, -0.9], 3));
    g.computeVertexNormals();
    return g.rotateY((k * Math.PI) / 4).translate(0, 12, 0);
  });
  const palmera = fundir([malla(0x8a6a50, new THREE.CylinderGeometry(0.4, 0.6, 12, 5).translate(0, 6, 0)), malla(0x64925a, ...hojas)]);
  const mat = mate(0xffffff, { vertexColors: true, side: THREE.DoubleSide });
  const x = new THREE.InstancedMesh(palmera.geometry, mat, sitios.length);
  const m = new THREE.Matrix4();
  sitios.forEach(([a, b, t], i) => x.setMatrixAt(i, m.makeRotationY(i).scale(new THREE.Vector3(t, t, t)).setPosition(a, 0, b)));
  x.computeBoundingSphere();
  x.name = 'palmeral';
  return x;
}

/* ---------- Los globos ---------- */

/** Dónde flota cada globo (m), lo grande que es y su color. */
const GLOBOS = [
  [-230, 150, 250, 1.1, 0xff6a3c], [170, 190, 300, 1, 0x3cb8b0], [-330, 95, 60, 0.9, 0xffc23c], [300, 130, 230, 1.2, 0xd83a6c], [-160, 215, 380, 0.9, 0x6a7ae8],
  [240, 90, -120, 1, 0xff9a3c], [-260, 170, -210, 1.1, 0x4ab86a], [90, 240, 420, 0.85, 0xf05a4a], [120, 160, -360, 1, 0x3c9ad8],
] as const;

/** Un globo aerostático: la vela a gajos (claros y de su color), la cesta y las cuerdas. */
function modeloGlobo(): THREE.BufferGeometry {
  const vela = new THREE.SphereGeometry(1, 24, 14).toNonIndexed();
  const p = vela.attributes.position!;
  const color = new Float32Array(p.count * 3);
  const [blanco, crema] = [new THREE.Color(0xffffff), new THREE.Color(0xfff0d0)];
  for (let i = 0; i < p.count; i += 3) {
    const [x, z] = [(p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3];
    const gajo = Math.floor(((Math.atan2(z, x) + Math.PI) / (Math.PI * 2)) * 12);
    // (el color de cada globo multiplica: los gajos oscuros dan su color más vivo)
    for (let k = 0; k < 3; k++) (gajo % 2 ? blanco : crema).clone().multiplyScalar(gajo % 2 ? 1 : 0.72).toArray(color, (i + k) * 3);
  }
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    const k = y < 0 ? 1 - 0.62 * (-y) ** 1.6 : 1;
    p.setXYZ(i, p.getX(i) * 9.5 * k, y < 0 ? y * 12.5 : y * 10, p.getZ(i) * 9.5 * k);
  }
  vela.computeVertexNormals();
  const resto = fundir([malla(0x7a5030, caja(-1.5, 1.5, -20, -17.6, -1.5, 1.5)), malla(0x4a3a30, ...[-1, 1].flatMap((a) => [-1, 1].map((b) => barra([a * 1.4, -17.6, b * 1.4], [a * 2, -11.6, b * 2], 0.1))))]).geometry;
  vela.deleteAttribute('uv');
  const junta = new THREE.BufferGeometry();
  for (const [nombre, lista] of [['position', [vela.attributes.position!, resto.attributes.position!]], ['normal', [vela.attributes.normal!, resto.attributes.normal!]], ['color', [new THREE.BufferAttribute(color, 3), resto.attributes.color!]]] as const)
    junta.setAttribute(nombre, new THREE.Float32BufferAttribute(lista.flatMap((a) => Array.from(a.array)), 3));
  return junta;
}

/** Todas las vistas, en el marco de Marrakech. `actualizar(t)`: los globos suben, bajan y derivan despacio. */
export function crearVistasMarrakech(): { grupo: THREE.Group; actualizar(t: number): void } {
  const grupo = new THREE.Group();
  grupo.name = 'vistas-marrakech';
  const fijo = fundir([...crearMenara(), ...crearVilla(), ...crearPalacio(), ...crearMuralla()]);
  // La llanura, hasta el pie de las montañas, con sus huertas.
  const azar = crearAzar(1516);
  const llano = fundir([malla(0xd4986c, ...marcoDeSuelo(1, 1000, -0.12), plano(-1, 1, -1, 1, -0.12))]);
  const huertas: THREE.BufferGeometry[] = [plano(-620, -172, 70, 420, -0.05), plano(-700, 640, -790, -510, -0.05)];
  for (let i = 0; i < 46; i++) {
    const [a, r] = [azar() * Math.PI * 2, entre(azar, 510, 820)];
    const [x, z, w, d] = [Math.cos(a) * r, Math.sin(a) * r, entre(azar, 22, 60), entre(azar, 18, 50)];
    if (z > -440 && x > -600) huertas.push(plano(x - w, x + w, z - d, z + d, -0.04));
  }
  const campos = new THREE.Mesh(juntar(huertas), encimaDe(mate(0xa8a468), 1));
  const globos = new THREE.InstancedMesh(modeloGlobo(), mate(0xffffff, { vertexColors: true, emissive: 0x3a2418 }), GLOBOS.length);
  globos.name = 'globos';
  globos.frustumCulled = false;
  GLOBOS.forEach((g, i) => globos.setColorAt(i, new THREE.Color(g[4])));
  grupo.add(llano, campos, fijo, ...crearAtlas(), crearPalmeral(), globos);
  const m = new THREE.Matrix4();
  const tam = new THREE.Vector3();
  return {
    grupo,
    actualizar(t) {
      GLOBOS.forEach(([x, y, z, s], i) => {
        const f = t * 0.02 + i * 1.9;
        m.makeRotationY(t * 0.03 + i).scale(tam.set(s, s, s)).setPosition(x + Math.sin(f) * 26, y + Math.sin(f * 2.3) * 9, z + Math.cos(f * 0.8) * 22);
        globos.setMatrixAt(i, m);
      });
      globos.instanceMatrix.needsUpdate = true;
    },
  };
}
