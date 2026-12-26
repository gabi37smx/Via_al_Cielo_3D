/*
 * La GENTE que se ve por las ciudades (decisión 148): cabezona, como el
 * escalador y los vendedores, vestida como toca en cada ciudad (ropaGente.ts), y lo que
 * lleva en la mano (la cámara, el mapa, la bolsa, la comida). Dónde está cada
 * uno y qué hace sale de reglas/gente.ts; esto solo dibuja.
 *
 * TODA la gente va en un solo `BatchedMesh`: muchas piezas distintas (cabezas,
 * abrigos, brazos, mapas…) en UNA llamada de dibujo (y otra para sus sombras).
 * Los flashes de las fotos, en otra, que solo existe mientras salta alguno.
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { crearLibre, crearMultitud, generarGente, hayFlash, pasoMultitud, type EnLaMultitud, type Estorbo, type SitioGente } from '../reglas/gente.ts';
import { caja, juntar } from './formas.ts';
import type { RopaGente, Tocado, Traje } from './ropaGente.ts';

/** Una pieza con su color en los vértices (que luego se multiplica por el de cada persona). */
function tono(g: THREE.BufferGeometry, gris: number, otro?: readonly [number, number, number]): THREE.BufferGeometry {
  const n = g.attributes.position!.count;
  const c = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.set(otro ?? [gris, gris, gris], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}
const redonda = (x: number, y: number, z: number, r: number) => new RoundedBoxGeometry(x, y, z, 1, r);
/** Una caja sencilla centrada (12 triángulos: la redonda tiene 108; con 50 personas y sus sombras se nota). */
const recta = (x: number, y: number, z: number) => new THREE.BoxGeometry(x, y, z);
/** Un tubo abierto (sin tapas, que no se ven). */
const tubo = (arriba: number, abajo: number, alto: number, lados = 8) => new THREE.CylinderGeometry(arriba, abajo, alto, lados, 1, true);

/** Lo alto de las caderas, los hombros y el cuello de un adulto (m). */
const CADERA = 0.46;
const HOMBRO = 0.9;
const CUELLO = 0.97;
const BRAZO = 0.42;

/** Las piezas. Las del cuerpo, con los pies en el origen; las de la cabeza, con el cuello en el origen; brazos y piernas, colgando de su origen. */
const PIEZAS = {
  // El abrigo: más ancho abajo, con el borde y los botones más oscuros. El de mujer, más largo.
  abrigo: () => juntar([tono(tubo(0.21, 0.27, 0.56, 9).scale(1, 1, 0.78).translate(0, 0.7, 0), 1), tono(new THREE.CylinderGeometry(0.275, 0.28, 0.06, 9).scale(1, 1, 0.78).translate(0, 0.44, 0), 0.6), tono(caja(-0.015, 0.015, 0.5, 0.92, 0.17, 0.215), 0.45)]),
  abrigoLargo: () => juntar([tono(tubo(0.19, 0.31, 0.7, 9).scale(1, 1, 0.8).translate(0, 0.63, 0), 1), tono(new THREE.CylinderGeometry(0.315, 0.32, 0.06, 9).scale(1, 1, 0.8).translate(0, 0.29, 0), 0.6), tono(tubo(0.24, 0.245, 0.05, 9).scale(1, 1, 0.8).translate(0, 0.72, 0), 0.4)]),
  pierna: () => juntar([tono(caja(-0.085, 0.085, -CADERA + 0.1, 0.02, -0.09, 0.09), 1), tono(caja(-0.095, 0.095, -CADERA, -CADERA + 0.12, -0.1, 0.15), 0.3)]),
  brazo: () => juntar([tono(new THREE.CylinderGeometry(0.075, 0.085, BRAZO - 0.06, 6).translate(0, -(BRAZO - 0.06) / 2, 0), 1)]),
  mano: () => juntar([tono(new THREE.IcosahedronGeometry(0.085, 0).translate(0, -BRAZO + 0.02, 0), 1)]),
  // La cara mira a +z: los ojos y la sonrisa, oscuros; los mofletes, rosados.
  cabeza: () =>
    juntar([
      tono(redonda(0.5, 0.45, 0.44, 0.12).translate(0, 0.22, 0), 1),
      ...[-1, 1].flatMap((s) => [
        tono(caja(s * 0.11 - 0.03, s * 0.11 + 0.03, 0.18, 0.27, 0.2, 0.226), 0.08),
        tono(caja(s * 0.17 - 0.03, s * 0.17 + 0.03, 0.11, 0.15, 0.2, 0.222), 1, [1, 0.72, 0.68]),
      ]),
      // La sonrisa: tres trocitos, con las puntas hacia arriba.
      tono(caja(-0.045, 0.045, 0.085, 0.107, 0.2, 0.225), 1, [0.45, 0.16, 0.16]),
      ...[-1, 1].map((s) => tono(caja(s * 0.06 - 0.018, s * 0.06 + 0.018, 0.1, 0.13, 0.2, 0.225), 1, [0.45, 0.16, 0.16])),
    ]),
  peloCorto: () => juntar([tono(redonda(0.54, 0.2, 0.49, 0.09).translate(0, 0.4, -0.015), 1), tono(recta(0.52, 0.3, 0.14).translate(0, 0.27, -0.17), 0.92)]),
  peloLargo: () => juntar([tono(redonda(0.55, 0.2, 0.49, 0.09).translate(0, 0.4, -0.015), 1), tono(recta(0.54, 0.5, 0.15).translate(0, 0.16, -0.18), 0.92), ...[-1, 1].map((s) => tono(recta(0.06, 0.36, 0.25).translate(s * 0.255, 0.18, -0.04), 0.96))]),
  // La ushanka: el gorro de piel con sus orejeras; y el de lana, con su borla. Los dos, con la bufanda a juego.
  ushanka: () => juntar([tono(redonda(0.54, 0.2, 0.5, 0.08).translate(0, 0.45, 0), 0.75), tono(recta(0.58, 0.12, 0.54).translate(0, 0.38, 0), 1.0), ...[-1, 1].map((s) => tono(recta(0.08, 0.26, 0.19).translate(s * 0.265, 0.24, -0.02), 1.0)), bufanda()]),
  lana: () => juntar([tono(redonda(0.55, 0.24, 0.5, 0.1).translate(0, 0.43, -0.01), 1), tono(recta(0.57, 0.085, 0.52).translate(0, 0.35, -0.01), 0.7), tono(new THREE.IcosahedronGeometry(0.085, 0).translate(0, 0.6, -0.01), 1.0, [1.4, 1.4, 1.4]), bufanda()]),
  // La ropa de calor (decisión 149): la camiseta, el vestido y su manga corta.
  camiseta: () => juntar([tono(tubo(0.2, 0.225, 0.52, 9).scale(1, 1, 0.76).translate(0, 0.7, 0), 1), tono(new THREE.CylinderGeometry(0.228, 0.215, 0.07, 9).scale(1, 1, 0.76).translate(0, 0.43, 0), 0.35)]),
  // El huipil (decisión 153): el vestido blanco y recto, con las flores bordadas en el pecho y en el bajo.
  huipil: () =>
    juntar([
      tono(tubo(0.2, 0.24, 0.38, 9).scale(1, 1, 0.78).translate(0, 0.77, 0), 1),
      tono(tubo(0.24, 0.3, 0.34, 9).scale(1, 1, 0.82).translate(0, 0.43, 0), 1),
      ...([[0.9, 0.214, [0.85, 0.12, 0.3]], [0.84, 0.226, [0.98, 0.5, 0.08]], [0.36, 0.292, [0.85, 0.12, 0.3]], [0.3, 0.302, [0.12, 0.5, 0.35]]] as const).map(([y, r, c]) => tono(tubo(r, r + 0.006, 0.045, 9).scale(1, 1, y > 0.6 ? 0.8 : 0.84).translate(0, y, 0), 1, c)),
    ]),
  // Las flores del pelo: una corona de las que tocan ese día.
  flores: () => juntar([0, 1, 2, 3, 4, 5, 6].map((k) => tono(new THREE.IcosahedronGeometry(0.075, 0).translate(Math.cos(0.1 + k * 0.49) * 0.27, 0.47, Math.sin(0.1 + k * 0.49) * 0.24), 1 - (k % 2) * 0.12))),
  vestido: () => juntar([tono(tubo(0.18, 0.19, 0.3, 9).scale(1, 1, 0.78).translate(0, 0.81, 0), 1), tono(tubo(0.195, 0.34, 0.4, 9).scale(1, 1, 0.85).translate(0, 0.48, 0), 0.92), tono(tubo(0.2, 0.205, 0.06, 9).scale(1, 1, 0.82).translate(0, 0.67, 0), 0.5)]),
  manga: () => juntar([tono(new THREE.CylinderGeometry(0.088, 0.105, 0.18, 6).translate(0, -0.08, 0), 1)]),
  // La de allí: la túnica hasta los pies, el kimono con su faja (el obi) y el poncho de rayas.
  tunica: () => juntar([tono(tubo(0.2, 0.3, 0.86, 9).scale(1, 1, 0.82).translate(0, 0.53, 0), 1), tono(new THREE.CylinderGeometry(0.303, 0.303, 0.05, 9).scale(1, 1, 0.82).translate(0, 0.12, 0), 0.65), tono(caja(-0.02, 0.02, 0.55, 0.94, 0.165, 0.215), 0.55)]),
  kimono: () => juntar([tono(tubo(0.2, 0.25, 0.86, 9).scale(1, 1, 0.8).translate(0, 0.53, 0), 1), tono(tubo(0.232, 0.236, 0.17, 9).scale(1, 1, 0.84).translate(0, 0.68, 0), 1, [1.5, 1.25, 0.7]), tono(recta(0.2, 0.17, 0.09).translate(0, 0.7, -0.22), 1, [1.5, 1.25, 0.7]), ...[-1, 1].map((k) => tono(recta(0.035, 0.24, 0.02).rotateZ(k * 0.5).translate(k * 0.045, 0.87, 0.155), 1.5))]),
  poncho: () => juntar([tono(tubo(0.17, 0.25, 0.16, 9).scale(1, 1, 0.85).translate(0, 0.9, 0), 1), ...([[0.25, 0.29, 0.07, 0.785, [1.6, 1.5, 0.8]], [0.29, 0.34, 0.12, 0.69, [0.85, 0.85, 0.85]], [0.34, 0.37, 0.06, 0.6, [1.5, 0.8, 1.2]], [0.37, 0.4, 0.08, 0.53, [1, 1, 1]]] as const).map(([arriba, abajo, alto, y, c]) => tono(tubo(arriba, abajo, alto + 0.004, 9).scale(1, 1, 0.8).translate(0, y, 0), 1, c))]),
  // Los sombreros (van sobre el pelo): de paja, de ala ancha, la gorra, la boina y el bombín.
  paja: () => juntar([tono(new THREE.CylinderGeometry(0.45, 0.47, 0.03, 12).translate(0, 0.45, 0), 1), tono(new THREE.CylinderGeometry(0.24, 0.3, 0.22, 10).translate(0, 0.56, 0), 1), tono(tubo(0.302, 0.312, 0.06, 10).translate(0, 0.49, 0), 0.3)]),
  gorra: () => juntar([tono(redonda(0.57, 0.19, 0.52, 0.09).translate(0, 0.47, -0.01), 1), tono(recta(0.4, 0.03, 0.22).translate(0, 0.41, 0.33), 0.75)]),
  boina: () => juntar([tono(new THREE.SphereGeometry(0.36, 10, 5).scale(1, 0.34, 0.95).rotateZ(-0.14).translate(0.04, 0.52, -0.02), 1), tono(recta(0.03, 0.07, 0.03).translate(0.06, 0.66, -0.02), 0.8)]),
  bombin: () => juntar([tono(new THREE.CylinderGeometry(0.37, 0.37, 0.03, 12).translate(0, 0.46, 0), 1), tono(new THREE.SphereGeometry(0.27, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, 0.47, 0), 1), tono(tubo(0.272, 0.275, 0.05, 10).translate(0, 0.49, 0), 0.4)]),
  // Los de allí: el turbante, el fez con su borla y el chullo de los Andes, con orejeras.
  turbante: () => juntar([tono(new THREE.SphereGeometry(0.33, 10, 5).scale(1, 0.55, 0.95).translate(0, 0.46, -0.01), 1), tono(new THREE.CylinderGeometry(0.325, 0.31, 0.09, 10).scale(1, 1, 0.92).translate(0, 0.38, 0), 0.82), tono(recta(0.12, 0.09, 0.05).translate(0, 0.46, 0.29), 0.7)]),
  fez: () => juntar([tono(new THREE.CylinderGeometry(0.17, 0.22, 0.24, 10).translate(0, 0.6, -0.01), 1), tono(recta(0.025, 0.2, 0.025).translate(0.17, 0.63, -0.03), 0.2)]),
  chullo: () => juntar([tono(new THREE.ConeGeometry(0.3, 0.3, 10).scale(1, 1, 0.93).translate(0, 0.62, 0), 1), tono(redonda(0.56, 0.17, 0.51, 0.07).translate(0, 0.42, 0), 1, [1.4, 1.2, 0.6]), tono(new THREE.IcosahedronGeometry(0.06, 0).translate(0, 0.79, 0), 1.5), ...[-1, 1].map((k) => tono(recta(0.06, 0.28, 0.18).translate(k * 0.265, 0.22, 0), 1))]),
  // El paraguas de Londres: abierto sobre la cabeza, por fuera y por dentro.
  paraguas: () => juntar([tono(new THREE.ConeGeometry(0.54, 0.22, 8, 1, true).translate(0, 1.84, 0), 1), tono(new THREE.ConeGeometry(0.54, 0.22, 8, 1, true).scale(-1, 1, 1).translate(0, 1.835, 0), 0.55), tono(caja(-0.015, 0.015, 0.95, 1.98, -0.015, 0.015), 0.3)]),
  // Lo de las manos, en el marco de la persona (delante, +z).
  camara: () => juntar([tono(caja(-0.09, 0.09, -0.06, 0.06, -0.04, 0.04), 0.12), tono(new THREE.CylinderGeometry(0.045, 0.045, 0.07, 8).rotateX(Math.PI / 2).translate(0, 0, 0.07), 0.25), tono(caja(-0.03, 0.03, 0.06, 0.085, -0.02, 0.03), 0.5)]),
  movil: () => juntar([tono(caja(-0.045, 0.045, -0.085, 0.085, -0.012, 0.012), 0.12), tono(caja(-0.038, 0.038, -0.07, 0.07, -0.016, -0.011), 1, [0.6, 0.85, 1])]),
  mapa: () =>
    juntar([
      tono(caja(-0.26, 0, -0.17, 0.17, -0.006, 0.006).rotateY(0.3), 1, [0.95, 0.92, 0.8]),
      tono(caja(0, 0.26, -0.17, 0.17, -0.006, 0.006).rotateY(-0.3), 1, [0.9, 0.87, 0.74]),
      ...[-1, 1].map((s) => tono(caja(-0.09, 0.09, -0.012, 0.012, -0.011, 0.011).rotateZ(s * 0.7).translate(s * 0.13, s * 0.03, 0.035), 1, [0.8, 0.25, 0.2])),
      tono(caja(-0.05, 0.05, -0.05, 0.05, -0.011, 0.011).translate(0.13, -0.09, 0.035), 1, [0.35, 0.6, 0.35]),
    ]),
  bolsa: () => juntar([tono(caja(-0.06, 0.06, -0.34, -0.08, -0.12, 0.12), 1), tono(caja(-0.062, 0.062, -0.24, -0.18, -0.122, 0.122), 1, [1.3, 1.2, 0.9]), tono(caja(-0.008, 0.008, -0.08, 0.02, -0.06, -0.045), 0.4), tono(caja(-0.008, 0.008, -0.08, 0.02, 0.045, 0.06), 0.4)]),
  comida: () => juntar([tono(new THREE.ConeGeometry(0.06, 0.16, 7).rotateX(Math.PI), 1, [0.95, 0.9, 0.8]), tono(new THREE.IcosahedronGeometry(0.06, 0).translate(0, 0.09, 0), 1, [0.85, 0.6, 0.25])]),
};
function bufanda(): THREE.BufferGeometry {
  return juntar([tono(tubo(0.2, 0.245, 0.11, 8).scale(1, 1, 0.9).translate(0, -0.02, 0), 0.85), tono(caja(0.04, 0.13, -0.26, 0, 0.18, 0.215), 0.85)]);
}
export type Pieza = keyof typeof PIEZAS;

/** Los colores: la piel, el pelo y los de la ropa de cada ciudad. */
const PIEL = [0xf2c9a4, 0xe8b48c, 0xf7d7ba, 0xc98d62, 0x8d5a3a, 0xe0a57c];
const PELO = [0x3a2618, 0x1c1612, 0x7a4a24, 0xb98a48, 0xd9b46a, 0x9a9490, 0x8a3a1c];
const PANTALON = [0x2c3446, 0x3b3a3c, 0x4a3b30, 0x24304c, 0x55575c];
const PARAGUAS = [0x23262c, 0x23262c, 0xb8322e, 0x2b4a7a, 0xd8b23a, 0x3f6b4a];
const GUANTE = [0x33302e, 0x7a2a2a, 0x2b3f5a, 0x5a4630];
const elegir = (de: readonly number[], q: number) => de[Math.min(Math.floor(q * de.length), de.length - 1)]!;

/** Más lejos que esto en vertical (m), no se dibujan: desde lo alto de la torre serían puntitos. */
const HASTA = 95;
const MAX_FLASHES = 6;

interface Muneco {
  e: EnLaMultitud;
  abrigo: number;
  cabeza: number;
  /** El gorro o, sin él, el pelo; y, con un sombrero que lo deja ver, el pelo aparte. */
  tocado: number;
  pelo: number | null;
  /** La ropa de manga corta y el paraguas. */
  mangas: number[];
  paraguas: number | null;
  brazos: [number, number];
  manos: [number, number];
  piernas: [number, number];
  bolsa: number | null;
  /** Lo de la mano (se ve lo que toque). */
  cosas: Partial<Record<'camara' | 'movil' | 'mapa' | 'comida', number>>;
  /** Lo que recuerda del fotograma anterior: para andar y moverse sin tirones. */
  x: number;
  z: number;
  rumbo: number;
  fase: number;
  anda: number;
  brazo: [number, number];
  junta: number;
}

/** `centro`: dónde está el origen de la ciudad en el mundo. */
export function crearGente(semilla: number, sitio: SitioGente, centro: { x: number; z: number }, ropa: RopaGente) {
  const libre = crearLibre(sitio);
  const grupos = generarGente(semilla, sitio, libre);
  const multitud = crearMultitud(grupos);
  const nombres = Object.keys(PIEZAS) as Pieza[];
  const formas = new Map(nombres.map((n) => [n, PIEZAS[n]()]));
  const vertices = [...formas.values()].reduce((a, g) => a + g.attributes.position!.count, 0);
  const malla = new THREE.BatchedMesh(multitud.length * 18, vertices, 0, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }));
  malla.name = 'gente-cuerpos';
  // Pieza a pieza, solo lo que cae dentro de la cámara (y, para las sombras, solo lo de cerca de ti): menos de la mitad.
  malla.perObjectFrustumCulled = true;
  malla.sortObjects = false;
  malla.frustumCulled = false;
  malla.castShadow = true;
  const ids = new Map(nombres.map((n) => [n, malla.addGeometry(formas.get(n)!)]));
  const color = new THREE.Color();
  const nueva = (n: Pieza, c: number) => {
    const i = malla.addInstance(ids.get(n)!);
    malla.setColorAt(i, color.setHex(c));
    return i;
  };
  const munecos: Muneco[] = multitud.map((e) => {
    const p = e.persona;
    const [a, b, c, d, f, g] = p.aire as [number, number, number, number, number, number];
    const piel = elegir(PIEL, a);
    const visitante = e.grupo.tipo === 'turistas' || e.grupo.tipo === 'familia' || e.grupo.tipo === 'sentados';
    // Los de allí (los que compran, venden, charlan o pasean) van algunos con la ropa típica; los turistas, con la suya.
    const { tipico } = ropa;
    const deAlli = !visitante && !!tipico && (c * 7) % 1 < tipico.parte;
    const traje: Traje = deAlli && tipico ? (p.mujer ? tipico.mujer : tipico.hombre) : p.mujer && !p.nino ? ropa.mujer : ropa.hombre;
    const conGorro = p.gorro || deAlli;
    const guante = ropa.guantes && p.gorro ? elegir(GUANTE, f) : piel;
    const abrigo = elegir(traje.colores, b);
    const pantalon = traje.piernas === 'piel' ? piel : elegir(ropa.pantalones ?? PANTALON, c);
    // El primero de la lista que le toque (los de `hasta` 1, para los demás).
    const tocado: Tocado | undefined = conGorro ? traje.tocados.find((q) => g < q.hasta && !(p.nino && q.adultos)) : undefined;
    const suPelo = () => nueva(p.mujer ? 'peloLargo' : 'peloCorto', elegir(PELO, d));
    const mojado = !!ropa.paraguas && !p.nino && e.grupo.tipo !== 'sentados' && e.grupo.tipo !== 'vendedor' && (e.grupo.personas.length === 1 || e.grupo.tipo === 'charla' ? (d * 5) % 1 < ropa.paraguas : p.lado > 0);
    const cosas: Muneco['cosas'] = {};
    if (visitante) Object.assign(cosas, { camara: nueva('camara', 0xffffff), movil: nueva('movil', 0xffffff), mapa: nueva('mapa', 0xffffff) });
    if (e.grupo.tipo === 'cola') cosas.comida = nueva('comida', 0xffffff);
    return {
      e,
      abrigo: nueva(traje.cuerpo, abrigo),
      cabeza: nueva('cabeza', piel),
      tocado: tocado ? nueva(tocado.pieza, elegir(tocado.colores, d)) : suPelo(),
      pelo: tocado?.conPelo ? suPelo() : null,
      mangas: traje.corta ? [nueva('manga', abrigo), nueva('manga', abrigo)] : [],
      paraguas: mojado ? nueva('paraguas', elegir(PARAGUAS, b)) : null,
      brazos: traje.corta ? [nueva('brazo', piel), nueva('brazo', piel)] : [nueva('brazo', abrigo), nueva('brazo', abrigo)],
      manos: [nueva('mano', guante), nueva('mano', guante)],
      piernas: [nueva('pierna', pantalon), nueva('pierna', pantalon)],
      bolsa: p.bolsa ? nueva('bolsa', elegir(ropa.hombre.colores, f)) : null,
      cosas,
      x: e.pose.x,
      z: e.pose.z,
      rumbo: e.pose.rumbo,
      fase: a * 6,
      anda: 0,
      brazo: [0, 0],
      junta: 0,
    };
  });

  const flashes = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.16, 0), new THREE.MeshBasicMaterial({ color: 0xffffff }), MAX_FLASHES);
  flashes.name = 'gente-flashes';
  flashes.frustumCulled = false;
  flashes.count = 0;
  const grupo = new THREE.Group();
  grupo.name = 'gente';
  grupo.position.set(centro.x, sitio.y, centro.z);
  grupo.add(malla, flashes);

  const base = new THREE.Matrix4();
  const m = new THREE.Matrix4();
  const tmp = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const euler = new THREE.Euler();
  const pos = new THREE.Vector3();
  const esc = new THREE.Vector3();
  /** Pone una pieza en el marco de la persona. */
  const poner = (i: number, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, k = 1) => {
    m.compose(pos.set(x, y, z), q.setFromEuler(euler.set(rx, ry, rz, 'YXZ')), esc.set(k, k, k));
    malla.setMatrixAt(i, tmp.multiplyMatrices(base, m));
  };

  let visibles = munecos.length;
  /** En calidad baja, solo los primeros grupos (decisión 106): lo que se ve, `parte` (0-1) de la gente. */
  const cantidad = (parte: number) => {
    const n = Math.ceil(grupos.length * parte);
    const dentro = new Set(grupos.slice(0, n));
    visibles = 0;
    for (const u of munecos) {
      const ve = dentro.has(u.e.grupo);
      if (ve) visibles++;
      for (const i of [u.abrigo, u.cabeza, u.tocado, ...u.brazos, ...u.manos, ...u.piernas, ...u.mangas, ...[u.bolsa, u.pelo, u.paraguas].filter((i) => i !== null), ...Object.values(u.cosas)]) malla.setVisibleAt(i, ve);
    }
  };

  const pintar = (u: Muneco, n: number, tiempo: number, dt: number) => {
    const { persona: p, pose, grupo: g } = u.e;
    const f = Math.min(dt * 9, 1);
    const v = dt > 0 ? Math.hypot(pose.x - u.x, pose.z - u.z) / dt : 0;
    // Hacia dónde mira: andando (o apartándose), hacia donde va; parado, a lo suyo.
    const quiere = v > 0.45 && v < 8 ? Math.atan2(pose.x - u.x, pose.z - u.z) : pose.rumbo;
    u.rumbo += Math.atan2(Math.sin(quiere - u.rumbo), Math.cos(quiere - u.rumbo)) * Math.min(dt * 7, 1);
    u.x = pose.x;
    u.z = pose.z;
    u.anda += ((v > 0.2 && v < 8 ? 1 : 0) - u.anda) * f;
    u.fase += (Math.min(v, 5) * dt * 5.2) / p.escala;
    const sentado = pose.gesto === 'sentado';
    const quieto = u.anda < 0.35;
    const gesto = quieto ? pose.gesto : null;
    const lleva = pose.lleva;
    // Los niños, más cabezones; y contentos: dan saltitos cuando miran algo.
    const brinca = p.nino && gesto && gesto !== 'cola' ? Math.max(Math.sin(tiempo * 7 + p.id), 0) * 0.07 : 0;
    const bote = Math.abs(Math.sin(u.fase)) * 0.035 * u.anda + brinca;
    const respira = Math.sin(tiempo * 1.7 + p.id * 2) * 0.006;
    esc.setScalar(p.escala);
    base.compose(pos.set(pose.x, g.asiento - (sentado ? (CADERA - 0.09) * p.escala : 0) + bote, pose.z), q.setFromEuler(euler.set(0, u.rumbo, 0)), esc);
    const balanceo = Math.sin(u.fase) * 0.04 * u.anda;
    poner(u.abrigo, 0, respira, 0, 0, 0, balanceo);

    // Los brazos: lo que levanta cada uno (0, colgando; 1,57, al frente) y si junta las manos delante.
    let izq = 0;
    let der = 0;
    let junta = 0;
    let cosa: keyof Muneco['cosas'] | null = null;
    let mira = 0; // la cabeza: arriba (−) o abajo (+)
    let ladea = 0;
    const tieneCamara = p.id % 2 === 0;
    if (gesto === 'foto' || (gesto === 'retrato' && pose.fotografo && pose.lleva > 2.5 && pose.queda > 2.5)) {
      izq = der = 1.95;
      junta = 1;
      cosa = tieneCamara ? 'camara' : 'movil';
    } else if (gesto === 'retrato' && !pose.fotografo) {
      // Posan: uno saluda y los demás, quietos, con las manos arriba al final.
      der = p.nino ? 2.6 : p.id % 2 ? 2.5 + Math.sin(tiempo * 7) * 0.2 : 0.2;
      izq = p.nino ? 2.6 : 0.2;
    } else if (gesto === 'mapa') {
      izq = der = 1.35;
      junta = 0.5;
      // Lo lleva uno; el otro mira y señala.
      if (p.lado >= 0) cosa = 'mapa';
      else [izq, der, junta] = [0.1, 1.3, 0];
      mira = 0.3 + (Math.sin(lleva * 0.8) > 0.6 ? -0.45 : 0);
    } else if (gesto === 'senala') {
      if (p.id % 2 === 0 || p.nino) der = 1.95;
      mira = -0.2;
    } else if (gesto === 'selfi') {
      if (p.lado >= 0) [der, cosa] = [2.0, 'movil'];
      else izq = 2.5;
      ladea = p.lado >= 0 ? 0.12 : -0.12;
    } else if (gesto === 'compra') {
      der = lleva % 3 < 1.4 ? 1.35 : 0.5;
    } else if (gesto === 'cola') {
      ladea = Math.sin(tiempo * 0.6 + p.id * 1.7) * 0.1;
    } else if (gesto === 'charla') {
      // Hablan por turnos: el que habla mueve las manos y los demás asienten.
      const habla = Math.floor(tiempo / 3.5) % g.personas.length === n;
      if (habla) [izq, der] = [0.8 + Math.sin(tiempo * 4.2) * 0.45, 0.8 + Math.sin(tiempo * 3.4 + 1) * 0.5];
      else mira = Math.max(Math.sin(tiempo * 4 + p.id), 0) * 0.12;
    } else if (gesto === 'sentado') {
      izq = der = 0.75;
      junta = 0.6;
      if (p.id % 2) [cosa, izq, der, mira] = ['movil', 1.25, 1.25, 0.3];
      else ladea = Math.sin(tiempo * 0.5 + p.id) * 0.15;
    } else if (gesto === 'vende') {
      // Con las manos en el mostrador; de vez en cuando, sirve o saluda.
      izq = 0.7;
      der = (tiempo + p.id * 2.3) % 7 < 2 ? 2.3 + Math.sin(tiempo * 8) * 0.25 : 0.7;
    } else if (gesto === 'mira') mira = -0.22;
    if (pose.comida) {
      cosa = 'comida';
      der = tiempo % 2.6 < 1 ? 2.25 : 1.3; // un bocado de vez en cuando
      if (quieto) mira = 0.05;
    }
    if (u.paraguas !== null && izq < 0.5) izq = 1.15 - Math.sin(u.fase) * 0.55 * u.anda;
    // Andando, los brazos van con el paso (menos el que lleva algo).
    const paso = Math.sin(u.fase) * 0.55 * u.anda;
    izq += paso * (p.bolsa ? 0.25 : 1);
    if (cosa !== 'comida') der -= paso;
    u.brazo[0] += (izq - u.brazo[0]) * f;
    u.brazo[1] += (der - u.brazo[1]) * f;
    u.junta += (junta - u.junta) * f;
    for (const [k, s] of [[0, -1], [1, 1]] as const) {
      const a = u.brazo[k]!;
      const giraY = -s * u.junta * 0.55;
      const abre = s * 0.16 * (1 - u.junta);
      poner(u.brazos[k], s * 0.245, HOMBRO + respira, 0, -a, giraY, abre);
      if (u.mangas.length) poner(u.mangas[k]!, s * 0.245, HOMBRO + respira, 0, -a, giraY, abre);
      poner(u.manos[k], s * 0.245, HOMBRO + respira, 0, -a, giraY, abre);
      const pierna = sentado ? 1.42 : Math.sin(u.fase + (k ? 0 : Math.PI)) * 0.6 * u.anda;
      // A quien vende dentro de una caseta no se le ven las piernas: están detrás del mostrador.
      poner(u.piernas[k], s * 0.105, CADERA, 0, -pierna, 0, 0, gesto === 'vende' && g.asiento > 0 ? 0 : 1);
    }
    const cabezon = p.nino ? 1.25 : 1;
    poner(u.cabeza, 0, CUELLO + respira, 0.01, mira, 0, ladea, cabezon);
    poner(u.tocado, 0, CUELLO + respira, 0.01, mira, 0, ladea, cabezon);
    if (u.pelo !== null) poner(u.pelo, 0, CUELLO + respira, 0.01, mira, 0, ladea, cabezon);
    // El paraguas, apoyado en el hombro izquierdo (lo coge esa mano).
    if (u.paraguas !== null) poner(u.paraguas, -0.2, 0, 0.12, 0, 0, 0.03);
    // La mano izquierda (−x) lleva la bolsa; lo demás, delante o en la derecha.
    if (u.bolsa !== null) poner(u.bolsa, -0.245 - Math.sin(0.16) * BRAZO, HOMBRO - Math.cos(u.brazo[0]) * BRAZO, Math.sin(u.brazo[0]) * BRAZO);
    const enMano = (k: 0 | 1, s: number): [number, number, number] => {
      const a = u.brazo[k]!;
      const l = BRAZO + 0.03;
      return [s * (0.245 + 0.16 * l * (1 - u.junta)), HOMBRO - Math.cos(a) * l, Math.sin(a) * l];
    };
    for (const n of Object.keys(u.cosas) as (keyof Muneco['cosas'])[]) {
      const i = u.cosas[n]!;
      if (n !== cosa) poner(i, 0, 0.6, 0, 0, 0, 0, 0);
      else if (n === 'comida') {
        const [x, y, z] = enMano(1, 1);
        poner(i, x, y + 0.07, z + 0.02);
      } else if (gesto === 'selfi') {
        const [x, y, z] = enMano(1, 1);
        poner(i, x, y + 0.06, z + 0.02, 0, 0.15);
      } else {
        const y = HOMBRO - Math.cos(u.brazo[1]) * BRAZO;
        const z = Math.sin(u.brazo[1]) * BRAZO;
        if (n === 'mapa') poner(i, 0, y + 0.04, z + 0.05, -0.55);
        else poner(i, 0, y + 0.03, z + 0.05, gesto === 'sentado' ? -0.6 : 0);
      }
    }
    // El flash.
    if (hayFlash(pose) && cosa !== null && flashes.count < MAX_FLASHES && (gesto !== 'selfi' || p.lado >= 0)) {
      m.makeTranslation(0, 1.08, 0.5);
      flashes.setMatrixAt(flashes.count++, tmp.multiplyMatrices(base, m));
    }
  };

  return {
    grupo,
    malla,
    multitud,
    grupos,
    cantidad,
    /** Cuánta gente se ve ahora. */
    cuantos: () => visibles,
    /**
     * `estorbos`: de quien se apartan (tú, los demás, el lobo, los animales),
     * en el mundo; `conPuesto`: si está el vendedor (La Expedición).
     */
    actualizar(tiempo: number, dt: number, camaraY: number, estorbos: readonly (Estorbo & { y: number })[], conPuesto: boolean) {
      const cerca = camaraY - sitio.y < HASTA;
      malla.visible = flashes.visible = cerca;
      if (!cerca) return;
      const d = Math.min(dt, 0.1);
      const aqui = estorbos.filter((o) => Math.abs(o.y - sitio.y) < 1.9).map((o) => ({ x: o.x - centro.x, z: o.z - centro.z, vx: o.vx, vz: o.vz, gordo: o.gordo }));
      pasoMultitud(multitud, tiempo, d, aqui, libre, conPuesto);
      flashes.count = 0;
      for (const u of munecos) if (malla.getVisibleAt(u.cabeza)) pintar(u, u.e.grupo.personas.indexOf(u.e.persona), tiempo, d);
      flashes.instanceMatrix.needsUpdate = true;
    },
  };
}
