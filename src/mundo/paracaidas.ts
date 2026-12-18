/*
 * El PARACAÍDAS que se ve (decisión 046): plegado, una mochila a la espalda;
 * abierto, una vela de cajones en arco, con sus cuerdas hasta los hombros.
 * La vela lleva LA SENYERA (decisión 091; Gabi: «los colores son flojillos,
 * podría ser la senyera, un guiño a que soy valenciano y nos gusta la
 * terreta, y algún letrero del juego»): la franja azul con sus adornos
 * dorados, la tira roja con sus perlas y las cuatro barras rojas sobre
 * amarillo, con «VIA AL CEL» encima. Al abrirse se despliega en medio segundo. Cuándo está
 * puesto o abierto lo dice control.ts; esto solo dibuja.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Paracaidas } from '../jugador/control.ts';
import { esTactil } from '../nucleo/dispositivo.ts';

/** Medidas de la vela (m): de punta a punta, de delante atrás, y a qué altura sobre los pies va. */
const VELA = { envergadura: 8.4, cuerda: 2.8, grosor: 0.4, altura: 6.6, cajones: 9 } as const;
/** Lo que se lee en la vela. */
const LETRERO = 'VIA AL CEL';

/**
 * Un lado de la vela pintado en el lienzo (de `y0`, `alto` px): la senyera,
 * con la franja azul a la izquierda de quien la mira, y el letrero.
 */
