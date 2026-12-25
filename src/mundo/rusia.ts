/*
 * RUSIA que se ve (decisión 146): Moscú, una tarde de invierno nevando. LA
 * CATEDRAL DE SAN BASILIO: su torre central, de ladrillo rojo con franjas
 * blancas y frisos de arquillos (los «kokóshniki»), ancha abajo y estrecha
 * arriba; sus salientes de ladrillo con nieve encima; las tres GALERÍAS de
 * piedra blanca con su pretil y, en sus puntas, las CÚPULAS DE CEBOLLA de
 * colores (a rayas en espiral, a zigzag, a escamas, de oro); y la CUMBRE, con
 * la TIENDA octogonal (el chapitel) y su cupulita dorada. Abajo, la PLAZA
 * ROJA nevada: el MERCADO DE NAVIDAD (casetas de madera con lucecitas), el
 * gran ABETO adornado, el MONUMENTO a Minin y Pozharski, el LOBNOYE MESTO,
 * las farolas y unos muñecos de nieve; a un lado, la muralla roja del KREMLIN
 * con la torre SPÁSSKAYA (el reloj y la estrella roja); al otro, la fachada
 * de los almacenes GUM con sus luces; al fondo, el MUSEO DE HISTORIA. El
 * PORTAL DE LLEGADA (el de Madrid, girado) y, arriba, el PORTAL HACIA GRECIA.
 * Las vistas lejanas (el río, el Kremlin por dentro, la ciudad, la
 * Universidad…), en rusiaLejos.ts.
 *
 * Todo por código y de diseño propio, inspirado en el sitio de verdad. Lo que
 * se pisa y lo que choca sale de reglas/rusia.ts; lo dibujado no sobresale de
 * ahí (decisión 126).
 * Marco de Rusia: y = 0 el suelo (2460 m), el origen en el medio del pie de la
 * torre, +z hacia la catedral (el sur); el Kremlin, +x.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { crearAzar, entre } from '../reglas/azar.ts';
import { TORRES } from '../reglas/madrid.ts';
import { PORTAL, type FaseApertura } from '../reglas/puerta.ts';
import {
  ABETO,
  ABETO_AZUL,
  ABETOS_KREMLIN,
  BORDES_RUSIA,
  CAPILLAS_SAN_BASILIO,
  CASETA,
  BANCO_RUSIA,
  BANCOS_RUSIA,
  CASETAS,
  CENTRO_RUSIA,
  CUMBRE_RUSIA,
  CUPULA_CAPILLA,
  CUPULA_RUSIA,
  FAROLAS_RUSIA,
  GALERIAS_RUSIA,
  GROSOR_CUMBRE_RUSIA,
  GROSOR_GALERIA_RUSIA,
  KAZAN,
  LOBNOYE,
  MAUSOLEO,
  MONUMENTO,
  MUNECO,
  MUNECOS_NIEVE,
  PISTA_RUSIA,
  PORTAL_GRECIA,
  PORTAL_LLEGADA_RUSIA,
  PRETIL_RUSIA,
  SAN_BASILIO,
  SPASSKAYA,
  SUELO_RUSIA,
  TIENDA_RUSIA,
  medioLadoSanBasilio,
  zCaraSalienteSanBasilio,
  type CupulaRusia,
  type SanBasilio,
} from '../reglas/rusia.ts';
import { caja, fundir, juntar, lienzo, mate, plano } from './formas.ts';
import { crearPortal } from './puerta.ts';
import { PLAZA_DIBUJADA, crearSolInvierno, crearVistasRusia } from './rusiaLejos.ts';
import { crearCielo } from './valencia.ts';

const malla = (color: number, ...piezas: THREE.BufferGeometry[]) => new THREE.Mesh(juntar(piezas), mate(color));
const conSombra = <T extends THREE.Mesh>(m: T): T => {
  m.castShadow = m.receiveShadow = true;
  return m;
};

/* ---------- Los colores ---------- */

const LADRILLO = 0xa8402e;
const PIEDRA_BLANCA = 0xeee8dc;
const NIEVE = 0xf4f7fb;
const ORO = 0xe8b440;

/* ---------- Las texturas ---------- */

/**
 * El ladrillo de la torre: hiladas rojas y, cada 8 m, una franja blanca con
 * su friso de arquillos (los kokóshniki) y unas ventanitas de arco. 8 × 8 m.
 */
function texturaTorre(): THREE.CanvasTexture {
  const azar = crearAzar(1621);
  return lienzo(256, 256, (ctx) => {
    ctx.fillStyle = '#8a3426';
    ctx.fillRect(0, 0, 256, 256);
    // Las hiladas (8 px = 25 cm), cada una desplazada media pieza.
    for (let y = 0; y < 256; y += 8)
      for (let x = (y / 8) % 2 ? -12 : 0; x < 256; x += 24) {
        const c = entre(azar, 0.88, 1.1);
        ctx.fillStyle = `rgb(${Math.round(176 * c)},${Math.round(70 * c)},${Math.round(50 * c)})`;
        ctx.fillRect(x + 1, y + 1, 22, 6);
      }
    // La franja blanca de arriba, con su friso de arquillos rojos.
    ctx.fillStyle = '#f2ece0';
    ctx.fillRect(0, 0, 256, 44);
    ctx.fillStyle = '#b4483a';
    for (let x = 0; x < 256; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x + 4, 40);
      ctx.lineTo(x + 4, 24);
      ctx.quadraticCurveTo(x + 16, 2, x + 28, 24);
      ctx.lineTo(x + 28, 40);
      ctx.fill();
      ctx.fillStyle = '#f2ece0';
      ctx.beginPath();
      ctx.moveTo(x + 9, 40);
      ctx.lineTo(x + 9, 26);
      ctx.quadraticCurveTo(x + 16, 12, x + 23, 26);
      ctx.lineTo(x + 23, 40);
      ctx.fill();
      ctx.fillStyle = '#b4483a';
    }
    ctx.fillStyle = '#dcd4c4';
    ctx.fillRect(0, 44, 256, 4);
    // Un filete blanco a media altura y las ventanitas de arco, oscuras, con su marco blanco.
    ctx.fillStyle = '#f2ece0';
    ctx.fillRect(0, 150, 256, 6);
    for (const x of [40, 168]) {
      ctx.fillStyle = '#f2ece0';
      ctx.beginPath();
      ctx.roundRect(x - 2, 82, 28, 54, [14, 14, 0, 0]);
      ctx.fill();
      ctx.fillStyle = '#2a2a3a';
      ctx.beginPath();
      ctx.roundRect(x + 3, 88, 18, 46, [9, 9, 0, 0]);
      ctx.fill();
    }
  });
}

/**
 * El suelo de la plaza: los adoquines de granito oscuro de la Plaza Roja, en
 * filas que se cruzan como escamas, con la escarcha blanca entre las juntas.
 * La nieve, a manchas, va encima (crearNieveSuelo). 4 × 4 m.
 */
