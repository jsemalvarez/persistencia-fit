import { conMayuscula } from '@/comun/texto';

/** Los músculos de la figura. Es la misma lista que valida la base: función musculos(). */
export const MUSCULOS = {
  pecho: 'pecho',
  hombros: 'hombros',
  biceps: 'bíceps',
  triceps: 'tríceps',
  antebrazos: 'antebrazos',
  abdominales: 'abdominales',
  oblicuos: 'oblicuos',
  trapecio: 'trapecio',
  espalda: 'espalda',
  lumbares: 'lumbares',
  gluteos: 'glúteos',
  aductores: 'aductores',
  cuadriceps: 'cuádriceps',
  isquiotibiales: 'isquiotibiales',
  gemelos: 'gemelos',
  tibiales: 'tibiales',
};

export type Musculo = keyof typeof MUSCULOS;

/** Los músculos por zona, como los nombra un instructor. */
export const ZONAS = {
  pecho: ['pecho'],
  espalda: ['espalda', 'trapecio', 'lumbares'],
  hombros: ['hombros'],
  brazos: ['biceps', 'triceps', 'antebrazos'],
  piernas: ['cuadriceps', 'isquiotibiales', 'gluteos', 'aductores', 'gemelos', 'tibiales'],
  abdomen: ['abdominales', 'oblicuos'],
} satisfies Record<string, Musculo[]>;

export type Zona = keyof typeof ZONAS;

const enumerar = new Intl.ListFormat('es');

/**
 * Cómo se llama un día por los músculos que más trabajan sus ejercicios: "Bíceps, pecho y abdominales".
 * Si son más de tres, o hay tres de la misma zona, va la zona: "Pecho y piernas". Entra siempre en lo que puede medir el nombre de un día.
 */
export function nombrarDia(principales: Musculo[]): string {
  const musculos = [...new Set(principales)];
  const zonas = musculos.map((musculo) => (Object.keys(ZONAS) as Zona[]).find((zona) => (ZONAS[zona] as Musculo[]).includes(musculo))!);
  let nombres = new Set(musculos.map((musculo, m) => (zonas.filter((zona) => zona === zonas[m]).length > 2 ? zonas[m] : MUSCULOS[musculo])));
  if (nombres.size > 3) nombres = new Set(zonas);
  if (nombres.size > 3) return nombres.has('piernas') ? 'Cuerpo completo' : 'Tren superior';
  return conMayuscula(enumerar.format(nombres));
}

/** "cuádriceps y glúteos" */
export const nombrarMusculos = (musculos: MusculoTrabajado[]) => enumerar.format(musculos.map(({ musculo }) => MUSCULOS[musculo]));

/** Cuántas series trabajan un músculo. Con 0 solo ayuda: ningún ejercicio lo tiene como principal. */
export type MusculoTrabajado = { musculo: Musculo; series: number };

/** Lo que trabajan varios ejercicios juntos, de más a menos series. Las series suman solo al músculo principal. */
export function sumarMusculos(ejercicios: { series: number; principal: Musculo; secundarios: Musculo[] }[]): MusculoTrabajado[] {
  const suma = new Map<Musculo, number>();
  for (const { series, principal, secundarios } of ejercicios) {
    suma.set(principal, (suma.get(principal) ?? 0) + series);
    for (const musculo of secundarios) suma.set(musculo, suma.get(musculo) ?? 0);
  }
  return [...suma].map(([musculo, series]) => ({ musculo, series })).sort((a, b) => b.series - a.series);
}
