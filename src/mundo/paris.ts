/*
 * PARÍS que se ve (decisión 055; en el 2D, «La Torre Eiffel al atardecer»):
 * el cielo del atardecer con el sol bajo, el CAMPO DE MARTE (el césped, los
 * paseos de arena y las filas de árboles), la TORRE EIFFEL de hierro calado
 * (sus cuatro patas con los arcos, las tres plataformas y la aguja), el
 * Sena detrás, los edificios de piedra crema con sus tejados de pizarra y el
 * PORTAL DE LLEGADA (el de Madrid, girado de cara a la torre).
 *
 * Todo por código y de diseño propio, inspirado en el sitio de verdad. La
 * torre: superficies con una textura de celosía (las barras en cruz) que
 * deja ver a través (alphaTest), en pocas mallas. Lo que se pisa y lo que
 * choca sale de reglas/paris.ts y reglas/portalParis.ts; esto solo dibuja.
 * Marco de París: y = 0 el suelo (1100 m).
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { crearAzar, entre } from '../reglas/azar.ts';
import { BORDES_PARIS, CENTRO_PARIS, EIFFEL, PORTAL_PARIS, SUELO_PARIS, medioAnchoEiffel } from '../reglas/paris.ts';
import { LINTERNA, PLATAFORMAS, PORTAL_LONDRES, TERRAZA, ladoPata, zCaraSaliente, type Eiffel } from '../reglas/eiffel.ts';
import type { Rectangulo } from '../reglas/valencia.ts';
import { PORTAL, type FaseApertura } from '../reglas/puerta.ts';
import { TORRES } from '../reglas/madrid.ts';
import { crearPortal } from './puerta.ts';
import { crearCielo, crearCiudad } from './valencia.ts';

const HIERRO = 0x7a4f33;

function juntar(piezas: THREE.BufferGeometry[]): THREE.BufferGeometry {
  return mergeGeometries(piezas.map((g) => (g.index ? g.toNonIndexed() : g)));
}

/** La celosía de la torre: un marco y barras en cruz, con el resto transparente (para alphaTest). */
function texturaCelosia(): THREE.CanvasTexture {
  const t = 128;
  const c = document.createElement('canvas');
  c.width = c.height = t;
  const ctx = c.getContext('2d')!;
  ctx.strokeStyle = '#ffffff';
  ctx.lineCap = 'square';
  ctx.lineWidth = 12;
  ctx.strokeRect(0, 0, t, t);
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(t, t);
  ctx.moveTo(t, 0);
  ctx.lineTo(0, t);
  ctx.stroke();
  // Barras más finas en medio (la celosía pequeña).
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(t / 2, 0);
  ctx.lineTo(t / 2, t);
  ctx.moveTo(0, t / 2);
  ctx.lineTo(t, t / 2);
  ctx.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Un tubo de cuatro caras que se va estrechando (una pata o la columna de
 * arriba): en cada altura, el cuadrado (x0..x1, z0..z1) que dé `seccion(h)`.
 * Coordenadas de textura en metros (una celda de celosía cada `celda` m).
 */
function tuboCalado(h0: number, h1: number, seccion: (h: number) => { x0: number; x1: number; z0: number; z1: number }, celda: number): THREE.BufferGeometry {
  const pasos = Math.max(Math.ceil((h1 - h0) / 4), 1);
  const pos: number[] = [];
  const uv: number[] = [];
  for (let k = 0; k < pasos; k++) {
    const ya = h0 + ((h1 - h0) * k) / pasos;
    const yb = h0 + ((h1 - h0) * (k + 1)) / pasos;
    const a = seccion(ya);
    const b = seccion(yb);
    // Las 4 esquinas, en orden, de abajo (a) y de arriba (b).
    const esquinas = (s: typeof a) => [
      [s.x0, s.z0],
      [s.x1, s.z0],
      [s.x1, s.z1],
      [s.x0, s.z1],
    ];
    const ea = esquinas(a);
    const eb = esquinas(b);
    let recorrido = 0;
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      const largo = Math.hypot(ea[j]![0]! - ea[i]![0]!, ea[j]![1]! - ea[i]![1]!);
      const largoB = Math.hypot(eb[j]![0]! - eb[i]![0]!, eb[j]![1]! - eb[i]![1]!);
      const p1 = [ea[i]![0]!, ya, ea[i]![1]!];
      const p2 = [ea[j]![0]!, ya, ea[j]![1]!];
      const p3 = [eb[j]![0]!, yb, eb[j]![1]!];
      const p4 = [eb[i]![0]!, yb, eb[i]![1]!];
      pos.push(...p1, ...p2, ...p3, ...p1, ...p3, ...p4);
      const u0 = recorrido / celda;
      const u1 = (recorrido + largo) / celda;
      const uB1 = (recorrido + largoB) / celda;
      uv.push(u0, ya / celda, u1, ya / celda, uB1, yb / celda, u0, ya / celda, uB1, yb / celda, u0, yb / celda);
      recorrido += largo;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

/** Una caja por sus esquinas (x0..x1, y0..y1, z0..z1). */
function caja(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): THREE.BufferGeometry {
  return new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
}

/**
 * Las vigas que se pisan (decisión 059): hierro como la torre, la chapa de
 * arriba algo más clara y el canto dorado (se ve de un vistazo dónde se pisa).
 * Salen de la cara hacia −z y se meten un poco en ella.
 */
function crearVigas(e: Eiffel): THREE.Group {
  const grupo = new THREE.Group();
  grupo.name = 'vigas-eiffel';
  const cuerpos: THREE.BufferGeometry[] = [];
  const chapas: THREE.BufferGeometry[] = [];
  const cantos: THREE.BufferGeometry[] = [];
  for (const v of e.salientes) {
    const h = v.y - SUELO_PARIS;
    const zc = zCaraSaliente(v);
    const x0 = v.u - v.ancho / 2;
    const x1 = v.u + v.ancho / 2;
    const z0 = zc - v.fondo;
    cuerpos.push(caja(x0, x1, h - v.grosor, h - 0.05, z0, zc + 0.6));
    chapas.push(caja(x0, x1, h - 0.05, h, z0 + 0.12, zc + 0.6));
    cantos.push(caja(x0, x1, h - 0.16, h, z0, z0 + 0.12));
  }
  const pintar = (piezas: THREE.BufferGeometry[], m: THREE.Material) => {
    const malla = new THREE.Mesh(juntar(piezas), m);
    malla.castShadow = malla.receiveShadow = true;
    grupo.add(malla);
  };
  pintar(cuerpos, new THREE.MeshStandardMaterial({ color: 0x6a432b, roughness: 0.5, metalness: 0.55, emissive: 0x1d0e04 }));
  pintar(chapas, new THREE.MeshStandardMaterial({ color: 0x9c7a5c, roughness: 0.6, metalness: 0.35 }));
  pintar(cantos, new THREE.MeshStandardMaterial({ color: 0xe2b04a, roughness: 0.4, metalness: 0.6, emissive: 0x3a2a08 }));
  return grupo;
}

/** El pretil de un rectángulo por sus lados norte, este y oeste (el sur, el de la subida, abierto): postes y pasamanos. */
function pretil(r: Rectangulo, y: number): THREE.BufferGeometry[] {
  const piezas: THREE.BufferGeometry[] = [];
  const alto = 1.1;
  const g = 0.06;
  piezas.push(caja(r.x0, r.x1, y + alto - g, y + alto + g, r.z1 - g, r.z1 + g));
  piezas.push(caja(r.x0 - g, r.x0 + g, y + alto - g, y + alto + g, r.z0, r.z1));
  piezas.push(caja(r.x1 - g, r.x1 + g, y + alto - g, y + alto + g, r.z0, r.z1));
  for (let x = r.x0; x <= r.x1 + 1e-6; x += 2) piezas.push(caja(x - g, x + g, y, y + alto, r.z1 - g, r.z1 + g));
  for (let z = r.z0; z <= r.z1 + 1e-6; z += 2) for (const x of [r.x0, r.x1]) piezas.push(caja(x - g, x + g, y, y + alto, z - g, z + g));
  return piezas;
}

/** La Torre Eiffel: las patas, los arcos, la columna, las plataformas, la terraza, la linterna, la aguja y las vigas de la subida. */
function crearEiffel(e: Eiffel): THREE.Group {
  const grupo = new THREE.Group();
  grupo.name = 'torre-eiffel';
  const celosia = new THREE.MeshStandardMaterial({
    color: HIERRO,
    map: texturaCelosia(),
    alphaTest: 0.5,
    side: THREE.DoubleSide,
    roughness: 0.6,
    metalness: 0.45,
    emissive: 0x2a1406, // al atardecer, un poco de luz cálida propia (las luces doradas de la torre)
  });
  const macizo = new THREE.MeshStandardMaterial({ color: HIERRO, roughness: 0.55, metalness: 0.5, emissive: 0x1d0e04 });

  // Las cuatro patas, de la base a la segunda plataforma (allí se juntan en el medio).
  const calado: THREE.BufferGeometry[] = [];
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      calado.push(
        tuboCalado(
          0,
          EIFFEL.segunda,
          (h) => {
            const w = medioAnchoEiffel(h);
            const s = ladoPata(h);
            const [x0, x1] = sx < 0 ? [-w, -w + s] : [w - s, w];
            const [z0, z1] = sz < 0 ? [-w, -w + s] : [w - s, w];
            return { x0, x1, z0, z1 };
          },
          4,
        ),
      );
    }
  }
  // La columna de arriba, de la segunda plataforma a la terraza.
  calado.push(
    tuboCalado(
      EIFFEL.segunda,
      EIFFEL.tercera,
      (h) => {
        const w = medioAnchoEiffel(h);
        return { x0: -w, x1: w, z0: -w, z1: w };
      },
      3,
    ),
  );
  const mallaCalada = new THREE.Mesh(juntar(calado), celosia);
  mallaCalada.castShadow = true;

  // Los arcos entre las patas, por debajo de la primera plataforma (una banda curva en cada cara).
  const piezas: THREE.BufferGeometry[] = [];
  const dentro = medioAnchoEiffel(0) - EIFFEL.pata; // el lado de dentro de las patas, en el suelo
  for (let lado = 0; lado < 4; lado++) {
    const arco = new THREE.TorusGeometry(dentro, 1.1, 6, 32, Math.PI).scale(1, 1.05, 1).translate(0, 0, -(medioAnchoEiffel(24) - 2));
    arco.rotateY((lado * Math.PI) / 2);
    piezas.push(arco);
  }
  // Las plataformas (como en las reglas: 2,5 m por delante de la cara de la subida) y, debajo,
  // por dentro de la torre, su friso más grueso. La terraza de arriba, con unas ménsulas debajo.
  const losas: { r: Rectangulo; y: number }[] = [...PLATAFORMAS.map((p) => ({ r: p.rect, y: p.y - SUELO_PARIS })), { r: TERRAZA, y: EIFFEL.tercera }];
  for (const { r, y } of losas) {
    piezas.push(caja(r.x0, r.x1, y - 0.6, y, r.z0, r.z1));
    const w = medioAnchoEiffel(y);
    piezas.push(caja(-w, w, y - 3.5, y - 0.6, -w, w));
  }
  const wT = medioAnchoEiffel(EIFFEL.tercera);
  for (const x of [TERRAZA.x0 + 1, 0, TERRAZA.x1 - 1]) {
    const largo = TERRAZA.z1 - wT;
    piezas.push(new THREE.BoxGeometry(0.5, 0.5, Math.hypot(largo, 10)).rotateX(Math.atan2(10, largo)).translate(x, EIFFEL.tercera - 5.6, (wT + TERRAZA.z1) / 2));
  }
  // La linterna y la aguja, en el medio de la terraza.
  piezas.push(new THREE.CylinderGeometry(2.6, LINTERNA.radio, 10, 8).translate(LINTERNA.x, EIFFEL.tercera + 5, LINTERNA.z));
  piezas.push(new THREE.CylinderGeometry(1.6, 2.4, 6, 8).translate(LINTERNA.x, EIFFEL.tercera + 13, LINTERNA.z));
  piezas.push(new THREE.CylinderGeometry(0.3, 1.2, EIFFEL.aguja - EIFFEL.tercera - 16, 6).translate(LINTERNA.x, (EIFFEL.aguja + EIFFEL.tercera + 16) / 2, LINTERNA.z));
  const mallaMaciza = new THREE.Mesh(juntar(piezas), macizo);
  mallaMaciza.castShadow = mallaMaciza.receiveShadow = true;

  // Los pretiles de las plataformas y de la terraza.
  const metal = losas.flatMap(({ r, y }) => pretil(r, y));
  const mallaPretiles = new THREE.Mesh(juntar(metal), new THREE.MeshStandardMaterial({ color: 0x4a3324, roughness: 0.5, metalness: 0.6 }));

  // Una luz cálida en lo alto (la del faro de la torre): solo un punto que brilla.
  const faro = new THREE.Mesh(new THREE.SphereGeometry(1.4, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffe2a0 }));
  faro.position.set(LINTERNA.x, EIFFEL.tercera + 17, LINTERNA.z);

  grupo.add(mallaCalada, mallaMaciza, mallaPretiles, faro, crearVigas(e));
  return grupo;
}

