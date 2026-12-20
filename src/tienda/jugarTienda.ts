/*
 * JUGAR EN LA TIENDA (decisión 115): la pantalla de «La Cordada». Se entra
 * desde el menú (🪙 Tienda) o con ?tienda. Se anda como en el juego (las
 * mismas teclas, el mismo joystick y la misma cámara), sin torre: solo la sala.
 *
 * - Te acercas a una cosa: se ilumina y TE LA PRUEBAS al momento (tu
 *   escalador la lleva puesta mientras estás delante). Abajo sale su cartel
 *   con lo que es y lo que cuesta.
 * - B (o el botón del cartel): si no es tuya, se compra (si llegan las
 *   monedas) y te la quedas puesta; si ya es tuya, te la pones o te la quitas.
 *   Si te paras, tu escalador se gira hacia la cámara: se ve cómo te queda.
 * - Lo del lobo (decisión 138) se lo prueba el lobo de la tienda, sentado al lado.
 * - En el mostrador, la tendera te habla. Por la puerta se sale (B), o con
 *   «⟵ Salir» o Escape: se vuelve al menú.
 * - «☰ Lista»: la tienda de siempre, con todos los botones (para comprar
 *   rápido, o sin andar).
 *
 * Lo comprado se guarda al momento (nucleo/tienda.ts), como en el panel.
 */
import * as THREE from 'three';
import { CONFIG } from '../config.ts';
import { t } from '../idiomas/idioma.ts';
import { crearEscalador, pasoEscalador } from '../jugador/control.ts';
import { cargarModelos, crearPersonaje } from '../jugador/personaje.ts';
import { crearCamaraTerceraPersona } from '../mundo/camara.ts';
import { ajustes } from '../nucleo/ajustes.ts';
import { crearBucle } from '../nucleo/bucle.ts';
import { crearEntrada } from '../nucleo/entrada.ts';
import { aLaVista, alCambiarCartera, cambiosDeLook, cartera, colorMochila, comprar, conPrenda, eventoAbierto, guardarCartera, hoy, ponerse, prendasDeLook, type Look } from '../nucleo/tienda.ts';
import type { Aspecto } from '../red/protocolo.ts';
import { ANDABLE, ENTRADA, SALA, acortarEnSala, enElMostrador, enLaPuerta, expositorCerca, expositores, limiteSala, sueloSala, type Expositor } from '../reglas/salaTienda.ts';
import { crearHistoria } from '../ui/historia.ts';
import { PARTE_TIENDA, nombreArticulo, panelTienda } from '../ui/paneles.ts';
import { crearControlesTactiles } from '../ui/tactil.ts';
import { crearSala3D } from './sala3d.ts';

export interface OpcionesTienda {
  lienzo: HTMLCanvasElement;
  tactil: boolean;
  aspecto: Aspecto;
  /** Donde se monta la lista (el panel de la tienda): el diálogo del menú. */
  menu: HTMLElement;
  /** Un sonido del juego (compra, ponerse…). */
  sonar?: (nombre: 'estrella' | 'agarre' | 'vidaExtra') => void;
  /** Al salir por la puerta (o con Escape / «Salir»). */
  alSalir: () => void;
}

/** Lo que dice el cartel de abajo: una cosa expuesta, la puerta o nada. */
type Delante = { tipo: 'cosa'; e: Expositor } | { tipo: 'puerta' } | null;