function texturaPlaza(): THREE.CanvasTexture {
  const azar = crearAzar(1622);
  return lienzo(256, 256, (ctx) => {
    ctx.fillStyle = '#4c4e56';
    ctx.fillRect(0, 0, 256, 256);
    // Los adoquines: unos 12 cm de lado, en arcos (cada fila, un trozo de círculo).
    for (let fila = -1; fila < 9; fila++)
      for (let col = -1; col < 9; col++) {
        const cx = col * 32 + (fila % 2 ? 16 : 0);
        const cy = fila * 32;
        for (let anillo = 3; anillo >= 0; anillo--) {
          const r = 8 + anillo * 8;
          const n = 4 + anillo * 3;
          for (let k = 0; k <= n; k++) {
            const a = Math.PI * (0.15 + (0.7 * k) / n);
            const x = cx + Math.cos(a) * r;
            const y = cy + Math.sin(a) * r;
            if (x < -8 || x > 264 || y < -8 || y > 264) continue;
            const c = entre(azar, 0.88, 1.06);
            const t = entre(azar, -4, 4);
            ctx.fillStyle = `rgb(${Math.round(104 * c + t)},${Math.round(104 * c + t)},${Math.round(110 * c + t)})`;
            ctx.beginPath();
            ctx.ellipse(x, y, 3.9, 3.5, a, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    // La escarcha: algún adoquín blanqueado.
    for (let i = 0; i < 90; i++) {
      ctx.fillStyle = `rgba(236,240,248,${entre(azar, 0.15, 0.35)})`;
      ctx.fillRect(azar() * 256, azar() * 256, 3, 3);
    }
  });
}

/**
 * La nieve del suelo, a manchas, encima de los adoquines (una sola lámina
 * transparente sobre toda la plaza): amontonada contra la muralla, el GUM y
 * el museo, alrededor de lo que hay por la plaza y en montoncitos sueltos; por
 * el medio, por donde pasa la gente, casi limpio, con las pisadas. Detrás de la
 * catedral, toda blanca. `PLAZA_DIBUJADA` → 512 × 1024 px.
 */
function crearNieveSuelo(): THREE.Mesh {
  const P = PLAZA_DIBUJADA;
  const [ancho, alto] = [512, 1024];
  const px = (x: number) => ((x - P.x0) / (P.x1 - P.x0)) * ancho;
  const py = (z: number) => ((z - P.z0) / (P.z1 - P.z0)) * alto;
  const sx = ancho / (P.x1 - P.x0);
  const sz = alto / (P.z1 - P.z0);
  const azar = crearAzar(1631);
  const textura = lienzo(
    ancho,
    alto,
    (ctx) => {
      // Cada mancha, unas cuantas elipses juntas (que no salga un círculo perfecto, como un foco).
      const mancha = (x: number, z: number, rx: number, rz: number, a: number) => {
        ctx.fillStyle = `rgba(246,249,255,${a * 0.55})`;
        for (let k = 0; k < 4; k++) {
          ctx.beginPath();
          ctx.ellipse(px(x + entre(azar, -rx, rx) * 0.6), py(z + entre(azar, -rz, rz) * 0.6), rx * sx * entre(azar, 0.35, 0.8), rz * sz * entre(azar, 0.25, 0.7), azar() * Math.PI, 0, Math.PI * 2);
          ctx.fill();
        }
      };
      // Lo de fuera de la plaza y detrás de la catedral: blanco del todo.
      ctx.fillStyle = 'rgba(246,249,255,1)';
      ctx.fillRect(0, 0, ancho, py(BORDES_RUSIA.z0 + 1));
      ctx.fillRect(0, py(BORDES_RUSIA.z1 - 4), ancho, alto);
      ctx.fillRect(0, 0, px(BORDES_RUSIA.x0 + 1), alto);
      ctx.fillRect(px(BORDES_RUSIA.x1 - 1), 0, ancho, alto);
      // Contra los bordes, la nieve amontonada (que se va aclarando hacia dentro).
      for (let z = BORDES_RUSIA.z0; z < BORDES_RUSIA.z1; z += 2.5) {
        mancha(BORDES_RUSIA.x0 + entre(azar, 0, 3), z, entre(azar, 3, 6), entre(azar, 2, 4), 0.9);
        mancha(BORDES_RUSIA.x1 - entre(azar, 0, 3), z, entre(azar, 3, 6), entre(azar, 2, 4), 0.9);
      }
      for (let x = BORDES_RUSIA.x0; x < BORDES_RUSIA.x1; x += 2.5) mancha(x, BORDES_RUSIA.z0 + entre(azar, 0, 3), entre(azar, 2, 4), entre(azar, 3, 5), 0.9);
      // Alrededor de las cosas de la plaza: la nieve que se queda al pie.
      const alPie: [number, number, number][] = [
        ...CASETAS.map(([x, z]) => [x, z, 3] as [number, number, number]),
        [ABETO.x, ABETO.z, 5],
        [LOBNOYE.x, LOBNOYE.z, 6],
        [MONUMENTO.x, MONUMENTO.z, 4.5],
        ...MUNECOS_NIEVE.map(([x, z]) => [x, z, 2.4] as [number, number, number]),
        ...ABETOS_KREMLIN.map(([x, z]) => [x, z, 2.6] as [number, number, number]),
        ...CAPILLAS_SAN_BASILIO.map((c) => [c.x, c.z, c.r + 2] as [number, number, number]),
      ];
      for (const [x, z, r] of alPie) for (let k = 0; k < 6; k++) mancha(x + entre(azar, -r, r) * 0.6, z + entre(azar, -r, r) * 0.6, r * entre(azar, 0.4, 0.8), r * entre(azar, 0.4, 0.8), 0.75);
      // El pie de la torre: un anillo de nieve.
      for (let a = 0; a < Math.PI * 2; a += 0.2) mancha(Math.cos(a) * 26, Math.sin(a) * 26, 4, 4, 0.8);
      // Montoncitos sueltos por toda la plaza, menos por el medio (por donde se pasa).
      for (let i = 0; i < 520; i++) {
        const x = entre(azar, BORDES_RUSIA.x0, BORDES_RUSIA.x1);
        const z = entre(azar, BORDES_RUSIA.z0, BORDES_RUSIA.z1);
        const enMedio = Math.abs(x) < 9;
        if (enMedio && azar() < 0.8) continue;
        mancha(x, z, entre(azar, 0.6, 3.2), entre(azar, 0.5, 2.4), entre(azar, 0.35, 0.85));
      }
      // Las pisadas: puntitos grises por el medio (encima de la nieve que haya).
      for (let i = 0; i < 900; i++) {
        ctx.fillStyle = 'rgba(246,249,255,0.5)';
        ctx.fillRect(px(entre(azar, -9, 9)), py(entre(azar, BORDES_RUSIA.z0, -26)), 1, 1);
      }
    },
    false,
  );
  const g = plano(P.x0, P.x1, P.z0, P.z1, 0.03);
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: textura, transparent: true, depthWrite: false, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  m.receiveShadow = true;
  m.name = 'nieve-suelo';
  return m;
}

/**
 * La fachada del GUM (un trozo de 9 × 17 m que se repite): piedra clara, el
 * zócalo de granito, en el bajo los escaparates en arco (encendidos), y dos
 * pisos de ventanas de arco pareadas, con sus pilastras, sus cornisas y el
 * friso de arriba. `luces`: la misma, solo con lo que brilla (los escaparates,
 * las ventanas y las guirnaldas de bombillas de Navidad por las cornisas y los arcos).
 */
function texturaGum(luces: boolean): THREE.CanvasTexture {
  return lienzo(256, 484, (ctx) => {
    const m = 256 / 9; // px por metro
    const y = (h: number) => 484 - h * m;
    if (!luces) {
      ctx.fillStyle = '#e8dcc2';
      ctx.fillRect(0, 0, 256, 484);
      ctx.fillStyle = '#9a8c80';
      ctx.fillRect(0, y(0.9), 256, 0.9 * m);
      // Pilastras en las juntas del trozo y cornisas.
      ctx.fillStyle = '#d6c8aa';
      ctx.fillRect(0, 0, 14, 484);
      ctx.fillRect(242, 0, 14, 484);
      for (const h of [5.4, 10.6, 15.6]) ctx.fillRect(0, y(h + 0.5), 256, 0.5 * m);
      ctx.fillStyle = '#c4b494';
      for (let x = 20; x < 240; x += 18) ctx.fillRect(x, y(16.8), 10, 0.6 * m);
    } else {
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, 256, 484);
    }
    const arco = (x: number, h0: number, w: number, hh: number) => {
      ctx.beginPath();
      ctx.moveTo(x, y(h0));
      ctx.lineTo(x, y(h0 + hh - w / 2));
      ctx.arc(x + w / 2, y(h0 + hh - w / 2), w / 2, Math.PI, 0);
      ctx.lineTo(x + w, y(h0));
      ctx.fill();
    };
    // El bajo: dos escaparates grandes en arco, con su marco.
    for (const x of [30, 136]) {
      if (!luces) {
        ctx.fillStyle = '#cbb894';
        arco(x - 6, 0.9, 102, 4.3 * m + 6);
      }
      ctx.fillStyle = luces ? '#6a4a26' : '#7a6a58';
      arco(x, 0.9, 90, 4.1 * m);
    }
    // Los dos pisos: ventanas de arco pareadas.
    for (const h of [6.4, 11.6])
      for (const x of [30, 74, 136, 180]) {
        if (!luces) {
          ctx.fillStyle = '#cbb894';
          arco(x - 4, h - 0.1, 48, 3.3 * m + 8);
        }
        // Encendidas, solo algunas (las tiendas de arriba, a ratos).
        ctx.fillStyle = luces ? ((x + h * 7) % 3 < 1 ? '#5a4024' : '#000') : '#6a7584';
        arco(x, h, 40, 3.1 * m);
        if (!luces) {
          // El reflejo del cielo en el cristal y el parteluz.
          ctx.fillStyle = '#8a96a6';
          ctx.fillRect(x + 4, y(h + 2.6), 10, 1.4 * m);
          ctx.fillStyle = '#cbb894';
          ctx.fillRect(x + 19, y(h + 3.1), 2, 3.1 * m);
        }
      }
    // Las guirnaldas de bombillas: por las cornisas y siguiendo los arcos del bajo.
    ctx.fillStyle = luces ? '#fff4c0' : '#f8f0d0';
    for (const h of [5.6, 10.8, 15.8, 16.9]) for (let x = 3; x < 256; x += 8) ctx.fillRect(x, y(h), 3, 3);
    for (const x of [30, 136]) for (let a = Math.PI; a <= Math.PI * 2 + 0.01; a += Math.PI / 12) ctx.fillRect(x + 45 + Math.cos(a) * 51 - 1, y(0.9 + 4.3 + 0.2 - 45 / m) + Math.sin(a) * 51 - 1, 3, 3);
  });
}

/**
 * La fachada del Museo de Historia (un trozo de 10 × 18 m): ladrillo rojo
 * oscuro, con los remates blancos (las cornisas, los arcos de las ventanas,
 * las pesas colgantes de los kokóshniki) y ventanas pareadas con su columnita.
 */
function texturaMuseo(): THREE.CanvasTexture {
  const azar = crearAzar(1633);
  return lienzo(256, 460, (ctx) => {
    const m = 256 / 10;
    const y = (h: number) => 460 - h * m;
    ctx.fillStyle = '#8a2e24';
    ctx.fillRect(0, 0, 256, 460);
    for (let yy = 0; yy < 460; yy += 6)
      for (let x = (yy / 6) % 2 ? -8 : 0; x < 256; x += 16) {
        const c = entre(azar, 0.85, 1.1);
        ctx.fillStyle = `rgb(${Math.round(150 * c)},${Math.round(52 * c)},${Math.round(40 * c)})`;
        ctx.fillRect(x + 1, yy + 1, 14, 4);
      }
    ctx.fillStyle = '#efe6d6';
    ctx.fillRect(0, y(1.2), 256, 1.2 * m);
    for (const h of [6.2, 12.4]) ctx.fillRect(0, y(h + 0.5), 256, 0.5 * m);
    ctx.fillRect(0, y(18), 256, 0.8 * m);
    // Los kokóshniki de arriba: arcos blancos con su pesa colgando.
    for (let x = 0; x < 256; x += 64) {
      ctx.beginPath();
      ctx.arc(x + 32, y(16.4), 28, Math.PI, 0);
      ctx.lineWidth = 8;
      ctx.strokeStyle = '#efe6d6';
      ctx.stroke();
      ctx.fillRect(x + 29, y(16.4), 6, 0.9 * m);
    }
    // Las ventanas: pareadas, con su arco blanco y su columnita.
    for (const h of [2, 7.6, 13.2])
      for (const x of [36, 164]) {
        ctx.fillStyle = '#efe6d6';
        ctx.beginPath();
        ctx.roundRect(x - 6, y(h + 3.3), 68, 3.3 * m + 4, [30, 30, 0, 0]);
        ctx.fill();
        ctx.fillStyle = '#2a2c38';
        ctx.beginPath();
        ctx.roundRect(x, y(h + 3), 24, 3 * m, [12, 12, 0, 0]);
        ctx.roundRect(x + 32, y(h + 3), 24, 3 * m, [12, 12, 0, 0]);
        ctx.fill();
      }
  });
}

/** Las paredes de la catedral de Kazán (un trozo de 6 × 8 m): ladrillo rojo vivo, las pilastras blancas, la ventana de arco y su moldura. */
function texturaKazan(): THREE.CanvasTexture {
  return lienzo(192, 256, (ctx) => {
    const m = 32;
    const y = (h: number) => 256 - h * m;
    ctx.fillStyle = '#c0442e';
    ctx.fillRect(0, 0, 192, 256);
    ctx.fillStyle = '#f2ece0';
    ctx.fillRect(0, 0, 16, 256);
    ctx.fillRect(176, 0, 16, 256);
    ctx.fillRect(0, y(0.6), 192, 0.6 * m);
    ctx.fillRect(0, y(7.6), 192, 0.4 * m);
    // Los kokóshniki: dos filas de arquillos blancos.
    for (let x = 16; x < 176; x += 32) {
      ctx.beginPath();
      ctx.arc(x + 16, y(6.9), 14, Math.PI, 0);
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#f2ece0';
      ctx.stroke();
    }
    ctx.fillStyle = '#f2ece0';
    ctx.beginPath();
    ctx.roundRect(66, y(5.4), 60, 3.6 * m, [30, 30, 0, 0]);
    ctx.fill();
    ctx.fillStyle = '#2a2a34';
    ctx.beginPath();
    ctx.roundRect(74, y(5.1), 44, 3.2 * m, [22, 22, 0, 0]);
    ctx.fill();
  });
}

/** Una pared vertical con textura (de a a b, en planta, de y0 a y1), mirando a su izquierda según va de a a b; `mide`: los metros de un trozo de textura a lo ancho. */
function pared(ax: number, az: number, bx: number, bz: number, y0: number, y1: number, mide: number): THREE.BufferGeometry {
  const largo = Math.hypot(bx - ax, bz - az);
  const g = new THREE.PlaneGeometry(largo, y1 - y0);
  const uv = g.attributes.uv!;
  for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * (largo / mide));
  g.rotateY(Math.atan2(-(bz - az), bx - ax));
  g.translate((ax + bx) / 2, (y0 + y1) / 2, (az + bz) / 2);
  return g;
}

/**
 * El dibujo de cada cúpula (a lo largo de su vuelta y de abajo arriba): 0, a
 * rayas verdes y blancas en espiral; 1, rojas y amarillas en espiral al
 * revés; 2, a zigzag azul y amarillo; 3, de oro; 4, a escamas verdes y
 * amarillas.
 */
function texturaCupula(dibujo: number): THREE.CanvasTexture {
  return lienzo(
    256,
    128,
    (ctx) => {
      if (dibujo === 3) {
        const g = ctx.createLinearGradient(0, 0, 0, 128);
        g.addColorStop(0, '#ffe28a');
        g.addColorStop(0.5, '#e8b440');
        g.addColorStop(1, '#b8862a');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 256, 128);
        return;
      }
      const [a, b] = [['#2f8a4a', '#f4f0e4'], ['#c8302c', '#f4d04a'], ['#2a5aa8', '#f4d04a'], ['', ''], ['#2f8a4a', '#f4d04a']][dibujo]!;
      ctx.fillStyle = a!;
      ctx.fillRect(0, 0, 256, 128);
      ctx.fillStyle = b!;
      if (dibujo === 0 || dibujo === 1) {
        // Rayas en espiral: cada una da media vuelta de abajo arriba.
        const s = dibujo === 0 ? 1 : -1;
        for (let k = -8; k < 16; k++) {
          const x = k * 32;
          ctx.beginPath();
          ctx.moveTo(x, 128);
          ctx.lineTo(x + 14, 128);
          ctx.lineTo(x + 14 + s * 128, 0);
          ctx.lineTo(x + s * 128, 0);
          ctx.fill();
        }
      } else if (dibujo === 2) {
        for (let y = 8; y < 128; y += 22) {
          ctx.beginPath();
          for (let x = 0; x <= 256; x += 16) ctx.lineTo(x, y + (x / 16) % 2 * 10);
          for (let x = 256; x >= 0; x -= 16) ctx.lineTo(x, y + 7 + (x / 16) % 2 * 10);
          ctx.fill();
        }
      } else {
        for (let y = 0; y < 128; y += 16)
          for (let x = (y / 16) % 2 ? 8 : 0; x < 256; x += 16) {
            ctx.beginPath();
            ctx.moveTo(x + 8, y + 2);
            ctx.lineTo(x + 14, y + 9);
            ctx.lineTo(x + 8, y + 16);
            ctx.lineTo(x + 2, y + 9);
            ctx.fill();
          }
      }
    },
    true,
  );
}

const suelo = (x0: number, x1: number, z0: number, z1: number, y: number, mide = 8) => {
  const g = plano(x0, x1, z0, z1, y);
  const p = g.attributes.position!;
  const uv = g.attributes.uv!;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / mide, p.getZ(i) / mide);
  return g;
};

