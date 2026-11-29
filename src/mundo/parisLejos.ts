/*
 * Las VISTAS DE PARÍS desde la Torre Eiffel (decisión 061; Gabi: «el Sena y
 * un poco mejor las vistas desde la torre, el jardín y algún monumento allá a
 * lo lejos»). Solo se ven (no se pisan ni chocan: el Campo de Marte acaba
 * antes del río). Todo por código, de diseño propio e inspirado en los sitios
 * de verdad, puesto donde más o menos están según se mira desde la torre (el
 * norte, +z, es el río y el Trocadero), pero más cerca: la cámara ve hasta
 * 1 km.
 *
 * - EL SENA, con curvas, sus muelles de piedra, árboles en las orillas, seis
 *   puentes, barcazas y la ISLA DE LA CIDAD con NOTRE-DAME.
 * - Los JARDINES DEL TROCADERO al otro lado del río: el césped en terrazas,
 *   el estanque largo con los chorros de las fuentes y el palacio de dos alas.
 * - A lo lejos: la ESCUELA MILITAR al final del Campo de Marte, los
 *   INVÁLIDOS (con su cúpula dorada), el ARCO DEL TRIUNFO, el SACRÉ-CŒUR en
 *   lo alto de su colina y la TORRE MONTPARNASSE.
 *
 * Pocas mallas (una por material): unas 14 llamadas de dibujo.
 * Marco de París: y = 0 el suelo (1100 m), +z al norte.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/** Junta piezas en una geometría (sin índices y sin coordenadas de textura: aquí nada lleva textura, y las cintas del río no las tienen). */
function juntar(piezas: THREE.BufferGeometry[]): THREE.BufferGeometry {
  return mergeGeometries(
    piezas.map((g) => {
      const n = g.index ? g.toNonIndexed() : g;
      n.deleteAttribute('uv');
      return n;
    }),
  );
}

function caja(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): THREE.BufferGeometry {
  return new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
}

/** Por dónde va el medio del Sena a lo largo de x: con curvas (z, m). */
export function zSena(x: number): number {
  return 150 + 28 * Math.sin(x / 260) + 0.00012 * x * x;
}
/** Lo ancho del río (m). */
export const ANCHO_SENA = 70;

/** La Isla de la Cidad (con Notre-Dame), en el río al este. */
export const ISLA = { x: 760, rx: 90, rz: 22 } as const;

/** Dónde están los monumentos (marco de París). */
export const MONUMENTOS = {
  escuelaMilitar: { x: 0, z: -470 },
  invalidos: { x: 520, z: -300 },
  arco: { x: 160, z: 760 },
  sacreCoeur: { x: 470, z: 720 },
  montparnasse: { x: 400, z: -720 },
} as const;

/** ¿Hay algo de las vistas en (x, z)? (para no poner ahí bloques de la ciudad) */
export function ocupadoPorVistas(x: number, z: number): boolean {
  if (Math.abs(z - zSena(x)) < ANCHO_SENA / 2 + 30) return true; // el río y sus muelles
  if (Math.abs(x) < 170 && z > 110 && z < 430) return true; // el Trocadero
  for (const m of Object.values(MONUMENTOS)) if (Math.hypot(x - m.x, z - m.z) < 120) return true;
  return Math.hypot(x - MONUMENTOS.sacreCoeur.x, z - MONUMENTOS.sacreCoeur.z) < 180; // la colina de Montmartre
}

