/*
 * La ESTACIÓN de tren de Valencia (decisión 046), adonde se baja en
 * paracaídas desde el Palau: la explanada con la diana para aterrizar, el
 * andén con su marquesina, la vía (el tren a Madrid, mundo/tren.ts) y el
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
export function rotulo(texto: string, fondo: string, ancho = 1024, alto = 160): THREE.CanvasTexture {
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
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(6, 0.95), new THREE.MeshBasicMaterial({ map: rotulo('← MADRID', '#1d3557') }));
  panel.position.set((a.x0 + a.x1) / 2, H - 1.1, a.z1 - 0.4);
  // Por detrás (desde la vía), la flecha al revés: sigue señalando hacia donde sale el tren.
  const panelAtras = new THREE.Mesh(panel.geometry, new THREE.MeshBasicMaterial({ map: rotulo('MADRID →', '#1d3557') }));
  panelAtras.position.copy(panel.position);
  panelAtras.rotation.y = Math.PI;
  panelAtras.position.z -= 0.02;
  grupo.add(panel, panelAtras);

  // El tren (mundo/tren.ts) va suelto en la escena: sale de aquí hacia Madrid.
  grupo.add(crearVia());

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