/* ---------- La torre de San Basilio ---------- */

/**
 * El contorno de la torre a una altura: el cuadrado de medio lado `w` con las
 * esquinas redondas (de `r` m), siempre con los mismos puntos y en el mismo
 * orden, para coser un anillo con el siguiente (y lo andado, para la textura).
 */
function contornoTorre(w: number, r: number): { x: number; z: number; s: number }[] {
  const c = w - r;
  const LLANO = 6;
  const ARCO = 5;
  const puntos: { x: number; z: number; s: number }[] = [];
  let s = 0;
  const meter = (x: number, z: number) => {
    const u = puntos[puntos.length - 1];
    if (u) s += Math.hypot(x - u.x, z - u.z);
    puntos.push({ x, z, s });
  };
  const lados: [number, number, number, number][] = [
    [1, 0, 0, -1],
    [0, 1, 1, 0],
    [-1, 0, 0, 1],
    [0, -1, -1, 0],
  ];
  for (const [dx, dz, nx, nz] of lados) {
    for (let i = 0; i < LLANO; i++) {
      const t = -c + (2 * c * i) / LLANO;
      meter(nx * w + dx * t, nz * w + dz * t);
    }
    const a0 = Math.atan2(nz, nx);
    for (let i = 0; i < ARCO; i++) {
      const a = a0 + ((Math.PI / 2) * i) / ARCO;
      meter(nx * c + dx * c + Math.cos(a) * r, nz * c + dz * c + Math.sin(a) * r);
    }
  }
  // Cerrar la vuelta (el primero otra vez, con lo andado entero: la textura no da un salto).
  const p0 = puntos[0]!;
  meter(p0.x, p0.z);
  return puntos;
}

/** La torre: anillos de ladrillo, cada uno con la forma de lo que choca a su altura y un pelín metido (decisión 126). Arriba la tapa la cumbre. */
function crearTorre(textura: THREE.Texture): THREE.Mesh {
  const ANILLOS = 50;
  const arriba = SAN_BASILIO.alto - GROSOR_CUMBRE_RUSIA + 0.3;
  const pos: number[] = [];
  const uv: number[] = [];
  let n = 0;
  for (let j = 0; j <= ANILLOS; j++) {
    const h = -0.3 + ((arriba + 0.3) * j) / ANILLOS;
    const w = medioLadoSanBasilio(h) - 0.06;
    const anillo = contornoTorre(w, w * SAN_BASILIO.redondo);
    n = anillo.length;
    for (const q of anillo) {
      pos.push(q.x, h, q.z);
      uv.push(q.s / 8, h / 8);
    }
  }
  const indices: number[] = [];
  for (let j = 0; j < ANILLOS; j++)
    for (let i = 0; i < n - 1; i++) {
      const a = j * n + i;
      indices.push(a, a + n, a + 1, a + 1, a + n, a + n + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(indices);
  g.computeVertexNormals();
  const m = conSombra(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: textura, roughness: 0.95 })));
  m.name = 'san-basilio';
  return m;
}

/** Los salientes de la subida: de ladrillo, con nieve encima y el canto dorado (para que se distingan de la torre). */
function crearSalientes(t: SanBasilio, seCaen: ReadonlySet<number>): THREE.Group {
  const grupo = new THREE.Group();
  const cuerpos: THREE.BufferGeometry[] = [];
  const suelos: THREE.BufferGeometry[] = [];
  const cantos: THREE.BufferGeometry[] = [];
  for (const [i, v] of t.salientes.entries()) {
    if (seCaen.has(i)) continue; // los que se caen los dibuja bloques.ts (decisión 141)
    const h = v.y - SUELO_RUSIA;
    const zc = zCaraSalienteSanBasilio(v) + 0.3;
    const z0 = zCaraSalienteSanBasilio(v) - v.fondo;
    const [x0, x1] = [v.u - v.ancho / 2, v.u + v.ancho / 2];
    cuerpos.push(caja(x0, x1, h - v.grosor, h - 0.22, z0, zc), caja(x0, x1, h - 0.22, h - 0.07, z0 + 0.14, zc));
    suelos.push(caja(x0, x1, h - 0.07, h, z0 + 0.14, zc));
    cantos.push(caja(x0, x1, h - 0.22, h, z0, z0 + 0.14));
  }
  grupo.add(conSombra(malla(0x9a3a2a, ...cuerpos)), conSombra(malla(NIEVE, ...suelos)), conSombra(new THREE.Mesh(juntar(cantos), mate(0xffd27a, { emissive: 0x6a5420 }))));
  return grupo;
}

/**
 * Una cúpula de cebolla, apoyada en `y`: el tambor blanco con su friso rojo,
 * el bulbo (que se hincha y acaba en punta) y la cruz dorada. `R`: su radio
 * (lo más ancho del bulbo: no se sale de ahí, decisión 126); `tambor` y
 * `bulbo`: lo alto de cada parte. Por defecto, las de las galerías y la cumbre
 * (`CUPULA_RUSIA`).
 */
function geometriasCupula(c: { x: number; z: number; y: number }, R: number = CUPULA_RUSIA.r, tambor = 1.75, bulbo = 3.25): { tambor: THREE.BufferGeometry[]; friso: THREE.BufferGeometry[]; bulbo: THREE.BufferGeometry; oro: THREE.BufferGeometry[] } {
  const e = Math.min(R / 1.05, 2.4); // lo grande de la cruz
  const friso = Math.min(0.25 * e, tambor * 0.25);
  const perfil = [
    [0.78, 0],
    [0.95, 0.12],
    [1, 0.25],
    [0.94, 0.39],
    [0.74, 0.53],
    [0.46, 0.68],
    [0.22, 0.82],
    [0.08, 0.95],
    [0, 1],
  ].map(([r, y]) => new THREE.Vector2(r! * R, y! * bulbo));
  const g = new THREE.LatheGeometry(perfil, 20).translate(c.x, c.y + tambor, c.z);
  const oroArriba = c.y + tambor + bulbo;
  return {
    tambor: [new THREE.CylinderGeometry(0.8 * R, 0.84 * R, tambor - friso, 12).translate(c.x, c.y + (tambor - friso) / 2, c.z)],
    friso: [new THREE.CylinderGeometry(0.82 * R, 0.82 * R, friso, 12).translate(c.x, c.y + tambor - friso / 2, c.z)],
    bulbo: g,
    oro: [
      new THREE.CylinderGeometry(0.04 * e, 0.04 * e, 0.7 * e, 5).translate(c.x, oroArriba + 0.3 * e, c.z),
      new THREE.BoxGeometry(0.36 * e, 0.06 * e, 0.06 * e).translate(c.x, oroArriba + 0.48 * e, c.z),
      new THREE.BoxGeometry(0.22 * e, 0.05 * e, 0.05 * e).rotateZ(-0.35).translate(c.x, oroArriba + 0.2 * e, c.z),
    ],
  };
}

/**
 * Las cúpulas: las de las galerías y la cumbre (las de esta torre) y las
 * grandes de las capillas; una malla por dibujo (para todas), más los
 * tambores, los frisos y las cruces.
 */