function pintarSenyera(ctx: CanvasRenderingContext2D, ancho: number, y0: number, alto: number): void {
  const azul = ancho * 0.2;
  const tira = ancho * 0.05;
  // La franja azul, más clara en el medio, con su ribete dorado.
  const g = ctx.createLinearGradient(0, 0, azul, 0);
  g.addColorStop(0, '#0a4fa3');
  g.addColorStop(0.5, '#1ea0dc');
  g.addColorStop(1, '#0a63b8');
  ctx.fillStyle = g;
  ctx.fillRect(0, y0, azul, alto);
  // Los adornos dorados: un tallo que ondula con hojas y volutas.
  ctx.strokeStyle = '#f6d21c';
  ctx.fillStyle = '#f6d21c';
  ctx.lineWidth = alto * 0.018;
  ctx.beginPath();
  for (let i = 0; i <= 40; i++) {
    const v = i / 40;
    const x = azul * (0.62 + Math.sin(v * Math.PI * 4) * 0.12);
    if (i === 0) ctx.moveTo(x, y0 + v * alto);
    else ctx.lineTo(x, y0 + v * alto);
  }
  ctx.stroke();
  for (let k = 0; k < 4; k++) {
    const y = y0 + ((k + 0.5) / 4) * alto;
    const x = azul * (0.62 + Math.sin(((k + 0.5) / 4) * Math.PI * 4) * 0.12);
    // La hoja de parra (tres lóbulos) hacia fuera y la voluta.
    for (const [dx, dy, r] of [[-0.2, 0, 0.09], [-0.13, -0.07, 0.07], [-0.13, 0.07, 0.07]] as const) {
      ctx.beginPath();
      ctx.ellipse(x + dx * azul, y + dy * alto, r * azul, r * alto * 0.9, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(x - azul * 0.3, y + alto * 0.08, alto * 0.04, Math.PI * 0.2, Math.PI * 1.8);
    ctx.stroke();
    // El capullo, hacia el ribete.
    ctx.beginPath();
    ctx.ellipse(x + azul * 0.22, y - alto * 0.1, azul * 0.05, alto * 0.035, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillRect(azul - alto * 0.012, y0, alto * 0.012, alto);
  // La tira roja con sus perlas blancas.
  ctx.fillStyle = '#d8241c';
  ctx.fillRect(azul, y0, tira, alto);
  ctx.fillStyle = '#ffffff';
  for (let k = 0; k < 5; k++) {
    ctx.beginPath();
    ctx.arc(azul + tira / 2, y0 + ((k + 0.5) / 5) * alto, tira * 0.22, 0, Math.PI * 2);
    ctx.fill();
  }
  // Las cuatro barras rojas sobre amarillo (nueve franjas).
  const x0 = azul + tira;
  for (let k = 0; k < 9; k++) {
    ctx.fillStyle = k % 2 === 0 ? '#fbd914' : '#da2a1c';
    ctx.fillRect(x0, y0 + (k * alto) / 9, ancho - x0, alto / 9 + 1);
  }
  // El letrero, en el medio de las barras: blanco con un borde azul oscuro.
  ctx.font = `900 ${Math.round(alto * 0.36)}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = alto * 0.06;
  ctx.strokeStyle = '#0b2e66';
  const cx = (x0 + ancho) / 2;
  const cy = y0 + alto / 2;
  ctx.strokeText(LETRERO, cx, cy);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(LETRERO, cx, cy);
}

/**
 * La tela de la vela: arriba en el lienzo, la cara de encima; abajo, la de
 * debajo (las dos se leen bien desde detrás, por encima o por debajo).
 */
function texturaSenyera(): THREE.CanvasTexture {
  const lienzo = document.createElement('canvas');
  // En el móvil, la mitad de lado: entera ocupa 15 MB, la textura más grande del juego (decisiones 069 y 130).
  const escala = esTactil() ? 0.5 : 1;
  lienzo.width = 2048 * escala;
  lienzo.height = 1360 * escala;
  const ctx = lienzo.getContext('2d')!;
  pintarSenyera(ctx, lienzo.width, 0, lienzo.height / 2);
  pintarSenyera(ctx, lienzo.width, lienzo.height / 2, lienzo.height / 2);
  const t = new THREE.CanvasTexture(lienzo);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Lo que tarda en desplegarse (s). */
const DESPLIEGUE = 0.55;
/** Dónde se atan las cuerdas: los hombros (m sobre los pies). */
const HOMBROS = 1.25;

export interface VistaParacaidas {
  /** La vela y sus cuerdas: va en la escena, se coloca cada fotograma. */
  vela: THREE.Group;
  /** La mochila: va DENTRO del personaje (en su espalda). */
  mochila: THREE.Mesh;
  /** Coloca la vela sobre los pies en (x, y, z) mirando a `orientacion`, según el estado. */
  actualizar(estado: Paracaidas, x: number, y: number, z: number, orientacion: number, dt: number): void;
}

export function crearParacaidas(): VistaParacaidas {
  const vela = new THREE.Group();
  vela.name = 'paracaidas';
  vela.visible = false;

  // Los cajones, en un arco (más bajo en las puntas), con la senyera de punta a punta.
  const radio = VELA.envergadura * 0.75;
  const abertura = VELA.envergadura / radio;
  const ancho = VELA.envergadura / VELA.cajones;
  const cajones: THREE.BufferGeometry[] = [];
  const anclajes: THREE.Vector3[] = [];
  for (let i = 0; i < VELA.cajones; i++) {
    const a = (i / (VELA.cajones - 1) - 0.5) * abertura;
    const g = new THREE.BoxGeometry(ancho * 1.02, VELA.grosor, VELA.cuerda).toNonIndexed();
    const p = g.attributes.position!;
    // La tela: cada cajón, su trozo de la senyera. Desde detrás, la izquierda es +x
    // (el principio del letrero) y lo de delante (+z), arriba en la cara de encima
    // y abajo en la de debajo (mirando hacia arriba, lo lejano queda abajo).
    const uv = g.attributes.uv!;
    for (let k = 0; k < p.count; k++) {
      const u = (VELA.cajones - 1 - i + (0.5 - p.getX(k) / (ancho * 1.02))) / VELA.cajones;
      const fondo = p.getZ(k) / VELA.cuerda + 0.5;
      const debajo = k >= 18 && k < 24; // la cara de −y (BoxGeometry: +x, −x, +y, −y, +z, −z)
      uv.setXY(k, u, debajo ? 0.5 * (1 - fondo) : 0.5 + 0.5 * fondo);
    }
    // El borde de ataque (delante, +z) algo más grueso: parece un ala.
    for (let k = 0; k < p.count; k++) if (p.getZ(k) > 0 && p.getY(k) > 0) p.setY(k, p.getY(k) + 0.12);
    g.rotateZ(-a);
    const cx = Math.sin(a) * radio;
    const cy = Math.cos(a) * radio - radio + VELA.altura;
    g.translate(cx, cy, 0);
    cajones.push(g);
    // Por debajo de cada cajón, una cuerda delante y otra detrás.
    const bajo = new THREE.Vector3(cx + Math.sin(a) * -VELA.grosor / 2, cy - Math.cos(a) * VELA.grosor / 2, 0);
    anclajes.push(bajo.clone().setZ(VELA.cuerda * 0.35), bajo.clone().setZ(-VELA.cuerda * 0.35));
  }
  const tela = new THREE.Mesh(mergeGeometries(cajones), new THREE.MeshStandardMaterial({ map: texturaSenyera(), roughness: 0.65, side: THREE.DoubleSide }));
  tela.castShadow = true;
  const puntos: number[] = [];
  for (const a of anclajes) {
    const lado = Math.sign(a.x) * 0.22;
    puntos.push(a.x, a.y, a.z, lado, HOMBROS, 0);
  }
  const lineas = new THREE.BufferGeometry();
  lineas.setAttribute('position', new THREE.Float32BufferAttribute(puntos, 3));
  const cuerdas = new THREE.LineSegments(lineas, new THREE.LineBasicMaterial({ color: 0x4a4a4a, transparent: true, opacity: 0.8 }));
  // La vela, algo inclinada hacia delante (como cuando planea).
  const cuerpoVela = new THREE.Group();
  cuerpoVela.add(tela, cuerdas);
  cuerpoVela.rotation.x = 0.12;
  vela.add(cuerpoVela);

  // La mochila del paracaídas plegado: a la espalda (el personaje mira a +z).
  const mochila = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.46, 0.22), new THREE.MeshStandardMaterial({ color: 0xf2c400, roughness: 0.75 }));
  mochila.position.set(0, 0.64, -0.34);
  mochila.castShadow = true;
  mochila.visible = false;

  let abierto = 0;
  return {
    vela,
    mochila,
    actualizar(estado, x, y, z, orientacion, dt) {
      mochila.visible = estado === 'puesto';
      abierto = estado === 'abierto' ? Math.min(abierto + dt / DESPLIEGUE, 1) : 0;
      vela.visible = abierto > 0;
      if (!vela.visible) return;
      // Se despliega de la espalda hacia arriba y a lo ancho (con un pequeño rebote).
      const s = 1 - (1 - abierto) ** 3;
      const rebote = abierto < 1 ? 1 + Math.sin(abierto * Math.PI) * 0.06 : 1;
      cuerpoVela.scale.set(s * rebote, Math.max(s, 0.15), Math.max(s, 0.3));
      vela.position.set(x, y, z);
      vela.rotation.y = orientacion;
    },
  };
}