/** Una cinta a lo largo del río (de x0 a x1), a `desde`..`hasta` m del medio (negativo: la orilla sur), a la altura `y`. */
function cinta(x0: number, x1: number, desde: number, hasta: number, y: number): THREE.BufferGeometry {
  const pos: number[] = [];
  const pasos = 80;
  for (let i = 0; i < pasos; i++) {
    const xa = x0 + ((x1 - x0) * i) / pasos;
    const xb = x0 + ((x1 - x0) * (i + 1)) / pasos;
    const a0 = [xa, y, zSena(xa) + desde];
    const a1 = [xa, y, zSena(xa) + hasta];
    const b0 = [xb, y, zSena(xb) + desde];
    const b1 = [xb, y, zSena(xb) + hasta];
    pos.push(...a0, ...b1, ...b0, ...a0, ...a1, ...b1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

/** El Sena: el agua, los muelles, los árboles de las orillas, los puentes, las barcazas y la isla con Notre-Dame. */
function crearSena(): THREE.Group {
  const grupo = new THREE.Group();
  grupo.name = 'sena';
  const L = 1100;
  const medio = ANCHO_SENA / 2;
  const agua = new THREE.Mesh(cinta(-L, L, -medio, medio, -2.5), new THREE.MeshStandardMaterial({ color: 0x4a6f8c, roughness: 0.12, metalness: 0.35, emissive: 0x2a1a10, side: THREE.DoubleSide }));
  const piedra = new THREE.MeshStandardMaterial({ color: 0xe0d4ba, roughness: 0.85, side: THREE.DoubleSide });
  // Los muelles: el paseo de abajo junto al agua y el muro hasta la calle.
  const muelles: THREE.BufferGeometry[] = [];
  for (const s of [-1, 1]) {
    muelles.push(cinta(-L, L, s * medio, s * (medio + 8), -1.6));
    muelles.push(cinta(-L, L, s * (medio + 8), s * (medio + 8.2), -1.6));
    muelles.push(cinta(-L, L, s * (medio + 8.2), s * (medio + 30), 0.01));
  }
  // Los muros del muelle (de la cota del paseo a la de la calle): cintas verticales hechas de cajas finas cada 20 m.
  for (let x = -L; x < L; x += 20) {
    for (const s of [-1, 1]) {
      const z = zSena(x + 10) + s * (medio + 8.1);
      muelles.push(new THREE.BoxGeometry(20.5, 1.7, 0.4).translate(x + 10, -0.8, z));
    }
  }
  const mallaMuelles = new THREE.Mesh(juntar(muelles), piedra);
  mallaMuelles.receiveShadow = true;

  // Los puentes: un tablero con su pretil y unos arcos debajo (seis, uno en el eje de la torre: el de Jena).
  const puentes: THREE.BufferGeometry[] = [];
  for (const x of [-620, -330, 0, 300, 560, 760]) {
    const z = zSena(x);
    const largo = ANCHO_SENA + 18;
    puentes.push(caja(x - 15, x + 15, -0.4, 0.6, z - largo / 2, z + largo / 2));
    for (const lado of [-1, 1]) puentes.push(caja(x + lado * 15 - 0.5 * lado - 0.4, x + lado * 15 - 0.5 * lado + 0.4, 0.6, 1.6, z - largo / 2, z + largo / 2));
    for (const k of [-1, 0, 1]) {
      const arco = new THREE.TorusGeometry(10, 1.6, 6, 16, Math.PI).rotateY(Math.PI / 2).translate(x, -2.5, z + k * 22);
      puentes.push(arco);
    }
  }
  const mallaPuentes = new THREE.Mesh(juntar(puentes), piedra);

  // La Isla de la Cidad, en medio del río al este, con Notre-Dame (fachada de dos torres, la nave y la aguja).
  const isla = new THREE.CylinderGeometry(1, 1, 3, 24).scale(ISLA.rx, 1, ISLA.rz).translate(ISLA.x, -1, zSena(ISLA.x));
  const zN = zSena(ISLA.x);
  const notreDame = [
    caja(ISLA.x - 40, ISLA.x + 20, 0, 22, zN - 9, zN + 9),
    caja(ISLA.x + 20, ISLA.x + 34, 0, 42, zN - 10, zN - 2),
    caja(ISLA.x + 20, ISLA.x + 34, 0, 42, zN + 2, zN + 10),
    caja(ISLA.x + 20, ISLA.x + 34, 0, 30, zN - 10, zN + 10),
    new THREE.CylinderGeometry(4, 4, 8, 12, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).translate(ISLA.x - 40, 18, zN),
    new THREE.ConeGeometry(1.8, 26, 6).translate(ISLA.x - 12, 34, zN),
  ];
  const mallaIsla = new THREE.Mesh(juntar([isla, ...notreDame]), new THREE.MeshStandardMaterial({ color: 0xd6cbb2, roughness: 0.85 }));

  // Las barcazas (péniches): casco oscuro y la cabina clara.
  const barcas: THREE.BufferGeometry[] = [];
  for (const x of [-480, -150, 180, 420, 650]) {
    const z = zSena(x) + (x % 2 ? 12 : -12);
    barcas.push(caja(x - 18, x + 18, -2.4, -1.2, z - 3, z + 3));
    barcas.push(caja(x - 6, x + 8, -1.2, 0.6, z - 2, z + 2));
  }
  const mallaBarcas = new THREE.Mesh(juntar(barcas), new THREE.MeshStandardMaterial({ color: 0x3a3430, roughness: 0.7 }));

  // Los árboles de los muelles (dos filas, por arriba).
  const sitios: [number, number][] = [];
  for (let x = -L; x < L; x += 18) for (const s of [-1, 1]) sitios.push([x, zSena(x) + s * (medio + 14)]);
  const libres = sitios.filter(([x, z]) => Math.hypot(x - ISLA.x, z - zSena(ISLA.x)) > ISLA.rx + 10);
  const copas = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(4, 0).scale(1, 0.9, 1).translate(0, 7, 0), new THREE.MeshStandardMaterial({ color: 0x55803a, roughness: 0.9, flatShading: true }), libres.length);
  const troncos = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.4, 0.5, 4, 5).translate(0, 2, 0), new THREE.MeshStandardMaterial({ color: 0x5a3f2a }), libres.length);
  const m = new THREE.Matrix4();
  libres.forEach(([x, z], i) => {
    m.makeTranslation(x, 0, z);
    copas.setMatrixAt(i, m);
    troncos.setMatrixAt(i, m);
  });
  // El suelo de la ciudad hasta el horizonte, a los dos lados del río (sin taparlo).
  const suelo = new THREE.Mesh(
    juntar([cinta(-L, L, -(medio + 30), -1300, -0.06), cinta(-L, L, medio + 30, 1300, -0.06)]),
    new THREE.MeshStandardMaterial({ color: 0xbcae96, roughness: 0.95, side: THREE.DoubleSide }),
  );
  suelo.receiveShadow = true;
  grupo.add(suelo, agua, mallaMuelles, mallaPuentes, mallaIsla, mallaBarcas, copas, troncos);
  return grupo;
}

