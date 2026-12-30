import { enteroHasta, numero, sinEspaciosDeMas, texto } from '@/comun/campos';

/** Las repeticiones y el peso de una serie. El peso puede faltar. */
export type SeriePlanificada = { repsMin: number; repsMax: number; peso: number | null };
/**
 * Lo que se planifica de un ejercicio. Las repeticiones y el peso valen para todas las series.
 * Si son distintas entre sí, el detalle está en distintas; afuera quedan el rango que abarca todas las repeticiones, y ningún peso.
 */
export type EjercicioPlanificado = SeriePlanificada & {
  ejercicio: string; // su id en el catálogo
  series: number;
  distintas: SeriePlanificada[] | null; // una por serie, por ejemplo en una pirámide
  descanso: number | null; // en segundos
  nota: string | null;
};
export type DiaPlanificado = { nombre: string; ejercicios: EjercicioPlanificado[] };

export const TOPES = { dias: 7, nombre: 40, ejercicios: 20, series: 20, reps: 100, peso: 999, descanso: 900, nota: 300 };

/**
 * Qué hay que corregir y dónde: "0.nombre" es el nombre del primer día, y "0.2.series", las series de su tercer ejercicio.
 * Si sus series son distintas, "0.2.1.peso" es el peso de la segunda.
 */
export type ErroresDeRutina = Record<string, string>;

/**
 * Los días de una rutina, listos para guardar, o lo que hay que corregir.
 * Lee lo que se escribió en el formulario y también lo que llega a la API, que puede ser cualquier cosa.
 */
export function leerRutina(dias: unknown): { dias: DiaPlanificado[] } | { errores: ErroresDeRutina } {
  const errores: ErroresDeRutina = {};
  const lista = enLista(dias);
  if (lista.length < 1 || lista.length > TOPES.dias) errores.dias = 'Elegí cuántos días.';

  const leidos = lista.slice(0, TOPES.dias).map((dia, d) => {
    const nombre = sinEspaciosDeMas(texto(dia.nombre));
    if (!nombre) errores[`${d}.nombre`] = 'Ponele un nombre al día.';
    else if (nombre.length > TOPES.nombre) errores[`${d}.nombre`] = `El nombre es muy largo. Hasta ${TOPES.nombre} letras.`;

    const ejercicios = enLista(dia.ejercicios);
    if (ejercicios.length === 0) errores[`${d}.ejercicios`] = 'Agregá al menos un ejercicio.';
    if (ejercicios.length > TOPES.ejercicios) errores[`${d}.ejercicios`] = `Son muchos. Hasta ${TOPES.ejercicios} ejercicios por día.`;
    // En la pantalla no se puede elegir dos veces el mismo.
    if (new Set(ejercicios.map(({ ejercicio }) => ejercicio)).size < ejercicios.length) errores[`${d}.ejercicios`] ??= 'Hay un ejercicio repetido.';
    return {
      nombre,
      ejercicios: ejercicios.slice(0, TOPES.ejercicios).map((escrito, e) => {
        const { ejercicio, errores: mal } = leerEjercicio(escrito);
        for (const [campo, error] of Object.entries(mal)) errores[`${d}.${e}.${campo}`] = error;
        return ejercicio;
      }),
    };
  });
  return Object.keys(errores).length > 0 ? { errores } : { dias: leidos };
}

function leerEjercicio(escrito: Suelto) {
  const errores: Record<string, string> = {};
  const distintas = escrito.distintas == null ? null : enLista(escrito.distintas);
  const cuantas = distintas ? distintas.length : numero(escrito.series);
  const descanso = numero(escrito.descanso);
  const nota = sinEspaciosDeMas(texto(escrito.nota));

  if (cuantas === null) errores.series = 'Faltan las series.';
  else if (!enteroHasta(cuantas, TOPES.series)) errores.series = `Las series van de 1 a ${TOPES.series}.`;
  if (descanso !== null && !enteroHasta(descanso, TOPES.descanso)) errores.descanso = `El descanso va de 1 a ${TOPES.descanso} segundos.`;
  if (nota.length > TOPES.nota) errores.nota = `La nota es muy larga. Hasta ${TOPES.nota} letras.`;

  const series = (distintas ?? [escrito]).slice(0, TOPES.series).map((escrita, s) => {
    const { serie, errores: mal } = leerSerie(escrita);
    for (const [campo, error] of Object.entries(mal)) errores[distintas ? `${s}.${campo}` : campo] = error;
    return serie;
  });
  // Escribió una por una y le quedaron iguales: es lo mismo que haberlas escrito juntas.
  const sonIguales = series.every((serie) => describir(serie) === describir(series[0]));

  // Los ceros no se guardan nunca: si falta algo, hay errores.
  const ejercicio: EjercicioPlanificado = {
    ejercicio: texto(escrito.ejercicio),
    series: cuantas ?? 0,
    repsMin: Math.min(...series.map(({ repsMin }) => repsMin)),
    repsMax: Math.max(...series.map(({ repsMax }) => repsMax)),
    peso: sonIguales ? (series[0]?.peso ?? null) : null,
    distintas: sonIguales ? null : series,
    descanso,
    nota: nota || null,
  };
  return { ejercicio, errores };
}

const describir = ({ repsMin, repsMax, peso }: SeriePlanificada) => `${repsMin} ${repsMax} ${peso}`;

function leerSerie(escrito: Suelto) {
  const errores: Partial<Record<keyof SeriePlanificada, string>> = {};
  const repsMin = numero(escrito.repsMin);
  const repsMax = numero(escrito.repsMax) ?? repsMin; // si son siempre las mismas, alcanza con el primero
  const peso = numero(escrito.peso);

  if (repsMin === null || repsMax === null) errores.repsMin = 'Faltan las repeticiones.';
  else if (!enteroHasta(repsMin, TOPES.reps)) errores.repsMin = `Las repeticiones van de 1 a ${TOPES.reps}.`;
  else if (!enteroHasta(repsMax, TOPES.reps)) errores.repsMax = `Las repeticiones van de 1 a ${TOPES.reps}.`;
  else if (repsMax < repsMin) errores.repsMax = 'Las repeticiones van de menor a mayor.';
  if (peso !== null && !(peso >= 0.01 && peso <= TOPES.peso)) errores.peso = `El peso va hasta ${TOPES.peso} kg. Si no lleva, dejalo vacío.`;
  return { serie: { repsMin: repsMin ?? 0, repsMax: repsMax ?? 0, peso }, errores };
}

type Suelto = Record<string, unknown>;

/** Los elementos de una lista, como objetos en los que se puede buscar. */
const enLista = (datos: unknown) => (Array.isArray(datos) ? datos.map((dato) => Object(dato) as Suelto) : []);