/** El Campo de Marte: el césped en medio, los paseos de arena a los lados y la explanada alrededor de la torre. */
function crearCampoDeMarte(): THREE.Group {
  const grupo = new THREE.Group();
  grupo.name = 'campo-de-marte';
  const b = BORDES_PARIS;
  const arena = new THREE.Mesh(
    new THREE.PlaneGeometry(b.x1 - b.x0 + 400, b.z1 - b.z0 + 400).rotateX(-Math.PI / 2).translate((b.x0 + b.x1) / 2, -0.02, (b.z0 + b.z1) / 2),
    new THREE.MeshStandardMaterial({ color: 0xc9b48e, roughness: 0.95 }),
  );
  arena.receiveShadow = true;
  // El césped en franjas (con los caminos que lo cruzan), del sur hasta cerca de la torre.
  const cesped: THREE.BufferGeometry[] = [];
  for (const [z0, z1] of [
    [-410, -330],
    [-320, -230],
    [-220, -150],
    [-140, -70],
  ] as const) {
    for (const [x0, x1] of [
      [-48, -6],
      [6, 48],
    ] as const) {
      cesped.push(new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, 0.01, (z0 + z1) / 2));
    }
  }
  const verde = new THREE.Mesh(juntar(cesped), new THREE.MeshStandardMaterial({ color: 0x5f8f3e, roughness: 0.95 }));
  verde.receiveShadow = true;
  grupo.add(arena, verde);
  return grupo;
}