/** Los jardines del Trocadero: el césped en terrazas, el estanque largo con los chorros y el palacio de dos alas. */
function crearTrocadero(): THREE.Group {
  const grupo = new THREE.Group();
  grupo.name = 'trocadero';
  const desde = zSena(0) + ANCHO_SENA / 2 + 30;
  // El césped, a los dos lados del estanque, subiendo en terrazas hacia el palacio.
  const cesped: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 4; i++) {
    const z0 = desde + i * 30;
    for (const lado of [-1, 1]) cesped.push(caja(lado < 0 ? -110 : 26, lado < 0 ? -26 : 110, 0, 0.4 + i * 1.6, z0, z0 + 30));
  }
  const verde = new THREE.Mesh(juntar(cesped), new THREE.MeshStandardMaterial({ color: 0x5f8f3e, roughness: 0.95 }));
  // El estanque largo y los chorros de las fuentes (columnas de agua blanca).
  const agua = new THREE.Mesh(caja(-22, 22, -0.2, 0.3, desde + 5, desde + 105), new THREE.MeshStandardMaterial({ color: 0x6f9ec0, roughness: 0.1, metalness: 0.3, emissive: 0x1a2430 }));
  const chorros: THREE.BufferGeometry[] = [];
  for (let k = 0; k < 10; k++) for (const x of [-12, 12]) chorros.push(new THREE.CylinderGeometry(0.4, 0.9, 7 + (k % 3) * 2, 6).translate(x, 3.5, desde + 12 + k * 9));
  for (let k = 0; k < 3; k++) chorros.push(new THREE.CylinderGeometry(0.8, 1.6, 16 - k * 3, 8).translate(0, 8, desde + 30 + k * 25));
  const mallaChorros = new THREE.Mesh(juntar(chorros), new THREE.MeshStandardMaterial({ color: 0xf2f8ff, roughness: 0.3, transparent: true, opacity: 0.75, emissive: 0x404850 }));
  // El palacio: dos alas curvas y la explanada entre ellas.
  const piedras: THREE.BufferGeometry[] = [];
  for (const lado of [-1, 1]) {
    for (let i = 0; i < 8; i++) {
      const a = (lado * (Math.PI / 2) * (i + 1)) / 9;
      piedras.push(new THREE.BoxGeometry(20, 20, 16).rotateY(-a).translate(Math.sin(a) * 130, 10 + 6.4, desde + 190 - Math.cos(a) * 70));
    }
  }
  piedras.push(caja(-40, 40, 0, 6.4 + 1, desde + 120, desde + 160));
  const palacio = new THREE.Mesh(juntar(piedras), new THREE.MeshStandardMaterial({ color: 0xe6dcc6, roughness: 0.85 }));
  grupo.add(verde, agua, mallaChorros, palacio);
  return grupo;
}

