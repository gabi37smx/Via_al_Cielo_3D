/*
 * El escenario del tramo 3 (440-660 m): EL AIRE LIBRE, la montaña nevada
 * (decisión 040). Dibuja lo que calcula reglas/ladera.ts:
 *
 * - El PASILLO que sale del pozo a 440 m (suelo, paredes y techo de roca,
 *   con unos farolillos que brillan) y la COLINA de roca que rodea el pozo.
 * - La EXPLANADA nevada, con pinos.
 * - La CARA de la montaña (roca gris) con los SALIENTES (cuñas de hielo) en
 *   zigzag (las «presas» blancas del 2D) y, arriba, la CIMA con su borde de
 *   roca, balizas y una bandera. En el pasillo, el soporte de los crampones.
 * - El paisaje: cielo con degradado, nubes y montañas nevadas al fondo.
 *
 * Lo que se pisa sale solo de reglas/ladera.ts; esto solo dibuja. Casi todo
 * son mallas instanciadas o juntadas: pocas llamadas de dibujo.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { crearAzar, entre } from '../reglas/azar.ts';
import {
  ALTO_COLINA,
  ANCHO_CARA,
  ANCHO_CIMA,
  COPA_PINO,
  CRAMPONES,
  FONDO_CIMA,
  INCLINACION_HIELO,
  PICO,
  RADIO_COLINA,
  RADIO_MUNDO,
  TUNEL,
  aLocal,
  aMundo,
  alturaEnSaliente,
  dCara,
  ejes,
  pinosLadera,
  type Ladera,
} from '../reglas/ladera.ts';
import { RADIO_PARED } from '../reglas/torre.ts';
import { materialRoca, type TexturaRoca } from './texturas.ts';
import { crearForma, SEMILLAS_FORMA } from './torre.ts';

export interface TexturasMontana {
  /** Roca de la colina, el pasillo y la cara de la montaña. */
  roca: TexturaRoca;
  /** Nieve (explanada, cima y lo de encima de los salientes). */
  nieve: TexturaRoca;
  /** Los salientes: roca muy clara, casi blanca. */
  piedra: TexturaRoca;
}

/** Ángulo de Three.js (CylinderGeometry/RingGeometry) para nuestro ángulo alrededor del pozo. */
const theta = (angulo: number) => Math.PI / 2 - angulo;

/** Coloca una geometría del marco (d hacia fuera, u de lado, y arriba) en el mundo. */
function enMarco(l: Ladera, g: THREE.BufferGeometry): THREE.BufferGeometry {
  // En el marco: x = u, z = d. Girar para que +z (local) apunte a N.
  const e = ejes(l);
  g.rotateY(Math.atan2(e.nx, e.nz));
  return g;
}

/* ---------- Pasillo y colina ---------- */

/**
 * Una pieza del pasillo: de `x0` a `x1` de lado y de `y0` a `y1`, con las dos
 * puntas cortadas con la curva de la pared del pozo y la de la colina. Rectas,
 * por un lado sobresalían y por el otro dejaban un hueco (decisión 133).
 */
function piezaPasillo(x0: number, x1: number, y0: number, y1: number, rDentro: number, rFuera: number): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, 1, Math.max(Math.ceil((x1 - x0) / 0.4), 1), 1, 1);
  g.translate((x0 + x1) / 2, (y0 + y1) / 2, 0);
  const pos = g.attributes.position!;
  for (let i = 0; i < pos.count; i++) {
    const r = pos.getZ(i) < 0 ? rDentro : rFuera;
    pos.setZ(i, Math.sqrt(r * r - pos.getX(i) ** 2));
  }
  return g;
}

