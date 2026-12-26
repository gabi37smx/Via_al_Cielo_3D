/*
 * El modo CARRERA en una sala (sesión 6; por etapas, decisión 048): une las
 * reglas de la carrera, la red, los rivales del ordenador y lo que se ve.
 * main.ts le pasa el jugador en cada paso y él se encarga del resto.
 *
 * Cómo va una carrera:
 * 1. Sala de espera: todos quietos. El anfitrión pulsa «Empezar carrera» y
 *    envía `salida` de la etapa 0: qué pantallas tiene la carrera, quién
 *    juega y cuántos rivales del ordenador.
 * 2. Cada navegador, al recibirlo, pone a todos en la salida de la pantalla
 *    y cuenta 3-2-1.
 * 3. En curso: cada uno simula su escalador (y los del ordenador, iguales en
 *    todos los navegadores). Al llegar a la meta se envía `meta` con el tiempo.
 * 4. Al llegar el primero empieza la cuenta atrás de cierre. Quien está en
 *    la meta puede coger las estrellas de cima (`estrella`, +1 cada una). El
 *    anfitrión decide cuándo se acaba la etapa (`finEtapa`, con los puntos de
 *    cada uno y, si cierra un bloque, quién se lleva su bonus).
 * 5. Entre etapas: el marcador unos segundos y, si la pantalla acaba en un
 *    viaje (avioneta, tren), el viaje para todos. Luego el anfitrión da la
 *    salida de la siguiente etapa. Tras la última, la clasificación final;
 *    puede empezar otra.
 *
 * Quien está en la sala pero no juega la etapa (ha entrado con la carrera en
 * marcha) mira y entra en la siguiente. Al entrar pregunta `comoVa` y el
 * anfitrión le repite la salida de la etapa en curso con `enMarcha` (cuánto
 * lleva, los puntos y las llegadas): así la ve en su pantalla, siguiendo a
 * otro con la cámara, y no se queda en la sala de espera (decisión 067).
 *
 * Si se te corta la conexión (decisión 119), al volver preguntas `comoVa` con
 * `vuelvo` (unas cuantas veces, por si se pierde) y vuelves a mandar tu
 * llegada y tus estrellas (por si se perdieron). El anfitrión te repite la
 * salida de la etapa en curso con lo que ha pasado y, si ya se ha acabado,
 * con cómo acabó: te pones al día sin volver a la salida.
 *
 * Si recargas la página (decisión 122), entras con el mismo id (`sala.volvio`)
 * y preguntas igual. El anfitrión te repite la salida de la etapa en curso:
 * la juegas con tus puntos y vuelves a donde estabas (o a la meta, si ya
 * habías llegado: `alVolver`), no a la salida.
 *
 * Mientras se espera (ya en la meta, o mirando), con C la cámara pasa de un
 * rival a otro (el ESPECTADOR). Con 1-4 se mandan REACCIONES (emojis) que
 * ven todos, en cualquier momento.
 */
import { cerebroDeEtapa, crearRivalesOrdenador, pasoRivalesOrdenador, type RivalOrdenador } from '../bots/rivalesOrdenador.ts';
import { progresoPostura } from '../jugador/control.ts';
import type { RivalesEnEscena } from '../mundo/rivales.ts';
import type { FinDeEtapa, Miembro, MensajeCarrera } from '../red/protocolo.ts';
import { PASO } from '../nucleo/bucle.ts';
import { MAX_JUGADORES, cabeEnSala } from '../red/protocolo.ts';
import type { Sala } from '../red/sala.ts';
import {
  CARRERA,
  PUNTOS,
  clasificar,
  crearCarrera,
  empezarCuentaAtras,
  etapaAcabada,
  lideresDelBloque,
  pasoCarrera,
  recuperarReloj,
  type SucesoCarrera,
  ponerEnEtapa,
  puntosDeEtapa,
  quedaDeCierre,
  queHacerConSalida,
  sePuedeMover,
  type Corredor,
  type Llegada,
  type Participante,
  type PasoCorredor,
} from '../reglas/carrera.ts';
import type { Mundo } from '../reglas/mundo.ts';
import { bloqueDe, cierraBloque, tiposDePartida, tocaEstrella, type Pantalla, type Transicion } from '../reglas/pantallas.ts';
import { nombreBloque, nombreEscenario, t } from '../idiomas/idioma.ts';
import type { Sonido } from '../sonido/sucesos.ts';
import type { FilaMarcador, crearPantallaCarrera } from '../ui/carrera.ts';