export async function jugarTienda(op: OpcionesTienda): Promise<void> {
  const modelos = await cargarModelos();

  // 1 · La escena: su propio dibujo (la sala es pequeña: con sombras y bien nítida).
  const renderer = new THREE.WebGLRenderer({ canvas: op.lienzo, antialias: !op.tactil, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, op.tactil ? 1.5 : 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const escena = new THREE.Scene();
  escena.background = new THREE.Color(0x2a2420);
  const camara = new THREE.PerspectiveCamera(60, 1, 0.1, 100);
  const redimensionar = () => {
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    camara.aspect = window.innerWidth / Math.max(window.innerHeight, 1);
    camara.updateProjectionMatrix();
  };
  redimensionar();
  window.addEventListener('resize', redimensionar);
  // Luz: relleno cálido, una luz de arriba con sombras y una puntual en cada lámpara.
  escena.add(new THREE.HemisphereLight(0xfff4e0, 0x9a8468, 2.1));
  const arriba = new THREE.DirectionalLight(0xfff0d8, 1.6);
  arriba.position.set(3, SALA.alto + 6, -2);
  arriba.castShadow = true;
  Object.assign(arriba.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 20 });
  arriba.shadow.mapSize.set(op.tactil ? 1024 : 2048, op.tactil ? 1024 : 2048);
  arriba.shadow.bias = -0.0005;
  escena.add(arriba);
  const { x: lx, z: lz } = SALA.lamparas;
  for (const [x, z] of [
    [-lx, -lz],
    [lx, -lz],
    [-lx, lz],
    [lx, lz],
  ] as const) {
    const l = new THREE.PointLight(0xffd9a0, 6, 9, 2);
    l.position.set(x, SALA.alto - 0.7, z);
    escena.add(l);
  }
  // Lo que hay hoy (decisión 138): lo de los eventos, en sus fechas (y lo que ya sea tuyo, siempre).
  const enNavidad = eventoAbierto('navidad', hoy());
  const lista = expositores(aLaVista(cartera().compradas, hoy()));
  const carteles = {
    ropa: t('tiendaCartelRopa'),
    dibujo: t('tiendaCartelDibujo'),
    pantalones: t('tiendaCartelPantalones'),
    cabeza: t('tiendaCartelCabeza'),
    gorro: t('tiendaCartelGorro'),
    cara: t('tiendaCartelCara'),
    cuello: t('tiendaCartelCuello'),
    mochila: t('tiendaCartelMochila'),
    lobo: t('tiendaCartelLobo'),
    cuerda: t('tiendaCartelCuerda'),
    piolets: t('tiendaCartelPiolets'),
  };
  const sala = crearSala3D(modelos, { nombreTienda: t('tiendaNombre'), carteles }, lista, { navidad: enNavidad, tactil: op.tactil });
  escena.add(sala.grupo);

  // 2 · Tú: tu escalador, con lo que llevas puesto (y lo que te pruebas).
  const personaje = crearPersonaje(modelos[op.aspecto]);
  escena.add(personaje.raiz);
  const e = crearEscalador(ENTRADA.x, ENTRADA.y, ENTRADA.z);
  e.orientacion = ENTRADA.orientacion;
  e.enSuelo = true;
  const anterior = { x: e.x, y: e.y, z: e.z };
  let probando: string | null = null;
  let vestido = '';
  const vestir = () => {
    const c = cartera();
    let look: Look = c.puesto;
    if (probando) {
      const a = lista.find((x) => x.articulo.id === probando)?.articulo;
      if (a) look = conPrenda(look, a.parte, a.id);
    }
    const clave = JSON.stringify(look);
    if (clave === vestido) return;
    vestido = clave;
    personaje.vestir(cambiosDeLook(op.aspecto, look), colorMochila(look), prendasDeLook(look));
    sala.vestirLobo(look.lobo);
  };

  // 3 · Los mandos y la cámara (como en el juego: detrás de ti, mirando al mostrador).
  const entrada = crearEntrada(op.lienzo);
  const raizTactil = document.querySelector<HTMLElement>('#tactil');
  if (op.tactil && raizTactil) crearControlesTactiles(raizTactil, { mover: (x, y) => entrada.ponerJoystick(x, y), mirar: (dx, dy) => entrada.mirar(dx, dy) });
  const camaraTP = crearCamaraTerceraPersona(camara, Math.PI, 0.32, { pozo: false });
  const CC = CONFIG.camara;

  // 4 · Lo de la pantalla: salir, las monedas, la lista y el cartel de abajo.
  const ui = document.createElement('div');
  ui.id = 'tienda-ui';
  ui.innerHTML = `
    <button type="button" class="tienda-salir"></button>
    <div class="tienda-arriba"><span class="tienda-monedas"></span><button type="button" class="tienda-lista"></button></div>
    <div class="tienda-cartel" hidden role="status" aria-live="polite"><h2></h2><p></p><button type="button" class="tienda-accion"></button></div>`;
  document.body.append(ui);
  document.body.classList.toggle('tienda-tactil', op.tactil);
  // El marcador del juego no pinta nada aquí.
  for (const s of ['#hud', '#panel', '#fps']) {
    const el = document.querySelector<HTMLElement>(s);
    if (el) el.hidden = true;
  }
  const $ = <T extends HTMLElement>(s: string) => ui.querySelector<T>(s)!;
  $('.tienda-salir').textContent = t('tiendaSalir');
  $('.tienda-lista').textContent = t('tiendaLista');
  const cartel = $('.tienda-cartel');
  const historia = crearHistoria();
  historia.contar(t('tiendaTendera'), t(enNavidad ? 'tiendaBienvenidaNavidad' : 'tiendaBienvenida'));

  let delante: Delante = null;
  let mensaje = '';
  let listaAbierta = false;
  let saludada = false;
  /** Lo que lleva parado probándose algo (s). */
  let posando = 0;

  function pintarCartel() {
    const c = cartera();
    $('.tienda-monedas').textContent = `🪙 ${c.monedas}`;
    if (!delante || listaAbierta) {
      cartel.hidden = true;
      return;
    }
    cartel.hidden = false;
    const boton = $<HTMLButtonElement>('.tienda-accion');
    if (delante.tipo === 'puerta') {
      $('h2').textContent = t('tiendaPuerta');
      $('p').textContent = t('tiendaPuertaTexto');
      boton.textContent = t('tiendaBotonSalir');
      return;
    }
    const a = delante.e.articulo;
    const tuyo = c.compradas.includes(a.id);
    const puesto = c.puesto[a.parte] === a.id;
    $('h2').textContent = `${t(PARTE_TIENDA[a.parte].titulo)} · ${nombreArticulo(a)}`;
    const faltan = a.precio - c.monedas;
    // La cuerda y los piolets (decisión 143): para qué sirven y cómo se usan, siempre.
    const uso = a.parte === 'cuerda' ? t('tiendaUsoCuerda') : a.parte === 'piolets' ? t('tiendaUsoPiolets') : null;
    $('p').textContent = uso ? [mensaje || (!tuyo && faltan > 0 ? `${t('tiendaFaltan', { n: faltan })}.` : ''), uso].filter(Boolean).join(' ') :
      mensaje || (a.parte === 'lobo' && !tuyo ? `${t('tiendaLoPruebaElLobo', { n: a.precio })}${faltan > 0 ? ` ${t('tiendaFaltan', { n: faltan })}.` : ''}` : puesto ? t('tiendaLlevasPuesto') : tuyo ? t('tiendaYaEsTuyo') : `${t('tiendaTeLoPruebas', { n: a.precio })}${faltan > 0 ? ` ${t('tiendaFaltan', { n: faltan })}.` : ''}`);
    boton.textContent = puesto ? t('tiendaBotonQuitar') : tuyo ? t('tiendaBotonPoner') : t('tiendaBotonComprar', { n: a.precio });
    boton.disabled = !tuyo && c.monedas < a.precio;
  }
  const dejarDeEscuchar = alCambiarCartera(() => {
    sala.pintarEtiquetas(cartera());
    vestir();
    pintarCartel();
  });

  /** B, o el botón del cartel: comprar, ponerse o quitarse lo que tienes delante, o salir por la puerta. */
  function accion() {
    if (listaAbierta || !delante) return;
    if (delante.tipo === 'puerta') return salir();
    const a = delante.e.articulo;
    const c = cartera();
    if (c.compradas.includes(a.id)) {
      const quitar = c.puesto[a.parte] === a.id;
      guardarCartera(ponerse(c, a.parte, quitar ? null : a.id));
      // Quitándotelo, deja de probártelo (si no, lo seguirías viendo puesto).
      probando = quitar ? null : probando;
      mensaje = '';
      op.sonar?.('agarre');
    } else {
      const r = comprar(c, a.id);
      if (r.resultado === 'comprado') {
        guardarCartera(r.cartera);
        mensaje = t('tiendaComprado');
        op.sonar?.('estrella');
      } else if (r.resultado === 'faltan') mensaje = t('tiendaFaltan', { n: a.precio - c.monedas });
      else if (r.resultado === 'fueraDeFecha') mensaje = t('tiendaFueraDeFecha');
    }
    vestir();
    pintarCartel();
  }
  $('.tienda-accion').addEventListener('click', accion);
  entrada.alPulsar('KeyB', accion);

  function abrirLista() {
    if (listaAbierta) return;
    listaAbierta = true;
    pintarCartel();
    op.menu.replaceChildren(
      panelTienda(() => {
        op.menu.hidden = true;
        op.menu.replaceChildren();
        listaAbierta = false;
        pintarCartel();
        op.lienzo.focus();
      }),
    );
    op.menu.hidden = false;
  }
  $('.tienda-lista').addEventListener('click', abrirLista);

  let saliendo = false;
  function salir() {
    if (saliendo) return;
    saliendo = true;
    bucle.parar();
    dejarDeEscuchar();
    window.removeEventListener('resize', redimensionar);
    window.removeEventListener('keydown', escape);
    op.alSalir();
  }
  $('.tienda-salir').addEventListener('click', salir);
  const escape = (ev: KeyboardEvent) => {
    if (ev.code === 'Escape' && !listaAbierta) salir();
  };
  window.addEventListener('keydown', escape);

  // 5 · El bucle: la lógica a pasos fijos, el dibujo a cada fotograma.
  const pintado = { x: e.x, y: e.y, z: e.z };
  const bucle = crearBucle({
    actualizar(paso) {
      const m = entrada.leer();
      Object.assign(anterior, { x: e.x, y: e.y, z: e.z });
      if (listaAbierta) return;
      const { sensibilidad, invertirY } = ajustes();
      camaraTP.girar(
        -m.ratonX * CC.sensibilidadRaton * sensibilidad - m.girarX * CC.velocidadGiro * paso,
        (invertirY ? -1 : 1) * (m.ratonY * CC.sensibilidadRaton * sensibilidad + m.girarY * CC.velocidadGiro * paso),
      );
      entrada.permitirCorrer(false);
      pasoEscalador(e, { moverX: m.moverX, moverY: m.moverY, saltar: m.saltar, giroCamara: camaraTP.giro, correrSolo: false }, sueloSala, paso, limiteSala);
      // Parado y probándose algo que se ve por delante (no del lobo, ni la capa, ni una mochila): se gira hacia la cámara.
      const a = delante?.tipo === 'cosa' ? delante.e.articulo : null;
      const deFrente = a !== null && a.parte !== 'lobo' && a.parte !== 'mochila' && a.parte !== 'piolets' && a.id !== 'cuello-capa';
      posando = deFrente && m.moverX === 0 && m.moverY === 0 && e.enSuelo ? posando + paso : 0;
      if (posando > 0.6) {
        const falta = Math.atan2(camara.position.x - e.x, camara.position.z - e.z) - e.orientacion;
        e.orientacion += Math.atan2(Math.sin(falta), Math.cos(falta)) * Math.min(paso * 5, 1);
      }
      // ¿Qué tienes delante?
      const cerca = expositorCerca(lista, e.x, e.z);
      const ahora: Delante = cerca ? { tipo: 'cosa', e: cerca } : enLaPuerta(e.x, e.z) ? { tipo: 'puerta' } : null;
      const antes = delante?.tipo === 'cosa' ? delante.e.articulo.id : delante?.tipo ?? null;
      const id = ahora?.tipo === 'cosa' ? ahora.e.articulo.id : ahora?.tipo ?? null;
      if (id !== antes) {
        delante = ahora;
        mensaje = '';
        probando = ahora?.tipo === 'cosa' ? ahora.e.articulo.id : null;
        sala.resaltar(ahora?.tipo === 'cosa' ? ahora.e.articulo.id : null);
        if (probando) op.sonar?.('agarre');
        vestir();
        pintarCartel();
      }
      // La tendera, al llegar al mostrador (una vez).
      if (!saludada && enElMostrador(e.x, e.z)) {
        saludada = true;
        historia.contar(t('tiendaTendera'), t('tiendaMostrador'));
      }
    },
    pintar(alfa, dt) {
      pintado.x = anterior.x + (e.x - anterior.x) * alfa;
      pintado.y = anterior.y + (e.y - anterior.y) * alfa;
      pintado.z = anterior.z + (e.z - anterior.z) * alfa;
      personaje.colocar(pintado.x, pintado.y, pintado.z, e.orientacion);
      personaje.animar(e.postura, Math.hypot(e.vx, e.vz), 0, dt);
      sala.actualizar(dt, pintado);
      camaraTP.seguir(pintado.x, pintado.y, pintado.z, dt, acortarEnSala);
      renderer.render(escena, camara);
    },
  });
  sala.pintarEtiquetas(cartera());
  vestir();
  pintarCartel();
  bucle.arrancar();
  // Para probar (solo con npm run dev) y para las capturas: `tienda.irA('ropa-rojo')` te pone delante de esa cosa.
  if (import.meta.env.DEV) {
    Object.assign(window, {
      tienda: {
        irA(id: string) {
          const x = lista.find((l) => l.articulo.id === id);
          if (!x) return;
          const px = Math.min(Math.max(x.x, ANDABLE.x0), ANDABLE.x1);
          const pz = Math.min(Math.max(x.z, ANDABLE.z0), ANDABLE.z1);
          Object.assign(e, { x: px, z: pz, vx: 0, vz: 0, orientacion: x.mira + Math.PI });
          Object.assign(anterior, { x: px, y: e.y, z: pz });
          camaraTP.colocar(x.mira + 0.5, 0.25);
        },
        irAlMostrador() {
          Object.assign(e, { x: 0.6, z: ANDABLE.z1, vx: 0, vz: 0, orientacion: 0 });
          camaraTP.colocar(Math.PI + 0.4, 0.2);
        },
        accion,
        get delante() {
          return delante?.tipo === 'cosa' ? delante.e.articulo.id : delante?.tipo ?? null;
        },
        darMonedas(n: number) {
          guardarCartera({ ...cartera(), monedas: cartera().monedas + n });
        },
      },
    });
  }
  document.body.dataset.listo = '1';
}
