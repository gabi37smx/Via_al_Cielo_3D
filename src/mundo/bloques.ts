/*
 * Los BLOQUES QUE SE CAEN que se ven (decisión 141): como los salientes de su
 * ciudad (mismo cuerpo, misma cara de arriba, mismo canto), pero partidos en
 * seis trozos con grietas oscuras, para reconocerlos desde abajo. Al pisarlos
 * tiemblan, se abren y se van poniendo rojizos; al caerse, cada trozo cae
 * girando por su lado; al volver, se recomponen. Todos con cajas en
 * instancias: 1 llamada de dibujo. Cómo está cada uno lo dice
 * reglas/bloquesQueCaen.ts (los del jugador de esta pantalla).
 */
import * as THREE from 'three';
import { crearAzar } from '../reglas/azar.ts';
import { faseBloque, type Bloque, type EstadoBloques } from '../reglas/bloquesQueCaen.ts';

/** Cómo son los salientes de cada ciudad (por su pantalla): los mismos colores que en su archivo, y lo que se meten en la pared (m). */
const COMO: Readonly<Record<number, { cuerpo: number; chapa: number; canto: number; dentro: number }>> = {
  9: { cuerpo: 0x7e5c38, chapa: 0xf4e6c4, canto: 0xffd257, dentro: 0.6 },
  10: { cuerpo: 0x6a4a52, chapa: 0xf6e2c0, canto: 0xffd25c, dentro: 0.1 },
  11: { cuerpo: 0x80747a, chapa: 0x7cc250, canto: 0xffe9b8, dentro: 0.35 },
  14: { cuerpo: 0x6e6a62, chapa: 0x7aa04a, canto: 0xffe2a0, dentro: 0.3 },
  15: { cuerpo: 0x9a3a2a, chapa: 0xf2f4f8, canto: 0xffd27a, dentro: 0.3 },
  16: { cuerpo: 0xb8a68a, chapa: 0xf6efe0, canto: 0xffd27a, dentro: 0.3 },
  17: { cuerpo: 0x5c2a22, chapa: 0xd8a44a, canto: 0xff6a3a, dentro: 0.3 },
  18: { cuerpo: 0x8a3a34, chapa: 0xf6d9b0, canto: 0xffb02e, dentro: 0.2 },
  19: { cuerpo: 0x8a3226, chapa: 0xe8dcc0, canto: 0x2fb89a, dentro: 0.2 },
  13: { cuerpo: 0x7e3226, chapa: 0xd65a42, canto: 0xffd27a, dentro: 0.3 },
  12: { cuerpo: 0xa4685e, chapa: 0xe29a80, canto: 0xffd87a, dentro: 0.3 },
};
const COLUMNAS = 3;
const FILAS = 2;
/** Cajas de cada bloque: lo oscuro de las grietas y, de cada trozo, el cuerpo, la cara de arriba y (los de delante) el canto. */
const CAJAS = 1 + COLUMNAS * FILAS * 2 + COLUMNAS;
const GRIETA = 0.11;
const CANTO = 0.14;
const CHAPA = 0.06;
/** Lo que tardan los trozos en caer hasta perderse (s) y en recomponerse. */
const CAIDA = 1.3;
const VUELTA = 0.25;

interface Pieza {
  /** El centro del trozo (mundo) y su tamaño. */
  x: number;
  z: number;
  ancho: number;
  fondo: number;
  delante: boolean;
  /** Cómo cae: hacia dónde se aparta, cómo gira y lo que tarda en soltarse. */
  vx: number;
  vz: number;
  gx: number;
  gz: number;
  espera: number;
  /** Lo que se ha hundido y torcido ya, sin pisarlo: se ve roto desde abajo. */
  hundido: number;
  torcido: number;
}

/** Los trozos de un bloque, con los cortes torcidos (siempre los mismos). */
function partir(b: Bloque): Pieza[] {
  const azar = crearAzar(b.id * 31 + 7);
  const fondo = b.z1 + COMO[b.indice]!.dentro - b.z0;
  const ancho = b.x1 - b.x0;
  const piezas: Pieza[] = [];
  const zc = b.z0 + fondo * (0.42 + azar() * 0.12);
  for (let f = 0; f < FILAS; f++) {
    const [za, zb] = f === 0 ? [b.z0, zc] : [zc, b.z0 + fondo];
    const cortes = [b.x0, b.x0 + ancho * (0.24 + azar() * 0.18), b.x0 + ancho * (0.6 + azar() * 0.18), b.x1];
    for (let c = 0; c < COLUMNAS; c++) {
      const [xa, xb] = [cortes[c]! + (c > 0 ? GRIETA / 2 : 0), cortes[c + 1]! - (c < COLUMNAS - 1 ? GRIETA / 2 : 0)];
      const [z0, z1] = [za + (f > 0 ? GRIETA / 2 : 0), zb - (f === 0 ? GRIETA / 2 : 0)];
      piezas.push({
        x: (xa + xb) / 2,
        z: (z0 + z1) / 2,
        ancho: xb - xa,
        fondo: z1 - z0,
        delante: f === 0,
        vx: (c - 1) * 0.9 + (azar() - 0.5) * 0.8,
        vz: -0.5 - azar() * 1.1,
        gx: (azar() - 0.5) * 5,
        gz: (azar() - 0.5) * 5,
        espera: azar() * 0.16,
        hundido: 0.015 + azar() * 0.06,
        torcido: (azar() - 0.5) * 0.07,
      });
    }
  }
  return piezas;
}

