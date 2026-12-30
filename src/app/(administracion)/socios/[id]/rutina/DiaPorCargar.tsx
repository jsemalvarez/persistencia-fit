import type { KeyboardEvent } from 'react';
import { sumarMusculos } from '@/comun/musculos';
import { type ErroresDeRutina, TOPES } from '@/comun/rutina';
import type { EjercicioDelCatalogo } from '@/servidor/ejercicios';
import { Campo } from '@/ui/Campo';
import { type DiaEscrito, type EjercicioEscrito, ejerciciosDelDia, nombreDelDia } from './borrador';
import estilos from './CargarRutina.module.css';
import { EjercicioPorCargar } from './EjercicioPorCargar';
import { type Eleccion, ElegirMusculo } from './ElegirMusculo';

type Props = {
  numero: number; // desde 0
  dia: DiaEscrito;
  catalogo: EjercicioDelCatalogo[];
  errores: ErroresDeRutina;
  ocupado: boolean;
  alNombrar: (nombre: string | null) => void;
  alCambiar: (e: number, cambios: Partial<EjercicioEscrito>, ...campos: string[]) => void;
  alMover: (e: number, a: -1 | 1) => void;
  alSacar: (e: number) => void;
  alElegir: (eleccion: Eleccion | null) => void; // para ver los ejercicios de esos músculos, o todos
};

/** Un día de la rutina: la figura para elegir ejercicios por músculo y, cuando ya tiene alguno, cómo se llama y cuáles son. */
export function DiaPorCargar({ numero, dia, catalogo, errores, ocupado, alNombrar, alCambiar, alMover, alSacar, alElegir }: Props) {
  const elegidos = ejerciciosDelDia(dia, catalogo).map((ejercicio, e) => ({ escrito: dia.ejercicios[e], ejercicio }));
  // Mientras no puso las series, cada ejercicio cuenta como una: así la figura se enciende apenas lo agrega.
  const musculos = sumarMusculos(
    elegidos.map(({ escrito: { series, distintas }, ejercicio }) => ({ ...ejercicio, series: distintas?.length ?? Math.min(Number(series) || 1, TOPES.series) })),
  );
  const faltan = errores[`${numero}.ejercicios`];

  return (
    <fieldset className={estilos.dia} onKeyDown={noGuardarConEnter}>
      <legend>Día {numero + 1}</legend>
      <div className={estilos.elegir}>
        {elegidos.length === 0 && <p className={estilos.ayuda}>Tocá un músculo para ver sus ejercicios.</p>}
        <ElegirMusculo trabajados={musculos} ocupado={ocupado} alElegir={alElegir} />
        <button
          type="button"
          name={`${numero}.ejercicios`}
          aria-haspopup="dialog"
          aria-describedby={faltan ? `faltan-${numero}` : undefined}
          className={estilos.buscar}
          data-mal={faltan ? true : undefined}
          disabled={ocupado}
          onClick={() => alElegir(null)}
        >
          Buscar por nombre
        </button>
        {faltan && (
          <p id={`faltan-${numero}`} className={estilos.error}>
            {faltan}
          </p>
        )}
      </div>
      {elegidos.length > 0 && (
        <div className={estilos.elegidos}>
          <Campo
            name={`${numero}.nombre`}
            rotulo="Nombre del día"
            value={nombreDelDia(dia, catalogo)}
            error={errores[`${numero}.nombre`]}
            onChange={(evento) => alNombrar(evento.target.value)}
            onBlur={() => dia.nombre?.trim() === '' && alNombrar(null)} // si lo borró, se vuelve a armar solo
            readOnly={ocupado}
            maxLength={TOPES.nombre}
            autoComplete="off"
          />
          <ol className={estilos.ejercicios}>
            {elegidos.map(({ escrito, ejercicio }, e) => (
              <EjercicioPorCargar
                key={ejercicio.id}
                lugar={`${numero}.${e}`}
                escrito={escrito}
                ejercicio={ejercicio}
                errores={deEse(errores, `${numero}.${e}.`)}
                ocupado={ocupado}
                esElPrimero={e === 0}
                esElUltimo={e === elegidos.length - 1}
                alCambiar={(cambios, ...campos) => alCambiar(e, cambios, ...campos)}
                alMover={(a) => alMover(e, a)}
                alSacar={() => alSacar(e)}
              />
            ))}
          </ol>
        </div>
      )}
    </fieldset>
  );
}

/** Los errores que empiezan así, sin ese comienzo. */
const deEse = (errores: ErroresDeRutina, comienzo: string) =>
  Object.fromEntries(Object.entries(errores).flatMap(([donde, error]) => (donde.startsWith(comienzo) ? [[donde.slice(comienzo.length), error]] : [])));

/** Son muchos campos: un Enter para pasar al que sigue no tiene que guardar la rutina a medio escribir. */
function noGuardarConEnter(evento: KeyboardEvent) {
  if (evento.key === 'Enter' && evento.target instanceof HTMLInputElement) evento.preventDefault();
}
