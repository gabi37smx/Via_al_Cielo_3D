/*
 * La ESTACIÓN de tren de Valencia (decisión 046), adonde se baja en
 * paracaídas desde el Palau: la explanada con la diana para aterrizar, el
 * andén con su marquesina, la vía con el tren a Madrid esperando y el
 * edificio de ladrillo con su rótulo. Diseño propio (no es ninguna estación
 * real). Lo que se pisa y lo que choca sale de reglas/valencia.ts; esto solo
 * dibuja. Va dentro del grupo de Valencia (marco de Valencia, y = 0 el suelo).
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { COLUMNAS_ESTACION, ESTACION } from '../reglas/valencia.ts';
import { crearTexturaRoca, materialRoca } from './texturas.ts';

const E = ESTACION;

function juntar(piezas: THREE.BufferGeometry[]): THREE.BufferGeometry {
  return mergeGeometries(piezas.map((g) => (g.index ? g.toNonIndexed() : g)));
}

/** Una caja por sus esquinas (x0..x1, y0..y1, z0..z1). */
function caja(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): THREE.BufferGeometry {
  return new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
}

/** Un rótulo pintado en canvas: letras blancas sobre `fondo`. */
function rotulo(texto: string, fondo: string, ancho = 1024, alto = 160): THREE.CanvasTexture {
  const lienzo = document.createElement('canvas');
  lienzo.width = ancho;
  lienzo.height = alto;
  const ctx = lienzo.getContext('2d')!;
  ctx.fillStyle = fondo;
  ctx.fillRect(0, 0, ancho, alto);
  ctx.strokeStyle = '#f4efe4';
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, ancho - 20, alto - 20);
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold ${Math.round(alto * 0.5)}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(texto, ancho / 2, alto / 2 + 4);
  const t = new THREE.CanvasTexture(lienzo);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** La diana: anillos blancos y naranjas en el suelo (se pinta en canvas, una sola losa). */
function crearDiana(): THREE.Mesh {
  const lienzo = document.createElement('canvas');
  lienzo.width = lienzo.height = 512;
  const ctx = lienzo.getContext('2d')!;
  const colores = ['#ffffff', '#f07a00', '#ffffff', '#f07a00', '#ffffff'];
  colores.forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(256, 256, 256 - i * 50, 0, Math.PI * 2);
    ctx.fill();
  });
  // La cruz del centro.
  ctx.fillStyle = '#f07a00';
  ctx.fillRect(236, 196, 40, 120);
  ctx.fillRect(196, 236, 120, 40);
  const t = new THREE.CanvasTexture(lienzo);
  t.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.MeshStandardMaterial({ map: t, transparent: true, alphaTest: 0.5, roughness: 0.8 });
  material.polygonOffset = true;
  material.polygonOffsetFactor = material.polygonOffsetUnits = -4;
  const d = new THREE.Mesh(new THREE.PlaneGeometry(E.diana.radio * 2, E.diana.radio * 2).rotateX(-Math.PI / 2), material);
  d.position.set(E.diana.x, 0.1, E.diana.z);
  d.receiveShadow = true;
  return d;
}

/**
 * El tren a Madrid, parado en la vía: cuatro coches blancos con una franja
 * naranja y las ventanas oscuras, con morro en las dos puntas.
 */