/** Filas de árboles a los lados del Campo de Marte (copas redondeadas, como los castaños). */
function crearArbolesParis(): THREE.Group {
  const grupo = new THREE.Group();
  grupo.name = 'arboles-paris';
  const sitios: [number, number][] = [];
  for (const x of [-62, -74, 62, 74]) for (let z = -400; z <= -80; z += 12) sitios.push([x, z]);
  const tronco = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.35, 0.5, 4, 6).translate(0, 2, 0), new THREE.MeshStandardMaterial({ color: 0x5a3f2a }), sitios.length);
  const copa = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(3.6, 1).scale(1, 0.85, 1).translate(0, 6.5, 0), new THREE.MeshStandardMaterial({ color: 0x4e7a36, roughness: 0.9, flatShading: true }), sitios.length);
  const m = new THREE.Matrix4();
  sitios.forEach(([x, z], i) => {
    m.makeTranslation(x, 0, z);
    tronco.setMatrixAt(i, m);
    copa.setMatrixAt(i, m);
  });
  copa.castShadow = true;
  grupo.add(tronco, copa);
  return grupo;
}

/** El Sena detrás de la torre, con el puente y, al otro lado, la explanada del Trocadero. */
function crearSena(): THREE.Group {
  const grupo = new THREE.Group();
  grupo.name = 'sena';
  const agua = new THREE.Mesh(
    new THREE.PlaneGeometry(3000, 70).rotateX(-Math.PI / 2).translate(0, -1.5, 150),
    new THREE.MeshStandardMaterial({ color: 0x3b5f7a, roughness: 0.15, metalness: 0.3, emissive: 0x2a1a10 }),
  );
  const piedra = new THREE.MeshStandardMaterial({ color: 0xd9cdb3, roughness: 0.85 });
  const puente = new THREE.Mesh(
    juntar([
      new THREE.BoxGeometry(36, 1.5, 74).translate(0, 0, 150),
      ...[-15, -5, 5, 15].map((x) => new THREE.BoxGeometry(1.2, 1, 74).translate(x, 1.2, 150)),
    ]),
    piedra,
  );
  // El Trocadero: dos alas curvas al otro lado del río.
  const alas: THREE.BufferGeometry[] = [];
  for (const lado of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const a = (lado * (Math.PI / 2) * (i + 1)) / 7;
      alas.push(new THREE.BoxGeometry(22, 18, 14).rotateY(-a).translate(Math.sin(a) * 120, 9, 320 - Math.cos(a) * 60));
    }
  }
  alas.push(new THREE.BoxGeometry(60, 6, 40).translate(0, 3, 300));
  const trocadero = new THREE.Mesh(juntar(alas), piedra);
  grupo.add(agua, puente, trocadero);
  return grupo;
}