/** La roca del pasillo en su marco: suelo, paredes y techo, a ras de las dos paredes (2 cm por detrás, para que no parpadeen). */
export function geometriaPasillo(l: Ladera): THREE.BufferGeometry {
  const [dentro, fuera] = [RADIO_PARED + 0.02, RADIO_COLINA - 0.04];
  const medio = TUNEL.ancho / 2;
  const techo = l.base + TUNEL.alto;
  return mergeGeometries([
    // El suelo, medio centímetro por debajo del rellano y de la nieve: donde se montan, se ven ellos.
    piezaPasillo(-medio - 0.5, medio + 0.5, l.base - 0.5, l.base - 0.005, dentro, RADIO_COLINA + 0.05),
    piezaPasillo(-medio - 0.6, -medio, l.base - 0.25, techo + 0.25, dentro, fuera),
    piezaPasillo(medio, medio + 0.6, l.base - 0.25, techo + 0.25, dentro, fuera),
    piezaPasillo(-medio - 0.6, medio + 0.6, techo, techo + 0.6, dentro, fuera),
  ]);
}

function crearPasillo(l: Ladera, tex: TexturasMontana): THREE.Group {
  const grupo = new THREE.Group();
  grupo.name = 'pasillo';
  const roca = new THREE.Mesh(enMarco(l, geometriaPasillo(l)), materialRoca(tex.roca, 2, 2, { color: 0x8a8580 }));
  roca.receiveShadow = true;
  grupo.add(roca);

  // Farolillos: brillan (sin luces de verdad) a lo largo del pasillo.
  const luces: THREE.BufferGeometry[] = [];
  for (let d = RADIO_PARED + 1.5; d < RADIO_COLINA; d += 3.5) {
    for (const lado of [-1, 1]) {
      const farol = new THREE.BoxGeometry(0.08, 0.2, 0.12);
      farol.translate(lado * (TUNEL.ancho / 2 - 0.04), l.base + 2.6, d);
      luces.push(farol);
    }
  }
  grupo.add(new THREE.Mesh(enMarco(l, mergeGeometries(luces)), new THREE.MeshBasicMaterial({ color: 0xff9a2e })));
  grupo.add(crearSoporteCrampones(l));
  return grupo;
}

/**
 * El soporte de los crampones, en la pared del pasillo justo antes de salir a
 * la nieve: una tabla de madera con tres pares colgados y un cartel con un
 * copo de nieve. Al pasar por delante, el escalador se pone un par (ver
 * conCrampones en reglas/ladera.ts).
 */
function crearSoporteCrampones(l: Ladera): THREE.Group {
  const grupo = new THREE.Group();
  grupo.name = 'soporte-crampones';
  // En el marco de las geometrías (ver enMarco) la x local va al revés que u.
  const lado = -CRAMPONES.lado;
  const pared = lado * (TUNEL.ancho / 2);
  const madera: THREE.BufferGeometry[] = [];
  const metal: THREE.BufferGeometry[] = [];
  const correas: THREE.BufferGeometry[] = [];
  // La tabla, pegada a la pared, a la altura del pecho.
  const tabla = new THREE.BoxGeometry(0.06, 0.7, 1.5);
  tabla.translate(pared - lado * 0.03, l.base + 1.35, CRAMPONES.d);
  madera.push(tabla);
  // Tres pares de crampones colgados de sus ganchos.
  for (let i = 0; i < 3; i++) {
    const d = CRAMPONES.d + (i - 1) * 0.45;
    for (const pie of [-1, 1]) {
      const z = d + pie * 0.1;
      const gancho = new THREE.CylinderGeometry(0.012, 0.012, 0.12, 5).rotateZ(Math.PI / 2);
      gancho.translate(pared - lado * 0.1, l.base + 1.55, z);
      metal.push(gancho);
      // El marco (de pie, colgando) con sus pinchos hacia fuera.
      const marco = new THREE.BoxGeometry(0.02, 0.28, 0.16);
      marco.translate(pared - lado * 0.14, l.base + 1.38, z);
      metal.push(marco);
      for (let k = 0; k < 4; k++) {
        const pincho = new THREE.ConeGeometry(0.014, 0.05, 4).rotateZ(lado * (Math.PI / 2));
        pincho.translate(pared - lado * 0.17, l.base + 1.28 + k * 0.06, z + (k % 2 ? 0.05 : -0.05));
        metal.push(pincho);
      }
      const correa = new THREE.BoxGeometry(0.025, 0.03, 0.17);
      correa.translate(pared - lado * 0.15, l.base + 1.47, z);
      correas.push(correa);
    }
  }
  // El cartel: un copo de nieve blanco sobre azul, encima de la tabla.
  const cartel = new THREE.BoxGeometry(0.04, 0.34, 0.34);
  cartel.translate(pared - lado * 0.05, l.base + 1.95, CRAMPONES.d);
  const copo: THREE.BufferGeometry[] = [];
  for (let k = 0; k < 3; k++) {
    const brazo = new THREE.BoxGeometry(0.01, 0.24, 0.025).rotateX((k * Math.PI) / 3);
    brazo.translate(pared - lado * 0.075, l.base + 1.95, CRAMPONES.d);
    copo.push(brazo);
  }
  const piezas: [THREE.BufferGeometry[], THREE.Material][] = [
    [madera, new THREE.MeshStandardMaterial({ color: 0x7a5232, roughness: 0.9 })],
    [metal, new THREE.MeshStandardMaterial({ color: 0xa5adb5, metalness: 0.8, roughness: 0.3 })],
    [correas, new THREE.MeshStandardMaterial({ color: 0xd8312a, roughness: 0.7 })],
    [[cartel], new THREE.MeshStandardMaterial({ color: 0x2f6fb5, roughness: 0.6 })],
    [copo, new THREE.MeshBasicMaterial({ color: 0xffffff })],
  ];
  for (const [geos, material] of piezas) grupo.add(new THREE.Mesh(enMarco(l, mergeGeometries(geos)), material));
  return grupo;
}

