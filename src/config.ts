/*
 * Todos los números que se ajustan jugando, en un solo sitio.
 * Unidades: metros, segundos y radianes.
 */
export const CONFIG = {
  escalador: {
    /** Radio de la cápsula (para no meterse en la pared). */
    radio: 0.35,
    /** Velocidad máxima corriendo (m/s). */
    velocidad: 6,
    /**
     * CORRER SOLO (Gabi, 28-nov; decisión 080): manteniendo pulsada W, A, S
     * o D (o una flecha) por el suelo, sale corriendo hacia ese lado a esta
     * velocidad y sigue aunque se suelte, hasta pulsar cualquier tecla. Solo
     * por el suelo: en el aire, la velocidad de siempre.
     */
    velocidadCorrerSolo: 10,
    /**
     * Lo que hay que mantener pulsada la tecla para que salga corriendo (s).
     * Menos y arrancaría con cualquier paseo corto; más y se haría esperar.
     */
    tiempoSujetarCorrer: 0.7,
    /** Cuánto gana velocidad al pulsar (m/s²) y cuánto la pierde al soltar. */
    aceleracion: 45,
    frenado: 60,
    /** En el aire se controla menos (fracción de la aceleración). */
    controlAire: 0.55,
    gravedad: 28,
    /** Altura del salto normal (m). Los salientes están a 2-3 m: siempre llega. */
    alturaSalto: 3.5,
    /** Lo que añade el doble salto (m). */
    alturaDobleSalto: 2,
    velocidadMaxCaida: 40,
    /** «Tiempo coyote»: aún se puede saltar justo después de salir de un borde (s). */
    coyote: 0.1,
    /** Un salto pulsado justo antes de aterrizar se guarda y salta al tocar (s). */
    bufferSalto: 0.12,
    /** Velocidad a la que se gira hacia donde va (rad/s). */
    giro: 12,
    /** Duración de la voltereta del doble salto (s). */
    voltereta: 0.45,
    /*
     * El hielo de los salientes de la montaña (decisión 041): su cara de
     * arriba baja un poco hacia la pared y quien está encima se desliza hacia
     * ella. Velocidad por cada metro de bajada por metro: con la cuesta de
     * 0,12 de reglas/ladera.ts son ~2,6 m/s sin crampones y ~1 m/s con ellos.
     */
    deslizarHielo: 22,
    /** Con crampones se desliza solo esta parte. */
    deslizarConCrampones: 0.4,
    /** En la pista de patinaje de la Plaza Roja (decisión 146): la parte de la aceleración y del frenado que queda (se resbala). */
    patinar: 0.12,
    /** Bajando una cuesta se queda pegado al suelo si está a menos de esto por debajo (m). */
    pegarseAlSuelo: 0.12,
    /** Andando, se sube solo a lo que esté hasta esto por encima de los pies (m): los peldaños de una escalera (decisión 047). */
    escalon: 0.45,
    /**
     * Lo alto del cuerpo (m). El muñeco mide lo mismo, casco incluido (`ALTURA` en
     * jugador/personaje.ts la toma de aquí): antes medía 1,7 y sus 20 cm de cabeza se metían
     * en los bloques sin chocar (decisión 126).
     * Lo que tenga su cara de arriba entre `escalon` y esto por encima de los
     * pies es una PARED: no se atraviesa andando ni en el aire (decisión 082).
     */
    alto: 1.5,
    /**
     * Los salientes tienen su grosor (decisión 084): su canto choca de lado
     * aunque su cara de arriba quede por encima de la cabeza y, con
     * `chocarCabeza`, saltando por debajo uno se da con la cabeza (como en la
     * vida real: Gabi, «que respetemos las leyes de la física»). Sin él, se
     * atraviesan desde abajo (los salientes «de un sentido» de antes).
     * Encendido desde la decisión 085: los salientes se colocan para que
     * ninguno tape el salto de otro (reglas/techos.ts lo revisa).
     */
    chocarCabeza: true,
    /*
     * Agarrarse al borde y trepar (idea I3). Si en el aire el borde de un
     * saliente queda delante y a la altura de las manos, se agarra.
     */
    /** El borde tiene que quedar entre estas alturas sobre los pies (m). */
    agarreMin: 1,
    agarreMax: 1.7,
    /**
     * Colgado, los pies quedan a esta distancia por debajo del borde (m). El
     * modelo es cabezón y de brazos cortos: con los brazos arriba las manos
     * quedan a ~1,25 m de los pies (la cabeza asoma por encima del borde).
     */
    alturaManos: 1.25,
    /** Hasta dónde llegan las manos por delante del cuerpo (m). */
    alcance: 0.8,
    /** Subiendo solo se agarra casi en lo más alto del salto (m/s). */
    agarreSubiendo: 1.5,
    /** Cayendo más rápido que esto ya no se agarra (m/s): no salva las caídas largas. */
    agarreCayendo: 15,
    /** Lo que tarda en subir al saliente (s). */
    trepar: 0.5,
    /** Tras soltarse, tiempo sin poder agarrarse otra vez (s). */
    esperaReagarre: 0.35,
    /*
     * EL PARACAÍDAS (idea I10, decisión 046): se lo pone al llegar al mirador
     * del Palau. Cayendo, si el suelo queda a más de `paracaidasAbrir` m por
     * debajo, se abre solo; entonces baja a `paracaidasCaida` m/s, planea
     * hacia delante sin pulsar nada y se guía como en el aire (W, A, D y el
     * ratón). Al tocar el suelo se recoge (se puede volver a usar).
     */
    paracaidasAbrir: 8,
    /** Velocidad de bajada con el paracaídas abierto (m/s). */
    paracaidasCaida: 5,
    /** Lo que frena la caída al abrirse (m/s²): no se para en seco. */
    paracaidasFreno: 30,
    /** Velocidad pulsando (m/s) y la de planear sin pulsar. */
    paracaidasVelocidad: 9,
    paracaidasPlaneo: 6,
    /** Cuánto responde (fracción de la aceleración, como `controlAire`). */
    paracaidasControl: 0.35,
    /*
     * LA CAÍDA LENTA (Gabi, 18-dic; decisión 127): jugando solo, cuando ya se
     * han caído `caidaLentaDesde` m (más que un doble salto: los saltos van
     * como siempre), la caída se frena hasta `caidaLentaVelocidad` m/s. Da
     * tiempo a ver los salientes de abajo y a ir hacia ellos, y como es menos
     * que `agarreCayendo`, uno se puede agarrar.
     */
    caidaLentaDesde: 6,
    caidaLentaVelocidad: 8,
    /** Lo que frena (m/s²): se nota que se frena, no se para en seco. */
    caidaLentaFreno: 50,
  },
  /** El LOBO COMPAÑERO (decisión 094): va contigo jugando solo. */
  /** La Expedición (decisión 110). */
  expedicion: {
    /** Segundos entre quedarse sin vida y volver al principio de la ciudad. */
    esperaSinVida: 3,
    /** Lo que hay que buscar la pieza solo (s) antes de que el lobo ofrezca llevarte (decisión 111). */
    esperaLobo: 30,
    /** Subiendo más de esto sobre el suelo de la pantalla (m), el lobo deja de llevarte y vuelve a seguirte. */
    alturaGuia: 4,
    /** El halo de la pieza solo se ve de cerca: del todo a menos de `haloCerca` m, nada a más de `haloLejos`. */
    haloCerca: 5,
    haloLejos: 11,
    /** Segundos que se ve cada tarjeta de la historia (si no se toca antes). */
    duracionHistoria: 9,
  },
  /** La Expedición en grupo (decisión 135). */
  grupo: {
    /** Lo que se separan unos de otros al llegar a un sitio (m). */
    separacion: 1.3,
    /** Lo que puede subir o bajar el suelo hasta el sitio de otro (m por m): la rampa del Portal. */
    cuesta: 0.35,
  },
  companero: {
    /** Dónde se pone: detrás del jugador (m). */
    detras: 2.2,
    /** Más cerca que esto, se para (m), y no vuelve a andar hasta que estás a `arrancar` (así no va a trompicones); quieto este rato (s), se sienta. */
    cerca: 1.3,
    arrancar: 2.4,
    sentarse: 2.5,
    /** Más lejos que esto, corre (m). */
    correrDesde: 5,
    /** Más lejos que esto (m), o más de `desnivel` por encima o por debajo, salta hasta ti… */
    saltarDesde: 14,
    desnivel: 2.5,
    /** …y más lejos que esto (m: un viaje, un Portal, el paracaídas), aparece a tu lado. */
    aparecerDesde: 45,
    /** Lo que tarda el salto (s), según lo largo. */
    saltoMin: 0.35,
    saltoMax: 0.8,
    /** Lo alto que sube en el salto, además del desnivel (m). */
    saltoAlto: 0.6,
    /** El RASTRO: cada cuánto apunta por dónde pisas (m) y cuántas pisadas recuerda. */
    miga: 0.8,
    migas: 80,
    /** Hasta dónde ataja andando por tu rastro, a su altura (m). */
    atajo: 3,
    /** Más cerca que esto (m) y a tu altura, va derecho a ti sin seguir el rastro. */
    directo: 8,
    /** A cuánto de ti huele un fragmento (m) y el rato que se para a olerlo (s). */
    olfato: 18,
    olfatear: 1.8,
    /** Lo que tarda en comerse el hueso (s; decisión 137), y desde qué distancia viene a por él de un salto (m). */
    comer: 3,
    comerDesde: 4,
    /** Llevándote a la pieza (La Expedición, decisión 111): a cuánto de ella se para (m), a cuánto de ti te espera (m) y hasta dónde tantea el paso (m). */
    guiaLlega: 1.6,
    guiaEspera: 9,
    tanteo: 1.4,
    /** Llevándote: a cuánto de cada sitio del camino pasa al siguiente (m) y, sin acercarse a la pieza este rato (s), vuelve a buscar el camino. */
    guiaSitio: 0.7,
    guiaAtasco: 3,
    guiaBusquedas: 3,
    /** Cuántos sitios mira en cada paso buscando el camino (va a trozos para no parar el juego; mientras, olfatea). */
    guiaPresupuesto: 1500,
  },
  /**
   * Los demás escaladores de la carrera (personas y del ordenador, decisión 123): medio transparentes, para que
   * no tapen los salientes; el tuyo, entero. 1 = enteros; el que sigues con la cámara (C), entero.
   */
  rivales: {
    opacidad: 0.4,
  },
  camara: {
    distancia: 7,
    /** Inclinación inicial y límites (rad; 0 = horizontal, positivo = desde arriba). */
    inclinacion: 0.35,
    inclinacionMin: -0.15,
    inclinacionMax: 1.2,
    /** A qué altura sobre los pies mira (m). */
    alturaMira: 1.2,
    /** Rapidez con la que alcanza al escalador (más = menos retardo). */
    seguimiento: 10,
    sensibilidadRaton: 0.0025,
    /** Giro con Q/E o el stick derecho (rad/s). */
    velocidadGiro: 2.5,
    /** Distancia mínima a la pared para no meterse dentro (m). */
    margenPared: 0.3,
    /** Si una pared la deja a menos de esto del escalador (m), no se le dibuja: el casco taparía la pantalla (decisión 132). */
    sinEscalador: 1.3,
    /**
     * Recolocación sola: si no se toca la cámara durante `esperaRecolocar` s,
     * vuelve poco a poco a ponerse entre el centro del pozo y el escalador,
     * mirando a la pared (`recolocar` = rapidez; 0 = nunca).
     */
    recolocar: 1.5,
    esperaRecolocar: 1.2,
    /** Fuera (la ladera), la cámara mira más de frente para ver la montaña y el cielo (rad). */
    inclinacionFuera: 0.08,
    /** En la trinchera de Madrid, algo desde arriba: se ve el andén y la escalera por encima del tren (rad). */
    inclinacionTrinchera: 0.32,
    /** Con el paracaídas abierto, algo desde arriba: se ve adónde se va (rad). */
    inclinacionParacaidas: 0.22,
    /** En la caída lenta, más desde arriba: se ven los salientes de debajo (rad; decisión 127). */
    inclinacionCaidaLenta: 0.5,
    /** Y más lejos, mirando a media altura de las cuerdas: se ve la vela entera (m). */
    distanciaLejos: 17,
    alturaMiraLejos: 3.2,
    /**
     * Trepando (en los salientes o saltando entre ellos; decisión 102), la
     * cámara se aleja un poco y mira algo más arriba que los pies: se ven los
     * salientes de alrededor y los siguientes. Y aunque se haya girado a mano,
     * vuelve sola detrás tras `esperaRecolocar` s sin tocarla (en el suelo de
     * la pantalla, no: decisión 090).
     */
    distanciaTrepando: 9.5,
    alturaMiraTrepando: 1.9,
  },
  sonido: {
    /** Volumen general (0-1) y del fondo de la cueva respecto a los efectos. */
    volumen: 0.7,
    ambiente: 0.5,
    /**
     * El RUMOR de fondo (un ruido grave continuo, como de máquinas): apagado
     * (Gabi: «molesta mucho»; decisión 056). Más adelante, música propia. Los
     * efectos (y las gotas de la cueva) siguen sonando.
     */
    rumorDeFondo: false,
    /** La música de cada escena (decisión 057): su volumen respecto a los efectos, y lo que tarda en cambiar de una a otra (s). */
    musica: 0.3,
    /**
     * Los archivos de música de Gabi (decisión 058) vienen masterizados fuertes
     * (rms ~0,19, cuatro veces la compuesta): se bajan a esta fracción para que
     * queden de fondo, al nivel de la compuesta, y no tapen los efectos.
     */
    nivelArchivos: 0.25,
    fundidoMusica: 1.6,
    /** Metros corriendo entre un paso y el siguiente (un paso suena cada zancada). */
    zancada: 1.6,
    /** Gotas que caen en la cueva, de media, por segundo (en la grieta, la mitad). */
    gotasPorSegundo: 0.35,
    /** Hasta qué frecuencia (Hz) se oye el rumor de fondo: grave en la cueva, más abierto en la grieta. */
    filtroCueva: 220,
    filtroGrieta: 480,
    filtroExterior: 1300,
    /** Con la pausa abierta (solo) el volumen baja a esta fracción. */
    enPausa: 0.25,
    /** Por debajo de esta caída (m) el aterrizaje no suena: es bajar un escalón. */
    aterrizajeMin: 0.5,
  },
} as const;
