/*
 * La subida de la PUERTA DE EUROPA que se ve (decisión 049): los SALIENTES
 * de la cara sur de la torre de la izquierda (plataformas de acero de las de
 * limpiar cristales: gris oscuro, la chapa de arriba clara y el canto
 * amarillo, para que se vea de un vistazo dónde se pisa), el PRETIL de la
 * azotea y, en medio de ella, EL PORTAL (idea I11).
 *
 * EL PORTAL es de diseño propio: un anillo de piedra oscura y metal, de pie
 * sobre una tarima, con nueve MARCAS triangulares alrededor, una por ciudad
 * del juego (con su inicial): las ya visitadas, encendidas en naranja; las
 * que faltan, apagadas. Dentro, una superficie que se arremolina (un shader
 * pequeño). Inspirado en las películas y series de anillos de viaje, sin
 * copiar ninguno: ni su nombre, ni sus símbolos, ni sus sonidos.
 *
 * Lo que se pisa y lo que choca sale de reglas/puerta.ts; esto solo dibuja.
 * Va dentro del grupo de Madrid (marco de Madrid, y = 0 la plaza).
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { SUELO_MADRID, TORRES } from '../reglas/madrid.ts';
import { AZOTEA, CIUDADES_PORTAL, PORTAL, TARIMA, Z_CARA, type Puerta } from '../reglas/puerta.ts';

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

/** Las iniciales de las ciudades, en una sola textura (una casilla por letra distinta). */
function texturaIniciales(letras: string[]): THREE.CanvasTexture {
  const tam = 128;
  const c = document.createElement('canvas');
  c.width = tam * letras.length;
  c.height = tam;
  const ctx = c.getContext('2d')!;
  ctx.font = `bold ${tam * 0.7}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  letras.forEach((l, i) => ctx.fillText(l, tam * i + tam / 2, tam / 2 + 6));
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

/** El Portal: la tarima, el anillo, las marcas de las ciudades y la superficie. `visitadas`: cuántas ciudades están encendidas. */
function crearPortal(visitadas: number): { grupo: THREE.Group; animar(t: number): void } {
  const grupo = new THREE.Group();
  grupo.name = 'portal';
  const H = TORRES.alto;
  const tarima = new THREE.Mesh(
    juntar([
      caja(TARIMA.x0, TARIMA.x1, H, H + PORTAL.tarima.alto, TARIMA.z0, TARIMA.z1),
      // Un escalón delante (por el lado de la subida), de media altura.
      caja(TARIMA.x0 + 2, TARIMA.x1 - 2, H, H + PORTAL.tarima.alto / 2, TARIMA.z0 - 0.8, TARIMA.z0),
    ]),
    new THREE.MeshStandardMaterial({ color: 0x8f969e, roughness: 0.8 }),
  );
  tarima.receiveShadow = tarima.castShadow = true;

  // El anillo, de pie (en el plano x-y), sobre la tarima.
  const R = PORTAL.radio + PORTAL.grueso / 2;
  const cy = H + PORTAL.tarima.alto + PORTAL.radio + PORTAL.grueso;
  const anillo = new THREE.Mesh(new THREE.TorusGeometry(R, PORTAL.grueso / 2, 18, 72), new THREE.MeshStandardMaterial({ color: 0x6b7682, roughness: 0.4, metalness: 0.5 }));
  // Un borde de dentro más claro (el canal por el que «corre» la energía).
  const borde = new THREE.Mesh(new THREE.TorusGeometry(PORTAL.radio + 0.06, 0.12, 8, 72), new THREE.MeshStandardMaterial({ color: 0x9fb3c8, roughness: 0.3, metalness: 0.8, emissive: 0x1d3c5a }));
  for (const m of [anillo, borde]) {
    m.position.set(PORTAL.x, cy, PORTAL.z);
    m.castShadow = true;
  }
  // Las patas que lo sujetan a la tarima.
  const patas = new THREE.Mesh(
    juntar([-1, 1].map((l) => caja(PORTAL.x + l * (R * 0.55) - 0.35, PORTAL.x + l * (R * 0.55) + 0.35, H + PORTAL.tarima.alto, cy - R * 0.7, PORTAL.z - 0.5, PORTAL.z + 0.5))),
    anillo.material,
  );

  // Las marcas: triángulos que salen del borde de fuera, uno por ciudad (desde arriba, en el sentido del reloj).
  const iniciales = [...new Set(CIUDADES_PORTAL.map((c) => c[0]!.toUpperCase()))];
  const encendidas: THREE.BufferGeometry[] = [];
  const apagadas: THREE.BufferGeometry[] = [];
  const letras: THREE.BufferGeometry[] = [];
  CIUDADES_PORTAL.forEach((ciudad, i) => {
    // Visto desde la subida (mirando a +z, la derecha es −x): en el sentido del reloj es ir hacia −x desde arriba.
    const a = Math.PI / 2 + (i / CIUDADES_PORTAL.length) * Math.PI * 2;
    const r = R + PORTAL.grueso / 2 + 0.35;
    const x = PORTAL.x + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    // Un prisma de 3 lados (triángulo) apuntando hacia el centro del anillo.
    const tri = new THREE.CylinderGeometry(0.85, 0.85, 0.5, 3).rotateX(Math.PI / 2).rotateZ(a + Math.PI / 2).translate(x, y, PORTAL.z);
    (i < visitadas ? encendidas : apagadas).push(tri);
    // La inicial, delante de la marca (mirando a la subida, −z).
    const l = new THREE.PlaneGeometry(0.85, 0.85).rotateY(Math.PI).translate(x, y, PORTAL.z - 0.27);
    const k = iniciales.indexOf(ciudad[0]!.toUpperCase());
    const uv = l.attributes.uv!;
    for (let j = 0; j < uv.count; j++) uv.setX(j, (k + uv.getX(j)) / iniciales.length);
    letras.push(l);
  });
  const luz = new THREE.Mesh(juntar(encendidas), new THREE.MeshStandardMaterial({ color: 0xff9a2e, emissive: 0xff7a00, emissiveIntensity: 1.4, roughness: 0.4 }));
  const sinLuz = new THREE.Mesh(juntar(apagadas), new THREE.MeshStandardMaterial({ color: 0x4a4f55, roughness: 0.6, metalness: 0.4 }));
  const textoIniciales = new THREE.Mesh(juntar(letras), new THREE.MeshBasicMaterial({ map: texturaIniciales(iniciales), transparent: true, depthWrite: false }));

  const superficie = crearSuperficie(PORTAL.radio);
  superficie.malla.position.set(PORTAL.x, cy, PORTAL.z);
  grupo.add(tarima, anillo, borde, patas, luz, sinLuz, textoIniciales, superficie.malla);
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
