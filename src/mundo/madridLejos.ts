/*
 * Las VISTAS DE MADRID desde lo alto de la Puerta de Europa (decisión 064;
 * Gabi: «deja Madrid y Valencia como París, con las vistas desde arriba, que
 * se vean más monumentos y cosas de la ciudad»). Solo se ven: no se pisan ni
 * chocan. Por código, de diseño propio e inspirado en los sitios de verdad,
 * más cerca que en la realidad (la cámara ve hasta 1 km).
 *
 * - La CASTELLANA sigue hacia el sur (−z), con sus árboles, hasta CIBELES.
 * - Junto a ella: el ESTADIO SANTIAGO BERNABÉU (con su piel de acero), la
 *   TORRE PICASSO y la TORRE EUROPA.
 * - CIBELES (el palacio blanco y la fuente), la PUERTA DE ALCALÁ, el
 *   METRÓPOLIS (con su cúpula negra y la estatua dorada) y el RETIRO (el
 *   estanque con el monumento a Alfonso XII y el Palacio de Cristal).
 * - Al oeste (+x): el PALACIO REAL, la ALMUDENA y la PLAZA DE ESPAÑA.
 * - Al norte, detrás de los rascacielos, la SIERRA DE GUADARRAMA nevada.
 * - El suelo de la ciudad hasta el horizonte.
 *
 * Marco de Madrid: y = 0 la plaza (880 m), +z al norte (la Castellana).
 */
import * as THREE from 'three';
import { crearAzar, entre } from '../reglas/azar.ts';
import { arboles, caja, cupula, encimaDe, juntar, mate, plano } from './formas.ts';

/** La plaza (granito) llega a ±`PLAZA` y, al norte, hasta `PLAZA_NORTE`: alrededor, la ciudad. */
const PLAZA = 520;
const PLAZA_NORTE = 720;
const HORIZONTE = 1300;
/** La Castellana: su medio ancho (m) y dónde empieza hacia el sur (z). */
const CASTELLANA = { medio: 26, desde: -225 } as const;

/** Dónde está cada cosa (marco de Madrid). */
export const MONUMENTOS_MADRID = {
  torrePicasso: { x: 95, z: -320 },
  torreEuropa: { x: -72, z: -350 },
  bernabeu: { x: -160, z: -470 },
  cibeles: { x: -125, z: -720 },
  fuenteCibeles: { x: 0, z: -690 },
  puertaAlcala: { x: -320, z: -690 },
  metropolis: { x: 110, z: -700 },
  edificioEspana: { x: 320, z: -260 },
  torreMadrid: { x: 365, z: -310 },
  palacioReal: { x: 480, z: -420 },
  almudena: { x: 480, z: -545 },
} as const;
/** El Retiro: el parque, al este de la Puerta de Alcalá. */
export const RETIRO = { x0: -720, x1: -400, z0: -820, z1: -560 } as const;
/** El Bernabéu: sus radios (m) y su alto. */
const ESTADIO = { rx: 85, rz: 64, alto: 46 } as const;

/** ¿Hay algo de las vistas en (x, z)? (para no poner ahí bloques de pisos) */
/** Hasta dónde hay bloques alrededor de la Puerta de Europa (m): la cámara ve 1 km y, más allá, se verían cortados. */
export const ALCANCE_VISTAS_MADRID = 880;

export function ocupadoPorVistasMadrid(x: number, z: number): boolean {
  if (Math.hypot(x + 40, z) > ALCANCE_VISTAS_MADRID) return true;
  if (z < 0 && Math.abs(x) < 60) return true; // la Castellana hacia el sur
  if (z > 760) return true; // el monte, hacia la sierra
  if (x > RETIRO.x0 - 20 && x < RETIRO.x1 + 20 && z > RETIRO.z0 - 20 && z < RETIRO.z1 + 20) return true;
  const b = MONUMENTOS_MADRID.bernabeu;
  if (Math.hypot((x - b.x) / (ESTADIO.rx + 25), (z - b.z) / (ESTADIO.rz + 25)) < 1) return true;
  const radio = (k: string) => (k === 'palacioReal' ? 90 : k === 'cibeles' ? 70 : 40);
  return Object.entries(MONUMENTOS_MADRID).some(([k, m]) => Math.hypot(x - m.x, z - m.z) < radio(k));
}

