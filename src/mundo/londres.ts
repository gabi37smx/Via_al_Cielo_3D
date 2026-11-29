/*
 * LONDRES que se ve (decisión 065): un día gris de llovizna, la PLAZA de
 * delante de la torre (losas mojadas, cabinas rojas, un autobús de dos pisos,
 * un taxi negro y farolas), THE SHARD (la pirámide de cristal con sus aristas
 * oscuras y la punta en astillas), los salientes de acero con el canto rojo
 * por los que se sube, los dos balcones y el MIRADOR de 220 m, el PORTAL DE
 * LLEGADA (el de Madrid, girado de cara a la torre) y el PORTAL HACIA NUEVA
 * YORK en el mirador, el TÁMESIS detrás y la ciudad de ladrillo y piedra.
 *
 * Todo por código y de diseño propio, inspirado en el sitio de verdad. Lo
 * que se pisa y lo que choca sale de reglas/londres.ts; esto solo dibuja.
 * Marco de Londres: y = 0 el suelo (1320 m), +z al norte (el río).
 */
import * as THREE from 'three';
import { BALCONES, BORDES_LONDRES, CENTRO_LONDRES, MIRADOR, PORTAL_LLEGADA_LONDRES, PORTAL_NUEVA_YORK, SHARD, SUELO_LONDRES, medioAnchoShard, zCaraSalienteShard, type Shard } from '../reglas/londres.ts';
import type { Rectangulo } from '../reglas/valencia.ts';
import { PORTAL, type FaseApertura } from '../reglas/puerta.ts';
import { TORRES } from '../reglas/madrid.ts';
import { crearPortal } from './puerta.ts';
import { crearCielo, crearCiudad } from './valencia.ts';
import { barra, caja, cupula, juntar, mate, plano } from './formas.ts';
import { RIO_LONDRES, crearVistasLondres, ocupadoPorVistasLondres } from './londresLejos.ts';

/** La plaza de delante de la torre (losas) y el río (de z0 a z1). */
const PLAZA: Rectangulo = { x0: -160, x1: 160, z0: -280, z1: 110 };
export const TAMESIS = RIO_LONDRES;
const HORIZONTE = 1300;