/** El sol bajo del atardecer, al oeste: un disco que brilla sobre el horizonte. */
function crearSolPoniente(): THREE.Mesh {
  const sol = new THREE.Mesh(new THREE.CircleGeometry(38, 32), new THREE.MeshBasicMaterial({ color: 0xffc070, fog: false }));
  sol.position.set(-700, 60, -180);
  sol.lookAt(0, 60, -180);
  sol.name = 'sol-poniente';
  return sol;
}

/** ¿Se puede poner un edificio con el centro en (x, z)? Fuera del Campo de Marte, de la torre y del río. */
function libreParaEdificios(x: number, z: number): boolean {
  if (x > -170 && x < 170 && z > -460 && z < 110) return false;
  if (z > 110 && z < 200) return false; // el Sena
  if (Math.abs(x) < 160 && z > 200 && z < 420) return false; // el Trocadero
  return true;
}

/**
 * Las fachadas de piedra crema que dan al Campo de Marte: dos filas largas
 * de casas de 6-7 plantas, cada una con su tejado de pizarra gris azulado
 * (abuhardillado: un tronco de pirámide encima).
 */
function crearFachadas(): THREE.Group {
  const grupo = new THREE.Group();
  grupo.name = 'fachadas';
  const azar = crearAzar(5602);
  const muros: THREE.BufferGeometry[] = [];
  const tejados: THREE.BufferGeometry[] = [];
  for (const lado of [-1, 1]) {
    for (let z = -440; z < 60; z += 26) {
      const h = Math.round(entre(azar, 20, 24));
      muros.push(new THREE.BoxGeometry(18, h, 24).translate(lado * 182, h / 2, z + 12));
      tejados.push(new THREE.CylinderGeometry(0.62, 1, 1, 4, 1).rotateY(Math.PI / 4).scale(18 * 0.72, 5, 24 * 0.72).translate(lado * 182, h + 2.5, z + 12));
    }
  }
  const piedra = new THREE.Mesh(juntar(muros), new THREE.MeshStandardMaterial({ color: 0xf4ecdc, roughness: 0.85 }));
  piedra.receiveShadow = true;
  const pizarra = new THREE.Mesh(juntar(tejados), new THREE.MeshStandardMaterial({ color: 0x6c7a88, roughness: 0.6, metalness: 0.2 }));
  grupo.add(piedra, pizarra);
  return grupo;
}