/** El suelo de la ciudad alrededor de la plaza (sin pisarla), el monte al norte y la Castellana hacia el sur con sus árboles. */
function crearSueloYCastellana(): THREE.Group {
  const grupo = new THREE.Group();
  grupo.name = 'suelo-ciudad-madrid';
  const H = HORIZONTE;
  const P = PLAZA;
  const ciudad = new THREE.Mesh(
    juntar([plano(-H, H, -H, -P, 0), plano(-H, -P, -P, PLAZA_NORTE, 0), plano(P, H, -P, PLAZA_NORTE, 0)]),
    mate(0xcbc2b2, { roughness: 0.95 }),
  );
  ciudad.receiveShadow = true;
  const monte = new THREE.Mesh(plano(-H, H, PLAZA_NORTE, H, 0), mate(0x9c9870, { roughness: 1 }));
  const C = CASTELLANA;
  const asfalto = new THREE.Mesh(plano(-C.medio, C.medio, -H, C.desde, 0.03), encimaDe(mate(0x4a4c50, { roughness: 0.95 }), 2));
  const mediana = new THREE.Mesh(plano(-1.6, 1.6, -H, C.desde - 4, 0.05), encimaDe(mate(0xe0ddd4), 3));
  const sitios: [number, number][] = [];
  for (const x of [-32, 32]) for (let z = C.desde - 12; z > -H; z -= 11) if (Math.hypot(x - MONUMENTOS_MADRID.fuenteCibeles.x, z - MONUMENTOS_MADRID.fuenteCibeles.z) > 30) sitios.push([x, z]);
  grupo.add(ciudad, monte, asfalto, mediana, ...arboles(sitios, 0x4f7a3a, 2.8));
  return grupo;
}

/** El Bernabéu: la piel de acero ondulada, el techo, las gradas y el césped. */
function crearBernabeu(): THREE.Group {
  const grupo = new THREE.Group();
  grupo.name = 'bernabeu';
  const b = MONUMENTOS_MADRID.bernabeu;
  const E = ESTADIO;
  const acero = mate(0xc9ccd2, { roughness: 0.3, metalness: 0.7, side: THREE.DoubleSide });
  const piel = new THREE.CylinderGeometry(1, 1, 1, 48, 1, true).scale(E.rx, E.alto, E.rz).translate(b.x, E.alto / 2, b.z);
  const techo = new THREE.RingGeometry(0.6, 1, 48).rotateX(-Math.PI / 2).scale(E.rx, 1, E.rz).translate(b.x, E.alto, b.z);
  // Las bandas horizontales de la piel (se ven de lejos como sus lamas).
  const bandas: THREE.BufferGeometry[] = [];
  for (let k = 1; k < 5; k++) bandas.push(new THREE.TorusGeometry(1, 0.012, 3, 48).rotateX(Math.PI / 2).scale(E.rx + 0.4, 1, E.rz + 0.4).translate(b.x, (E.alto * k) / 5, b.z));
  const gradas = new THREE.CylinderGeometry(0.6, 0.44, 1, 48, 1, true).scale(E.rx, E.alto - 6, E.rz).translate(b.x, (E.alto - 6) / 2 + 2, b.z);
  const cesped = new THREE.Mesh(plano(b.x - 36, b.x + 36, b.z - 23, b.z + 23, 2.2), mate(0x3f8f3a, { roughness: 1 }));
  const rayas = new THREE.Mesh(
    juntar([plano(b.x - 0.3, b.x + 0.3, b.z - 23, b.z + 23, 2.25), new THREE.RingGeometry(6.5, 7.2, 24).rotateX(-Math.PI / 2).translate(b.x, 2.25, b.z)]),
    encimaDe(mate(0xf4f4f4), 1),
  );
  grupo.add(
    new THREE.Mesh(juntar([piel, techo]), acero),
    new THREE.Mesh(juntar(bandas), mate(0x7c828c, { metalness: 0.5, roughness: 0.4 })),
    new THREE.Mesh(gradas, mate(0x8d939b, { side: THREE.DoubleSide })),
    cesped,
    rayas,
  );
  return grupo;
}