/** El cristal de la torre: paneles con la carpintería fina y una banda cada planta, con reflejos del cielo gris. */
function texturaCristal(): THREE.CanvasTexture {
  const t = 256;
  const c = document.createElement('canvas');
  c.width = c.height = t;
  const ctx = c.getContext('2d')!;
  const fondo = ctx.createLinearGradient(0, 0, t, t);
  fondo.addColorStop(0, '#c9d6e0');
  fondo.addColorStop(0.5, '#8fa6b8');
  fondo.addColorStop(1, '#b4c4d2');
  ctx.fillStyle = fondo;
  ctx.fillRect(0, 0, t, t);
  // Reflejos: unas manchas claras en algunos paneles.
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = `rgba(235,242,248,${0.15 + (i % 3) * 0.08})`;
    ctx.fillRect((i * 97) % t, (i * 61) % t, 64, 64);
  }
  // La carpintería: 4 × 4 paneles por casilla, la banda de cada planta más gruesa.
  ctx.strokeStyle = '#4c5a66';
  for (let k = 0; k <= 4; k++) {
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo((k * t) / 4, 0);
    ctx.lineTo((k * t) / 4, t);
    ctx.stroke();
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(0, (k * t) / 4);
    ctx.lineTo(t, (k * t) / 4);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * La pirámide de cristal de h0 a h1 (las 4 caras, cada una un trapecio), con
 * las coordenadas de textura en metros (una casilla cada 6 m de ancho y 14,4
 * de alto: 4 paneles de 1,5 m y 4 plantas de 3,6 m).
 */
function piramide(h0: number, h1: number): THREE.BufferGeometry {
  const pos: number[] = [];
  const uv: number[] = [];
  const a = medioAnchoShard(h0);
  const b = medioAnchoShard(h1);
  const U = 6;
  const V = 14.4;
  // Las esquinas (x, z) de abajo y de arriba, en orden.
  const esquinas = (w: number) => [
    [-w, -w],
    [w, -w],
    [w, w],
    [-w, w],
  ];
  const ea = esquinas(a);
  const eb = esquinas(b);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    const p1 = [ea[i]![0]!, h0, ea[i]![1]!];
    const p2 = [ea[j]![0]!, h0, ea[j]![1]!];
    const p3 = [eb[j]![0]!, h1, eb[j]![1]!];
    const p4 = [eb[i]![0]!, h1, eb[i]![1]!];
    pos.push(...p1, ...p3, ...p2, ...p1, ...p4, ...p3);
    // u a lo largo de la cara (centrada), v la altura.
    uv.push(-a / U, h0 / V, b / U, h1 / V, a / U, h0 / V, -a / U, h0 / V, -b / U, h1 / V, b / U, h1 / V);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

/** La torre: el cristal, las aristas, la punta en astillas, los salientes, los balcones y el mirador. */
function crearShard(t: Shard): THREE.Group {
  const grupo = new THREE.Group();
  grupo.name = 'the-shard';
  const S = SHARD;
  const cuerpo = 268;
  const cristal = new THREE.Mesh(piramide(0, cuerpo), new THREE.MeshStandardMaterial({ map: texturaCristal(), roughness: 0.18, metalness: 0.45, emissive: 0x101820 }));
  cristal.castShadow = cristal.receiveShadow = true;

  // Las aristas oscuras (las juntas entre las «astillas» de cristal), de abajo a la punta.
  const acero: THREE.BufferGeometry[] = [];
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) {
    const a = medioAnchoShard(0);
    const b = medioAnchoShard(cuerpo);
    acero.push(barra([sx * a, 0, sz * a], [sx * b, cuerpo, sz * b], 0.7));
  }
  // La punta: ocho astillas de cristal que suben más o menos y se abren un poco (como el remate de verdad).
  const puntas: THREE.BufferGeometry[] = [];
  const w = medioAnchoShard(cuerpo);
  for (let k = 0; k < 8; k++) {
    const lado = k % 4;
    const mitad = k < 4 ? -0.5 : 0.5;
    const alto = S.punta + 4 - ((k * 7) % 5) * 4 - cuerpo;
    const astilla = new THREE.BufferGeometry();
    // Un triángulo fino: la base en la cara, arriba inclinado hacia fuera.
    // prettier-ignore
    astilla.setAttribute('position', new THREE.Float32BufferAttribute([
      mitad * w - 1, 0, -w, mitad * w + 1, 0, -w, mitad * w * 0.6, alto, -w * 0.6 - 0.8,
      mitad * w + 1, 0, -w, mitad * w - 1, 0, -w, mitad * w * 0.6, alto, -w * 0.6 - 0.8,
    ], 3));
    astilla.rotateY((lado * Math.PI) / 2).translate(0, cuerpo, 0);
    astilla.computeVertexNormals();
    puntas.push(astilla);
  }
  const mallaPuntas = new THREE.Mesh(juntar(puntas), new THREE.MeshStandardMaterial({ color: 0xb8c8d6, roughness: 0.2, metalness: 0.5, side: THREE.DoubleSide }));

  // Los salientes de la subida: acero gris, la chapa más clara y el canto rojo (como los autobuses de Londres).
  const cuerpos: THREE.BufferGeometry[] = [];
  const chapas: THREE.BufferGeometry[] = [];
  const cantos: THREE.BufferGeometry[] = [];
  for (const v of t.salientes) {
    const h = v.y - SUELO_LONDRES;
    const zc = zCaraSalienteShard(v);
    const x0 = v.u - v.ancho / 2;
    const x1 = v.u + v.ancho / 2;
    const z0 = zc - v.fondo;
    cuerpos.push(caja(x0, x1, h - v.grosor, h - 0.05, z0, zc + 0.6));
    chapas.push(caja(x0, x1, h - 0.05, h, z0 + 0.12, zc + 0.6));
    cantos.push(caja(x0, x1, h - 0.16, h, z0, z0 + 0.12));
  }

  // Los balcones (losas delante de la cara sur) y el mirador, con su barandilla de cristal (por los lados; el
  // mirador también por detrás) y los postes de acero.
  const losas: THREE.BufferGeometry[] = [];
  const barandas: THREE.BufferGeometry[] = [];
  const postes: THREE.BufferGeometry[] = [];
  const alto = 1.1;
  const lado = (x: number, z0: number, z1: number, y: number) => {
    barandas.push(caja(x - 0.04, x + 0.04, y, y + alto, z0, z1));
    for (let z = z0; z <= z1 + 1e-6; z += 2) postes.push(caja(x - 0.07, x + 0.07, y, y + alto + 0.05, z - 0.07, z + 0.07));
  };
  for (const b of BALCONES) {
    const y = b.y - SUELO_LONDRES;
    losas.push(caja(b.rect.x0, b.rect.x1, y - 0.5, y, b.rect.z0, b.rect.z1 + 0.3));
    lado(b.rect.x0, b.rect.z0, b.rect.z1, y);
    lado(b.rect.x1, b.rect.z0, b.rect.z1, y);
  }
  const M = MIRADOR;
  const ym = S.mirador;
  losas.push(caja(M.x0, M.x1, ym - 0.8, ym, M.z0, M.z1));
  lado(M.x0, M.z0, M.z1, ym);
  lado(M.x1, M.z0, M.z1, ym);
  barandas.push(caja(M.x0, M.x1, ym, ym + alto, M.z1 - 0.04, M.z1 + 0.04));
  for (let x = M.x0; x <= M.x1 + 1e-6; x += 2) postes.push(caja(x - 0.07, x + 0.07, ym, ym + alto + 0.05, M.z1 - 0.07, M.z1 + 0.07));
  // Unas ménsulas debajo del mirador, hasta la cara.
  for (const x of [M.x0 + 1, (M.x0 + M.x1) / 2, M.x1 - 1]) acero.push(barra([x, ym - 0.8, M.z0 + 0.5], [Math.max(Math.min(x, 9), -9), ym - 9, -medioAnchoShard(ym - 9) + 0.2], 0.25));

  const gris = new THREE.MeshStandardMaterial({ color: 0x40464e, roughness: 0.45, metalness: 0.6 });
  const pintar = (piezas: THREE.BufferGeometry[], m: THREE.Material, sombras = true) => {
    const malla = new THREE.Mesh(juntar(piezas), m);
    malla.castShadow = malla.receiveShadow = sombras;
    return malla;
  };
  grupo.add(
    cristal,
    mallaPuntas,
    pintar(acero, gris),
    pintar(cuerpos, new THREE.MeshStandardMaterial({ color: 0x4a4f56, roughness: 0.5, metalness: 0.55 })),
    pintar(chapas, new THREE.MeshStandardMaterial({ color: 0x8a9098, roughness: 0.6, metalness: 0.35 })),
    pintar(cantos, new THREE.MeshStandardMaterial({ color: 0xd0302a, roughness: 0.45, metalness: 0.2, emissive: 0x3a0806 })),
    pintar(losas, new THREE.MeshStandardMaterial({ color: 0x5c636b, roughness: 0.7, metalness: 0.3 })),
    pintar(barandas, new THREE.MeshStandardMaterial({ color: 0xcfe2ee, roughness: 0.1, metalness: 0.3, transparent: true, opacity: 0.45 }), false),
    pintar(postes, gris),
  );
  return grupo;
}

/** El suelo: las losas de la plaza, la calle de la ciudad alrededor (sin pisarse) y el Támesis con sus muelles. */
function crearSuelo(): THREE.Group {
  const grupo = new THREE.Group();
  grupo.name = 'suelo-londres';
  const P = PLAZA;
  const H = HORIZONTE;
  const T = TAMESIS;
  const losas = new THREE.Mesh(plano(P.x0, P.x1, P.z0, P.z1, 0), mate(0x8e9092, { roughness: 0.35, metalness: 0.15 }));
  losas.receiveShadow = true;
  const calle = new THREE.Mesh(
    juntar([
      plano(-H, H, -H, P.z0, 0),
      plano(-H, P.x0, P.z0, T.z0, 0),
      plano(P.x1, H, P.z0, T.z0, 0),
      plano(P.x0, P.x1, P.z1, T.z0, 0),
      plano(-H, H, T.z1, H, 0),
    ]),
    mate(0x6e7174, { roughness: 0.5, metalness: 0.1 }),
  );
  calle.receiveShadow = true;
  const agua = new THREE.Mesh(plano(-H, H, T.z0, T.z1, -3), mate(0x5a6c76, { roughness: 0.15, metalness: 0.4 }));
  const muros = new THREE.Mesh(juntar([caja(-H, H, -3, 0, T.z0 - 1, T.z0), caja(-H, H, -3, 0, T.z1, T.z1 + 1)]), mate(0x8a8378));
  grupo.add(losas, calle, agua, muros);
  return grupo;
}

/** En la plaza: cabinas rojas, un autobús de dos pisos, un taxi negro y farolas (todo de adorno: no choca). */
function crearPlaza(): THREE.Group {
  const grupo = new THREE.Group();
  grupo.name = 'plaza-londres';
  const rojo: THREE.BufferGeometry[] = [];
  const negro: THREE.BufferGeometry[] = [];
  const cristal: THREE.BufferGeometry[] = [];
  // Las cabinas rojas (con el techo abombado, la franja de arriba y los cristales en cuadrícula): a los lados del Portal
  // de llegada y, en fila de tres, a cada lado de la plaza, camino de la torre.
  const cabinas: [number, number][] = [[-14, PORTAL_LLEGADA_LONDRES.z - 8], [14, PORTAL_LLEGADA_LONDRES.z - 8]];
  for (const x of [-34, 34]) for (const dx of [-1.4, 0, 1.4]) cabinas.push([x + dx, -70]);
  const blanco: THREE.BufferGeometry[] = [];
  for (const [x, z] of cabinas) {
    rojo.push(caja(x - 0.55, x + 0.55, 0, 2.4, z - 0.55, z + 0.55), caja(x - 0.6, x + 0.6, 2.4, 2.75, z - 0.6, z + 0.6));
    rojo.push(new THREE.CylinderGeometry(0.62, 0.62, 1.2, 12, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).scale(1, 0.25, 1).translate(x, 2.75, z));
    for (let k = 0; k < 3; k++) cristal.push(caja(x - 0.57, x + 0.57, 0.9 + k * 0.48, 1.3 + k * 0.48, z - 0.42, z + 0.42), caja(x - 0.42, x + 0.42, 0.9 + k * 0.48, 1.3 + k * 0.48, z - 0.57, z + 0.57));
    // El letrero «TELEPHONE» (una franja blanca arriba, en las cuatro caras).
    blanco.push(caja(x - 0.61, x + 0.61, 2.48, 2.65, z - 0.35, z + 0.35), caja(x - 0.35, x + 0.35, 2.48, 2.65, z - 0.61, z + 0.61));
  }
  // Los buzones rojos (columnas con la tapa redonda y la ranura negra).
  const negroBuzon: THREE.BufferGeometry[] = [];
  for (const [x, z] of [[-24, -150], [24, -150], [-50, -40], [50, -40]] as const) {
    rojo.push(new THREE.CylinderGeometry(0.32, 0.36, 1.3, 14).translate(x, 0.65, z), cupula(x, 1.3, z, 0.34, 0.22, 12));
    negroBuzon.push(caja(x - 0.16, x + 0.16, 1.05, 1.12, z - 0.37, z - 0.3));
  }
  // El autobús de dos pisos, parado en el lado oeste de la plaza (a lo largo de z).
  const bx = BORDES_LONDRES.x0 - 12;
  const bz = -60;
  rojo.push(caja(bx - 1.25, bx + 1.25, 0.5, 4.4, bz - 5.5, bz + 5.5));
  cristal.push(caja(bx - 1.27, bx + 1.27, 1.6, 2.4, bz - 5, bz + 5), caja(bx - 1.27, bx + 1.27, 3.2, 4, bz - 5, bz + 5));
  for (const dz of [-3.8, 3.4]) for (const s of [-1, 1]) negro.push(new THREE.CylinderGeometry(0.5, 0.5, 0.3, 12).rotateZ(Math.PI / 2).translate(bx + s * 1.15, 0.5, bz + dz));
  // El taxi negro, detrás del autobús.
  const tz = bz + 12;
  negro.push(caja(bx - 0.9, bx + 0.9, 0.3, 1.2, tz - 2.2, tz + 2.2), caja(bx - 0.8, bx + 0.8, 1.2, 1.9, tz - 1.2, tz + 1));
  cristal.push(caja(bx - 0.82, bx + 0.82, 1.25, 1.8, tz - 1.1, tz + 0.9));
  // Las farolas: poste negro y farol encendido (es de día, pero gris).
  const luces: THREE.BufferGeometry[] = [];
  for (const x of [-40, 40]) {
    for (let z = PLAZA.z0 + 30; z < -40; z += 30) {
      negro.push(new THREE.CylinderGeometry(0.1, 0.14, 4.5, 6).translate(x, 2.25, z));
      luces.push(new THREE.SphereGeometry(0.28, 8, 6).translate(x, 4.7, z));
    }
  }
  negro.push(...negroBuzon);
  grupo.add(
    new THREE.Mesh(juntar(rojo), mate(0xc8201c, { roughness: 0.4 })),
    new THREE.Mesh(juntar(blanco), mate(0xf2f2ee)),
    new THREE.Mesh(juntar(negro), mate(0x16181c, { roughness: 0.4, metalness: 0.3 })),
    new THREE.Mesh(juntar(cristal), mate(0x3a4650, { roughness: 0.1, metalness: 0.5 })),
    new THREE.Mesh(juntar(luces), new THREE.MeshBasicMaterial({ color: 0xffe6a8 })),
  );
  return grupo;
}

/** ¿Se puede poner un edificio con el centro en (x, z)? Fuera de la plaza, de la torre y del río, y a menos de 880 m de lo alto. */
function libreParaEdificios(x: number, z: number): boolean {
  if (x > PLAZA.x0 - 25 && x < PLAZA.x1 + 25 && z > PLAZA.z0 - 25 && z < PLAZA.z1 + 25) return false;
  if (z > TAMESIS.z0 - 25 && z < TAMESIS.z1 + 25) return false;
  if (ocupadoPorVistasLondres(x, z)) return false;
  return Math.hypot(x, z) < 880;
}

export interface EscenarioLondres {
  grupo: THREE.Group;
  /** `llegada`: el Portal de la plaza; `nuevaYork`: el del mirador. */
  actualizar(camara: THREE.Vector3, t: number, llegada: FaseApertura, nuevaYork: FaseApertura): void;
}

export function crearLondres(t: Shard): EscenarioLondres {
  const grupo = new THREE.Group();
  grupo.name = 'londres';
  // En su sitio del mundo: lejos de todo y con el suelo a 1320 m.
  grupo.position.set(CENTRO_LONDRES.x, SUELO_LONDRES, CENTRO_LONDRES.z);
  // El cielo gris de nubes bajas: algo más oscuro arriba.
  const cielo = crearCielo(0x8d98a4, 0xc5ccd3);
  const ciudad = crearCiudad({
    semilla: 6501,
    cuantos: 520,
    // El ladrillo de Londres (rojo y pardo) y la piedra clara.
    colores: [0x9b5a45, 0x7d4636, 0xb7a58c, 0xd6cfc2, 0x8f8a84, 0xa86b52],
    plantas: [4, 12],
    extension: 1000,
    libre: libreParaEdificios,
  });
  // El Portal de llegada: el de Madrid (marco de Madrid, con la azotea a TORRES.alto), girado media vuelta y bajado
  // al suelo, con su anillo en PORTAL_LLEGADA_LONDRES. Las marcas: València, Madrid, París y Londres, encendidas.
  const llegada = crearPortal(4);
  const giro = new THREE.Group();
  giro.position.set(PORTAL_LLEGADA_LONDRES.x, 0, PORTAL_LLEGADA_LONDRES.z);
  giro.rotation.y = Math.PI;
  llegada.grupo.position.set(-PORTAL.x, -TORRES.alto, -PORTAL.z);
  giro.add(llegada.grupo);
  // El Portal hacia Nueva York, en el mirador: sin girar, con su azotea de Madrid a la altura del mirador.
  const nuevaYork = crearPortal(4);
  nuevaYork.grupo.position.set(PORTAL_NUEVA_YORK.x - PORTAL.x, SHARD.mirador - TORRES.alto, PORTAL_NUEVA_YORK.z - PORTAL.z);
  grupo.add(cielo, crearSuelo(), crearPlaza(), crearShard(t), crearVistasLondres(), ciudad, giro, nuevaYork.grupo);
  return {
    grupo,
    actualizar(camara, tiempo, faseLlegada, faseNuevaYork) {
      if (!grupo.visible) return;
      cielo.position.set(camara.x - grupo.position.x, camara.y - grupo.position.y, camara.z - grupo.position.z);
      llegada.animar(tiempo, faseLlegada);
      nuevaYork.animar(tiempo, faseNuevaYork);
    },
  };
}