export interface OpcionesCarrera {
  sala: Sala;
  semilla: number;
  mundo: Mundo;
  /** Las pantallas que hay hechas (la carrera recorre las que diga la salida). */
  pantallas: Pantalla[];
  rivales: RivalesEnEscena;
  pantalla: ReturnType<typeof crearPantallaCarrera>;
  /**
   * Pone al jugador en la salida de su puesto en la etapa (`nueva`: la
   * primera de una carrera, con la partida a cero). `puesto` < 0: no juega
   * esta etapa (mira).
   */
  alColocar(pantalla: Pantalla, puesto: number, nueva: boolean): void;
  /** Empieza el viaje a la siguiente pantalla (para todos a la vez). */
  alViajar(t: Transicion): void;
  /** Lo que dura cada viaje (s). */
  duracionViaje(t: Transicion): number;
  /** Cuenta atrás, salida, tu llegada, las estrellas y el final (ganas o no). */
  sonar?(sonido: Sonido): void;
  /** Un aviso corto (p. ej. al coger una estrella). */
  avisar?(texto: string): void;
  /** Alguien (también yo) ha mandado una reacción: sacarla encima de su cabeza. */
  alReaccion?(id: string, cual: number): void;
  /**
   * He recargado la página y ya me he puesto al día de la etapa en curso, que
   * juego (decisión 122): volver a donde estaba en ella o, si ya había
   * llegado (`llegada`: mi tiempo), a la meta.
   */
  alVolver?(vuelta: { ronda: number; etapa: number; llegada: number | null }): void;
  /**
   * Ya se puede enseñar la escena (decisión 123): soy el anfitrión, ha llegado la salida de una carrera en marcha
   * (ya colocado en su pantalla) o el anfitrión no ha contestado a tiempo (no hay ninguna: la sala de espera).
   */
  alEntrar?(): void;
}

/** Como mucho una reacción cada tanto (s): que nadie llene la pantalla de emojis. */
const ENTRE_REACCIONES = 1;

/** Los que juegan: los 4 más antiguos de la sala, en el orden de la sala. */
function jugadoresDeLaSala(sala: Sala): Miembro[] {
  const miembros = sala.miembros();
  return miembros.filter((m) => cabeEnSala(miembros, m.id));
}

