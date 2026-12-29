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

const enumerar = new Intl.ListFormat('es');

/** "cuádriceps y glúteos" */
export const nombrarMusculos = (musculos: MusculoTrabajado[]) => enumerar.format(musculos.map(({ musculo }) => MUSCULOS[musculo]));

/** Cuántas series trabajan un músculo. Con 0 solo ayuda: ningún ejercicio lo tiene como principal. */
export type MusculoTrabajado = { musculo: Musculo; series: number };
