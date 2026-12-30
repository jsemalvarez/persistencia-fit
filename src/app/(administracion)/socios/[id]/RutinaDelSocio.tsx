import { fechaCorta } from '@/comun/fecha';
import { sumarMusculos } from '@/comun/musculos';
import { contar, describirPeso, describirSeries } from '@/comun/texto';
import type { RutinaCargada } from '@/servidor/armar-rutina';
import { EnlaceBotonEntero } from '@/ui/Boton';
import { Figura } from '@/ui/Figura';
import estilos from './RutinaDelSocio.module.css';

/** La rutina que usa hoy un socio, con todo lo planificado, para el equipo. */
export function RutinaDelSocio({ rutina, cargar }: { rutina: RutinaCargada | null; cargar: string }) {
  return (
    <section className={estilos.rutina}>
      <div className={estilos.cabecera}>
        <div>
          <h2>Rutina</h2>
          <p>
            {rutina
              ? `${contar(rutina.dias.length, 'día')} por semana, desde el ${fechaCorta(rutina.desde, { conAnio: true })}`
              : 'Todavía no tiene.'}
          </p>
        </div>
        <div className={estilos.acciones}>
          {rutina && <EnlaceBotonEntero href={`${cargar}/corregir`}>Corregir</EnlaceBotonEntero>}
          <EnlaceBotonEntero href={cargar}>{rutina ? 'Cargar otra' : 'Cargar rutina'}</EnlaceBotonEntero>
        </div>
      </div>
      {rutina && (
        <ol className={estilos.dias}>
          {rutina.dias.map(({ nombre, ejercicios }, i) => (
            <li key={i}>
              <div className={estilos.dia}>
                <div>
                  <p>Día {i + 1}</p>
                  <h3>{nombre}</h3>
                </div>
                {ejercicios.length > 0 && <Figura musculos={sumarMusculos(ejercicios.map((e) => ({ ...e, series: e.series.length })))} chica />}
              </div>
              <ol>
                {ejercicios.map(({ nombre, series, descanso, nota }, e) => (
                  <li key={e}>
                    <h4>{nombre}</h4>
                    <p>{describirSeries(series)}</p>
                    <p>{[describirPeso(series), descanso && `${descanso} s de descanso`].filter(Boolean).join(' · ')}</p>
                    {nota && <p className={estilos.nota}>{nota}</p>}
                  </li>
                ))}
              </ol>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
