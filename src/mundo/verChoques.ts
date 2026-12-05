/*
 * VER LOS CHOQUES (decisión 104): dibuja encima del juego lo que contesta
 * reglas/verChoques.ts alrededor del escalador.
 *   - VERDE: la cara de arriba de lo que se pisa, y por debajo, en verde
 *     claro, su grosor (lo que no se atraviesa de lado ni desde abajo). Si no
 *     se sabe lo grueso (el suelo de la pantalla, la roca), solo la cara.
 *   - ROJO: por donde el CENTRO del escalador no puede ir, a la altura de sus
 *     pies (el límite: paredes, la roca del pozo, las fachadas). Va 0,35 m
 *     (su radio) por dentro de la pared de verdad.
 *   - AMARILLO: el cilindro con el que choca el escalador (radio y alto).
 * Si lo que se ve no coincide con el verde y el rojo, el fallo es del dibujo o
 * de las reglas. Solo con `npm run dev`: F4, `?choques=1` o `juego.verChoques()`.
 */
import * as THREE from 'three';
import { CONFIG } from '../config.ts';
import type { Suelo } from '../jugador/control.ts';
import type { Limite } from '../reglas/ladera.ts';
import { muestrearChoques, VER_CHOQUES } from '../reglas/verChoques.ts';

const C = CONFIG.escalador;
/** Cada cuánto se vuelve a preguntar (s), o antes si el escalador se mueve más de una casilla. */
const CADA = 0.4;
const lado = 2 * Math.round(VER_CHOQUES.radio / VER_CHOQUES.paso) + 1;
const MAX_PISABLES = lado * lado * VER_CHOQUES.capas;
const MAX_PROHIBIDOS = lado * lado;
/** Lo alto de cada casilla roja (m): bajo, para que no tape al escalador. */
const ALTO_ROJO = 0.6;
/**
 * La cara verde va un pelín por encima de donde se pisa (m): si no, la tapa lo
 * que se dibuja unos centímetros más alto para que no parpadee (la losa de la
 * azotea de Madrid sobresale 5 cm).
 */
const ENCIMA = 0.08;

function material(color: number, opacidad: number) {
  return new THREE.MeshBasicMaterial({ color, transparent: true, opacity: opacidad, depthWrite: false });
}

export function crearVerChoques(suelo: Suelo, limite: Limite) {
  const grupo = new THREE.Group();
  grupo.visible = false;
  grupo.renderOrder = 10;
  const caja = new THREE.BoxGeometry(1, 1, 1);
  const caras = new THREE.InstancedMesh(caja, material(0x22ff55, 0.75), MAX_PISABLES);
  const grosores = new THREE.InstancedMesh(caja, material(0x7dffa0, 0.22), MAX_PISABLES);
  const prohibidos = new THREE.InstancedMesh(caja, material(0xff2a2a, 0.18), MAX_PROHIBIDOS);
  for (const m of [caras, grosores, prohibidos]) {
    m.count = 0;
    m.frustumCulled = false;
    grupo.add(m);
  }
  const cuerpo = new THREE.Mesh(
    new THREE.CylinderGeometry(C.radio, C.radio, C.alto, 16, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xffdd00, wireframe: true, depthTest: false }),
  );
  grupo.add(cuerpo);

  const m4 = new THREE.Matrix4();
  const lado90 = VER_CHOQUES.paso * 0.9;
  let espera = 0;
  const ultimo = { x: Infinity, y: Infinity, z: Infinity };

  function preguntar(x: number, y: number, z: number) {
    const { pisables, prohibidos: fuera } = muestrearChoques(suelo, limite, x, y, z);
    let nc = 0;
    let ng = 0;
    for (const p of pisables) {
      m4.makeScale(lado90, 0.04, lado90).setPosition(p.x, p.y + ENCIMA, p.z);
      caras.setMatrixAt(nc++, m4);
      if (p.grosor > 0.05) {
        m4.makeScale(lado90, p.grosor, lado90).setPosition(p.x, p.y - p.grosor / 2, p.z);
        grosores.setMatrixAt(ng++, m4);
      }
    }
    caras.count = nc;
    grosores.count = ng;
    let np = 0;
    for (const p of fuera) {
      m4.makeScale(lado90, ALTO_ROJO, lado90).setPosition(p.x, y + ALTO_ROJO / 2, p.z);
      prohibidos.setMatrixAt(np++, m4);
    }
    prohibidos.count = np;
    for (const m of [caras, grosores, prohibidos]) m.instanceMatrix.needsUpdate = true;
    Object.assign(ultimo, { x, y, z });
    espera = CADA;
  }

  return {
    grupo,
    get visible() {
      return grupo.visible;
    },
    alternar(si = !grupo.visible) {
      grupo.visible = si;
      espera = 0;
    },
    /** Cada fotograma, con el escalador pintado (solo trabaja si se ve). */
    actualizar(x: number, y: number, z: number, dt: number) {
      if (!grupo.visible) return;
      cuerpo.position.set(x, y + C.alto / 2, z);
      espera -= dt;
      const lejos = Math.hypot(x - ultimo.x, z - ultimo.z) > VER_CHOQUES.paso || Math.abs(y - ultimo.y) > 0.5;
      if (espera <= 0 || lejos) preguntar(x, y, z);
    },
  };
}