function crearTren(): THREE.Group {
  const grupo = new THREE.Group();
  grupo.name = 'tren';
  const t = E.tren;
  const ancho = t.z1 - t.z0;
  const alto = E.altoTren;
  const zc = (t.z0 + t.z1) / 2;
  const N = 4;
  const hueco = 1.2;
  const largo = (t.x1 - t.x0 - hueco * (N - 1)) / N;
  const blanco: THREE.BufferGeometry[] = [];
  const naranja: THREE.BufferGeometry[] = [];
  const oscuro: THREE.BufferGeometry[] = [];
  const BAJO = 0.55; // la falda: tapa las ruedas
  for (let i = 0; i < N; i++) {
    const x0 = t.x0 + i * (largo + hueco);
    const x1 = x0 + largo;
    // Los coches de las puntas se estrechan hacia el morro (lo que falta, lo pone el morro).
    const morroIzq = i === 0 ? 6 : 0;
    const morroDer = i === N - 1 ? 6 : 0;
    blanco.push(caja(x0 + morroIzq, x1 - morroDer, BAJO, alto, t.z0, t.z1));
    naranja.push(caja(x0 + morroIzq - 0.01, x1 - morroDer + 0.01, 0.9, 1.35, t.z0 - 0.02, t.z1 + 0.02));
    // Las ventanas: una banda oscura a cada lado, con pilares blancos (se ven como ventanas).
    for (let x = x0 + morroIzq + 1.2; x < x1 - morroDer - 1.6; x += 2.2) oscuro.push(caja(x, x + 1.7, 2.1, 3.15, t.z0 - 0.03, t.z1 + 0.03));
    // Puertas (una por lado y coche) y el fuelle entre coches.
    oscuro.push(caja(x0 + morroIzq + largo / 2 - 0.6 - morroIzq / 2, x0 + morroIzq + largo / 2 + 0.6 - morroIzq / 2, 0.7, 3.3, t.z0 - 0.025, t.z1 + 0.025));
    if (i < N - 1) oscuro.push(caja(x1, x1 + hueco, 0.8, alto - 0.4, zc - ancho * 0.4, zc + ancho * 0.4));
    // El morro: una caja que se estrecha y baja hacia la punta.
    for (const [lado, desde, hasta] of [
      [-1, x0, x0 + morroIzq],
      [1, x1 - morroDer, x1],
    ] as const) {
      if (hasta - desde <= 0) continue;
      const g = new THREE.BoxGeometry(hasta - desde, alto - BAJO, ancho, 8, 1, 1);
      const p = g.attributes.position!;
      for (let k = 0; k < p.count; k++) {
        // u: 0 donde empieza el morro, 1 en la punta.
        const u = lado > 0 ? (p.getX(k) + (hasta - desde) / 2) / (hasta - desde) : 1 - (p.getX(k) + (hasta - desde) / 2) / (hasta - desde);
        const arriba = p.getY(k) > 0;
        const curva = u * u;
        if (arriba) p.setY(k, p.getY(k) - curva * (alto - BAJO) * 0.62);
        p.setZ(k, p.getZ(k) * (1 - curva * 0.35));
      }
      g.computeVertexNormals();
      g.translate((desde + hasta) / 2, BAJO + (alto - BAJO) / 2, zc);
      blanco.push(g);
      // El parabrisas: una franja oscura inclinada, sobre el morro.
      const cristal = new THREE.BoxGeometry(2.2, 0.08, ancho * 0.8);
      cristal.rotateZ(lado * -0.5);
      cristal.translate(lado > 0 ? desde + 1.7 : hasta - 1.7, alto - 0.75, zc);
      oscuro.push(cristal);
    }
  }
  const pintar = (piezas: THREE.BufferGeometry[], m: THREE.Material) => {
    const malla = new THREE.Mesh(juntar(piezas), m);
    malla.castShadow = malla.receiveShadow = true;
    grupo.add(malla);
  };
  pintar(blanco, new THREE.MeshStandardMaterial({ color: 0xf4f6f8, roughness: 0.35, metalness: 0.2 }));
  pintar(naranja, new THREE.MeshStandardMaterial({ color: 0xf07a00, roughness: 0.45 }));
  pintar(oscuro, new THREE.MeshStandardMaterial({ color: 0x1d2633, roughness: 0.15, metalness: 0.4 }));
  return grupo;
}

/** La vía: balasto, traviesas y dos raíles, de punta a punta de la estación. */
function crearVia(): THREE.Group {
  const grupo = new THREE.Group();
  grupo.name = 'via';
  const x0 = E.anden.x0 - 120;
  const x1 = E.edificio.x0 - 1;
  const z = E.zVia;
  const balasto = new THREE.Mesh(caja(x0, x1, 0, 0.12, z - 3, E.anden.z0 + 0.2), new THREE.MeshStandardMaterial({ color: 0x6f6a63, roughness: 1 }));
  balasto.receiveShadow = true;
  const traviesas: THREE.BufferGeometry[] = [];
  for (let x = x0 + 0.5; x < x1; x += 1.2) traviesas.push(caja(x, x + 0.3, 0.12, 0.24, z - 1.3, z + 1.3));
  const railes = juntar([caja(x0, x1, 0.24, 0.4, z - 0.79, z - 0.65), caja(x0, x1, 0.24, 0.4, z + 0.65, z + 0.79)]);
  const madera = new THREE.Mesh(juntar(traviesas), new THREE.MeshStandardMaterial({ color: 0x5a4636, roughness: 0.9 }));
  const acero = new THREE.Mesh(railes, new THREE.MeshStandardMaterial({ color: 0xaab0b6, roughness: 0.3, metalness: 0.8 }));
  for (const m of [madera, acero]) m.receiveShadow = true;
  grupo.add(balasto, madera, acero);
  return grupo;
}