/** Los monumentos: las torres de la Castellana, Cibeles, la Puerta de Alcalá, el Metrópolis, la Plaza de España, el Palacio Real y la Almudena. */
function crearMonumentos(): THREE.Group {
  const grupo = new THREE.Group();
  grupo.name = 'monumentos-madrid';
  const M = MONUMENTOS_MADRID;
  const piedra: THREE.BufferGeometry[] = [];
  const blanco: THREE.BufferGeometry[] = [];
  const dorado: THREE.BufferGeometry[] = [];
  const pizarra: THREE.BufferGeometry[] = [];

  // La Torre Picasso (blanca, lisa) y la Torre Europa (con su remate redondo).
  const tp = M.torrePicasso;
  blanco.push(caja(tp.x - 16, tp.x + 16, 0, 157, tp.z - 16, tp.z + 16));
  pizarra.push(caja(tp.x - 16.3, tp.x + 16.3, 150, 154, tp.z - 16.3, tp.z + 16.3));
  const te = M.torreEuropa;
  piedra.push(caja(te.x - 13, te.x + 13, 0, 110, te.z - 13, te.z + 13));
  piedra.push(new THREE.CylinderGeometry(13, 13, 12, 20, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2).scale(1, 0.8, 1).translate(te.x, 110, te.z));

  // Cibeles: el palacio blanco (el cuerpo, la torre del medio y los pináculos) y la fuente en la glorieta.
  const ci = M.cibeles;
  blanco.push(caja(ci.x - 50, ci.x + 50, 0, 30, ci.z - 28, ci.z + 28));
  blanco.push(caja(ci.x - 10, ci.x + 10, 30, 66, ci.z + 8, ci.z + 28));
  blanco.push(new THREE.ConeGeometry(7, 14, 4).rotateY(Math.PI / 4).translate(ci.x, 73, ci.z + 18));
  for (const [dx, dz] of [[-46, -24], [46, -24], [-46, 24], [46, 24], [-22, 24], [22, 24]] as const) {
    blanco.push(caja(ci.x + dx - 4, ci.x + dx + 4, 30, 42, ci.z + dz - 4, ci.z + dz + 4));
    blanco.push(new THREE.ConeGeometry(3.2, 9, 4).rotateY(Math.PI / 4).translate(ci.x + dx, 46.5, ci.z + dz));
  }
  const fu = M.fuenteCibeles;
  piedra.push(new THREE.CylinderGeometry(12, 13, 1.6, 20).translate(fu.x, 0.8, fu.z));
  piedra.push(caja(fu.x - 3, fu.x + 3, 1.6, 5, fu.z - 4, fu.z + 4));
  piedra.push(new THREE.ConeGeometry(1.6, 6, 8).translate(fu.x, 8, fu.z));
  const aguaFuente = new THREE.Mesh(new THREE.CylinderGeometry(11, 11, 0.2, 20).translate(fu.x, 1.5, fu.z), mate(0x6fa6c8, { roughness: 0.1, metalness: 0.3 }));

  // La Puerta de Alcalá: seis pilares, el dintel, el ático y el frontón.
  const pa = M.puertaAlcala;
  for (let i = 0; i < 6; i++) {
    const x = pa.x - 20.5 + i * 8.2;
    piedra.push(caja(x - 1.6, x + 1.6, 0, 14, pa.z - 3.5, pa.z + 3.5));
  }
  piedra.push(caja(pa.x - 22.5, pa.x + 22.5, 14, 19, pa.z - 3.8, pa.z + 3.8));
  piedra.push(caja(pa.x - 8, pa.x + 8, 19, 25, pa.z - 3, pa.z + 3));
  piedra.push(new THREE.CylinderGeometry(0.01, 1, 1, 3).rotateX(Math.PI / 2).rotateZ(Math.PI).scale(9, 3, 6.4).translate(pa.x, 26.5, pa.z));
  for (const d of [-1, 1]) piedra.push(new THREE.TorusGeometry(2.5, 0.5, 4, 10, Math.PI).translate(pa.x + d * 8.2, 11.5, pa.z));
  piedra.push(new THREE.TorusGeometry(2.5, 0.5, 4, 10, Math.PI).translate(pa.x, 11.5, pa.z));

  // El Metrópolis: el edificio con su rotonda, la cúpula de pizarra negra, los anillos dorados y la estatua con alas.
  const me = M.metropolis;
  piedra.push(caja(me.x - 14, me.x + 14, 0, 34, me.z - 18, me.z + 10));
  piedra.push(new THREE.CylinderGeometry(12, 12, 40, 20).translate(me.x, 20, me.z + 12));
  pizarra.push(cupula(me.x, 40, me.z + 12, 12, 11, 20));
  dorado.push(new THREE.TorusGeometry(12, 0.5, 4, 24).rotateX(Math.PI / 2).translate(me.x, 40.3, me.z + 12));
  dorado.push(new THREE.CylinderGeometry(2.5, 3, 3, 10).translate(me.x, 52, me.z + 12));
  dorado.push(new THREE.ConeGeometry(1, 6, 8).translate(me.x, 56.5, me.z + 12));
  for (const d of [-1, 1]) dorado.push(new THREE.BoxGeometry(5, 0.4, 1.4).rotateZ(d * 0.5).translate(me.x + d * 2.4, 58, me.z + 12));

  // La Plaza de España: el Edificio España (ladrillo, escalonado) y la Torre de Madrid (más alta y clara).
  const ee = M.edificioEspana;
  const ladrillo: THREE.BufferGeometry[] = [caja(ee.x - 16, ee.x + 16, 0, 90, ee.z - 12, ee.z + 12), caja(ee.x - 10, ee.x + 10, 90, 108, ee.z - 8, ee.z + 8), caja(ee.x - 5, ee.x + 5, 108, 117, ee.z - 5, ee.z + 5)];
  const tm = M.torreMadrid;
  piedra.push(caja(tm.x - 11, tm.x + 11, 0, 130, tm.z - 11, tm.z + 11), caja(tm.x - 6, tm.x + 6, 130, 142, tm.z - 6, tm.z + 6));

  // El Palacio Real: cuatro alas alrededor del patio, con la balaustrada arriba.
  const pr = M.palacioReal;
  const L = 55;
  const ala = 20;
  blanco.push(caja(pr.x - L, pr.x + L, 0, 30, pr.z - L, pr.z - L + ala), caja(pr.x - L, pr.x + L, 0, 30, pr.z + L - ala, pr.z + L));
  blanco.push(caja(pr.x - L, pr.x - L + ala, 0, 30, pr.z - L + ala, pr.z + L - ala), caja(pr.x + L - ala, pr.x + L, 0, 30, pr.z - L + ala, pr.z + L - ala));
  piedra.push(caja(pr.x - L - 0.3, pr.x + L + 0.3, 30, 32, pr.z - L - 0.3, pr.z + L + 0.3));
  // La Almudena: la nave, las dos torres de la fachada y la cúpula gris azulada.
  const al = M.almudena;
  blanco.push(caja(al.x - 13, al.x + 13, 0, 26, al.z - 34, al.z + 22));
  for (const d of [-1, 1]) {
    blanco.push(caja(al.x + d * 13 - 5, al.x + d * 13 + 5, 0, 42, al.z + 14, al.z + 24));
    pizarra.push(cupula(al.x + d * 13, 42, al.z + 19, 5, 6, 10));
  }
  blanco.push(new THREE.CylinderGeometry(11, 11, 10, 16).translate(al.x, 31, al.z - 8));
  const cupulaAlmudena = cupula(al.x, 36, al.z - 8, 11, 13, 20);
  blanco.push(new THREE.CylinderGeometry(2, 2.4, 6, 8).translate(al.x, 52, al.z - 8));

  grupo.add(
    new THREE.Mesh(juntar(piedra), mate(0xd9cdb4)),
    new THREE.Mesh(juntar(blanco), mate(0xf0ebe0, { roughness: 0.75 })),
    new THREE.Mesh(juntar(dorado), mate(0xe8b84a, { roughness: 0.3, metalness: 0.8, emissive: 0x3a2808 })),
    new THREE.Mesh(juntar(pizarra), mate(0x2a2d33, { roughness: 0.5, metalness: 0.3 })),
    new THREE.Mesh(juntar(ladrillo), mate(0xb36d4d)),
    new THREE.Mesh(cupulaAlmudena, mate(0x6f8296, { roughness: 0.5, metalness: 0.3 })),
    aguaFuente,
  );
  return grupo;
}