function crearCupulas(cupulas: readonly CupulaRusia[]): THREE.Object3D[] {
  const tambores: THREE.BufferGeometry[] = [];
  const frisos: THREE.BufferGeometry[] = [];
  const oros: THREE.BufferGeometry[] = [];
  const porDibujo = new Map<number, THREE.BufferGeometry[]>();
  const poner = (g: ReturnType<typeof geometriasCupula>, dibujo: number) => {
    tambores.push(...g.tambor);
    frisos.push(...g.friso);
    oros.push(...g.oro);
    porDibujo.set(dibujo, [...(porDibujo.get(dibujo) ?? []), g.bulbo]);
  };
  for (const c of cupulas) poner(geometriasCupula({ x: c.x, z: c.z, y: c.y - SUELO_RUSIA }), c.color);
  const K = CUPULA_CAPILLA;
  for (const c of CAPILLAS_SAN_BASILIO) poner(geometriasCupula({ x: c.x, z: c.z, y: c.alto }, c.r, c.r * K.tambor, c.r * K.bulbo), c.dibujo);
  const mallas: THREE.Object3D[] = [conSombra(malla(PIEDRA_BLANCA, ...tambores)), malla(LADRILLO, ...frisos), malla(ORO, ...oros)];
  for (const [dibujo, bulbos] of porDibujo) {
    const m = conSombra(new THREE.Mesh(mergeGeometries(bulbos), new THREE.MeshStandardMaterial({ map: texturaCupula(dibujo), roughness: dibujo === 3 ? 0.35 : 0.55, metalness: dibujo === 3 ? 0.5 : 0 })));
    m.name = `cupulas-${dibujo}`;
    mallas.push(m);
  }
  return mallas;
}

/**
 * El cuerpo de las capillas: torres octogonales de ladrillo (con la textura de
 * la torre, en metros), por dentro de lo que choca; arriba, una corona blanca
 * de pináculos. Las cúpulas van con las demás (crearCupulas).
 */
function crearCapillas(textura: THREE.Texture): THREE.Object3D[] {
  const cuerpos: THREE.BufferGeometry[] = [];
  const blancos: THREE.BufferGeometry[] = [];
  for (const c of CAPILLAS_SAN_BASILIO) {
    const r = c.r * CUPULA_CAPILLA.cuerpo - 0.04;
    const g = new THREE.CylinderGeometry(r, r, c.alto, 8, 1, true).translate(c.x, c.alto / 2, c.z);
    const uv = g.attributes.uv!;
    const vuelta = 2 * Math.PI * r;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * vuelta) / 8, (uv.getY(i) * c.alto) / 8);
    cuerpos.push(g);
    // La corona: una franja blanca y ocho pináculos (por dentro del octógono).
    blancos.push(new THREE.CylinderGeometry(r, r, 0.6, 8).translate(c.x, c.alto - 0.3, c.z));
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      blancos.push(new THREE.ConeGeometry(0.28, 1.2, 4).translate(c.x + Math.cos(a) * (r - 0.4), c.alto + 0.6, c.z + Math.sin(a) * (r - 0.4)));
    }
  }
  const m = conSombra(new THREE.Mesh(mergeGeometries(cuerpos), new THREE.MeshStandardMaterial({ map: textura, roughness: 0.95 })));
  m.name = 'capillas';
  return [m, conSombra(malla(PIEDRA_BLANCA, ...blancos))];
}

/** Las galerías y la cumbre: la losa (piedra blanca con una franja de ladrillo), la nieve encima, los pretiles y la tienda de lo alto. */
function crearArriba(): THREE.Group {
  const grupo = new THREE.Group();
  grupo.name = 'galerias-san-basilio';
  const blancas: THREE.BufferGeometry[] = [];
  const rojas: THREE.BufferGeometry[] = [];
  const nieves: THREE.BufferGeometry[] = [];
  const losa = (x0: number, x1: number, z0: number, z1: number, y: number, grosor: number) => {
    rojas.push(caja(x0, x1, y - grosor, y - grosor * 0.55, z0, z1));
    blancas.push(caja(x0, x1, y - grosor * 0.55, y - 0.06, z0, z1));
    nieves.push(caja(x0 + 0.02, x1 - 0.02, y - 0.06, y, z0 + 0.02, z1));
  };
  /** Un pretil de x0 a x1 (de y a y + alto): blanco, con su albardilla roja y nieve encima. */
  const pretil = (x0: number, x1: number, z0: number, z1: number, y: number, alto: number) => {
    blancas.push(caja(x0, x1, y, y + alto - 0.14, z0, z1));
    rojas.push(caja(x0, x1, y + alto - 0.14, y + alto - 0.04, z0, z1));
    nieves.push(caja(x0, x1, y + alto - 0.04, y + alto, z0, z1));
  };
  for (const g of GALERIAS_RUSIA) {
    const y = g.y - SUELO_RUSIA;
    const r = g.rect;
    // La losa entra un poco en la torre (no se ve el hueco con lo achaflanado de las esquinas).
    losa(r.x0, r.x1, r.z0, r.z1 + 1.2, y, GROSOR_GALERIA_RUSIA);
    const A = PRETIL_RUSIA.galeria;
    pretil(r.x0, r.x0 + 0.18, r.z0, r.z1 + 1.2, y, A);
    pretil(r.x1 - 0.18, r.x1, r.z0, r.z1 + 1.2, y, A);
  }
  const C = CUMBRE_RUSIA;
  const H = SAN_BASILIO.alto;
  losa(C.x0, C.x1, C.z0, C.z1, H, GROSOR_CUMBRE_RUSIA);
  const P = PRETIL_RUSIA.cumbre;
  pretil(C.x0, C.x0 + 0.2, C.z0, C.z1, H, P);
  pretil(C.x1 - 0.2, C.x1, C.z0, C.z1, H, P);
  pretil(C.x0, C.x1, C.z1 - 0.2, C.z1, H, P);
  // La tienda: el tambor octogonal blanco con sus arquillos, el chapitel de ocho caras y, arriba, la cupulita de oro.
  const T = TIENDA_RUSIA;
  const tambor = new THREE.CylinderGeometry(T.r - 0.1, T.r, 3.2, 8).translate(T.x, H + 1.6, T.z);
  const friso = new THREE.CylinderGeometry(T.r - 0.05, T.r - 0.05, 0.5, 8).translate(T.x, H + 3.45, T.z);
  const chapitel = new THREE.ConeGeometry(T.r - 0.25, 8.6, 8).translate(T.x, H + 3.7 + 4.3, T.z);
  const linterna = new THREE.CylinderGeometry(0.62, 0.66, 1.1, 8).translate(T.x, H + 12.6, T.z);
  const remate = geometriasCupula({ x: T.x, z: T.z, y: H + 13.15 }, 0.63, 0.84, 1.47);
  const tienda = conSombra(new THREE.Mesh(mergeGeometries([chapitel]), new THREE.MeshStandardMaterial({ map: texturaCupula(4), roughness: 0.6 })));
  grupo.add(
    conSombra(malla(PIEDRA_BLANCA, ...blancas, tambor, linterna)),
    conSombra(malla(LADRILLO, ...rojas, friso)),
    conSombra(malla(NIEVE, ...nieves)),
    tienda,
    conSombra(new THREE.Mesh(remate.bulbo, mate(ORO, { metalness: 0.5, roughness: 0.35 }))),
    malla(ORO, ...remate.oro),
  );
  return grupo;
}

/* ---------- La plaza ---------- */

/** Los bancos (decisión 148): de listones de madera, con las patas de hierro; justo del tamaño de lo que choca. */
function crearBancos(): THREE.Object3D {
  const B = BANCO_RUSIA;
  const madera: THREE.BufferGeometry[] = [];
  const hierro: THREE.BufferGeometry[] = [];
  for (const [x, z] of BANCOS_RUSIA) {
    const s = Math.sign(x); // el respaldo, hacia fuera de la plaza
    const deX = (a: number, b: number) => [x + Math.min(s * a, s * b), x + Math.max(s * a, s * b)] as const;
    for (let k = 0; k < 3; k++) madera.push(caja(...deX(-B.mx + k * 0.2, -B.mx + k * 0.2 + 0.17), B.asiento - 0.06, B.asiento, z - B.mz, z + B.mz));
    for (const y of [0.55, 0.77]) madera.push(caja(...deX(B.mx - B.grueso, B.mx - 0.04), y, y + 0.18, z - B.mz, z + B.mz));
    for (const p of [-0.8, 0.8]) hierro.push(caja(...deX(-B.mx + 0.04, B.mx), 0, B.asiento - 0.06, z + p - 0.03, z + p + 0.03), caja(...deX(B.mx - 0.05, B.mx), 0, B.respaldo, z + p - 0.03, z + p + 0.03));
  }
  return conSombra(fundir([malla(0x8a5a34, ...madera), malla(0x26282c, ...hierro)]));
}

/** Las casetas del mercado de Navidad: de madera, roja o verde, con el tejado de nieve, el mostrador hacia el pasillo y una tira de lucecitas. */
function crearCasetas(): THREE.Object3D[] {
  const C = CASETA;
  const piezas: THREE.Mesh[] = [];
  const luces: THREE.BufferGeometry[] = [];
  CASETAS.forEach(([x, z], i) => {
    const s = x < 0 ? 1 : -1; // hacia dónde da el mostrador (al pasillo del medio)
    const pared = i % 2 ? 0x2f6a3a : 0xa8302a;
    const xf = x + s * C.mx; // la cara del mostrador
    // La caseta, algo metida por el lado del mostrador: ahí, el hueco oscuro de la ventana (todo dentro de lo que choca).
    const xd = xf - s * 0.16;
    piezas.push(
      malla(pared, caja(Math.min(x - s * C.mx, xd), Math.max(x - s * C.mx, xd), 0, 2.2, z - C.mz, z + C.mz)),
      malla(pared, caja(Math.min(xd, xf), Math.max(xd, xf), 0, 1.0, z - C.mz, z + C.mz), caja(Math.min(xd, xf), Math.max(xd, xf), 2.0, 2.2, z - C.mz, z + C.mz)),
      malla(0x2a1e18, caja(Math.min(xd, xf - s * 0.04), Math.max(xd, xf - s * 0.04), 1.0, 2.0, z - C.mz, z + C.mz)),
      malla(0xc89a5a, caja(Math.min(xf - s * 0.3, xf), Math.max(xf - s * 0.3, xf), 0.95, 1.05, z - C.mz + 0.2, z + C.mz - 0.2)),
    );
    // El tejado a dos aguas, a lo largo de z, con nieve: un prisma dentro de la caja que choca.
    const forma = new THREE.Shape();
    forma.moveTo(-C.mx, 0);
    forma.lineTo(C.mx, 0);
    forma.lineTo(0, C.alto - 2.2);
    forma.closePath();
    const tejado = new THREE.ExtrudeGeometry(forma, { depth: 2 * C.mz, bevelEnabled: false }).translate(x, 2.2, z - C.mz);
    piezas.push(malla(NIEVE, tejado));
    for (let k = 0; k < 7; k++) luces.push(new THREE.SphereGeometry(0.06, 5, 4).translate(xf - s * 0.05, 2.12, z - C.mz + 0.2 + (k * (2 * C.mz - 0.4)) / 6));
  });
  const casetas = conSombra(fundir(piezas));
  casetas.name = 'casetas';
  const lucecitas = new THREE.Mesh(mergeGeometries(luces), new THREE.MeshStandardMaterial({ color: 0xffe08a, emissive: 0xffc850, emissiveIntensity: 1.6 }));
  return [casetas, lucecitas];
}