/**
 * La pared de la colina por fuera: recta y justo en RADIO_COLINA, donde choca.
 * Se ensanchaba 1,5 m hacia abajo: se entraba en ella y la boca del pasillo
 * quedaba por detrás, con un hueco alrededor (decisión 133). Dos trozos: a la
 * altura del pasillo, con su hueco, y por encima, entera.
 */
export function trozosColina(l: Ladera): { geometria: THREE.BufferGeometry; abajo: number; alto: number; inicio: number; largo: number }[] {
  const hueco = 2 * Math.asin((TUNEL.ancho / 2 + 0.05) / RADIO_COLINA);
  const techo = l.base + TUNEL.alto;
  const trozo = (abajo: number, arriba: number, inicio: number, largo: number) => ({
    geometria: new THREE.CylinderGeometry(RADIO_COLINA, RADIO_COLINA, arriba - abajo, 96, 1, true, inicio, largo).translate(0, (abajo + arriba) / 2, 0),
    abajo,
    alto: arriba - abajo,
    inicio,
    largo,
  });
  const inicio = theta(l.angulo) + hueco / 2;
  return [trozo(l.base - 1, techo, inicio, Math.PI * 2 - hueco), trozo(techo, ALTO_COLINA, inicio, Math.PI * 2)];
}

function crearColina(l: Ladera, tex: TexturasMontana): THREE.Group {
  const grupo = new THREE.Group();
  grupo.name = 'colina';
  const vueltas = Math.round((2 * Math.PI * RADIO_COLINA) / 5);
  for (const t of trozosColina(l)) {
    const material = materialRoca(tex.roca, (vueltas * t.largo) / (Math.PI * 2), t.alto / 5, { color: 0xd2cec8 });
    // La textura, cuadrada entre los dos trozos: que no se note la junta.
    for (const m of [material.map, material.normalMap, material.roughnessMap]) m?.offset.set(0, (t.abajo - l.base) / 5);
    const pared = new THREE.Mesh(t.geometria, material);
    pared.receiveShadow = true;
    grupo.add(pared);
  }
  // Lo alto de la colina: nieve alrededor del agujero del pozo.
  const cima = new THREE.Mesh(new THREE.RingGeometry(RADIO_PARED, RADIO_COLINA + 0.2, 72, 1), materialRoca(tex.nieve, 6, 6));
  cima.rotation.x = -Math.PI / 2;
  cima.position.y = ALTO_COLINA;
  cima.receiveShadow = true;
  grupo.add(cima);
  return grupo;
}

