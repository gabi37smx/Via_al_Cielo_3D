/*
 * La subida de la PUERTA DE EUROPA que se ve (decisión 049): los SALIENTES
 * de la cara sur de la torre de la izquierda (plataformas de acero de las de
 * limpiar cristales: gris oscuro, la chapa de arriba clara y el canto
 * amarillo, para que se vea de un vistazo dónde se pisa), el PRETIL de la
 * azotea y, en medio de ella, EL PORTAL (idea I11).
 *
 * EL PORTAL es de diseño propio: un anillo de piedra oscura y metal, alto
 * en sus dos soportes de acero, al que se sube por una RAMPA hasta una
 * pasarela que lo cruza (decisión 050), con nueve MARCAS triangulares
 * en un arco que deja libre el hueco de abajo (lo que tapa la rampa), una por
 * ciudad del juego en el orden del 2D, por tandas de 9 (con su inicial): las
 * ya visitadas, encendidas en naranja; las que faltan, apagadas. Dentro, una superficie que se arremolina (un shader
 * pequeño). Inspirado en las películas y series de anillos de viaje, sin
 * copiar ninguno: ni su nombre, ni sus símbolos, ni sus sonidos.
 *
 * Lo que se pisa y lo que choca sale de reglas/puerta.ts; esto solo dibuja.
 * Va dentro del grupo de Madrid (marco de Madrid, y = 0 la plaza).
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { SUELO_MADRID, TORRES } from '../reglas/madrid.ts';
import { AZOTEA, BARANDILLA_PORTAL, CENTRO_ANILLO, PASARELA, PORTAL, RAMPA, SOPORTE_PORTAL, SOPORTES_PORTAL, Z_CARA, anguloMarca, marcasPortal, type Puerta } from '../reglas/puerta.ts';

function juntar(piezas: THREE.BufferGeometry[]): THREE.BufferGeometry {
  return mergeGeometries(piezas.map((g) => (g.index ? g.toNonIndexed() : g)));
}

/** Una caja por sus esquinas (x0..x1, y0..y1, z0..z1). */
function caja(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): THREE.BufferGeometry {
  return new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
}

/** Los salientes de la cara: el cuerpo de acero (metido un poco en la cara), la chapa clara de arriba y el canto amarillo. */
function crearSalientes(p: Puerta): THREE.Group {
  const grupo = new THREE.Group();
  grupo.name = 'salientes-puerta';
  const cuerpos: THREE.BufferGeometry[] = [];
  const chapas: THREE.BufferGeometry[] = [];
  const cantos: THREE.BufferGeometry[] = [];
  for (const s of p.salientes) {
    const h = s.y - SUELO_MADRID;
    const x0 = s.u - s.ancho / 2;
    const x1 = s.u + s.ancho / 2;
    const z0 = Z_CARA - s.fondo;
    cuerpos.push(caja(x0, x1, h - s.grosor, h - 0.05, z0, Z_CARA + 0.3));
    chapas.push(caja(x0, x1, h - 0.05, h, z0 + 0.12, Z_CARA + 0.3));
    cantos.push(caja(x0, x1, h - 0.16, h, z0, z0 + 0.12));
  }
  const pintar = (piezas: THREE.BufferGeometry[], m: THREE.Material) => {
    const malla = new THREE.Mesh(juntar(piezas), m);
    malla.castShadow = malla.receiveShadow = true;
    grupo.add(malla);
  };
  pintar(cuerpos, new THREE.MeshStandardMaterial({ color: 0x55606b, roughness: 0.45, metalness: 0.6 }));
  pintar(chapas, new THREE.MeshStandardMaterial({ color: 0xe4e7ea, roughness: 0.55, metalness: 0.2 }));
  pintar(cantos, new THREE.MeshStandardMaterial({ color: 0xf2c200, roughness: 0.5, emissive: 0x3a2e00 }));
  return grupo;
}