/** El gran abeto: pisos de ramas, con nieve en las puntas, bolas rojas y doradas, lucecitas y la estrella. */
function crearAbeto(): THREE.Object3D[] {
  const A = ABETO;
  const azar = crearAzar(1623);
  const ramas: THREE.BufferGeometry[] = [];
  const nieve: THREE.BufferGeometry[] = [];
  const bolas: THREE.Mesh[] = [];
  const luces: THREE.BufferGeometry[] = [];
  const PISOS = 6;
  for (let k = 0; k < PISOS; k++) {
    const y0 = 1 + k * 1.7;
    const r = A.r * (1 - k / (PISOS + 0.6)) - 0.05;
    ramas.push(new THREE.ConeGeometry(r, 3, 10).translate(A.x, y0 + 1.5, A.z));
    nieve.push(new THREE.ConeGeometry(r * 0.55, 1.1, 10).translate(A.x, y0 + 2.45, A.z));
    for (let i = 0; i < 8; i++) {
      const a = azar() * Math.PI * 2;
      const q = r * entre(azar, 0.55, 0.8);
      bolas.push(malla(i % 2 ? 0xd8302c : ORO, new THREE.SphereGeometry(0.17, 8, 6).translate(A.x + Math.cos(a) * q, y0 + entre(azar, 0.5, 1.2), A.z + Math.sin(a) * q)));
      const b = azar() * Math.PI * 2;
      luces.push(new THREE.SphereGeometry(0.07, 5, 4).translate(A.x + Math.cos(b) * q * 0.95, y0 + entre(azar, 0.3, 1.4), A.z + Math.sin(b) * q * 0.95));
    }
  }
  const tronco = new THREE.CylinderGeometry(0.35, 0.45, 1.4, 8).translate(A.x, 0.7, A.z);
  const estrella = new THREE.OctahedronGeometry(0.55, 0).scale(1, 1.2, 0.4).translate(A.x, A.alto - 0.7, A.z);
  return [
    conSombra(malla(0x1f5a36, ...ramas)),
    malla(NIEVE, ...nieve),
    malla(0x5a3a26, tronco),
    conSombra(fundir(bolas)),
    new THREE.Mesh(mergeGeometries([...luces.map((g) => g.toNonIndexed()), estrella]), new THREE.MeshStandardMaterial({ color: 0xfff0b0, emissive: 0xffd060, emissiveIntensity: 1.8 })),
  ];
}

/** Una barra de bronce de `a` a `b` (para brazos, piernas, espadas): un cilindro de radio `r`. */
function hueso(a: readonly [number, number, number], b: readonly [number, number, number], r0: number, r1 = r0): THREE.BufferGeometry {
  const desde = new THREE.Vector3(...a);
  const hasta = new THREE.Vector3(...b);
  const dir = hasta.clone().sub(desde);
  const g = new THREE.CylinderGeometry(r1, r0, dir.length(), 8);
  g.translate(0, dir.length() / 2, 0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize()));
  return g.translate(desde.x, desde.y, desde.z);
}

/**
 * El monumento a Minin y Pozharski, de cara al Kremlin (+x): el zócalo y el
 * pedestal de granito rojizo, con sus relieves de bronce a los lados, la
 * cornisa con nieve y, encima, las dos figuras de bronce. MININ, de pie, con
 * su túnica larga y la capa, señala al Kremlin con la derecha y sujeta la
 * espada con la izquierda; POZHARSKI, sentado en una piedra, con el casco en
 * punta, coge la espada y apoya el escudo redondo. Todo dentro de su caja.
 */
function geometriasMonumento(): { granito: THREE.BufferGeometry[]; claro: THREE.BufferGeometry[]; nieve: THREE.BufferGeometry[]; bronce: THREE.BufferGeometry[] } {
  const M = MONUMENTO;
  const { x, z } = M;
  const y0 = M.pedestal;
  const granito = [caja(x - M.mx + 0.2, x + M.mx - 0.2, 0.6, y0 - 0.4, z - M.mz + 0.2, z + M.mz - 0.2), caja(x - M.mx, x + M.mx, y0 - 0.4, y0 - 0.08, z - M.mz, z + M.mz)];
  const claro = [caja(x - M.mx, x + M.mx, 0, 0.6, z - M.mz, z + M.mz)];
  const nieve = [caja(x - M.mx + 0.02, x + M.mx - 0.02, y0 - 0.08, y0, z - M.mz + 0.02, z + M.mz - 0.02), caja(x - M.mx + 0.02, x + M.mx - 0.02, 0.6, 0.66, z - M.mz + 0.02, z - M.mz + 0.18)];
  // Los relieves, en las dos caras largas (dentro del zócalo: no sobresalen).
  const bronce: THREE.BufferGeometry[] = [caja(x + M.mx - 0.2, x + M.mx - 0.12, 1.2, 3.2, z - 1.8, z + 1.8), caja(x - M.mx + 0.12, x - M.mx + 0.2, 1.2, 3.2, z - 1.8, z + 1.8)];
  // Minin, de pie (delante, hacia −z).
  const [mx, mz] = [x - 0.3, z - 0.9];
  bronce.push(
    hueso([mx - 0.15, y0, mz], [mx - 0.12, y0 + 1.3, mz], 0.13, 0.15),
    hueso([mx + 0.15, y0, mz + 0.05], [mx + 0.12, y0 + 1.3, mz], 0.13, 0.15),
    new THREE.ConeGeometry(0.55, 1.8, 10, 1, true).translate(mx, y0 + 1.6, mz), // la túnica
    hueso([mx, y0 + 1.4, mz], [mx, y0 + 2.8, mz], 0.32, 0.36),
    new THREE.SphereGeometry(0.24, 10, 8).translate(mx, y0 + 3.1, mz),
    new THREE.ConeGeometry(0.2, 0.36, 8).rotateX(Math.PI).translate(mx + 0.08, y0 + 2.86, mz), // la barba
    new THREE.ConeGeometry(0.62, 2.4, 10, 1, true).translate(mx - 0.25, y0 + 1.55, mz + 0.05), // la capa, por detrás
    hueso([mx + 0.2, y0 + 2.65, mz], [mx + 1.3, y0 + 3.35, mz - 0.1], 0.09, 0.08), // el brazo que señala
    hueso([mx - 0.25, y0 + 2.6, mz], [mx - 0.5, y0 + 1.9, mz + 0.1], 0.09),
    hueso([mx - 0.55, y0 + 2.0, mz + 0.1], [mx - 0.6, y0 + 0.25, mz + 0.1], 0.04, 0.03), // la espada
    hueso([mx - 0.75, y0 + 1.95, mz + 0.1], [mx - 0.35, y0 + 1.95, mz + 0.1], 0.035),
  );
  // Pozharski, sentado (detrás, hacia +z).
  const [px, pz] = [x - 0.2, z + 1.0];
  bronce.push(
    caja(px - 0.75, px + 0.3, y0, y0 + 0.75, pz - 0.6, pz + 0.6), // la piedra
    hueso([px - 0.25, y0 + 0.8, pz], [px - 0.35, y0 + 2.05, pz], 0.3, 0.33),
    new THREE.SphereGeometry(0.22, 10, 8).translate(px - 0.35, y0 + 2.3, pz),
    new THREE.ConeGeometry(0.24, 0.5, 10).translate(px - 0.35, y0 + 2.62, pz), // el casco en punta
    hueso([px - 0.2, y0 + 0.85, pz - 0.18], [px + 0.55, y0 + 0.85, pz - 0.18], 0.14),
    hueso([px - 0.2, y0 + 0.85, pz + 0.18], [px + 0.55, y0 + 0.85, pz + 0.18], 0.14),
    hueso([px + 0.55, y0 + 0.85, pz - 0.18], [px + 0.62, y0, pz - 0.18], 0.12, 0.1),
    hueso([px + 0.55, y0 + 0.85, pz + 0.18], [px + 0.62, y0, pz + 0.18], 0.12, 0.1),
    hueso([px - 0.2, y0 + 1.85, pz - 0.2], [px + 0.35, y0 + 1.25, pz - 0.3], 0.08), // el brazo, a la espada
    hueso([px + 0.4, y0 + 0.2, pz - 0.35], [px + 0.4, y0 + 2.4, pz - 0.35], 0.035, 0.03), // la espada, de pie
    new THREE.CylinderGeometry(0.62, 0.62, 0.08, 18).rotateZ(Math.PI / 2).translate(px + 0.95, y0 + 0.66, pz + 0.75), // el escudo
    new THREE.SphereGeometry(0.12, 8, 6).translate(px + 1.0, y0 + 0.66, pz + 0.75),
  );
  return { granito, claro, nieve, bronce };
}

/**
 * El Mausoleo de Lenin: los escalones de granito rojo, cada uno con su franja
 * de piedra negra arriba (como lo que choca), la puerta negra hacia la plaza
 * (con su letrero de piedra roja encima) y el templete de arriba, con sus
 * columnas negras y su tejado.
 */