/** El Retiro: el césped, los árboles, el estanque con el monumento a Alfonso XII y el Palacio de Cristal. */
function crearRetiro(): THREE.Group {
  const grupo = new THREE.Group();
  grupo.name = 'retiro';
  const R = RETIRO;
  const cesped = new THREE.Mesh(plano(R.x0, R.x1, R.z0, R.z1, 0.02), encimaDe(mate(0x5f8f3e, { roughness: 1 }), 1));
  const estanque = { x0: -620, x1: -520, z0: -650, z1: -600 };
  const agua = new THREE.Mesh(plano(estanque.x0, estanque.x1, estanque.z0, estanque.z1, 0.05), encimaDe(mate(0x4f88a8, { roughness: 0.1, metalness: 0.3 }), 3));
  // El monumento a Alfonso XII: una columnata en semicírculo junto al estanque y la columna alta con la estatua.
  const piedra: THREE.BufferGeometry[] = [];
  const cx = (estanque.x0 + estanque.x1) / 2;
  const cz = estanque.z1 + 18;
  for (let i = 0; i <= 12; i++) {
    const a = Math.PI + (i / 12) * Math.PI;
    piedra.push(new THREE.CylinderGeometry(0.8, 0.8, 12, 6).translate(cx + Math.cos(a) * 22, 6, cz - Math.sin(a) * 14));
  }
  piedra.push(new THREE.TorusGeometry(22, 1, 4, 20, Math.PI).rotateX(Math.PI / 2).scale(1, 1, 14 / 22).translate(cx, 12.5, cz));
  piedra.push(caja(cx - 6, cx + 6, 0, 6, cz - 4, cz + 4), new THREE.CylinderGeometry(1.6, 2, 24, 10).translate(cx, 18, cz), caja(cx - 2, cx + 2, 30, 34, cz - 3, cz + 3));
  const bronce = new THREE.Mesh(new THREE.ConeGeometry(1.4, 5, 6).translate(cx, 36.5, cz), mate(0x4f5a46, { metalness: 0.5, roughness: 0.5 }));
  // El Palacio de Cristal: una nave de cristal con su cúpula, junto a su lago.
  const pc = { x: -480, z: -740 };
  const cristal = new THREE.Mesh(
    juntar([caja(pc.x - 15, pc.x + 15, 0, 11, pc.z - 8, pc.z + 8), cupula(pc.x, 11, pc.z, 8, 7, 14)]),
    mate(0xcfe6f2, { roughness: 0.1, metalness: 0.4, transparent: true, opacity: 0.7 }),
  );
  const lago = new THREE.Mesh(new THREE.CircleGeometry(12, 16).rotateX(-Math.PI / 2).translate(pc.x, 0.05, pc.z + 20), encimaDe(mate(0x4f88a8, { roughness: 0.1 }), 3));
  // Los árboles, por todo el parque menos el estanque.
  const azar = crearAzar(6403);
  const sitios: [number, number][] = [];
  for (let i = 0; i < 320; i++) {
    const x = entre(azar, R.x0 + 6, R.x1 - 6);
    const z = entre(azar, R.z0 + 6, R.z1 - 6);
    if (x > estanque.x0 - 10 && x < estanque.x1 + 10 && z > estanque.z0 - 10 && z < cz + 20) continue;
    if (Math.hypot(x - pc.x, z - pc.z - 6) < 30) continue;
    sitios.push([x, z]);
  }
  grupo.add(cesped, agua, new THREE.Mesh(juntar(piedra), mate(0xe2d8c2)), bronce, cristal, lago, ...arboles(sitios, 0x3f7434, 3.6));
  return grupo;
}