/** Los monumentos de lejos: la Escuela Militar, los Inválidos, el Arco del Triunfo, el Sacré-Cœur y Montparnasse. */
function crearMonumentos(): THREE.Group {
  const grupo = new THREE.Group();
  grupo.name = 'monumentos';
  const piedra: THREE.BufferGeometry[] = [];
  const dorado: THREE.BufferGeometry[] = [];
  const blanco: THREE.BufferGeometry[] = [];

  // La Escuela Militar: un edificio largo y bajo con el cuerpo central y su cúpula.
  const em = MONUMENTOS.escuelaMilitar;
  piedra.push(caja(em.x - 130, em.x + 130, 0, 18, em.z - 18, em.z + 18));
  piedra.push(caja(em.x - 25, em.x + 25, 0, 28, em.z - 22, em.z + 22));
  piedra.push(new THREE.SphereGeometry(10, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2).translate(em.x, 28, em.z));

  // Los Inválidos: el edificio y la gran cúpula dorada sobre su tambor, con la linterna y la aguja.
  const inv = MONUMENTOS.invalidos;
  piedra.push(caja(inv.x - 70, inv.x + 70, 0, 20, inv.z - 50, inv.z + 50));
  piedra.push(new THREE.CylinderGeometry(20, 22, 26, 20).translate(inv.x, 33, inv.z));
  dorado.push(new THREE.SphereGeometry(20, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 1.25, 1).translate(inv.x, 46, inv.z));
  dorado.push(new THREE.CylinderGeometry(3, 4, 10, 8).translate(inv.x, 75, inv.z));
  dorado.push(new THREE.ConeGeometry(1.5, 14, 6).translate(inv.x, 87, inv.z));

  // El Arco del Triunfo: un bloque con el gran arco que lo atraviesa (dos pilares y el ático encima).
  const ar = MONUMENTOS.arco;
  for (const lado of [-1, 1]) piedra.push(caja(ar.x + lado * 14 - 10, ar.x + lado * 14 + 10, 0, 42, ar.z - 16, ar.z + 16));
  piedra.push(caja(ar.x - 24, ar.x + 24, 42, 62, ar.z - 16, ar.z + 16));
  piedra.push(new THREE.CylinderGeometry(10, 10, 32, 16, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI / 2).rotateY(Math.PI / 2).translate(ar.x, 42, ar.z));

  // El Sacré-Cœur, blanco, en lo alto de la colina de Montmartre: la nave, la gran cúpula y las pequeñas.
  const sc = MONUMENTOS.sacreCoeur;
  const alto = 70;
  const colina = new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2).scale(170, alto, 170).translate(sc.x, 0, sc.z);
  blanco.push(caja(sc.x - 22, sc.x + 22, alto - 4, alto + 18, sc.z - 30, sc.z + 30));
  blanco.push(new THREE.CylinderGeometry(9, 9, 14, 16).translate(sc.x, alto + 25, sc.z));
  blanco.push(new THREE.SphereGeometry(10, 16, 10).scale(1, 1.4, 1).translate(sc.x, alto + 36, sc.z));
  blanco.push(new THREE.ConeGeometry(2, 10, 8).translate(sc.x, alto + 54, sc.z));
  for (const [dx, dz] of [[-16, -22], [16, -22], [-16, 22], [16, 22]] as const) blanco.push(new THREE.SphereGeometry(5, 10, 8).scale(1, 1.3, 1).translate(sc.x + dx, alto + 20, sc.z + dz));
  // Montmartre: la colina con sus casas (verde y gris) bajo la basílica.
  const verdeColina = new THREE.Mesh(colina, new THREE.MeshStandardMaterial({ color: 0x5f8a3e, roughness: 0.95, flatShading: true }));

  // La Torre Montparnasse: un rascacielos oscuro de cristal.
  const mp = MONUMENTOS.montparnasse;
  const cristal = new THREE.Mesh(
    caja(mp.x - 25, mp.x + 25, 0, 200, mp.z - 18, mp.z + 18),
    new THREE.MeshStandardMaterial({ color: 0x2a2f36, roughness: 0.25, metalness: 0.6 }),
  );

  grupo.add(
    new THREE.Mesh(juntar(piedra), new THREE.MeshStandardMaterial({ color: 0xe7ddc6, roughness: 0.85 })),
    new THREE.Mesh(juntar(dorado), new THREE.MeshStandardMaterial({ color: 0xe8b84a, roughness: 0.3, metalness: 0.8, emissive: 0x3a2808 })),
    new THREE.Mesh(juntar(blanco), new THREE.MeshStandardMaterial({ color: 0xf8f6f0, roughness: 0.7, emissive: 0x1a1816 })),
    verdeColina,
    cristal,
  );
  return grupo;
}

/** Todo lo que se ve de París alrededor del Campo de Marte (lejos de lo que se juega). */
export function crearVistasParis(): THREE.Group {
  const grupo = new THREE.Group();
  grupo.name = 'vistas-paris';
  grupo.add(crearSena(), crearTrocadero(), crearMonumentos());
  return grupo;
}