function geometriasMausoleo(): { rojo: THREE.BufferGeometry[]; negro: THREE.BufferGeometry[]; nieve: THREE.BufferGeometry[] } {
  const L = MAUSOLEO;
  const rojo: THREE.BufferGeometry[] = [];
  const negro: THREE.BufferGeometry[] = [];
  const nieve: THREE.BufferGeometry[] = [];
  let abajo = 0;
  L.escalones.forEach((e, i) => {
    const [x0, x1, z0, z1] = [L.x0 + e.mete, L.x1 - Math.min(e.mete, 0.4), L.z0 + e.mete, L.z1 - e.mete];
    const banda = i === 0 ? 0.45 : 0.35;
    // El primero deja el hueco de la puerta, metida 0,3 m.
    if (i === 0) {
      const [pz0, pz1] = [-121.2, -116.8];
      rojo.push(caja(x0, x1, abajo, e.alto - banda, z0, pz0), caja(x0, x1, abajo, e.alto - banda, pz1, z1), caja(x0 + 0.3, x1, abajo, e.alto - banda, pz0, pz1), caja(x0, x0 + 0.3, 1.9, e.alto - banda, pz0, pz1));
      negro.push(caja(x0 + 0.28, x0 + 0.3, abajo, 1.9, pz0, pz1));
    } else rojo.push(caja(x0, x1, abajo, e.alto - banda, z0, z1));
    negro.push(caja(x0, x1, e.alto - banda, e.alto - 0.04, z0, z1));
    nieve.push(caja(x0 + 0.02, x1 - 0.02, e.alto - 0.04, e.alto, z0 + 0.02, z1 - 0.02));
    abajo = e.alto;
  });
  // El templete: la losa de abajo, las columnas negras alrededor de un núcleo oscuro y el tejado rojo con nieve.
  const T = L.templete;
  const [x0, x1, z0, z1] = [L.x0 + T.mete, L.x1 - 0.4, L.z0 + T.mete, L.z1 - T.mete];
  negro.push(caja(x0 + 0.5, x1 - 0.5, abajo, T.alto - 0.5, z0 + 0.5, z1 - 0.5));
  for (let x = x0 + 0.2; x <= x1 - 0.2 + 1e-6; x += (x1 - x0 - 0.4) / 3)
    for (const zc of [z0 + 0.2, z1 - 0.2]) negro.push(caja(x - 0.2, x + 0.2, abajo, T.alto - 0.5, zc - 0.2, zc + 0.2));
  for (let zc = z0 + 0.2; zc <= z1 - 0.2 + 1e-6; zc += (z1 - z0 - 0.4) / 4) negro.push(caja(x0, x0 + 0.4, abajo, T.alto - 0.5, zc - 0.2, zc + 0.2));
  rojo.push(caja(x0, x1, T.alto - 0.5, T.alto - 0.06, z0, z1));
  nieve.push(caja(x0 + 0.02, x1 - 0.02, T.alto - 0.06, T.alto, z0 + 0.02, z1 - 0.02));
  return { rojo, negro, nieve };
}

/** Los abetos azules de junto a la muralla: tres pisos de ramas (dentro de su poste) y el tronco. */
function geometriasAbetosAzules(): { ramas: THREE.BufferGeometry[]; nieve: THREE.BufferGeometry[]; tronco: THREE.BufferGeometry[] } {
  const A = ABETO_AZUL;
  const ramas: THREE.BufferGeometry[] = [];
  const nieve: THREE.BufferGeometry[] = [];
  const tronco: THREE.BufferGeometry[] = [];
  for (const [x, z] of ABETOS_KREMLIN) {
    for (let k = 0; k < 3; k++) {
      const r = (A.r - 0.05) * (1 - k * 0.27);
      ramas.push(new THREE.ConeGeometry(r, 3.6, 9).translate(x, 1.6 + k * 2.3 + 1.8, z));
      nieve.push(new THREE.ConeGeometry(r * 0.5, 1, 9).translate(x, 1.6 + k * 2.3 + 3.1, z));
    }
    tronco.push(new THREE.CylinderGeometry(0.18, 0.22, 1.7, 6).translate(x, 0.85, z));
  }
  return { ramas, nieve, tronco };
}

/**
 * La catedral de Kazán: el cuerpo de ladrillo rojo con sus pilastras y sus
 * arquillos blancos (textura), la cornisa blanca, los tejados verdes en
 * escalones con sus kokóshniki y, encima, el tambor con su cúpula verde de
 * estrellas doradas y la cruz.
 */
function crearKazan(): THREE.Object3D[] {
  const K = KAZAN;
  const cx = (K.x0 + K.x1) / 2;
  const cz = (K.z0 + K.z1) / 2;
  const CUERPO = 8;
  const paredes = [
    pared(K.x0, K.z1, K.x1, K.z1, 0, CUERPO, 6),
    pared(K.x1, K.z1, K.x1, K.z0, 0, CUERPO, 7),
    pared(K.x1, K.z0, K.x0, K.z0, 0, CUERPO, 6),
    pared(K.x0, K.z0, K.x0, K.z1, 0, CUERPO, 7),
  ];
  const muros = new THREE.Mesh(mergeGeometries(paredes), new THREE.MeshStandardMaterial({ map: texturaKazan(), roughness: 0.9 }));
  muros.castShadow = muros.receiveShadow = true;
  const blanco = [caja(K.x0, K.x1, CUERPO, CUERPO + 0.5, K.z0, K.z1)];
  // Los tejados: dos escalones verdes (dentro de lo que choca) con kokóshniki blancos encima.
  const verde = [caja(K.x0 + 0.3, K.x1 - 0.3, CUERPO + 0.5, CUERPO + 1.6, K.z0 + 0.3, K.z1 - 0.3), caja(K.x0 + 2, K.x1 - 2, CUERPO + 1.6, CUERPO + 2.8, K.z0 + 2, K.z1 - 2)];
  for (const [dx, dz] of [[-1, 0], [1, 0], [0, -1], [0, 1]] as const) {
    // Medio disco de pie, mirando hacia fuera (por debajo de lo alto que choca).
    const g = new THREE.CylinderGeometry(1.1, 1.1, 0.3, 16, 1, false, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2).rotateY(Math.atan2(dx, dz));
    blanco.push(g.translate(cx + dx * (K.x1 - K.x0 - 4.4) / 2, CUERPO + 2.8, cz + dz * (K.z1 - K.z0 - 4.4) / 2));
  }
  // El tambor y la cúpula.
  const C = K.cupula;
  const tamborAlto = 3;
  blanco.push(new THREE.CylinderGeometry(C.r * 0.78, C.r * 0.8, tamborAlto, 12).translate(cx, K.alto + tamborAlto / 2, cz));
  const bulbo = new THREE.LatheGeometry(
    [[0.82, 0], [0.98, 0.18], [1, 0.33], [0.88, 0.52], [0.58, 0.72], [0.25, 0.88], [0.06, 0.98], [0, 1]].map(([r, y]) => new THREE.Vector2(r! * (C.r - 0.03), y! * (C.alto - K.alto - tamborAlto - 0.9))),
    18,
  ).translate(cx, K.alto + tamborAlto, cz);
  const cupula = new THREE.Mesh(bulbo, new THREE.MeshStandardMaterial({ map: texturaEstrellas(), roughness: 0.5 }));
  cupula.castShadow = true;
  const oro = [hueso([cx, C.alto - 0.95, cz], [cx, C.alto + 0.4, cz], 0.05), caja(cx - 0.4, cx + 0.4, C.alto - 0.05, C.alto + 0.05, cz - 0.05, cz + 0.05)];
  return [muros, conSombra(malla(PIEDRA_BLANCA, ...blanco)), conSombra(malla(0x2f7a52, ...verde)), cupula, malla(ORO, ...oro)];
}

/** La cúpula verde con estrellas doradas (la de Kazán). */
function texturaEstrellas(): THREE.CanvasTexture {
  const azar = crearAzar(1634);
  return lienzo(256, 128, (ctx) => {
    ctx.fillStyle = '#2f7a52';
    ctx.fillRect(0, 0, 256, 128);
    ctx.fillStyle = '#f2c84a';
    for (let i = 0; i < 46; i++) {
      const [x, y] = [azar() * 256, 10 + azar() * 108];
      ctx.beginPath();
      for (let k = 0; k < 10; k++) {
        const r = k % 2 ? 2 : 5;
        const a = (k / 10) * Math.PI * 2 - Math.PI / 2;
        ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
      }
      ctx.fill();
    }
  });
}

/** La pista de patinaje: el hielo, brillante, y la valla blanca con su barandilla roja (como lo que choca), con la entrada hacia el medio de la plaza. */
function crearPista(): THREE.Object3D[] {
  const P = PISTA_RUSIA;
  const hielo = new THREE.Mesh(plano(P.x0 + P.grueso, P.x1 - P.grueso, P.z0 + P.grueso, P.z1 - P.grueso, 0.035), mate(0xd6ecf6, { roughness: 0.12, metalness: 0.1 }));
  hielo.receiveShadow = true;
  hielo.name = 'pista';
  const medioZ = (P.z0 + P.z1) / 2;
  const tramos: [number, number, number, number][] = [
    [P.x0, P.x1, P.z0, P.z0 + P.grueso],
    [P.x0, P.x1, P.z1 - P.grueso, P.z1],
    [P.x0, P.x0 + P.grueso, P.z0, P.z1],
    [P.x1 - P.grueso, P.x1, P.z0, medioZ - P.entrada / 2],
    [P.x1 - P.grueso, P.x1, medioZ + P.entrada / 2, P.z1],
  ];
  const valla = tramos.map(([x0, x1, z0, z1]) => caja(x0, x1, 0, P.valla - 0.12, z0, z1));
  const baranda = tramos.map(([x0, x1, z0, z1]) => caja(x0, x1, P.valla - 0.12, P.valla, z0, z1));
  return [hielo, conSombra(malla(0xf2f4f8, ...valla)), malla(0xc8302c, ...baranda)];
}

