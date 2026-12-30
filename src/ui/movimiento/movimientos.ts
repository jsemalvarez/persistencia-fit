import type { Parte, Punto } from './cuerpo';

/** Dónde está la articulación de cada parte, y cuántos grados gira. */
export type Postura = Record<string, [Punto, number]>;

type Trazo = ['fuerte' | 'suave' | 'lleno' | 'punta', string];
/** Un pedazo del equipo. Se mueve con la parte de la postura que se llama igual. */
type Equipo = { parte: string; trazos: Trazo[] };

export type Movimiento = {
  /** Cómo está el cuerpo en cada momento: 0 es el arranque y 1, el final. */
  postura: (avance: number) => Postura;
  /** Qué parte de la repetición se va en ir, en frenar y en volver. Lo que sobra es la espera entre una y otra. */
  ritmo: [ir: number, frenar: number, volver: number];
  /** Lo que se ve del dibujo: x, y, ancho y alto. El piso está en y = 18. */
  recorte: [number, number, number, number];
  /** Lo mismo para cuando va chico, en una lista: más cerca, y sin el piso. */
  recorteChico: [number, number, number, number];
  pies: Parte[];
  /** Cuánto se corre la pierna de atrás, para que se vea. */
  otraPierna: Punto;
  largoDelBrazo: number;
  detras: Equipo[];
  delante: Equipo[];
};

/** Cuánto dura una repetición, en milisegundos. */
export const REPETICION = 4400;
const ESPERA = 0.1;

/** En qué punto del movimiento está, de 0 a 1, según qué parte de la repetición pasó. */
export function avanzar(pasado: number, [ir, frenar, volver]: Movimiento['ritmo']) {
  const suave = (n: number) => (1 - Math.cos(Math.PI * Math.min(1, Math.max(0, n)))) / 2;
  return suave((pasado - ESPERA) / ir) - suave((pasado - ESPERA - ir - frenar) / volver);
}

// Cuentas con puntos y ángulos

const girar = ([x, y]: Punto, grados: number): Punto => {
  const a = (grados * Math.PI) / 180;
  return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
};
const sumar = (a: Punto, b: Punto): Punto => [a[0] + b[0], a[1] + b[1]];
const restar = (a: Punto, b: Punto): Punto => [a[0] - b[0], a[1] - b[1]];
const entre = (a: number, b: number, avance: number) => a + (b - a) * avance;

/** El ángulo de una parte que cuelga de un punto y llega a otro. */
const queCuelga = (desde: Punto, hasta: Punto) => (Math.atan2(desde[0] - hasta[0], hasta[1] - desde[1]) * 180) / Math.PI;

/** El de una parte apoyada en un punto que llega a otro. */
const queSube = (desde: Punto, hasta: Punto) => {
  const grados = (Math.atan2(hasta[0] - desde[0], desde[1] - hasta[1]) * 180) / Math.PI;
  return grados > 60 ? grados - 360 : grados; // para que no pegue la vuelta entera en el medio del movimiento
};

/** Dónde dobla el codo o la rodilla, si los dos pedazos miden a y b. De los dos lugares posibles, el que queda hacia "lado". */
function doblar(desde: Punto, hasta: Punto, a: number, b: number, lado: Punto): Punto {
  const [dx, dy] = restar(hasta, desde);
  const largo = Math.hypot(dx, dy);
  const alMedio = (a * a - b * b + largo * largo) / (2 * largo);
  const afuera = Math.sqrt(Math.max(0, a * a - alMedio * alMedio));
  const signo = -dy * lado[0] + dx * lado[1] > 0 ? 1 : -1;
  return [
    desde[0] + (dx * alMedio - signo * dy * afuera) / largo,
    desde[1] + (dy * alMedio + signo * dx * afuera) / largo,
  ];
}

// Armar el cuerpo

const HUESO = 98; // lo que miden la pierna y el muslo
const HOMBRO: Punto = [-1, -103]; // en el tronco
const NUCA: Punto = [1, -119];
const PISO: [Punto, number] = [[0, 0], 0];

const desdeElPie = (pie: Punto, pierna: number, muslo: number) => {
  const rodilla = sumar(pie, girar([0, -HUESO], pierna));
  return { rodilla, cadera: sumar(rodilla, girar([0, -HUESO], muslo)) };
};

function cuerpo(pie: Punto, pierna: number, rodilla: Punto, muslo: number, cadera: Punto, tronco: number, cabeza: number): Postura {
  const nuca = sumar(cadera, girar(NUCA, tronco));
  return {
    pie: [pie, 0],
    pierna: [pie, pierna],
    muslo: [rodilla, muslo],
    gluteo: [cadera, (tronco + muslo) / 2 + 2],
    torso: [cadera, tronco],
    cuello: [nuca, (tronco + cabeza) / 2],
    cabeza: [nuca, cabeza],
  };
}