/* ---------- Explanada, cara y cima ---------- */

function crearTerreno(l: Ladera, tex: TexturasMontana): THREE.Group {
  const grupo = new THREE.Group();
  grupo.name = 'terreno';

  // La explanada: un anillo de nieve alrededor de la colina (no entra en el pozo).
  const explanada = new THREE.Mesh(new THREE.RingGeometry(RADIO_COLINA - 0.1, RADIO_MUNDO + 200, 96, 1), materialRoca(tex.nieve, 60, 60));
  explanada.rotation.x = -Math.PI / 2;
  explanada.position.y = l.base;
  explanada.receiveShadow = true;
  grupo.add(explanada);

  // La cara de la montaña: una rejilla (u, y) con d = dCara(y). Un poco de
  // relieve, siempre HACIA DENTRO de la montaña (si saliera hacia fuera, el
  // escalador se metería en la roca al pegarse a ella).
  const azar = crearAzar(6601);
  const anchoU = ANCHO_CARA;
  const [nu, ny] = [120, 44];
  const cara = new THREE.PlaneGeometry(anchoU, 1, nu, ny);
  const pos = cara.attributes.position!;
  const uv = cara.attributes.uv!;
  const ruido = Array.from({ length: (nu + 1) * (ny + 1) }, () => azar());
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i);
    const t = pos.getY(i) + 0.5; // 0 abajo, 1 arriba
    // Hasta justo debajo de la cima: por encima no asoma roca entre la nieve.
    const y = l.base - 2 + t * (l.rellano - 0.02 - (l.base - 2));
    const d = dCara(Math.max(y, l.base)) + ruido[i]! * 0.6 + (y < l.base ? 0.5 : 0);
    pos.setXYZ(i, u, y, d);
    uv.setXY(i, u / 6, y / 6);
  }
  cara.computeVertexNormals();
  const malla = new THREE.Mesh(enMarco(l, cara), materialRoca(tex.roca, 1, 1, { color: 0xc4cad1, side: THREE.DoubleSide }));
  malla.receiveShadow = true;
  malla.name = 'cara';
  grupo.add(malla);

  // La cima: un bloque de ROCA que remata la cara (su frente oscuro se ve
  // desde abajo y desde arriba) y encima la nieve, que empieza medio metro
  // por detrás del borde: arriba queda una raya de roca que marca el borde.
  const borde = dCara(l.rellano) - FONDO_CIMA;
  const fondoCima = PICO.atras + 40;
  const grueso = 3;
  const rocaCima = new THREE.Mesh(
    enMarco(l, new THREE.BoxGeometry(anchoU, grueso, fondoCima).translate(0, l.rellano - grueso / 2 - 0.01, borde + fondoCima / 2)),
    materialRoca(tex.roca, anchoU / 6, 1, { color: 0x6f747b }),
  );
  rocaCima.receiveShadow = true;
  const RAYA = 0.55;
  const cima = new THREE.Mesh(
    enMarco(l, new THREE.BoxGeometry(anchoU, 0.12, fondoCima - RAYA).translate(0, l.rellano + 0.03, borde + RAYA + (fondoCima - RAYA) / 2)),
    materialRoca(tex.nieve, 40, 4),
  );
  cima.receiveShadow = true;
  // Balizas a lo largo del borde (rojas y blancas): se ven desde lejos.
  grupo.add(crearBalizas(l, borde + 0.35));
  // El pico de verdad, detrás: un cono con nieve. Su pie, a la altura de la
  // cima, mide PICO.radio: hasta ahí se puede andar (reglas/ladera.ts).
  const BAJO = 2;
  const radioBase = PICO.radio / (1 - BAJO / 110);
  const pico = new THREE.Mesh(new THREE.ConeGeometry(radioBase, 110, 20, 4), materialRoca(tex.nieve, 8, 8, { flatShading: true }));
  const sitioPico = aMundo(l, dCara(l.rellano) + PICO.atras + PICO.radio, 0);
  pico.position.set(sitioPico.x, l.rellano - BAJO + 55, sitioPico.z);
  // La bandera de la cima, en el medio, unos pasos hacia dentro.
  const sitioBandera = aMundo(l, borde + 4, 0);
  const mastil = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 4, 6), new THREE.MeshStandardMaterial({ color: 0x9aa0a6, metalness: 0.6, roughness: 0.4 }));
  mastil.position.set(sitioBandera.x, l.rellano + 2, sitioBandera.z);
  // La tela, de cara a quien sube (su plano mira hacia el pasillo), ondeando hacia un lado.
  const e = ejes(l);
  const tela = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1), new THREE.MeshStandardMaterial({ color: 0xe0362b, side: THREE.DoubleSide, roughness: 0.8 }));
  tela.position.set(sitioBandera.x + e.tx * 0.8, l.rellano + 3.4, sitioBandera.z + e.tz * 0.8);
  tela.rotation.y = Math.atan2(e.nx, e.nz);
  grupo.add(rocaCima, cima, pico, mastil, tela);
  return grupo;
}