/** El monumento, el Mausoleo, los abetos azules, el Lobnoye Mesto, las farolas y los muñecos de nieve. */
function crearPlaza(): THREE.Object3D[] {
  const mon = geometriasMonumento();
  const mau = geometriasMausoleo();
  const abetos = geometriasAbetosAzules();
  const L = LOBNOYE;
  const piedra = [new THREE.CylinderGeometry(L.r - 0.05, L.r - 0.05, L.alto - 0.35, 24).translate(L.x, (L.alto - 0.35) / 2, L.z), new THREE.CylinderGeometry(L.r - 0.05, L.r - 0.05, 0.3, 24, 1, true).translate(L.x, L.alto - 0.2, L.z)];
  const nieveL = [new THREE.CylinderGeometry(L.r - 0.3, L.r - 0.3, 0.06, 24).translate(L.x, L.alto - 0.32, L.z)];
  // Las farolas: el poste negro, el farol encendido y su tejadillo.
  const postes: THREE.BufferGeometry[] = [];
  const faroles: THREE.BufferGeometry[] = [];
  for (const [x, z] of FAROLAS_RUSIA) {
    postes.push(new THREE.CylinderGeometry(0.07, 0.12, 4.5, 6).translate(x, 2.25, z), new THREE.ConeGeometry(0.17, 0.25, 6).translate(x, 4.88, z));
    faroles.push(new THREE.CylinderGeometry(0.16, 0.12, 0.4, 6).translate(x, 4.6, z));
  }
  // Los muñecos de nieve: tres bolas, los botones, la nariz de zanahoria y la bufanda.
  const bolasNieve: THREE.BufferGeometry[] = [];
  const negro: THREE.BufferGeometry[] = [];
  const zanahorias: THREE.BufferGeometry[] = [];
  const bufandas: THREE.BufferGeometry[] = [];
  for (const [x, z] of MUNECOS_NIEVE) {
    const r = MUNECO.r - 0.08;
    bolasNieve.push(new THREE.SphereGeometry(r, 12, 8).translate(x, r - 0.06, z), new THREE.SphereGeometry(0.4, 12, 8).translate(x, 1.18, z), new THREE.SphereGeometry(0.26, 10, 8).translate(x, 1.6, z));
    // La cara, hacia el centro de la plaza.
    const s = x < 0 ? 1 : -1;
    negro.push(...[0.95, 1.15, 1.35].map((y) => new THREE.SphereGeometry(0.045, 5, 4).translate(x + s * Math.sqrt(0.4 ** 2 - (y - 1.18) ** 2), y, z)));
    negro.push(...[-0.08, 0.08].map((dz) => new THREE.SphereGeometry(0.035, 5, 4).translate(x + s * 0.23, 1.68, z + dz)));
    zanahorias.push(new THREE.ConeGeometry(0.05, 0.22, 6).rotateZ(-s * (Math.PI / 2)).translate(x + s * 0.32, 1.6, z));
    bufandas.push(new THREE.TorusGeometry(0.3, 0.07, 6, 14).rotateX(Math.PI / 2).translate(x, 1.42, z));
  }
  return [
    conSombra(malla(0x7e5c54, ...mon.granito)),
    conSombra(malla(0x9a8a84, ...mon.claro)),
    malla(NIEVE, ...mon.nieve, ...nieveL, ...mau.nieve, ...abetos.nieve),
    conSombra(new THREE.Mesh(juntar(mon.bronce), mate(0x3e5446, { metalness: 0.5, roughness: 0.45 }))),
    conSombra(malla(0x7a2a24, ...mau.rojo)),
    conSombra(malla(0x1e1c20, ...mau.negro)),
    conSombra(malla(0x2c5a58, ...abetos.ramas)),
    malla(0x4a3426, ...abetos.tronco),
    conSombra(malla(PIEDRA_BLANCA, ...piedra)),
    conSombra(malla(0x24242a, ...postes, ...negro)),
    new THREE.Mesh(juntar(faroles), mate(0xffe2a0, { emissive: 0xffc060, emissiveIntensity: 1.5 })),
    conSombra(malla(0xffffff, ...bolasNieve)),
    malla(0xf08a2a, ...zanahorias),
    malla(0xc8302c, ...bufandas),
  ];
}

/** La torre Spásskaya: el cuerpo de ladrillo con sus remates blancos, el reloj (hacia la plaza y hacia la catedral), el chapitel verde y la estrella roja. */
function crearSpasskaya(): THREE.Object3D[] {
  const S = SPASSKAYA;
  const cx = (S.x0 + S.x1) / 2;
  const cz = (S.z0 + S.z1) / 2;
  const rojo = [
    caja(S.x0 + 0.05, S.x1 - 0.05, 0, S.alto - 0.05, S.z0 + 0.05, S.z1 - 0.05),
    caja(cx - 3.6, cx + 3.6, S.alto, S.alto + 4, cz - 3.6, cz + 3.6),
    new THREE.CylinderGeometry(2.6, 2.9, 3, 8).translate(cx, S.alto + 5.5, cz),
  ];
  const blanco = [
    caja(S.x0, S.x1, S.alto - 1.2, S.alto - 0.6, S.z0, S.z1),
    ...[
      [S.x0 + 0.4, S.z0 + 0.4],
      [S.x0 + 0.4, S.z1 - 0.4],
      [S.x1 - 0.4, S.z0 + 0.4],
      [S.x1 - 0.4, S.z1 - 0.4],
    ].map(([x, z]) => new THREE.ConeGeometry(0.4, 2.4, 4).translate(x!, S.alto + 1.2, z!)),
  ];
  // El reloj: esfera azul oscura con su aro dorado, en la cara que da a la plaza (−x) y en la de la catedral (+z).
  const esfera = new THREE.CircleGeometry(1.6, 24);
  const reloj = [esfera.clone().rotateY(-Math.PI / 2).translate(cx - 3.62, S.alto + 2, cz), esfera.clone().translate(cx, S.alto + 2, cz + 3.62)];
  const aro = new THREE.TorusGeometry(1.6, 0.12, 6, 24);
  const oro = [aro.clone().rotateY(-Math.PI / 2).translate(cx - 3.63, S.alto + 2, cz), aro.clone().translate(cx, S.alto + 2, cz + 3.63)];
  const chapitel = new THREE.ConeGeometry(2.6, S.chapitel - S.alto - 7, 8).translate(cx, S.alto + 7 + (S.chapitel - S.alto - 7) / 2, cz);
  const estrella = new THREE.OctahedronGeometry(0.9, 0).scale(1, 1, 0.3).translate(cx, S.chapitel + 0.8, cz);
  return [
    conSombra(malla(0xa8382c, ...rojo)),
    conSombra(malla(PIEDRA_BLANCA, ...blanco)),
    malla(0x1c2c58, ...reloj),
    malla(ORO, ...oro),
    conSombra(malla(0x2f6a4a, chapitel)),
    new THREE.Mesh(estrella, mate(0xd81c2c, { emissive: 0xc0101c, emissiveIntensity: 1.2 })),
  ];
}

/** Una torre de la muralla del Kremlin: el cuerpo de ladrillo, la franja blanca y el chapitel verde de cuatro caras. */
function torreMuralla(xm: number, z: number, alto: number, rojo: THREE.BufferGeometry[], blanco: THREE.BufferGeometry[], verde: THREE.BufferGeometry[]): void {
  rojo.push(caja(xm + 0.1, xm + 7, 0, alto, z - 3.5, z + 3.5));
  blanco.push(caja(xm + 0.05, xm + 7.05, alto - 1, alto - 0.5, z - 3.55, z + 3.55));
  verde.push(new THREE.ConeGeometry(3.4, alto * 0.6, 4).rotateY(Math.PI / 4).translate(xm + 3.6, alto + alto * 0.3, z));
}

/**
 * Lo que cierra la plaza, justo por fuera de los bordes (no se llega: solo se
 * ve). La muralla del Kremlin (+x), con sus almenas de cola de golondrina, la
 * torre del Senado (detrás del Mausoleo) y la NIKÓLSKAYA, la gótica, con sus
 * pináculos blancos, el chapitel verde y su estrella roja. La fachada del GUM
 * (−x), de piedra clara, con sus escaparates y ventanas de arco encendidos,
 * las guirnaldas de bombillas, el pabellón del medio con su gran arco y sus
 * torrecillas de tejado verde. Al fondo (−z), el MUSEO DE HISTORIA, de ladrillo
 * rojo oscuro con sus remates blancos, sus dos torres altas de chapitel
 * plateado y el águila dorada, y sus torrecillas; y, a su lado, la PUERTA DE
 * LA RESURRECCIÓN, con sus dos arcos y sus dos torres de chapitel verde.
 */