const brazos = (hombro: Punto, codo: Punto, mano: Punto): Postura => ({
  brazo: [hombro, queCuelga(hombro, codo)],
  antebrazo: [codo, queCuelga(codo, mano)],
  puno: [mano, 0],
});

// Los movimientos. La técnica de cada uno la tiene que revisar un instructor antes de usarlos con socios.

/** La barra va apoyada en la espalda y baja casi en línea recta, sobre el medio del pie. */
function sentadilla(avance: number): Postura {
  const BARRA: Punto = [-27, -113];
  const pierna = entre(3, 31, avance);
  const muslo = entre(-2, -87, avance);
  const { rodilla, cadera } = desdeElPie([0, 0], pierna, muslo);
  const dondeVaLaBarra = entre(-9, 7, avance);
  let tronco = 0; // se inclina hasta que la barra queda ahí
  for (let i = 0; i < 40; i++) tronco += (dondeVaLaBarra - sumar(cadera, girar(BARRA, tronco))[0]) * 0.45;
  const enElTronco = (punto: Punto) => sumar(cadera, girar(punto, tronco));
  const barra = enElTronco(BARRA);
  return {
    ...cuerpo([0, 0], pierna, rodilla, muslo, cadera, tronco, entre(3, 14, avance)),
    ...brazos(enElTronco(HOMBRO), enElTronco(doblar(HOMBRO, BARRA, 50, 42, [0, 1])), barra),
    barra: [barra, 0],
  };
}

/** La cadera va hacia atrás, la espalda queda recta y la barra baja pegada a las piernas. */
function pesoMuertoRumano(avance: number): Postura {
  const BRAZO = 72;
  const HASTA_LA_MANO = 132;
  const pierna = entre(4, -4, avance);
  const muslo = entre(-5, -36, avance);
  const tronco = entre(4, 70, avance);
  const { rodilla, cadera } = desdeElPie([0, 0], pierna, muslo);
  const hombro = sumar(cadera, girar(HOMBRO, tronco));
  const adelante = entre(30, 25, avance) - hombro[0];
  const mano = sumar(hombro, [adelante, Math.sqrt(HASTA_LA_MANO ** 2 - adelante ** 2)]);
  const codo: Punto = [entre(hombro[0], mano[0], BRAZO / HASTA_LA_MANO), entre(hombro[1], mano[1], BRAZO / HASTA_LA_MANO)];
  return {
    ...cuerpo([0, 0], pierna, rodilla, muslo, cadera, tronco, entre(3, 50, avance)),
    ...brazos(hombro, codo, mano),
    barra: [mano, 0],
  };
}

/** El tronco y la cadera quedan quietos contra el respaldo; las piernas empujan el carro por el riel, a 45°. */
function prensa(avance: number): Postura {
  const RIEL = -135;
  const TRONCO = -55;
  const MANIJA: Punto = [-2, 24];
  const cadera: Punto = [-44, -56];
  const pie = sumar(cadera, girar([entre(188, 124, avance), 0], -45));
  const rodilla = doblar(cadera, pie, HUESO, HUESO, [-1, -1]);
  const enElTronco = (punto: Punto) => sumar(cadera, girar(punto, TRONCO));
  return {
    ...cuerpo(pie, queSube(pie, rodilla), rodilla, queSube(rodilla, cadera), cadera, TRONCO, -36),
    ...brazos(enElTronco(HOMBRO), enElTronco(doblar(HOMBRO, MANIJA, 72, 60, [-1, 0])), enElTronco(MANIJA)),
    pie: [pie, RIEL],
    carro: [pie, RIEL],
    respaldo: [cadera, TRONCO],
    asiento: [cadera, 0],
    riel: [cadera, RIEL],
  };
}

/** Boca abajo, con la cadera apoyada en el banco. El rodillo va atrás del tobillo. */
function curlFemoral(avance: number): Postura {
  const ACOSTADO = 90;
  const cadera: Punto = [22, -98];
  const pierna = entre(93, 200, avance);
  const rodilla = restar(cadera, girar([0, -HUESO], ACOSTADO));
  const pie = restar(rodilla, girar([0, -HUESO], pierna));
  const hombro = sumar(cadera, girar(HOMBRO, ACOSTADO));
  const mano = sumar(hombro, [2, 74]);
  return {
    ...cuerpo(pie, pierna, rodilla, ACOSTADO, cadera, ACOSTADO, 74),
    ...brazos(hombro, doblar(hombro, mano, 50, 42, [1, 0]), mano),
    pie: [pie, pierna + entre(22, 4, avance)],
    gluteo: [cadera, ACOSTADO],
    palanca: [pie, pierna],
    banco: PISO,
  };
}