/** Postes rojos y blancos a lo largo del borde de la cima, por donde se llega. */
function crearBalizas(l: Ladera, d: number): THREE.Group {
  const grupo = new THREE.Group();
  grupo.name = 'balizas';
  const SEPARACION = 2.5;
  const mitad = ANCHO_CIMA / 2 + 6;
  const n = Math.floor((mitad * 2) / SEPARACION) + 1;
  const ALTO = 0.9;
  // Cada poste: tres franjas (roja, blanca, roja).
  const franja = new THREE.CylinderGeometry(0.05, 0.05, ALTO / 3, 6);
  const rojo = new THREE.InstancedMesh(franja, new THREE.MeshStandardMaterial({ color: 0xd8312a, roughness: 0.6 }), n * 2);
  const blanco = new THREE.InstancedMesh(franja, new THREE.MeshStandardMaterial({ color: 0xf4f4f4, roughness: 0.6 }), n);
  const m = new THREE.Matrix4();
  for (let i = 0; i < n; i++) {
    const p = aMundo(l, d, -mitad + i * SEPARACION);
    rojo.setMatrixAt(i * 2, m.makeTranslation(p.x, l.rellano + ALTO / 6, p.z));
    blanco.setMatrixAt(i, m.makeTranslation(p.x, l.rellano + ALTO / 2, p.z));
    rojo.setMatrixAt(i * 2 + 1, m.makeTranslation(p.x, l.rellano + (ALTO * 5) / 6, p.z));
  }
  for (const im of [rojo, blanco]) {
    im.castShadow = true;
    im.instanceMatrix.needsUpdate = true;
    im.computeBoundingSphere();
    grupo.add(im);
  }
  return grupo;
}