function crearAlrededor(): THREE.Object3D[] {
  const B = BORDES_RUSIA;
  const rojo: THREE.BufferGeometry[] = [];
  const blanco: THREE.BufferGeometry[] = [];
  const verde: THREE.BufferGeometry[] = [];
  const plata: THREE.BufferGeometry[] = [];
  const oro: THREE.BufferGeometry[] = [];
  const oscuro: THREE.BufferGeometry[] = [];
  const piedraGum: THREE.BufferGeometry[] = [];
  const estrellas: THREE.BufferGeometry[] = [];
  // La muralla del Kremlin: de detrás del museo hasta pasada la catedral, con sus almenas.
  const [mz0, mz1] = [B.z0 - 20, B.z1 + 47];
  const xm = B.x1;
  rojo.push(caja(xm + 0.1, xm + 3, 0, 9, mz0, mz1));
  for (let z = mz0 + 0.6; z < mz1; z += 2) {
    if (z > SPASSKAYA.z0 - 1 && z < SPASSKAYA.z1 + 1) continue;
    if (z > -210 && z < -199) continue; // la Nikólskaya
    rojo.push(caja(xm + 0.2, xm + 1.2, 9, 10.6, z, z + 1.1));
  }
  // La torre del Senado, detrás del Mausoleo.
  torreMuralla(xm, -119, 19, rojo, blanco, verde);
  // La Nikólskaya: el cuerpo rojo, el piso gótico blanco con sus pináculos, el octógono y el chapitel verde con la estrella.
  const zn = -205;
  const xn = xm + 3.6;
  rojo.push(caja(xm + 0.1, xm + 7.1, 0, 17, zn - 3.5, zn + 3.5));
  blanco.push(caja(xm + 0.6, xm + 6.6, 17, 24, zn - 3, zn + 3));
  for (const [dx, dz] of [[-1, -1], [-1, 1], [1, -1], [1, 1]] as const) blanco.push(new THREE.ConeGeometry(0.45, 3.4, 4).translate(xn + dx * 3.2, 25.2, zn + dz * 3.2));
  for (const [dx, dz] of [[-1, 0], [1, 0], [0, -1], [0, 1]] as const) blanco.push(new THREE.ConeGeometry(0.9, 2.6, 4).rotateY(Math.PI / 4).translate(xn + dx * 2.4, 25.3, zn + dz * 2.4));
  blanco.push(new THREE.CylinderGeometry(2.1, 2.4, 6, 8).translate(xn, 27, zn));
  verde.push(new THREE.ConeGeometry(2.2, 14, 8).translate(xn, 37, zn));
  estrellas.push(new THREE.OctahedronGeometry(0.8, 0).scale(1, 1, 0.3).translate(xn, 44.8, zn));
  // El GUM: el cuerpo (detrás de su fachada) y la fachada con su textura, encendida.
  const xg = B.x0;
  const [gz0, gz1] = [-205, -40];
  piedraGum.push(caja(xg - 26, xg - 0.3, 0, 17, gz0, gz1));
  const fachada = mergeGeometries([pared(xg - 0.12, gz1, xg - 0.12, gz0, 0, 17, 9), pared(xg - 0.34, -122 + 7, xg - 0.34, -122 - 7, 17, 23, 9)]);
  // El pabellón del medio: más alto, con el gran arco de la entrada y dos torrecillas.
  const zc = -122;
  piedraGum.push(caja(xg - 6, xg - 0.3, 17, 23, zc - 7, zc + 7));
  oscuro.push(caja(xg - 0.32, xg - 0.14, 0.9, 6.5, zc - 2.6, zc + 2.6));
  blanco.push(new THREE.TorusGeometry(2.85, 0.25, 6, 18, Math.PI).rotateY(Math.PI / 2).translate(xg - 0.35, 6.5, zc));
  const frontonGum = new THREE.Shape();
  frontonGum.moveTo(-7, 0);
  frontonGum.lineTo(7, 0);
  frontonGum.lineTo(0, 4);
  frontonGum.closePath();
  piedraGum.push(new THREE.ExtrudeGeometry(frontonGum, { depth: 5.6, bevelEnabled: false }).rotateY(Math.PI / 2).translate(xg - 6, 23, zc));
  // Las torrecillas de la fachada, con su tejado verde en tienda y una bola dorada.
  for (const z of [gz0 + 3, -170, zc - 7.5, zc + 7.5, -74, gz1 - 3]) {
    const alto = Math.abs(z - zc) < 9 ? 27 : 21;
    piedraGum.push(caja(xg - 3.6, xg - 0.3, 17, alto, z - 1.6, z + 1.6));
    verde.push(new THREE.ConeGeometry(2.4, 4.6, 4).rotateY(Math.PI / 4).translate(xg - 1.95, alto + 2.3, z));
    oro.push(new THREE.SphereGeometry(0.28, 8, 6).translate(xg - 1.95, alto + 4.8, z));
  }
  // El Museo de Historia.
  const zm = B.z0;
  const fachadaMuseo = pared(-34, zm - 0.12, 34, zm - 0.12, 0, 18, 10);
  rojo.push(caja(-34, 34, 0, 18, zm - 22, zm - 0.3));
  // El cuerpo del medio, con su frontón blanco; las dos torres altas y las de las esquinas.
  rojo.push(caja(-6, 6, 18, 22, zm - 12, zm - 0.6));
  const fronton = new THREE.Shape();
  fronton.moveTo(-6, 0);
  fronton.lineTo(6, 0);
  fronton.lineTo(0, 3.5);
  fronton.closePath();
  blanco.push(new THREE.ExtrudeGeometry(fronton, { depth: 11.4, bevelEnabled: false }).translate(0, 22, zm - 12));
  for (const [x, alto, ancho, punta] of [[-11, 27, 3.2, 13], [11, 27, 3.2, 13], [-31, 22, 2.6, 9], [31, 22, 2.6, 9]] as const) {
    rojo.push(caja(x - ancho, x + ancho, 18, alto, zm - 2 * ancho - 0.6, zm - 0.6));
    blanco.push(caja(x - ancho - 0.1, x + ancho + 0.1, alto - 0.8, alto, zm - 2 * ancho - 0.7, zm - 0.5));
    for (const [dx, dz] of [[-1, -1], [-1, 1], [1, -1], [1, 1]] as const) blanco.push(new THREE.ConeGeometry(0.35, 2.4, 4).translate(x + dx * (ancho - 0.3), alto + 1.2, zm - ancho - 0.6 + dz * (ancho - 0.3)));
    plata.push(new THREE.ConeGeometry(ancho * 0.8, punta, 8).translate(x, alto + punta / 2, zm - ancho - 0.6));
    oro.push(new THREE.OctahedronGeometry(0.5, 0).scale(1.4, 1, 0.3).translate(x, alto + punta + 0.4, zm - ancho - 0.6));
  }
  // Los pináculos blancos del tejado, a lo largo de la fachada.
  for (let x = -32; x <= 32; x += 4) if (Math.abs(Math.abs(x) - 11) > 3.5 && Math.abs(x) > 7 && Math.abs(Math.abs(x) - 31) > 2.6) blanco.push(new THREE.ConeGeometry(0.4, 2.8, 4).translate(x, 19.4, zm - 0.8));
  // La Puerta de la Resurrección (al lado del museo, hacia el GUM): el cuerpo rojo con sus dos arcos y sus dos torres.
  rojo.push(caja(-45, -35, 0, 11, zm - 7, zm - 0.3));
  for (const x of [-42.4, -37.6]) oscuro.push(caja(x - 1.5, x + 1.5, 0, 5, zm - 0.32, zm - 0.14));
  blanco.push(caja(-45.1, -34.9, 10.4, 11, zm - 7.1, zm - 0.2));
  for (const x of [-43.6, -36.4]) {
    rojo.push(caja(x - 1.5, x + 1.5, 11, 18, zm - 5.2, zm - 2.2));
    blanco.push(new THREE.CylinderGeometry(1.2, 1.4, 2.6, 8).translate(x, 19.3, zm - 3.7));
    verde.push(new THREE.ConeGeometry(1.25, 6.4, 8).translate(x, 23.8, zm - 3.7));
    oro.push(new THREE.OctahedronGeometry(0.45, 0).scale(1.4, 1, 0.3).translate(x, 27.4, zm - 3.7));
  }
  // La nieve encima de todo lo llano.
  const nieve = [caja(xm + 0.1, xm + 3, 9, 9.12, mz0, mz1), caja(xg - 26, xg - 0.3, 17, 17.15, gz0, gz1), caja(-34, 34, 18, 18.15, zm - 22, zm - 0.3), caja(-45, -35, 11, 11.12, zm - 7, zm - 0.3)];
  const conLuz = new THREE.Mesh(fachada, new THREE.MeshStandardMaterial({ map: texturaGum(false), emissiveMap: texturaGum(true), emissive: 0xffffff, emissiveIntensity: 0.8, roughness: 0.85 }));
  conLuz.name = 'gum';
  const museo = new THREE.Mesh(fachadaMuseo, new THREE.MeshStandardMaterial({ map: texturaMuseo(), roughness: 0.9 }));
  museo.name = 'museo';
  return [
    conSombra(malla(0xa63a2c, ...rojo)),
    conSombra(malla(PIEDRA_BLANCA, ...blanco)),
    conSombra(malla(0x2f6a4a, ...verde)),
    malla(0xc4ccd2, ...plata),
    malla(ORO, ...oro),
    malla(0x2a2630, ...oscuro),
    conSombra(malla(0xe4d8c0, ...piedraGum)),
    malla(NIEVE, ...nieve),
    new THREE.Mesh(juntar(estrellas), mate(0xd81c2c, { emissive: 0xc0101c, emissiveIntensity: 1.2 })),
    conLuz,
    museo,
  ];
}

/** El suelo: la plaza nevada (hasta bajo los edificios de alrededor) y, por detrás de la catedral, la bajada hacia el río. */
function crearSuelo(): THREE.Mesh {
  const P = PLAZA_DIBUJADA;
  const piso = new THREE.Mesh(suelo(P.x0, P.x1, P.z0, P.z1, 0, 4), new THREE.MeshStandardMaterial({ map: texturaPlaza(), roughness: 0.75 }));
  piso.receiveShadow = true;
  piso.name = 'suelo-rusia';
  return piso;
}

export interface EscenarioRusia {
  grupo: THREE.Group;
  /** `llegada`: el Portal de la plaza; `grecia`: el de la cumbre. */
  actualizar(camara: THREE.Vector3, t: number, llegada: FaseApertura, grecia: FaseApertura): void;
}

/** `seCaen`: los salientes que se caen (no se dibujan aquí, decisión 141). */
export function crearRusia(t: SanBasilio, seCaen: ReadonlySet<number>): EscenarioRusia {
  const grupo = new THREE.Group();
  grupo.name = 'rusia';
  // En su sitio del mundo: lejos de todo y con el suelo a 2460 m.
  grupo.position.set(CENTRO_RUSIA.x, SUELO_RUSIA, CENTRO_RUSIA.z);
  // El cielo de la tarde de invierno: blanco azulado, más claro y algo rosado en el horizonte, con el sol bajo y pálido.
  const cielo = crearCielo(0x9fb8d6, 0xf2ece8);
  cielo.add(crearSolInvierno());
  const vistas = crearVistasRusia();
  // El Portal de llegada: el de Madrid, girado media vuelta y bajado al suelo; con la marca de Rusia encendida.
  const llegada = crearPortal(13);
  const giro = new THREE.Group();
  giro.position.set(PORTAL_LLEGADA_RUSIA.x, 0, PORTAL_LLEGADA_RUSIA.z);
  giro.rotation.y = Math.PI;
  llegada.grupo.position.set(-PORTAL.x, -TORRES.alto, -PORTAL.z);
  giro.add(llegada.grupo);
  // El Portal hacia Grecia, en la cumbre.
  const grecia = crearPortal(13);
  grecia.grupo.position.set(PORTAL_GRECIA.x - PORTAL.x, SAN_BASILIO.alto - TORRES.alto, PORTAL_GRECIA.z - PORTAL.z);
  const ladrillo = texturaTorre();
  // Todo lo de color liso (sin textura, sin brillo ni metal), junto en una sola malla: una llamada de dibujo.
  const lisos = juntarLisos([
    ...crearCapillas(ladrillo),
    ...crearCupulas(t.cupulas),
    ...crearCasetas(),
    crearBancos(),
    ...crearAbeto(),
    ...crearPlaza(),
    ...crearKazan(),
    ...crearPista(),
    ...crearSpasskaya(),
    ...crearAlrededor(),
  ]);
  grupo.add(
    cielo,
    crearSuelo(),
    crearNieveSuelo(),
    crearTorre(ladrillo),
    crearSalientes(t, seCaen),
    crearArriba(),
    ...lisos,
    vistas.grupo,
    giro,
    grecia.grupo,
  );
  return {
    grupo,
    actualizar(camara, tiempo, faseLlegada, faseGrecia) {
      if (!grupo.visible) return;
      cielo.position.set(camara.x - grupo.position.x, camara.y - grupo.position.y, camara.z - grupo.position.z);
      vistas.actualizar(tiempo);
      llegada.animar(tiempo, faseLlegada);
      grecia.animar(tiempo, faseGrecia);
    },
  };
}

/**
 * Junta en una sola malla (`fundir`, con el color en los vértices) las de
 * color liso: sin textura, sin luz propia, sin metal y opacas. Las demás
 * quedan como estaban. Así la plaza cuesta muchas menos llamadas de dibujo.
 */
function juntarLisos(objetos: THREE.Object3D[]): THREE.Object3D[] {
  const lisas: THREE.Mesh[] = [];
  const otros: THREE.Object3D[] = [];
  for (const o of objetos) {
    const m = o instanceof THREE.Mesh ? (o.material as THREE.MeshStandardMaterial) : null;
    const lisa = m && !Array.isArray((o as THREE.Mesh).material) && m.isMeshStandardMaterial && !m.map && !m.vertexColors && m.emissive.getHex() === 0 && m.metalness === 0 && !m.transparent && m.roughness > 0.5 && o.position.lengthSq() === 0;
    if (lisa) lisas.push(o as THREE.Mesh);
    else otros.push(o);
  }
  if (lisas.length === 0) return otros;
  const junta = conSombra(fundir(lisas));
  junta.name = 'plaza-lisa';
  return [junta, ...otros];
}

/** El color del polvo que levantan los salientes (nieve con ladrillo). */
export const POLVO_RUSIA = 0xe8e0dc;