/** Gira sobre la punta del pie: el talón baja del escalón y después sube bien alto. */
function gemelosDePie(avance: number): Postura {
  const MANIJA: Punto = [25, -117];
  const punta: Punto = [20, -18];
  const pie = entre(-17, 37, avance);
  const tobillo = restar(punta, girar([28, 17], pie));
  const derecho = (Math.asin((6 - tobillo[0]) / 299) * 180) / Math.PI; // todo el cuerpo en una línea, con los hombros quietos
  const { rodilla, cadera } = desdeElPie(tobillo, derecho, derecho);
  const enElTronco = (punto: Punto) => sumar(cadera, girar(punto, derecho));
  return {
    ...cuerpo(tobillo, derecho, rodilla, derecho, cadera, derecho, 2),
    ...brazos(enElTronco(HOMBRO), enElTronco(doblar(HOMBRO, MANIJA, 50, 42, [0, 1])), enElTronco(MANIJA)),
    gluteo: [cadera, derecho],
    talon: [tobillo, pie],
    dedos: [punta, 0],
    hombrera: [[0, enElTronco([0, -121])[1]], 0],
    escalon: PISO,
  };
}

// El equipo

const aro = (radio: number, x = 0, y = 0) => `M${x - radio} ${y}a${radio} ${radio} 0 1 0 ${2 * radio} 0a${radio} ${radio} 0 1 0 ${-2 * radio} 0Z`;
const caja = (x: number, y: number, ancho: number, alto: number) => `M${x} ${y}h${ancho}v${alto}h${-ancho}Z`;
const disco = (radio: number, buje: number, x = 0, y = 0): Trazo[] => [
  ['fuerte', aro(radio, x, y)],
  ['suave', aro(radio - 9, x, y)],
  ['suave', aro(buje, x, y)],
];
const BARRA = {
  detras: [{ parte: 'barra', trazos: disco(51, 16) }],
  delante: [{ parte: 'barra', trazos: [['punta', aro(6)]] }],
} satisfies Pick<Movimiento, 'detras' | 'delante'>;

const PARADO = {
  ritmo: [0.4, 0.05, 0.3],
  recorte: [-126, -390, 275, 416],
  pies: ['pie'],
  otraPierna: [13, -5],
  largoDelBrazo: 1,
} satisfies Partial<Movimiento>;

/** Cada ejercicio dice cuál es el suyo en ejercicios.movimiento. */
export const MOVIMIENTOS: Partial<Record<string, Movimiento>> = {
  sentadilla: { ...PARADO, ...BARRA, postura: sentadilla, recorteChico: [-112, -303, 220, 343] },
  'peso-muerto-rumano': { ...PARADO, ...BARRA, postura: pesoMuertoRumano, recorteChico: [-110, -306, 245, 346], largoDelBrazo: 1.43 },
  prensa: {
    ...PARADO,
    postura: prensa,
    recorte: [-215, -285, 467, 311],
    recorteChico: [-222, -246, 419, 284],
    otraPierna: [7, -7],
    largoDelBrazo: 1.43,
    detras: [
      { parte: 'riel', trazos: [['suave', 'M-46 -20V292M-54 -20V292'], ['suave', 'M-50 262L-208.3 103.7']] },
      { parte: 'respaldo', trazos: [['lleno', caja(-50, -132, 13, 128)]] },
      { parte: 'asiento', trazos: [['lleno', 'M-26 34L44 26L46 38L-24 47Z'], ['suave', 'M8 42V74M-60 -12V74M-60 74H40']] },
      { parte: 'carro', trazos: [...disco(31, 10, 8, 62), ['suave', 'M-46 23H-50M8 27V52'], ['lleno', caja(-50, 18, 108, 8)]] },
    ],
    delante: [],
  },
  'curl-femoral': {
    ...PARADO,
    postura: curlFemoral,
    ritmo: [0.27, 0.16, 0.4],
    recorte: [-233, -244, 467, 270],
    recorteChico: [-124, -254, 360, 292],
    otraPierna: [5, -5],
    detras: [
      { parte: 'banco', trazos: [['suave', 'M-34 -54V18M104 -54V18M-60 18H128M-34 -20H104M-56 -58L-76 -96'], ['lleno', caja(-58, -66, 190, 13)]] },
      { parte: 'palanca', trazos: [['suave', 'M-4 -98L-24 -12']] },
    ],
    delante: [{ parte: 'palanca', trazos: [['punta', aro(10, -21, -10)]] }],
  },
  'gemelos-de-pie': {
    ...PARADO,
    postura: gemelosDePie,
    ritmo: [0.24, 0.23, 0.38],
    recorte: [-126, -442, 275, 468],
    recorteChico: [-110, -238, 220, 268],
    pies: ['talon', 'dedos'],
    detras: [
      { parte: 'escalon', trazos: [['suave', 'M-92 18V-436M-82 18V-436M-104 18H-70'], ['lleno', 'M5 18V-18H74V18Z']] },
      { parte: 'hombrera', trazos: [['suave', 'M-96 -14H-78V14H-96ZM-78 -5H-20M-78 5H-20']] },
    ],
    delante: [{ parte: 'hombrera', trazos: [['lleno', 'M-24 -6C-24 -9 18 -9 22 -5L25 5C25 8 -24 8 -24 5Z']] }],
  },
};