/** La Sierra de Guadarrama al norte, detrás de los rascacielos: montañas con nieve arriba (en la bruma). */
function crearSierra(): THREE.Group {
  const grupo = new THREE.Group();
  grupo.name = 'sierra';
  const azar = crearAzar(6404);
  const roca: THREE.BufferGeometry[] = [];
  const nieve: THREE.BufferGeometry[] = [];
  // Una cordillera: muchas lomas anchas y bajas que se pisan unas a otras, y la nieve solo en las más altas.
  for (let x = -1250; x <= 700; x += 110) {
    const r = entre(azar, 170, 240);
    const h = entre(azar, 70, 150);
    const z = entre(azar, 930, 1010);
    const hundido = 20;
    roca.push(new THREE.ConeGeometry(r, h, 9).scale(1, 1, 0.6).translate(x, h / 2 - hundido, z));
    if (h > 110) {
      const f = 0.28;
      nieve.push(new THREE.ConeGeometry(r * f * 1.04, h * f * 1.04, 9).scale(1, 1, 0.6).translate(x, h - hundido - (h * f * 1.04) / 2 + 0.3, z));
    }
  }
  grupo.add(new THREE.Mesh(juntar(roca), mate(0x7c8794, { roughness: 1, flatShading: true })), new THREE.Mesh(juntar(nieve), mate(0xf4f7fa, { roughness: 0.9, flatShading: true })));
  return grupo;
}

/** Todo lo que se ve de Madrid alrededor de la plaza (lejos de lo que se juega). */
export function crearVistasMadrid(): THREE.Group {
  const grupo = new THREE.Group();
  grupo.name = 'vistas-madrid';
  grupo.add(crearSueloYCastellana(), crearBernabeu(), crearMonumentos(), crearRetiro(), crearSierra());
  return grupo;
}