/** El pretil de la azotea por los lados norte, este y oeste (el sur, el de la subida, abierto). */
function crearPretil(): THREE.Mesh {
  const H = TORRES.alto;
  const a = AZOTEA;
  const G = 0.35;
  const alto = 1.1;
  const m = new THREE.Mesh(
    juntar([caja(a.x0, a.x1, H, H + alto, a.z1 - G, a.z1), caja(a.x0, a.x0 + G, H, H + alto, a.z0, a.z1), caja(a.x1 - G, a.x1, H, H + alto, a.z0, a.z1)]),
    new THREE.MeshStandardMaterial({ color: 0xe9ecef, roughness: 0.5, metalness: 0.2 }),
  );
  m.castShadow = m.receiveShadow = true;
  return m;
}

/**
 * Lo que se lee en cada marca (una casilla por marca, en una sola textura); si
 * no cabe, la letra se encoge. Las `encendidas` primeras, en oscuro (sobre el
 * naranja se lee mejor); las apagadas, en blanco.
 */
function texturaMarcas(marcas: readonly string[], encendidas: number): THREE.CanvasTexture {
  const tam = 112;
  const c = document.createElement('canvas');
  c.width = tam * marcas.length;
  c.height = tam;
  const ctx = c.getContext('2d')!;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  marcas.forEach((m, i) => {
    ctx.fillStyle = i < encendidas ? '#3a1a00' : '#ffffff';
    let fuente = tam * 0.62;
    ctx.font = `bold ${fuente}px system-ui, sans-serif`;
    const ancho = ctx.measureText(m).width;
    if (ancho > tam * 0.62) fuente *= (tam * 0.62) / ancho;
    ctx.font = `bold ${fuente}px system-ui, sans-serif`;
    ctx.fillText(m, tam * i + tam / 2, tam / 2 + 4);
  });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** La superficie de dentro del anillo: un remolino azul y turquesa que se mueve (shader). */
function crearSuperficie(radio: number): { malla: THREE.Mesh; tiempo: { value: number } } {
  const tiempo = { value: 0 };
  const malla = new THREE.Mesh(
    new THREE.CircleGeometry(radio, 64),
    new THREE.ShaderMaterial({
      uniforms: { tiempo },
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        uniform float tiempo;
        varying vec2 vUv;
        void main() {
          vec2 p = vUv * 2.0 - 1.0;
          float r = length(p);
          float a = atan(p.y, p.x);
          // Ondas en espiral que van hacia dentro.
          float ondas = sin(a * 3.0 + r * 14.0 - tiempo * 3.0) * 0.5 + 0.5;
          float brillo = sin(r * 22.0 - tiempo * 5.0) * 0.5 + 0.5;
          vec3 hondo = vec3(0.05, 0.18, 0.45);
          vec3 claro = vec3(0.35, 0.85, 1.0);
          vec3 color = mix(hondo, claro, ondas * 0.6 + brillo * 0.25);
          color += vec3(0.6, 0.9, 1.0) * smoothstep(0.75, 1.0, r) * 0.6;
          float alfa = 0.88 - smoothstep(0.96, 1.0, r) * 0.88;
          gl_FragColor = vec4(color, alfa);
          #include <colorspace_fragment>
        }`,
    }),
  );
  return { malla, tiempo };
}

/** Una losa inclinada: la rampa, de la azotea (z0, abajo) a la pasarela (z1, arriba); `y0`: la azotea. */
function losaRampa(y0: number, grosor: number): THREE.BufferGeometry {
  const { x0, x1, z0, z1 } = RAMPA;
  const alto = PORTAL.pasarela.alto;
  const largo = z1 - z0;
  const angulo = Math.atan2(alto, largo);
  // Arriba de la losa, a ras de lo que se pisa (reglas/puerta.ts: alturaRampaPortal).
  const nY = Math.cos(angulo);
  const nZ = -Math.sin(angulo);
  return new THREE.BoxGeometry(x1 - x0, grosor, Math.hypot(alto, largo))
    .rotateX(-angulo)
    .translate((x0 + x1) / 2, y0 + alto / 2 - (nY * grosor) / 2, (z0 + z1) / 2 - (nZ * grosor) / 2);
}

/**
 * La rampa y la pasarela (como en el dibujo de Gabi): losas de chapa gris con
 * franjas amarillas en los bordes, barandillas a los lados y en el fondo del
 * balcón, y debajo, los pilares que las sostienen.
 */
function crearRampa(): THREE.Group {
  const grupo = new THREE.Group();
  grupo.name = 'rampa-portal';
  const H = TORRES.alto;
  const alto = PORTAL.pasarela.alto;
  const G = 0.25;
  const P = PASARELA;
  const losas = new THREE.Mesh(
    juntar([losaRampa(H, G), caja(P.x0, P.x1, H + alto - G, H + alto, P.z0, P.z1)]),
    new THREE.MeshStandardMaterial({ color: 0x7d8690, roughness: 0.7, metalness: 0.4 }),
  );
  losas.castShadow = losas.receiveShadow = true;

  // Lo alto de lo que se pisa en z (y = 0 la azotea).
  const alturaEn = (z: number) => Math.min(Math.max(((z - RAMPA.z0) / (RAMPA.z1 - RAMPA.z0)) * alto, 0), alto);
  // Las barandillas: un pasamanos a cada lado (cortado donde pasa el anillo) y postes cada 1,5 m.
  const B = BARANDILLA_PORTAL;
  const metal: THREE.BufferGeometry[] = [];
  const hueco = { z0: PORTAL.z - PORTAL.grueso / 2 - 0.1, z1: PORTAL.z + PORTAL.grueso / 2 + 0.1 };
  for (const x of [P.x0 + 0.06, P.x1 - 0.06]) {
    // El pasamanos de la rampa, inclinado como ella.
    const ya = H + B;
    const yb = H + alto + B;
    const largo = Math.hypot(RAMPA.z1 - RAMPA.z0, alto);
    metal.push(
      new THREE.BoxGeometry(0.08, 0.08, largo)
        .rotateX(-Math.atan2(alto, RAMPA.z1 - RAMPA.z0))
        .translate(x, (ya + yb) / 2, (RAMPA.z0 + RAMPA.z1) / 2),
    );
    // El de la pasarela, recto, con el hueco del anillo.
    metal.push(caja(x - 0.04, x + 0.04, H + alto + B - 0.04, H + alto + B + 0.04, P.z0, hueco.z0));
    metal.push(caja(x - 0.04, x + 0.04, H + alto + B - 0.04, H + alto + B + 0.04, hueco.z1, P.z1));
    for (let z = RAMPA.z0 + 0.05; z <= P.z1; z += 1.5) {
      if (z > hueco.z0 - 0.1 && z < hueco.z1 + 0.1) continue;
      const y = H + alturaEn(z);
      metal.push(caja(x - 0.04, x + 0.04, y, y + B, z - 0.04, z + 0.04));
    }
    metal.push(caja(x - 0.04, x + 0.04, H + alto, H + alto + B, P.z1 - 0.1, P.z1 - 0.02));
  }
  // El fondo del balcón, cerrado (pasamanos y una barra a media altura).
  metal.push(caja(P.x0, P.x1, H + alto + B - 0.04, H + alto + B + 0.04, P.z1 - 0.1, P.z1 - 0.02));
  metal.push(caja(P.x0, P.x1, H + alto + B / 2 - 0.03, H + alto + B / 2 + 0.03, P.z1 - 0.1, P.z1 - 0.02));
  const barandillas = new THREE.Mesh(juntar(metal), new THREE.MeshStandardMaterial({ color: 0xc9d0d6, roughness: 0.35, metalness: 0.8 }));
  barandillas.castShadow = true;

  // Franjas amarillas en los dos bordes (se ve por dónde se anda) y en el arranque de la rampa.
  const franjas: THREE.BufferGeometry[] = [];
  const ancho = P.x1 - P.x0;
  for (const x of [P.x0 + 0.14, P.x1 - 0.14]) {
    franjas.push(caja(x - 0.06, x + 0.06, H + alto, H + alto + 0.01, P.z0, P.z1));
    // La losa de la rampa, fina y estrechada a una franja junto al borde.
    franjas.push(losaRampa(H + 0.01, 0.02).translate(-(P.x0 + P.x1) / 2, 0, 0).scale(0.12 / ancho, 1, 1).translate(x, 0, 0));
  }
  franjas.push(caja(P.x0, P.x1, H, H + 0.03, RAMPA.z0 - 0.4, RAMPA.z0));
  const amarillo = new THREE.Mesh(juntar(franjas), new THREE.MeshStandardMaterial({ color: 0xf2c200, roughness: 0.5, emissive: 0x3a2e00 }));

  // Los pilares de debajo: un par cada 3 m donde la losa ya va alta, y dos al fondo del balcón.
  const pilares: THREE.BufferGeometry[] = [];
  const pilar = (x: number, z: number, y: number) => caja(x - 0.12, x + 0.12, H, H + y, z - 0.12, z + 0.12);
  for (let z = RAMPA.z0 + 4; z <= P.z1 - 0.3; z += 3) {
    if (z > hueco.z0 - 0.4 && z < hueco.z1 + 0.4) continue;
    for (const x of [P.x0 + 0.25, P.x1 - 0.25]) pilares.push(pilar(x, z, alturaEn(z) - G));
  }
  for (const x of [P.x0 + 0.25, P.x1 - 0.25]) pilares.push(pilar(x, P.z1 - 0.25, alto - G));
  const columnas = new THREE.Mesh(juntar(pilares), new THREE.MeshStandardMaterial({ color: 0x55606b, roughness: 0.45, metalness: 0.6 }));
  columnas.castShadow = true;

  grupo.add(losas, barandillas, amarillo, columnas);
  return grupo;
}

/** El Portal: la rampa, el anillo en sus soportes, las marcas de las ciudades y la superficie. `visitadas`: cuántas ciudades están encendidas. */
function crearPortal(visitadas: number): { grupo: THREE.Group; animar(t: number): void } {
  const grupo = new THREE.Group();
  grupo.name = 'portal';
  const H = TORRES.alto;

  // El anillo, de pie (en el plano x-y), alto: el borde de dentro, a ras de la pasarela.
  const R = PORTAL.radio + PORTAL.grueso / 2;
  const fuera = R + PORTAL.grueso / 2;
  const cy = H + CENTRO_ANILLO;
  const anillo = new THREE.Mesh(new THREE.TorusGeometry(R, PORTAL.grueso / 2, 18, 72), new THREE.MeshStandardMaterial({ color: 0x6b7682, roughness: 0.4, metalness: 0.5 }));
  // Un borde de dentro más claro (el canal por el que «corre» la energía).
  const borde = new THREE.Mesh(new THREE.TorusGeometry(PORTAL.radio + 0.06, 0.12, 8, 72), new THREE.MeshStandardMaterial({ color: 0x9fb3c8, roughness: 0.3, metalness: 0.8, emissive: 0x1d3c5a }));
  for (const m of [anillo, borde]) {
    m.position.set(PORTAL.x, cy, PORTAL.z);
    m.castShadow = true;
  }

  // Los SOPORTES: dos patas de acero desde la azotea hasta el anillo, abajo a cada lado
  // (a 40° del punto más bajo, entre las marcas), con su zapata de hormigón y un
  // travesaño que las une por detrás.
  const piezas: THREE.BufferGeometry[] = [];
  const zapatas: THREE.BufferGeometry[] = [];
  const xPata = SOPORTE_PORTAL.dx;
  const yPata = cy - Math.cos(SOPORTE_PORTAL.angulo) * (fuera - 0.15);
  for (const z of SOPORTES_PORTAL) {
    const x = (z.x0 + z.x1) / 2;
    piezas.push(caja(x - 0.3, x + 0.3, H, yPata + 0.3, PORTAL.z - 0.4, PORTAL.z + 0.4));
    zapatas.push(caja(z.x0, z.x1, H, H + 0.3, z.z0, z.z1));
  }
  piezas.push(caja(PORTAL.x - xPata, PORTAL.x + xPata, H + 0.9, H + 1.2, PORTAL.z + 0.4, PORTAL.z + 0.65));
  const soportes = new THREE.Mesh(juntar(piezas), new THREE.MeshStandardMaterial({ color: 0x4a535c, roughness: 0.45, metalness: 0.65 }));
  const hormigon = new THREE.Mesh(juntar(zapatas), new THREE.MeshStandardMaterial({ color: 0x9a9ea3, roughness: 0.9 }));
  soportes.castShadow = hormigon.receiveShadow = true;

  // Las marcas: triángulos que salen del borde de fuera, una por ciudad de la tanda,
  // en un arco que deja libre abajo lo que tapa la rampa (reglas/puerta.ts: anguloMarca).
  const tanda = marcasPortal(visitadas);
  const marcas = tanda.ciudades.map((c) => c?.marca ?? '');
  const encendidas: THREE.BufferGeometry[] = [];
  const apagadas: THREE.BufferGeometry[] = [];
  const letras: THREE.BufferGeometry[] = [];
  tanda.ciudades.forEach((_, i) => {
    const a = anguloMarca(i);
    const r = fuera + 0.35;
    const x = PORTAL.x + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    // Un prisma de 3 lados (triángulo) apuntando hacia el centro del anillo.
    const tri = new THREE.CylinderGeometry(0.85, 0.85, 0.5, 3).rotateX(Math.PI / 2).rotateZ(a + Math.PI / 2).translate(x, y, PORTAL.z);
    (i < tanda.encendidas ? encendidas : apagadas).push(tri);
    // Lo que se lee, delante de la marca (mirando a la subida, −z).
    const l = new THREE.PlaneGeometry(0.85, 0.85).rotateY(Math.PI).translate(x, y, PORTAL.z - 0.27);
    const uv = l.attributes.uv!;
    for (let j = 0; j < uv.count; j++) uv.setX(j, (i + uv.getX(j)) / marcas.length);
    letras.push(l);
  });
  const luz = new THREE.Mesh(encendidas.length ? juntar(encendidas) : new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ color: 0xff9a2e, emissive: 0xff7a00, emissiveIntensity: 1.4, roughness: 0.4 }));
  const sinLuz = new THREE.Mesh(apagadas.length ? juntar(apagadas) : new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ color: 0x4a4f55, roughness: 0.6, metalness: 0.4 }));
  const textoMarcas = new THREE.Mesh(juntar(letras), new THREE.MeshBasicMaterial({ map: texturaMarcas(marcas, tanda.encendidas), transparent: true, depthWrite: false }));

  const superficie = crearSuperficie(PORTAL.radio);
  superficie.malla.position.set(PORTAL.x, cy, PORTAL.z);
  grupo.add(crearRampa(), anillo, borde, soportes, hormigon, luz, sinLuz, textoMarcas, superficie.malla);
  return {
    grupo,
    animar(t) {
      superficie.tiempo.value = t;
    },
  };
}

export function crearSubidaPuerta(p: Puerta): { grupo: THREE.Group; animar(t: number): void } {
  const grupo = new THREE.Group();
  grupo.name = 'subida-puerta';
  // Valencia y Madrid ya están visitadas al llegar aquí.
  const portal = crearPortal(2);
  grupo.add(crearSalientes(p), crearPretil(), portal.grupo);
  return { grupo, animar: portal.animar };
}
