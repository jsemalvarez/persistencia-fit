import type { ReactNode } from 'react';
import { MUSCULOS } from '@/comun/musculos';
import { TOPES } from '@/comun/rutina';
import type { EjercicioDelCatalogo } from '@/servidor/ejercicios';
import { type EjercicioEscrito, juntarSeries, separarSeries, type SerieEscrita } from './borrador';
import estilos from './EjercicioPorCargar.module.css';

/** Los campos que cambió, para que dejen de estar marcados. Sin ninguno, todos los del ejercicio. */
type AlCambiar = (cambios: Partial<EjercicioEscrito>, ...campos: string[]) => void;

type Props = {
  lugar: string; // "0.2" es el tercer ejercicio del primer día
  escrito: EjercicioEscrito;
  ejercicio: EjercicioDelCatalogo;
  errores: Record<string, string>; // solo los de este ejercicio, por campo
  ocupado: boolean;
  esElPrimero: boolean;
  esElUltimo: boolean;
  alCambiar: AlCambiar;
  alMover: (a: -1 | 1) => void;
  alSacar: () => void;
};

/** Un ejercicio del día: cuántas series, con cuántas repeticiones y cuánto peso. Las series pueden ir todas juntas o una por una. */
export function EjercicioPorCargar({ lugar, escrito, ejercicio, errores, ocupado, esElPrimero, esElUltimo, alCambiar, alMover, alSacar }: Props) {
  const { nombre, principal } = ejercicio;
  const { distintas } = escrito;
  const hayErrores = Object.keys(errores).length > 0;

  const numero = (campo: string, rotulo: string, value: string, alEscribir: (valor: string) => void) => ({
    name: `${lugar}.${campo}`,
    'aria-label': rotulo,
    'aria-invalid': campo in errores,
    'aria-describedby': hayErrores ? `mal-${lugar}` : undefined,
    value,
    onChange: (evento: { target: HTMLInputElement }) => alEscribir(evento.target.value),
    readOnly: ocupado,
    maxLength: 6,
    autoComplete: 'off',
    inputMode: campo.endsWith('peso') ? ('decimal' as const) : ('numeric' as const),
  });

  /** Lo que se escribe de una serie, o de todas juntas si no dice cuál. */
  function deSerie(escrita: SerieEscrita, s?: number) {
    const cual = s === undefined ? '' : `Serie ${s + 1}. `;
    const antes = s === undefined ? '' : `${s}.`;
    const cambiar = (cambios: Partial<SerieEscrita>, ...campos: string[]) =>
      alCambiar(s === undefined ? cambios : { distintas: distintas!.map((otra, i) => (i === s ? { ...otra, ...cambios } : otra)) }, ...campos.map((campo) => antes + campo));
    return {
      reps: (
        <>
          <input {...numero(`${antes}repsMin`, `${cual}Repeticiones, desde`, escrita.repsMin, (repsMin) => cambiar({ repsMin }, 'repsMin', 'repsMax'))} />
          <span>a</span>
          <input {...numero(`${antes}repsMax`, `${cual}Repeticiones, hasta`, escrita.repsMax, (repsMax) => cambiar({ repsMax }, 'repsMin', 'repsMax'))} />
        </>
      ),
      peso: <input {...numero(`${antes}peso`, `${cual}Peso en kilos, opcional`, escrita.peso, (peso) => cambiar({ peso }, 'peso'))} />,
    };
  }

  const descanso = (
    <Grupo rotulo="Descanso (s)">
      <input {...numero('descanso', 'Descanso en segundos, opcional', escrito.descanso, (valor) => alCambiar({ descanso: valor }, 'descanso'))} />
    </Grupo>
  );
  const juntas = deSerie(escrito);

  return (
    <li className={estilos.ejercicio}>
      <div className={estilos.titulo}>
        <h3>{nombre}</h3>
        <p>{MUSCULOS[principal]}</p>
      </div>
      <div className={estilos.mover}>
        <Icono que={`Subir ${nombre}`} dibujo="M6 15L12 9L18 15" disabled={ocupado || esElPrimero} onClick={() => alMover(-1)} />
        <Icono que={`Bajar ${nombre}`} dibujo="M6 9L12 15L18 9" disabled={ocupado || esElUltimo} onClick={() => alMover(1)} />
        <Icono que={`Sacar ${nombre}`} dibujo="M7 7L17 17M17 7L7 17" disabled={ocupado} onClick={alSacar} />
      </div>
      {distintas ? (
        <div role="group" aria-label={nombre} className={estilos.distintas}>
          <div aria-hidden="true">
            <span>Serie</span>
            <span>Repeticiones</span>
            <span>Peso (kg)</span>
          </div>
          {distintas.map((serie, s) => {
            const { reps, peso } = deSerie(serie, s);
            return (
              <div key={s}>
                <b aria-hidden="true">{s + 1}</b>
                <div>{reps}</div>
                <div>{peso}</div>
              </div>
            );
          })}
          <div className={estilos.textos}>
            <button type="button" disabled={ocupado || distintas.length >= TOPES.series} onClick={() => alCambiar({ distintas: [...distintas, distintas.at(-1)!] })}>
              Agregar serie
            </button>
            <button type="button" disabled={ocupado || distintas.length <= 1} onClick={() => alCambiar({ distintas: distintas.slice(0, -1) })}>
              Sacar la última
            </button>
          </div>
          {descanso}
        </div>
      ) : (
        <div role="group" aria-label={nombre} className={estilos.numeros}>
          <Grupo rotulo="Series">
            <input {...numero('series', 'Series', escrito.series, (series) => alCambiar({ series }, 'series'))} />
          </Grupo>
          <Grupo rotulo="Repeticiones">{juntas.reps}</Grupo>
          <Grupo rotulo="Peso (kg)">{juntas.peso}</Grupo>
          {descanso}
        </div>
      )}
      <div className={estilos.textos}>
        <button type="button" disabled={ocupado} onClick={() => alCambiar(distintas ? juntarSeries(escrito) : { distintas: separarSeries(escrito) })}>
          {distintas ? 'Igualar las series' : 'Variar las series'}
        </button>
        {escrito.nota === null && (
          <button type="button" disabled={ocupado} onClick={() => alCambiar({ nota: '' }, 'nota')}>
            Agregar nota
          </button>
        )}
      </div>
      {escrito.nota !== null && (
        <input
          name={`${lugar}.nota`}
          aria-label={`Nota para ${nombre}`}
          aria-invalid={'nota' in errores}
          className={estilos.nota}
          placeholder="Nota para el socio"
          value={escrito.nota}
          onChange={(evento) => alCambiar({ nota: evento.target.value }, 'nota')}
          readOnly={ocupado}
          maxLength={TOPES.nota}
          autoComplete="off"
          autoFocus={escrito.nota === ''}
        />
      )}
      {hayErrores && (
        <p id={`mal-${lugar}`} className={estilos.error}>
          {[...new Set(Object.values(errores))].join(' ')}
        </p>
      )}
    </li>
  );
}

/** El nombre de un dato, arriba de donde se escribe. El que se lee en voz alta es el de cada campo. */
function Grupo({ rotulo, children }: { rotulo: string; children: ReactNode }) {
  return (
    <div className={estilos.grupo}>
      <span aria-hidden="true">{rotulo}</span>
      <div>{children}</div>
    </div>
  );
}

function Icono({ que, dibujo, disabled, onClick }: { que: string; dibujo: string; disabled: boolean; onClick: () => void }) {
  return (
    <button type="button" aria-label={que} title={que} disabled={disabled} onClick={onClick}>
      <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
        <path d={dibujo} />
      </svg>
    </button>
  );
}