export function crearCarreraEnSala(op: OpcionesCarrera) {
  const { sala, semilla, mundo, rivales, pantalla: vista } = op;
  const estado = crearCarrera();
  /** Las pantallas de esta carrera (índices en `op.pantallas`). */
  let secuencia: number[] = op.pantallas.map((p) => p.indice);
  let participantes: Participante[] = [];
  let delOrdenador: RivalOrdenador[] = [];
  /** Posiciones de los del ordenador en el paso anterior (para pintarlos suaves). */
  let anteriores: { x: number; y: number; z: number }[] = [];
  let llegadas: Llegada[] = [];
  let contadorLlegadas = 0;
  /** Lo más alto que ha llegado cada uno en esta etapa (para el punto de «pasar la mitad»). */
  let maximas = new Map<string, number>();
  /** Puntos de cada uno en la última etapa acabada y en toda la carrera. */
  let puntosEtapa = new Map<string, number>();
  let totales = new Map<string, number>();
  /**
   * Los totales y los puntos del bloque al empezar la etapa en curso: acabarla
   * suma a esto, así que si el fin llega dos veces (al volver de un corte) no
   * se suma doble (decisión 119).
   */
  let totalesAlSalir = new Map<string, number>();
  let bloqueAlSalir = new Map<string, number>();
  /** Cómo acabó la etapa en curso (para contárselo a quien vuelve), o null si no ha acabado. */
  let ultimoFin: { puntos: [string, number][]; bonus: string[] } | null = null;
  /**
   * Al volver tras un corte (o tras recargar la página, decisión 122): cuántas veces más preguntar `comoVa` y cuánto
   * falta para la siguiente (s).
   */
  let pedirAlVolver = sala.volvio ? CARRERA.preguntasAlVolver : 0;
  /** He recargado la página y aún no me he puesto al día (decisión 122): a la primera salida, a mi sitio. */
  let volviendoDeRecarga = sala.volvio;
  let siguientePeticion = 0;
  /** Lo de la última etapa acabada, para el marcador. */
  let filasEtapa: { id: string; tiempo: number | null; altura: number }[] = [];
  /** Las estrellas de cima que ha cogido cada uno en esta etapa (cuáles: 0-2). */
  let estrellas = new Map<string, Set<number>>();
  /** Las de la última etapa acabada (para el marcador). */
  let estrellasEtapa = new Map<string, number>();
  /** Puntos de cada uno en el bloque en curso (para su bonus) y quién se llevó el último. */
  let puntosBloque = new Map<string, number>();
  let bonusEtapa: string[] = [];
  /** ¿La última etapa acabada cerró un bloque? */
  let cerroBloque = false;
  /** A quién sigue la cámara (el espectador), o null: a mí. */
  let mirando: string | null = null;
  /** Cuándo mandé la última reacción (ms) y la última que me ha llegado (para la consola y las pruebas). */
  let ultimaReaccion = -Infinity;
  let reaccionRecibida: { id: string; cual: number } | null = null;
  /** ¿Juego yo esta etapa? (si he entrado con la carrera en marcha, miro). */
  let juego = false;
  /** El anfitrión quiere rivales del ordenador (lo elige al empezar y vale para toda la carrera). */
  let conOrdenador = true;
  /** La salida de la etapa en curso (el anfitrión la repite a quien llega tarde). */
  let ultimaSalida: Extract<MensajeCarrera, { tipo: 'salida' }> | null = null;
  /** En la sala de espera, segundos hasta volver a preguntar si hay una carrera en marcha. */
  let preguntar: number = CARRERA.primeraPregunta;
  /**
   * Recién entrado en la sala (decisión 123): segundos que quedan, como mucho, con «Conectando…» delante hasta
   * saber si hay una carrera en marcha; 0: ya se ve la escena.
   */
  let entrando: number = CARRERA.esperaAlEntrar;
  function acabarEntrada() {
    if (entrando <= 0) return;
    entrando = 0;
    op.alEntrar?.();
  }
  /** Entre etapas: segundos hasta la salida de la siguiente, y si ya ha empezado el viaje. */
  let espera = 0;
  let viajando = false;
  const yo = () => sala.yo.id;
  const soyAnfitrion = () => sala.anfitrion()?.id === yo();
  const sonar = (s: Sonido) => op.sonar?.(s);
  const pantallaDe = (etapa: number) => op.pantallas.find((p) => p.indice === secuencia[etapa]) ?? op.pantallas[0]!;
  const actual = () => pantallaDe(estado.etapa);
  const ultima = () => estado.etapa >= secuencia.length - 1;

  function apuntarLlegada(id: string, tiempo: number) {
    if (llegadas.some((l) => l.id === id) || !participantes.some((p) => p.id === id)) return;
    llegadas.push({ id, tiempo, orden: contadorLlegadas++ });
  }

  /** Los del ordenador para esta etapa: los que había (a la salida, con otro cerebro) y, si hacen falta más, nuevos. */
  function rivalesDeEtapa(cantidad: number, primerPuesto: number, nueva: boolean) {
    const p = actual();
    if (nueva) {
      delOrdenador = crearRivalesOrdenador(semilla, estado.ronda, p, cantidad, primerPuesto);
    } else {
      const nuevos = crearRivalesOrdenador(semilla, estado.ronda, p, cantidad, primerPuesto);
      delOrdenador = nuevos.map((n, i) => {
        const viejo = delOrdenador[i];
        if (!viejo) return n;
        viejo.corredor.puesto = primerPuesto + i;
        ponerEnEtapa(viejo.corredor, p);
        viejo.cerebro = cerebroDeEtapa(semilla, estado.ronda, estado.etapa, p, viejo);
        return viejo;
      });
    }
    anteriores = delOrdenador.map((r) => ({ x: r.corredor.escalador.x, y: r.corredor.escalador.y, z: r.corredor.escalador.z }));
    rivales.ponerDelOrdenador(delOrdenador, primerPuesto);
  }

  /** La salida de una etapa (la 0: una carrera nueva). */
  function salida(m: Extract<MensajeCarrera, { tipo: 'salida' }>) {
    const nueva = m.ronda !== estado.ronda || m.etapa === 0;
    const { enMarcha, ...sinMarcha } = m;
    ultimaSalida = sinMarcha;
    secuencia = m.pantallas.filter((i) => op.pantallas.some((p) => p.indice === i));
    if (secuencia.length === 0) secuencia = op.pantallas.map((p) => p.indice);
    for (const s of empezarCuentaAtras(estado, m.ronda, Math.min(m.etapa, secuencia.length - 1))) {
      if (s.tipo !== 'numero' || enMarcha) continue;
      vista.numero(String(s.numero));
      sonar('cuenta');
    }
    const miembros = sala.miembros();
    const personas = m.jugadores.map((id) => miembros.find((x) => x.id === id)).filter((x): x is Miembro => x !== undefined);
    participantes = personas.map((x) => ({ id: x.id, nombre: x.nombre, persona: true }));
    rivalesDeEtapa(Math.min(m.bots, MAX_JUGADORES - personas.length), personas.length, nueva);
    participantes.push(...delOrdenador);
    if (nueva) {
      totales = new Map();
      puntosBloque = new Map();
    }
    for (const p of participantes) if (!totales.has(p.id)) totales.set(p.id, 0);
    totalesAlSalir = new Map(totales);
    bloqueAlSalir = new Map(puntosBloque);
    ultimoFin = null;
    llegadas = [];
    contadorLlegadas = 0;
    maximas = new Map();
    estrellas = new Map();
    viajando = false;
    mirando = null;
    const puesto = personas.findIndex((x) => x.id === yo());
    juego = puesto >= 0;
    op.alColocar(actual(), puesto, nueva);
    vista.cerrarCaja();
    if (enMarcha) ponerseAlDia(enMarcha);
    // Tras recargar la página (decisión 122): con la etapa en marcha y jugándola, a donde estaba (o a la meta).
    if (volviendoDeRecarga) {
      volviendoDeRecarga = false;
      if (enMarcha && juego && estado.fase === 'enCurso') op.alVolver?.({ ronda: estado.ronda, etapa: estado.etapa, llegada: llegadas.find((l) => l.id === yo())?.tiempo ?? null });
    }
  }

  /**
   * He llegado tarde (decisión 067): la etapa ya va por `tiempo` s. Sin cuenta
   * atrás, con los puntos y las llegadas que lleva, los del ordenador donde
   * van (se adelantan desde la salida: hacen lo mismo en todos los
   * navegadores) y la cámara siguiendo al primero que juega.
   */
  function ponerseAlDia(em: NonNullable<Extract<MensajeCarrera, { tipo: 'salida' }>['enMarcha']>) {
    estado.fase = 'enCurso';
    estado.cuentaAtras = 0;
    vista.numero('');
    totales = new Map(em.totales);
    for (const p of participantes) if (!totales.has(p.id)) totales.set(p.id, 0);
    totalesAlSalir = new Map(totales);
    for (const [id, tiempo] of em.llegadas) apuntarLlegada(id, tiempo);
    const pasos = Math.floor(em.tiempo / PASO);
    for (let k = 1; k <= pasos; k++) pasoRivalesOrdenador(delOrdenador, actual(), mundo, k * PASO, PASO);
    estado.tiempo = pasos * PASO;
    anteriores = delOrdenador.map((r) => ({ x: r.corredor.escalador.x, y: r.corredor.escalador.y, z: r.corredor.escalador.z }));
    // Mirando (no juego esta etapa), la cámara sigue a otro.
    if (!juego) mirando = participantes.find((p) => p.id !== yo() && p.persona)?.id ?? participantes.find((p) => p.id !== yo())?.id ?? null;
    if (em.fin) terminarComoElAnfitrion(em.fin);
  }

  /**
   * Vuelvo de un corte y el anfitrión me repite MI etapa (decisión 119): las
   * llegadas que me perdí, los puntos de antes y, si ya se acabó, cómo acabó.
   * Sin tocar dónde estoy ni el reloj.
   */
  function ponerseAlDiaEnMiEtapa(em: NonNullable<Extract<MensajeCarrera, { tipo: 'salida' }>['enMarcha']>) {
    totalesAlSalir = new Map(em.totales);
    for (const p of participantes) if (!totalesAlSalir.has(p.id)) totalesAlSalir.set(p.id, 0);
    if (estado.fase === 'enCurso' || estado.fase === 'cuentaAtras') totales = new Map(totalesAlSalir);
    for (const [id, tiempo] of em.llegadas) apuntarLlegada(id, tiempo);
    if (em.fin) terminarComoElAnfitrion(em.fin);
  }

  /** La etapa acabó como dice el anfitrión: sus puntos y lo que queda de espera hasta la siguiente. */
  function terminarComoElAnfitrion(fin: FinDeEtapa) {
    if (estado.fase === 'cuentaAtras') estado.fase = 'enCurso';
    acabarEtapa(fin.puntos, fin.bonus);
    if (estado.fase === 'entreEtapas') espera = Math.min(espera, fin.espera);
  }

  /** Se acaba la etapa: se suman sus puntos (y el bonus, si cierra bloque) y empieza la espera (marcador y viaje) o el final. */
  function acabarEtapa(puntos: [string, number][], bonus: string[]) {
    // Ya acabada aquí (volviendo de un corte, o siendo yo el anfitrión mientras no tenía conexión): se
    // vuelven a hacer las cuentas con los puntos que manda el anfitrión, sin sumar doble ni volver a sonar.
    const yaAcabada = estado.fase === 'entreEtapas' || estado.fase === 'terminada';
    if (estado.fase !== 'enCurso' && !yaAcabada) return;
    if (!yaAcabada) {
      const alturas = new Map(participantes.map((p) => [p.id, maximas.get(p.id) ?? 0]));
      filasEtapa = clasificar(participantes, llegadas, alturas).map((f) => ({ id: f.id, tiempo: f.tiempo, altura: f.altura }));
      estrellasEtapa = new Map([...estrellas].map(([id, s]) => [id, s.size]));
    }
    ultimoFin = { puntos, bonus };
    puntosEtapa = new Map(puntos);
    for (const id of bonus) puntosEtapa.set(id, (puntosEtapa.get(id) ?? 0) + PUNTOS.bloque);
    totales = new Map(totalesAlSalir);
    for (const [id, n] of puntosEtapa) totales.set(id, (totales.get(id) ?? 0) + n);
    puntosBloque = new Map(bloqueAlSalir);
    for (const [id, n] of puntos) puntosBloque.set(id, (puntosBloque.get(id) ?? 0) + n);
    bonusEtapa = bonus;
    cerroBloque = cierraBloque(secuencia, estado.etapa);
    if (cerroBloque) puntosBloque = new Map();
    if (yaAcabada) return;
    if (ultima()) {
      estado.fase = 'terminada';
      const ganador = clasificacionTotal()[0];
      sonar(ganador?.id === yo() ? 'victoria' : 'finCarrera');
      return;
    }
    estado.fase = 'entreEtapas';
    espera = CARRERA.marcador + op.duracionViaje(actual().transicion);
    viajando = false;
  }

  /** Por puntos totales; si empatan, por los de la última etapa y, si no, por el orden de la sala. */
  function clasificacionTotal(): Participante[] {
    return [...participantes].sort((a, b) => (totales.get(b.id) ?? 0) - (totales.get(a.id) ?? 0) || (puntosEtapa.get(b.id) ?? 0) - (puntosEtapa.get(a.id) ?? 0));
  }

  /** Alturas de los del ordenador (para la lista de la sala). */
  function alturasDelOrdenador(): Map<string, number> {
    return new Map(delOrdenador.map((b) => [b.id, b.corredor.escalador.y]));
  }

  /** El anfitrión da la salida de la etapa `etapa` (la 0: carrera nueva). */
  function darSalida(ronda: number, etapa: number) {
    const personas = jugadoresDeLaSala(sala);
    const m: MensajeCarrera = {
      tipo: 'salida',
      ronda,
      etapa,
      pantallas: secuencia,
      jugadores: personas.map((x) => x.id),
      bots: conOrdenador ? MAX_JUGADORES - personas.length : 0,
    };
    sala.enviarCarrera(m);
    salida(m);
  }

  /** Los tipos de partida con las pantallas que hay hechas. */
  const tipos = tiposDePartida(op.pantallas.length);

  /** El anfitrión empieza una carrera del tipo `tipo` (Rápida, Copa, Maratón). */
  function alEmpezar(ordenador: boolean, tipo = tipos[0]!.id) {
    // Solo el anfitrión, y solo en la espera o con la carrera acabada (no a mitad).
    if (!soyAnfitrion() || (estado.fase !== 'esperando' && estado.fase !== 'terminada')) return;
    const elegido = tipos.find((t) => t.id === tipo && t.disponible) ?? tipos[0]!;
    conOrdenador = ordenador;
    secuencia = elegido.pantallas.filter((i) => op.pantallas.some((p) => p.indice === i));
    darSalida(estado.ronda + 1, 0);
  }

  // Vuelvo tras un corte (decisión 119): a preguntar cómo va, y otra vez mi llegada y mis estrellas de esta
  // etapa, por si se perdieron (quien ya las tenía no las cuenta dos veces).
  sala.alCambiarConexion((conectada) => {
    if (!conectada) return;
    pedirAlVolver = CARRERA.preguntasAlVolver;
    siguientePeticion = 0;
    if (estado.fase !== 'enCurso' || !juego) return;
    const mia = llegadas.find((l) => l.id === yo());
    if (mia) sala.enviarCarrera({ tipo: 'meta', ronda: estado.ronda, etapa: estado.etapa, tiempo: mia.tiempo });
    for (const cual of estrellas.get(yo()) ?? []) sala.enviarCarrera({ tipo: 'estrella', ronda: estado.ronda, etapa: estado.etapa, cual });
  });

  sala.alRecibirCarrera((id, m) => {
    if (m.tipo === 'reaccion') {
      reaccionRecibida = { id, cual: m.cual };
      op.alReaccion?.(id, m.cual);
      return;
    }
    if (m.tipo === 'comoVa') {
      // Alguien acaba de entrar: si hay una carrera en marcha, el anfitrión le repite la salida de la etapa en curso.
      // A quien vuelve de un corte (decisión 119), también entre etapas y con la carrera acabada: con cómo acabó.
      if (!soyAnfitrion() || !ultimaSalida) return;
      const enMarcha = estado.fase === 'enCurso' || estado.fase === 'cuentaAtras';
      const acabada = (estado.fase === 'entreEtapas' || estado.fase === 'terminada') && ultimoFin !== null;
      if (!enMarcha && !(acabada && m.vuelvo)) return;
      sala.enviarCarrera({
        ...ultimaSalida,
        enMarcha: {
          tiempo: estado.fase === 'cuentaAtras' ? 0 : estado.tiempo,
          totales: [...totalesAlSalir],
          llegadas: llegadas.map((l) => [l.id, l.tiempo] as [string, number]),
          ...(acabada && ultimoFin ? { fin: { ...ultimoFin, espera: estado.fase === 'entreEtapas' ? Math.max(espera, 0) : 0 } } : {}),
        },
      });
      return;
    }
    if (m.tipo === 'salida') {
      // Solo vale la salida del anfitrión. Una etapa posterior se empieza; la mía repetida con lo que ha pasado
      // (vuelvo de un corte), me pone al día; lo demás se ignora.
      if (id !== sala.anfitrion()?.id) return;
      const hacer = queHacerConSalida(estado, m);
      if (m.enMarcha && hacer !== 'ignorar') pedirAlVolver = 0; // ya me ha contestado
      if (hacer === 'empezar') salida(m);
      else if (hacer === 'ponerseAlDia' && m.enMarcha) ponerseAlDiaEnMiEtapa(m.enMarcha);
      return;
    }
    if (m.ronda !== estado.ronda || m.etapa !== estado.etapa) return; // de otra carrera o de otra etapa
    if (m.tipo === 'meta') apuntarLlegada(id, m.tiempo);
    else if (m.tipo === 'estrella') apuntarEstrella(id, m.cual);
    else if (m.tipo === 'finEtapa' && id === sala.anfitrion()?.id) acabarEtapa(m.puntos, m.bonus);
  });

  /** Los números de la cuenta atrás y la salida: se ven y se oyen. */
  function contar(sucesos: SucesoCarrera[]) {
    for (const s of sucesos) {
      vista.numero(s.tipo === 'salida' ? t('ya') : String(s.numero));
      sonar(s.tipo === 'salida' ? 'salida' : 'cuenta');
    }
  }

  /** Alguien ha cogido una estrella de cima (solo cuenta en la etapa en curso y si juega). */
  function apuntarEstrella(id: string, cual: number) {
    if (estado.fase !== 'enCurso' || !participantes.some((p) => p.id === id)) return;
    const s = estrellas.get(id) ?? new Set<number>();
    s.add(cual);
    estrellas.set(id, s);
  }

  /** ¿He cogido alguna estrella en este paso? (cada una, una vez por etapa) */
  function mirarEstrellas(jugador: Corredor) {
    if (jugador.rescateEn > 0 || jugador.reaparecerEn > 0) return;
    const mias = estrellas.get(yo());
    actual().estrellas.forEach((s, cual) => {
      if (mias?.has(cual) || !tocaEstrella(jugador.escalador, s)) return;
      apuntarEstrella(yo(), cual);
      sala.enviarCarrera({ tipo: 'estrella', ronda: estado.ronda, etapa: estado.etapa, cual });
      sonar('estrella');
      op.avisar?.(t('estrellaDeCima'));
    });
  }

  /** Lo que se ha subido en la etapa cada uno (personas por la red, yo y los del ordenador aquí). */
  function apuntarAlturas(jugador: Corredor) {
    const base = actual().base;
    const apuntar = (id: string, y: number) => maximas.set(id, Math.max(maximas.get(id) ?? 0, y - base));
    if (juego) apuntar(yo(), jugador.escalador.y);
    for (const [id, y] of rivales.alturas()) if (participantes.some((p) => p.id === id)) apuntar(id, y);
    for (const b of delOrdenador) apuntar(b.id, b.corredor.escalador.y);
  }

  /** El aviso del bonus del bloque que se acaba de cerrar («+2 para Beto…»), o '' si no hay. */
  function textoBonus(): string {
    if (!cerroBloque || bonusEtapa.length === 0) return '';
    const nombres = bonusEtapa.map((id) => participantes.find((p) => p.id === id)?.nombre ?? '?').join(t('y'));
    return t('bonusBloque', { puntos: PUNTOS.bloque, nombres });
  }

  function filasMarcador(): FilaMarcador[] {
    const etapa = new Map(filasEtapa.map((f) => [f.id, f]));
    return clasificacionTotal().map((p, i) => {
      const f = etapa.get(p.id);
      return {
        id: p.id,
        nombre: p.nombre,
        persona: p.persona,
        puesto: i + 1,
        etapa: f ? (f.tiempo !== null ? { tiempo: f.tiempo } : { metros: Math.max(Math.floor(f.altura), 0) }) : null,
        suma: puntosEtapa.get(p.id) ?? 0,
        total: totales.get(p.id) ?? 0,
        estrellas: estrellasEtapa.get(p.id) ?? 0,
        bonus: bonusEtapa.includes(p.id),
      };
    });
  }

  return {
    estado,
    alEmpezar,
    /** ¿Recién entrado, con «Conectando…» delante, esperando a saber si hay una carrera en marcha? (decisión 123) */
    entrando: () => entrando > 0,
    /** ¿Obedece el jugador? En la espera, la cuenta atrás y entre etapas, no; mirando una etapa, tampoco. */
    sePuedeMover: () => sePuedeMover(estado) && (juego || estado.fase === 'terminada'),
    /** La pantalla de la etapa en curso (para las reglas del jugador). */
    pantallaActual: actual,
    /** ¿Ha llegado ya alguien a la meta de la etapa en curso? (en Madrid, los primeros abren el Portal para todos) */
    hayLlegadas: () => llegadas.length > 0,
    /** Para el marcador de la esquina: «Carrera · etapa 2/4 · La grieta». */
    etiqueta(): string {
      if (estado.fase === 'esperando') return t('salaDeEspera');
      return t('carreraEtapa', { n: estado.etapa + 1, total: secuencia.length, nombre: nombreEscenario(actual().indice) });
    },
    /** Antes del paso del jugador: cuenta atrás, reloj y, entre etapas, el viaje y la salida de la siguiente. */
    /** El ordenador no ha dado abasto: el reloj de la etapa no se atrasa (decisión 154). */
    recuperarTiempo(perdido: number) {
      contar(recuperarReloj(estado, perdido));
    },
    antesDelPaso(paso: number) {
      // Recién entrado: se enseña la escena si mando yo, si ya estoy en una carrera en marcha o si se acaba la espera.
      if (entrando > 0) {
        entrando -= paso;
        if (soyAnfitrion() || estado.fase !== 'esperando' || entrando <= 0) acabarEntrada();
      }
      // En la sala de espera (sin ser el anfitrión), cada poco: «¿hay una carrera en marcha?» (más a menudo al entrar).
      if (estado.fase === 'esperando' && !soyAnfitrion()) {
        preguntar -= paso;
        if (preguntar <= 0) {
          preguntar = entrando > 0 ? CARRERA.preguntarEntrando : CARRERA.repetirPregunta;
          sala.enviarCarrera({ tipo: 'comoVa' });
        }
      }
      // Volviendo de un corte: «¿cómo va?» hasta que conteste el anfitrión (o unas cuantas veces).
      if (pedirAlVolver > 0) {
        siguientePeticion -= paso;
        if (siguientePeticion <= 0) {
          pedirAlVolver--;
          siguientePeticion = CARRERA.repetirPregunta;
          if (!soyAnfitrion()) sala.enviarCarrera({ tipo: 'comoVa', vuelvo: true });
        }
      }
      contar(pasoCarrera(estado, paso));
      if (estado.fase !== 'entreEtapas') return;
      espera -= paso;
      const transicion = actual().transicion;
      // Pasado el marcador, el viaje (si lo hay), para todos a la vez.
      if (!viajando && transicion !== 'ninguna' && espera <= op.duracionViaje(transicion)) {
        viajando = true;
        vista.cerrarCaja();
        op.alViajar(transicion);
      }
      // El anfitrión da la salida de la siguiente (si se va, lo hace el nuevo al acabársele la espera).
      if (espera <= 0 && soyAnfitrion()) darSalida(estado.ronda, estado.etapa + 1);
    },
    /** Después del paso del jugador: su llegada, los del ordenador y el final de la etapa. */
    despuesDelPaso(paso: number, jugador: Corredor, r: PasoCorredor) {
      if (estado.fase !== 'enCurso' && estado.fase !== 'terminada') return;
      if (estado.fase === 'enCurso' && juego && r.llego) {
        apuntarLlegada(yo(), jugador.llegada!);
        sonar('meta');
        sala.enviarCarrera({ tipo: 'meta', ronda: estado.ronda, etapa: estado.etapa, tiempo: jugador.llegada! });
      }
      if (estado.fase === 'enCurso' && juego) mirarEstrellas(jugador);
      anteriores = delOrdenador.map((b) => ({ x: b.corredor.escalador.x, y: b.corredor.escalador.y, z: b.corredor.escalador.z }));
      pasoRivalesOrdenador(delOrdenador, actual(), mundo, estado.tiempo, paso).forEach((p, i) => {
        if (p.llego && estado.fase === 'enCurso') apuntarLlegada(delOrdenador[i]!.id, delOrdenador[i]!.corredor.llegada!);
      });
      if (estado.fase !== 'enCurso') return;
      apuntarAlturas(jugador);
      // El anfitrión decide cuándo se acaba la etapa, reparte los puntos y avisa a todos.
      if (soyAnfitrion()) {
        const presentes = new Set(sala.miembros().map((m) => m.id));
        if (etapaAcabada(participantes, presentes, llegadas, estado.tiempo)) {
          const subido = new Map(participantes.map((p) => [p.id, maximas.get(p.id) ?? 0]));
          const deEtapa = puntosDeEtapa(participantes, llegadas, subido, actual().meta - actual().base);
          const puntos: [string, number][] = [...deEtapa].map(([id, n]) => [id, n + (estrellas.get(id)?.size ?? 0) * PUNTOS.estrella]);
          // Si con esta etapa se cierra un bloque, +2 para quien más puntos ha hecho en él.
          let bonus: string[] = [];
          if (cierraBloque(secuencia, estado.etapa)) {
            const enBloque = new Map(participantes.map((p) => [p.id, puntosBloque.get(p.id) ?? 0]));
            for (const [id, n] of puntos) enBloque.set(id, (enBloque.get(id) ?? 0) + n);
            bonus = lideresDelBloque(enBloque);
          }
          sala.enviarCarrera({ tipo: 'finEtapa', ronda: estado.ronda, etapa: estado.etapa, puntos, bonus });
          acabarEtapa(puntos, bonus);
        }
      }
    },
    alturasDelOrdenador,
    /** Los del ordenador como filas de la lista de la sala (detrás de las personas). */
    /** Las personas de la sala que no corren la etapa en curso: han entrado con ella en marcha y la miran (decisión 124). */
    miranLaEtapa(): Set<string> {
      if (estado.fase === 'esperando' || estado.fase === 'terminada') return new Set();
      return new Set(sala.miembros().filter((m) => !participantes.some((p) => p.id === m.id)).map((m) => m.id));
    },
    delOrdenadorEnLista(): Miembro[] {
      return delOrdenador.map((b) => ({ id: b.id, nombre: `${b.nombre} (CPU)`, unidoEn: Infinity, semilla, aspecto: b.aspecto }));
    },
    /** Al pintar: los del ordenador y la pantalla de la carrera. */
    pintar(alfa: number, dt: number, jugador: Corredor, alturaJugador: number) {
      rivales.pintarDelOrdenador(
        delOrdenador.map((b, i) => {
          const e = b.corredor.escalador;
          const a = anteriores[i] ?? e;
          const c = b.corredor;
          const inv = c.partida.invulnerable;
          return {
            id: b.id,
            x: a.x + (e.x - a.x) * alfa,
            y: a.y + (e.y - a.y) * alfa,
            z: a.z + (e.z - a.z) * alfa,
            orientacion: e.orientacion,
            postura: e.postura,
            rapidez: Math.hypot(e.vx, e.vz),
            progreso: progresoPostura(e),
            visible: c.reaparecerEn === 0 && c.rescateEn === 0 && (inv === 0 || Math.floor(inv * 12) % 2 === 0),
          };
        }),
        dt,
      );

      // Reloj: corre hasta que llegas; luego se queda en tu tiempo. Y la cuenta atrás de cierre.
      const enCurso = estado.fase === 'enCurso';
      vista.reloj(enCurso ? (jugador.llegada ?? estado.tiempo) : null);
      vista.cierre(enCurso ? quedaDeCierre(llegadas, estado.tiempo) : null);
      vista.aviso(
        jugador.rescateEn > 0
          ? t('vuelvesAlControl')
          : jugador.reaparecerEn > 0
            ? t('reapareces', { s: Math.ceil(jugador.reaparecerEn) })
            : enCurso && !juego
              ? t('mirandoSiguiente')
              : null,
      );

      if (estado.fase === 'esperando') {
        const anfitrion = sala.anfitrion();
        vista.esperando(soyAnfitrion(), anfitrion?.nombre ?? '', jugadoresDeLaSala(sala).length);
      } else if (estado.fase === 'entreEtapas' && !viajando) {
        const siguiente = pantallaDe(estado.etapa + 1);
        const titulo = cerroBloque
          ? t('finDelBloque', { bloque: nombreBloque(bloqueDe(actual().indice)), n: estado.etapa + 1, total: secuencia.length })
          : t('etapa', { n: estado.etapa + 1, total: secuencia.length, nombre: nombreEscenario(actual().indice) });
        const segundos = Math.max(Math.ceil(espera - op.duracionViaje(actual().transicion)), 0);
        vista.marcador(filasMarcador(), titulo, [textoBonus(), t('siguiente', { nombre: nombreEscenario(siguiente.indice), s: segundos })].filter(Boolean).join(' · '), false, false, yo());
      } else if (estado.fase === 'terminada') {
        vista.marcador(filasMarcador(), t('clasificacionFinal'), textoBonus(), true, soyAnfitrion(), yo());
      } else if (enCurso && jugador.llegada !== null && mirando !== null) {
        // Mirando a otro: sin la caja de llegadas en medio (tapa a quien miras).
        vista.cerrarCaja();
      } else if (enCurso && jugador.llegada !== null) {
        const alturas = new Map([...rivales.alturas(), ...alturasDelOrdenador(), [yo(), alturaJugador]]);
        vista.resultados(clasificar(participantes, llegadas, alturas), yo());
      }
    },
    /** ¿Puedo mirar a los demás? En la etapa en curso, ya en la meta o sin jugarla. */
    puedeMirar(jugador: Corredor): boolean {
      return estado.fase === 'enCurso' && (jugador.llegada !== null || !juego);
    },
    /** Con C: la cámara pasa al siguiente rival (y después, otra vez a mí). */
    mirarSiguiente(jugador: Corredor) {
      if (!this.puedeMirar(jugador)) return;
      const otros = participantes.filter((p) => p.id !== yo()).map((p) => p.id);
      const i = mirando === null ? -1 : otros.indexOf(mirando);
      mirando = otros[i + 1] ?? null;
    },
    /** A quién sigue la cámara (null: a mí) y su nombre. */
    mirandoA(jugador: Corredor): { id: string; nombre: string } | null {
      if (mirando === null || !this.puedeMirar(jugador)) return null;
      const p = participantes.find((x) => x.id === mirando);
      return p ? { id: p.id, nombre: p.nombre } : null;
    },
    /** Al pintar: el aviso de a quién se mira (o cómo mirar, si ya se puede). */
    pintarMirando(jugador: Corredor) {
      vista.mirando(this.mirandoA(jugador)?.nombre ?? null, this.puedeMirar(jugador));
    },
    /** Mando la reacción `cual` (0-3): la ven todos. Devuelve false si es demasiado pronto. */
    reaccionar(cual: number): boolean {
      const ahora = performance.now();
      if (ahora - ultimaReaccion < ENTRE_REACCIONES * 1000) return false;
      ultimaReaccion = ahora;
      sala.enviarCarrera({ tipo: 'reaccion', cual });
      op.alReaccion?.(yo(), cual);
      return true;
    },
    /** Las estrellas de cima que tengo en esta etapa (para no dibujarlas). */
    misEstrellas(): ReadonlySet<number> {
      return estrellas.get(yo()) ?? new Set();
    },
    /** Los tipos de partida (para el menú de la sala de espera). */
    tipos,
    /** Para la consola y la prueba de red. */
    resumen() {
      const nombre = (id: string) => participantes.find((p) => p.id === id)?.nombre;
      return {
        fase: estado.fase,
        ronda: estado.ronda,
        etapa: estado.etapa,
        etapas: secuencia.length,
        pantalla: actual().nombre,
        tiempo: estado.tiempo,
        participantes: participantes.map((p) => p.nombre),
        llegadas: llegadas.map((l) => ({ nombre: nombre(l.id), tiempo: l.tiempo })),
        puntos: Object.fromEntries([...totales].map(([id, n]) => [nombre(id) ?? id, n])),
        estrellas: Object.fromEntries([...estrellas].map(([id, s]) => [nombre(id) ?? id, s.size])),
        mirando: mirando === null ? null : (nombre(mirando) ?? null),
        reaccion: reaccionRecibida && { de: nombre(reaccionRecibida.id) ?? sala.miembros().find((x) => x.id === reaccionRecibida!.id)?.nombre, cual: reaccionRecibida.cual },
      };
    },
  };
}