/** Los salientes de la ladera: rocas claras con un manto de nieve encima. */
function crearSalientes(l: Ladera, tex: TexturasMontana): THREE.Group {
  const grupo = new THREE.Group();
  grupo.name = 'salientes-ladera';
  const FORMAS = SEMILLAS_FORMA.length;
  const porForma = Array.from({ length: FORMAS }, () => [] as number[]);
  l.salientes.forEach((_, i) => porForma[i % FORMAS]!.push(i));
  const e = ejes(l);
  // Cuñas de hielo: además del giro hacia la montaña, inclinadas (bajan hacia la pared).
  const giro = new THREE.Quaternion()
    .setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(e.nx, e.nz))
    .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.atan(INCLINACION_HIELO)));
  const matriz = new THREE.Matrix4();
  const posicion = new THREE.Vector3();
  const escala = new THREE.Vector3();
  const material = materialRoca(tex.piedra, 0.6, 0.6);
  const METIDO = 0.3; // un poco metido en la cara, para que no se vea la rendija

  porForma.forEach((indices, forma) => {
    const rocas = new THREE.InstancedMesh(crearForma(SEMILLAS_FORMA[forma]!), material, indices.length);
    rocas.castShadow = rocas.receiveShadow = true;
    indices.forEach((n, i) => {
      const s = l.salientes[n]!;
      const d = dCara(s.y) - s.fondo / 2 + METIDO / 2;
      const p = aMundo(l, d, s.u);
      posicion.set(p.x, alturaEnSaliente(s, d) - (METIDO / 2) * INCLINACION_HIELO, p.z);
      escala.set(s.ancho, s.grosor, s.fondo + METIDO);
      rocas.setMatrixAt(i, matriz.compose(posicion, giro, escala));
    });
    rocas.instanceMatrix.needsUpdate = true;
    rocas.computeBoundingSphere();
    grupo.add(rocas);
  });

  // Hielo encima: una losa fina azulada y brillante, del tamaño de lo que se
  // pisa (los pies se hunden 4 cm).
  const hielo = materialRoca(tex.nieve, 0.5, 0.5, { color: 0xcfe6fb, roughness: 0.3, metalness: 0.05 });
  hielo.roughnessMap = null;
  const nieve = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), hielo, l.salientes.length);
  l.salientes.forEach((s, i) => {
    const d = dCara(s.y) - s.fondo / 2;
    const p = aMundo(l, d, s.u);
    posicion.set(p.x, alturaEnSaliente(s, d) + 0.02, p.z);
    escala.set(s.ancho + 0.06, 0.08, s.fondo + 0.04);
    nieve.setMatrixAt(i, matriz.compose(posicion, giro, escala));
  });
  nieve.instanceMatrix.needsUpdate = true;
  nieve.computeBoundingSphere();
  nieve.receiveShadow = true;
  grupo.add(nieve);
  return grupo;
}

/* ---------- Paisaje ---------- */

/** Cielo: una esfera enorme por dentro con un degradado (horizonte claro, arriba azul). */
function crearCielo(): THREE.Mesh {
  const cielo = new THREE.Mesh(
    new THREE.SphereGeometry(850, 32, 16),
    new THREE.ShaderMaterial({
      uniforms: { arriba: { value: new THREE.Color(0x3f8fd8) }, horizonte: { value: new THREE.Color(0xdcecf8) } },
      vertexShader: /* glsl */ `
        varying float vAltura;
        void main() {
          vAltura = normalize(position).y;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 arriba;
        uniform vec3 horizonte;
        varying float vAltura;
        void main() {
          gl_FragColor = vec4(mix(horizonte, arriba, smoothstep(-0.05, 0.6, vAltura)), 1.0);
          // Los colores van en espacio lineal: pasarlos al de la pantalla (si no, salen oscurísimos).
          #include <colorspace_fragment>
        }`,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    }),
  );
  cielo.name = 'cielo-exterior';
  cielo.renderOrder = -1;
  return cielo;
}

/** Montañas nevadas alrededor, lejos: conos con la punta blanca (color por vértice). */
function crearMontanasLejanas(l: Ladera): THREE.Mesh {
  const azar = crearAzar(6602);
  const piezas: THREE.BufferGeometry[] = [];
  const roca = new THREE.Color(0x6f7d8c);
  const nieve = new THREE.Color(0xf4f8fc);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + entre(azar, -0.15, 0.15);
    const distancia = entre(azar, 330, 560);
    const alto = entre(azar, 180, 360);
    const g = new THREE.ConeGeometry(entre(azar, 90, 150), alto, 7, 6);
    const pos = g.attributes.position!;
    const colores = new Float32Array(pos.count * 3);
    const c = new THREE.Color();
    for (let v = 0; v < pos.count; v++) {
      // Un poco de relieve, y nieve de la mitad para arriba (con el borde irregular).
      const y = pos.getY(v);
      const t = y / alto + 0.5;
      if (t > 0.02 && t < 0.98) pos.setX(v, pos.getX(v) * entre(azar, 0.88, 1.12));
      c.copy(t > 0.52 + entre(azar, -0.08, 0.08) ? nieve : roca);
      colores.set([c.r, c.g, c.b], v * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(colores, 3));
    g.translate(Math.cos(a) * distancia, l.base - 60 + alto / 2, Math.sin(a) * distancia);
    piezas.push(g.toNonIndexed());
  }
  const m = new THREE.Mesh(mergeGeometries(piezas), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true }));
  m.name = 'montanas-lejanas';
  return m;
}