export interface EscenarioParis {
  grupo: THREE.Group;
  /** `portal`: el de llegada; `londres`: el de la terraza, hacia Londres. */
  actualizar(camara: THREE.Vector3, t: number, portal: FaseApertura, londres: FaseApertura): void;
}

export function crearParis(e: Eiffel): EscenarioParis {
  const grupo = new THREE.Group();
  grupo.name = 'paris';
  // En su sitio del mundo: lejos de todo y con el suelo a 1100 m.
  grupo.position.set(CENTRO_PARIS.x, SUELO_PARIS, CENTRO_PARIS.z);
  // El atardecer: arriba azul oscuro y, en el horizonte, naranja.
  const cielo = crearCielo(0x34447e, 0xff9a5c);
  const ciudad = crearCiudad({
    semilla: 5601,
    cuantos: 260,
    // La piedra clara de París (crema casi blanca) y sus tejados de pizarra.
    colores: [0xf4ecdc, 0xf7f1e4, 0xefe4cf, 0xf2e9d8, 0xeadfc8],
    plantas: [5, 8],
    libre: libreParaEdificios,
    tejado: 'abuhardillado',
  });
  // El Portal de llegada: el de Madrid (marco de Madrid, con la azotea a TORRES.alto), girado media
  // vuelta y bajado al suelo, con su anillo en PORTAL_PARIS. Las marcas: València, Madrid y París, encendidas.
  const portal = crearPortal(3);
  const giro = new THREE.Group();
  giro.position.set(PORTAL_PARIS.x, 0, PORTAL_PARIS.z);
  giro.rotation.y = Math.PI;
  portal.grupo.position.set(-PORTAL.x, -TORRES.alto, -PORTAL.z);
  giro.add(portal.grupo);
  // El Portal hacia Londres, en la terraza de la torre: el mismo, sin girar; su azotea de Madrid (220 m) queda
  // justo a la altura de la terraza (220 m sobre el suelo de París). Marcas: València, Madrid y París, encendidas.
  const londres = crearPortal(3);
  londres.grupo.position.set(PORTAL_LONDRES.x - PORTAL.x, EIFFEL.tercera - TORRES.alto, PORTAL_LONDRES.z - PORTAL.z);
  grupo.add(cielo, crearSolPoniente(), crearCampoDeMarte(), crearArbolesParis(), crearEiffel(e), crearSena(), ciudad, crearFachadas(), giro, londres.grupo);
  return {
    grupo,
    actualizar(camara, t, fase, faseLondres) {
      if (!grupo.visible) return;
      cielo.position.set(camara.x - grupo.position.x, camara.y - grupo.position.y, camara.z - grupo.position.z);
      portal.animar(t, fase);
      londres.animar(t, faseLondres);
    },
  };
}