export function crearBloquesQueCaen(bloques: readonly Bloque[]) {
  const porCiudad = new Map<number, { b: Bloque; piezas: Pieza[]; vuelve: number }[]>();
  for (const b of bloques) {
    const lista = porCiudad.get(b.indice) ?? [];
    lista.push({ b, piezas: partir(b), vuelve: 1 });
    porCiudad.set(b.indice, lista);
  }
  const maximo = Math.max(1, ...[...porCiudad.values()].map((l) => l.length)) * CAJAS;
  const malla = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 }), maximo);
  malla.name = 'bloques-que-caen';
  malla.frustumCulled = false; // cambia de ciudad: la caja calculada al crearla no sirve
  malla.castShadow = malla.receiveShadow = true;
  malla.visible = false;
  malla.setColorAt(0, new THREE.Color());

  const trozo = new THREE.Matrix4();
  const m = new THREE.Matrix4();
  const giro = new THREE.Quaternion();
  const recto = new THREE.Quaternion();
  const euler = new THREE.Euler();
  const pos = new THREE.Vector3();
  const tam = new THREE.Vector3();
  const color = new THREE.Color();
  const rojo = new THREE.Color(0xd8402a);

  return {
    malla,
    /** `indice`: la pantalla que se ve (las demás no se dibujan). `tiempo` (s): para el temblor. */
    actualizar(dt: number, tiempo: number, indice: number, estado: EstadoBloques) {
      const lista = porCiudad.get(indice);
      malla.visible = lista !== undefined;
      if (!lista) return;
      const como = COMO[indice]!;
      let n = 0;
      const poner = (hex: number, rojizo: number) => {
        malla.setMatrixAt(n, m);
        malla.setColorAt(n++, color.setHex(hex).lerp(rojo, rojizo));
      };
      for (const q of lista) {
        const { b } = q;
        const { fase, t } = faseBloque(estado, b);
        if (fase === 'caido') {
          q.vuelve = 0;
          if (t > CAIDA) continue;
        } else q.vuelve = Math.min(q.vuelve + dt / VUELTA, 1);
        const nervio = fase === 'tiembla' ? 0.35 + (0.65 * t) / b.tiembla : 0;
        const rojizo = fase === 'quieto' ? 0 : fase === 'caido' ? 0.4 : nervio * 0.4;
        // Lo oscuro de las grietas: una caja algo más pequeña que el bloque, por dentro.
        if (fase !== 'caido' && q.vuelve === 1) {
          const z0 = b.z0 + 0.05;
          const z1 = b.z1 + como.dentro - 0.03;
          m.compose(pos.set((b.x0 + b.x1) / 2, b.y - b.grosor / 2 - 0.06, (z0 + z1) / 2), recto, tam.set(b.x1 - b.x0 - 0.1, b.grosor - 0.1, z1 - z0));
          poner(0x241a16, 0);
        }
        q.piezas.forEach((p, i) => {
          let { x, z } = p;
          let y = b.y - p.hundido;
          let escala = 0.3 + 0.7 * q.vuelve;
          giro.setFromEuler(euler.set(0, 0, p.torcido));
          if (fase === 'tiembla') {
            x += Math.sin(tiempo * 61 + i * 2.1) * 0.035 * nervio;
            z += Math.sin(tiempo * 53 + i * 3.7) * 0.03 * nervio;
            y -= (0.5 + 0.5 * Math.sin(tiempo * 47 + i * 1.3)) * 0.05 * nervio;
            giro.setFromEuler(euler.set(0, 0, p.torcido + Math.sin(tiempo * 43 + i * 2.9) * 0.02 * nervio));
          } else if (fase === 'caido') {
            const c = Math.max(t - p.espera, 0);
            x += p.vx * c;
            z += p.vz * c;
            y -= 0.5 * 15 * c * c;
            giro.setFromEuler(euler.set(p.gx * c, 0, p.torcido + p.gz * c));
            escala = Math.min(1, (CAIDA - t) / 0.6);
          }
          // El trozo, por su centro: así gira sobre sí mismo.
          const medio = b.grosor / 2;
          trozo.compose(pos.set(x, y - medio, z), giro, tam.setScalar(Math.max(escala, 0.001)));
          const caja = (y0: number, y1: number, z0: number, z1: number, hex: number) => {
            m.makeScale(p.ancho, y1 - y0, z1 - z0).setPosition(0, medio + (y0 + y1) / 2, (z0 + z1) / 2);
            m.premultiply(trozo);
            poner(hex, rojizo);
          };
          const f = p.fondo / 2;
          caja(-b.grosor, -CHAPA, -f + (p.delante ? 0.01 : 0), f, como.cuerpo);
          caja(-CHAPA, 0, -f + (p.delante ? CANTO : 0), f, como.chapa);
          if (p.delante) caja(-0.2, 0.004, -f - 0.004, -f + CANTO, como.canto);
        });
      }
      malla.count = n;
      malla.instanceMatrix.needsUpdate = true;
      malla.instanceColor!.needsUpdate = true;
    },
  };
}