/** Los pinos de la explanada: dónde están y lo que chocan viene de las reglas (decisión 133). */
function crearPinos(l: Ladera): THREE.Group {
  const pinos = pinosLadera(l);
  const troncos = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.15, 0.22, 1.6, 6).translate(0, 0.8, 0), new THREE.MeshStandardMaterial({ color: 0x5a3c22, roughness: 1 }), pinos.length);
  const copa = mergeGeometries([0, 1, 2].map((k) => new THREE.ConeGeometry(COPA_PINO.radio - k * 0.35, 1.8, 7).translate(0, 2 + k * 1.1, 0)));
  const copas = new THREE.InstancedMesh(copa, new THREE.MeshStandardMaterial({ color: 0x2f5a3c, roughness: 1, flatShading: true }), pinos.length);
  const matriz = new THREE.Matrix4();
  const giro = new THREE.Quaternion();
  const eje = new THREE.Vector3(0, 1, 0);
  const sitio = new THREE.Vector3();
  const escala = new THREE.Vector3();
  pinos.forEach((p, i) => {
    matriz.compose(sitio.set(p.x, l.base, p.z), giro.setFromAxisAngle(eje, p.giro), escala.set(p.talla, p.talla * p.estira, p.talla));
    troncos.setMatrixAt(i, matriz);
    copas.setMatrixAt(i, matriz);
  });
  for (const m of [troncos, copas]) {
    m.instanceMatrix.needsUpdate = true;
    m.computeBoundingSphere();
    m.castShadow = true;
  }
  const grupo = new THREE.Group();
  grupo.name = 'pinos';
  grupo.add(troncos, copas);
  return grupo;
}

/** Nubes: grupos de bolas blancas aplastadas, lejos del camino y de la cámara. */
function crearNubes(l: Ladera): THREE.InstancedMesh {
  const azar = crearAzar(6604);
  const POR_NUBE = 6;
  const NUBES = 28;
  const nubes = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(1, 1),
    new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x9aa8b8, roughness: 1, flatShading: true }),
    NUBES * POR_NUBE,
  );
  const matriz = new THREE.Matrix4();
  const giro = new THREE.Quaternion();
  const p = new THREE.Vector3();
  const escala = new THREE.Vector3();
  let puestos = 0;
  for (let intento = 0; puestos < NUBES * POR_NUBE && intento < NUBES * 30; intento++) {
    const a = azar() * Math.PI * 2;
    const r = entre(azar, 70, 300);
    const centro = new THREE.Vector3(Math.cos(a) * r, entre(azar, l.base + 30, l.rellano + 90), Math.sin(a) * r);
    const { d, u } = aLocal(l, centro.x, centro.z);
    // Ni dentro de la montaña ni entre la cámara y la cara (por donde se sube).
    if (d > dCara(centro.y) - 5) continue;
    if (Math.abs(u) < 60 && d > -40) continue;
    const tam = entre(azar, 6, 14);
    for (let k = 0; k < POR_NUBE; k++) {
      p.set(centro.x + entre(azar, -1.6, 1.6) * tam, centro.y + entre(azar, -0.2, 0.3) * tam, centro.z + entre(azar, -1, 1) * tam);
      const t = tam * entre(azar, 0.5, 1);
      escala.set(t, t * 0.5, t * entre(azar, 0.7, 1));
      nubes.setMatrixAt(puestos++, matriz.compose(p, giro, escala));
    }
  }
  nubes.count = puestos;
  nubes.instanceMatrix.needsUpdate = true;
  nubes.computeBoundingSphere();
  nubes.name = 'nubes';
  return nubes;
}

export function crearMontana(l: Ladera, tex: TexturasMontana): THREE.Group {
  const grupo = new THREE.Group();
  grupo.name = 'montana';
  grupo.add(crearPasillo(l, tex), crearColina(l, tex), crearTerreno(l, tex), crearSalientes(l, tex));
  grupo.add(crearCielo(), crearMontanasLejanas(l), crearPinos(l), crearNubes(l));
  return grupo;
}