export function crearEstacion(): THREE.Group {
  const grupo = new THREE.Group();
  grupo.name = 'estacion';
  const a = E.anden;

  // La explanada (piedra clara, como la plaza del Palau) y la diana.
  const piedra = crearTexturaRoca({ oscuro: '#d6cfc0', claro: '#f2eee5', semilla: 47, relieve: 1 });
  const explanada = new THREE.PlaneGeometry(a.x1 - a.x0 + 70, 46).rotateX(-Math.PI / 2).translate((a.x0 + E.edificio.x1) / 2, 0.05, a.z1 + 21);
  const suelo = new THREE.Mesh(explanada, materialRoca(piedra, 40, 6));
  suelo.material.polygonOffset = true;
  suelo.material.polygonOffsetFactor = suelo.material.polygonOffsetUnits = -2;
  suelo.receiveShadow = true;
  grupo.add(suelo, crearDiana());

  // El andén: hormigón con la raya amarilla junto a la vía.
  const anden = new THREE.Mesh(caja(a.x0, a.x1, 0, E.altoAnden, a.z0, a.z1), materialRoca(crearTexturaRoca({ oscuro: '#c4bfb5', claro: '#e2ddd3', semilla: 48, relieve: 1 }), 30, 2));
  anden.receiveShadow = anden.castShadow = true;
  const raya = new THREE.Mesh(caja(a.x0, a.x1, E.altoAnden, E.altoAnden + 0.02, a.z0 + 0.4, a.z0 + 0.75), new THREE.MeshStandardMaterial({ color: 0xf2c200, roughness: 0.6 }));
  grupo.add(anden, raya);

  // La marquesina: un tejado blanco sobre columnas, algo más ancho que el andén (cubre medio tren).
  const H = E.altoMarquesina;
  const tejado = new THREE.Mesh(caja(a.x0 + 4, a.x1 - 4, H, H + 0.35, E.tren.z0 + 1, a.z1 + 1.5), new THREE.MeshStandardMaterial({ color: 0xf2f2ef, roughness: 0.5 }));
  tejado.castShadow = tejado.receiveShadow = true;
  const columnas = juntar(COLUMNAS_ESTACION.map((c) => new THREE.CylinderGeometry(0.22, 0.28, H - E.altoAnden, 10).translate(c.x, E.altoAnden + (H - E.altoAnden) / 2, c.z)));
  const pilares = new THREE.Mesh(columnas, new THREE.MeshStandardMaterial({ color: 0x3a4a5a, roughness: 0.4, metalness: 0.6 }));
  pilares.castShadow = true;
  grupo.add(tejado, pilares);

  // El panel del andén: «MADRID» sobre dos patas, mirando a la explanada.
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(6, 0.95), new THREE.MeshBasicMaterial({ map: rotulo('→ MADRID', '#1d3557') }));
  panel.position.set((a.x0 + a.x1) / 2, H - 1.1, a.z1 - 0.4);
  const panelAtras = panel.clone();
  panelAtras.rotation.y = Math.PI;
  panelAtras.position.z -= 0.02;
  grupo.add(panel, panelAtras);

  grupo.add(crearVia(), crearTren());

  // El edificio: ladrillo con un friso blanco y el rótulo, mirando al andén y a la explanada.
  const ed = E.edificio;
  const ladrillo = crearTexturaRoca({ oscuro: '#a5482a', claro: '#cf6a3f', semilla: 49, relieve: 1 });
  const cuerpo = new THREE.Mesh(caja(ed.x0, ed.x1, 0, E.altoEdificio, ed.z0, ed.z1), materialRoca(ladrillo, 8, 4));
  cuerpo.castShadow = cuerpo.receiveShadow = true;
  const blanco = new THREE.MeshStandardMaterial({ color: 0xf4efe4, roughness: 0.6 });
  const friso = new THREE.Mesh(
    juntar([
      caja(ed.x0 - 0.3, ed.x1 + 0.3, E.altoEdificio - 1.2, E.altoEdificio + 0.4, ed.z0 - 0.3, ed.z1 + 0.3),
      caja(ed.x0 - 0.2, ed.x1 + 0.2, 0, 0.8, ed.z0 - 0.2, ed.z1 + 0.2),
      // Las torrecillas de las esquinas de la fachada.
      caja(ed.x0 - 0.5, ed.x0 + 2.5, 0, E.altoEdificio + 3, ed.z1 - 2.5, ed.z1 + 0.5),
      caja(ed.x1 - 2.5, ed.x1 + 0.5, 0, E.altoEdificio + 3, ed.z1 - 2.5, ed.z1 + 0.5),
    ]),
    blanco,
  );
  friso.castShadow = true;
  // Ventanales y la puerta (oscuros, con arco imitado por su altura).
  const huecos: THREE.BufferGeometry[] = [];
  for (let x = ed.x0 + 5; x < ed.x1 - 4; x += 6) huecos.push(caja(x, x + 3, 3, 10, ed.z1, ed.z1 + 0.06));
  for (let z = ed.z0 + 4; z < ed.z1 - 4; z += 6) huecos.push(caja(ed.x0 - 0.06, ed.x0, 3, 10, z, z + 3));
  const cristal = new THREE.Mesh(juntar(huecos), new THREE.MeshStandardMaterial({ color: 0x2a3a4a, roughness: 0.15, metalness: 0.5 }));
  const letrero = rotulo('ESTACIÓ · VALÈNCIA', '#7a2e17');
  const fachada = new THREE.Mesh(new THREE.PlaneGeometry(26, 2.6), new THREE.MeshBasicMaterial({ map: letrero }));
  fachada.position.set((ed.x0 + ed.x1) / 2, E.altoEdificio - 3, ed.z1 + 0.08);
  const lado = new THREE.Mesh(new THREE.PlaneGeometry(26, 2.6), new THREE.MeshBasicMaterial({ map: letrero }));
  lado.rotation.y = -Math.PI / 2;
  lado.position.set(ed.x0 - 0.08, E.altoEdificio - 3, (ed.z0 + ed.z1) / 2);
  grupo.add(cuerpo, friso, cristal, fachada, lado);
  return grupo;
}
