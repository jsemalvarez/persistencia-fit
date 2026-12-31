import type { CSSProperties, ReactNode, Ref } from 'react';
import type { SerieGuardada, SerieHecha, SeriePorHacer } from '@/comun/entrenamiento';
import { type EnLaSala, enQueEsta, type Ficha as DatosDeLaFicha, minutosDesde } from '@/comun/sala';
import { contar, describirCambios, describirCorrecciones, describirHechas, describirRango, enKilos } from '@/comun/texto';
import { Aro } from '@/ui/Aro';
import { BotonBorde } from '@/ui/Boton';
import { tramos } from '@/ui/disco';
import { Oculto } from '@/ui/Oculto';
import { Volver } from '@/ui/Volver';
import { Alerta, SinEntrada } from './Alerta';
import estilos from './Ficha.module.css';

/** Qué se puede hacer desde acá: corregir una serie que ya hizo, o cambiarle el ejercicio o la carga. */
export type Accion = { hacer: 'corregir'; serie: SerieGuardada; numero: number } | { hacer: 'cambiar' | 'ajustar' };

type Props = {
  persona: EnLaSala;
  datos: DatosDeLaFicha | null; // tardan un momento: mientras tanto va lo que ya se sabe por la lista
  ahora: number;
  encabezado: { titulo: Ref<HTMLHeadingElement>; volver: () => void };
  guardado: string; // qué pasó con lo último que le cambió
  alResolver: () => void; // avisó que ya habló con esta persona, o le cargó la entrada
  alElegir: (accion: Accion, datos: DatosDeLaFicha) => void;
};

/** Alguien de la sala, de cerca: el ejercicio en el que está, las series de hoy y las de la última vez. */
export function Ficha({ persona, datos, ahora, encabezado, guardado, alResolver, alElegir }: Props) {
  const { dia, ejercicio, series, hechas, inicio, alerta, sinEntrada } = persona;
  const { estado, palabra, tiempo } = enQueEsta(persona, ahora);
  const porSerie = tramos(series);
  const minutos = minutosDesde(inicio, ahora);
  const suyos = datos?.socio === persona.id && datos.ejercicio === ejercicio.id ? datos : null;
  const cambios = suyos ? [describirCorrecciones(suyos.hechas), describirCambios(suyos)].filter(Boolean).join('. ') : '';
  const leFaltan = hechas < series;

  return (
    <article className={estilos.ficha} data-estado={estado} style={{ '--recuadros': Number(alerta !== null) + Number(sinEntrada) } as CSSProperties}>
      <Encabezado {...encabezado} persona={persona}>
        {dia}, {minutos === 0 ? 'recién empezó' : `empezó hace ${contar(minutos, 'minuto')}`}
      </Encabezado>
      {alerta && <Alerta socio={persona.id} alerta={alerta} alHablar={alResolver} />}
      {sinEntrada && <SinEntrada socio={persona.id} alCargar={alResolver} />}
      <Aro className={estilos.disco} apagado={porSerie.join('')} encendido={porSerie.slice(0, hechas).join('')}>
        {estado === 'serie' ? (
          <p>
            <span>{palabra} </span>
            <strong>{hechas + 1}</strong>
            <span> de {series}</span>
          </p>
        ) : tiempo ? (
          <p role="timer" style={{ '--letras': tiempo.length } as CSSProperties}>
            <span>{palabra} </span>
            <strong>{tiempo}</strong>
          </p>
        ) : (
          <p className={estilos.listo}>
            <strong>{palabra}</strong>
          </p>
        )}
      </Aro>
      <h3>{ejercicio.nombre}</h3>
      <p>
        Hizo {hechas} de {contar(series, 'serie')}
      </p>
      <section>
        <div className={estilos.renglon}>
          <h4>Hoy</h4>
          {hechas > 0 && <p className={estilos.ayuda}>Tocá una serie para corregirla</p>}
        </div>
        <ol>
          {Array.from({ length: Math.max(series, hechas) }, (_, i) => {
            const hecha = suyos?.hechas[i];
            return (
              <li key={i} data-hecha={i < hechas || undefined}>
                {suyos && hecha ? (
                  <button type="button" aria-haspopup="dialog" onClick={() => alElegir({ hacer: 'corregir', serie: hecha, numero: i + 1 }, suyos)}>
                    <Oculto>Corregir la serie {i + 1}: </Oculto>
                    <UnaSerie {...hecha} />
                  </button>
                ) : (
                  suyos?.series[i] && <PorHacer {...suyos.series[i]} />
                )}
              </li>
            );
          })}
        </ol>
        <p role="status" className={estilos.cambios}>
          {cambios}
        </p>
      </section>
      <section className={estilos.renglon}>
        <h4>Última vez</h4>
        {suyos && <p>{suyos.ultima.length > 0 ? describirHechas(suyos.ultima) : 'Es la primera vez que lo hace'}</p>}
      </section>
      <div className={estilos.acciones}>
        {suyos && (leFaltan || suyos.enSuRutina.ejercicio) && (
          <BotonBorde aria-haspopup="dialog" onClick={() => alElegir({ hacer: 'cambiar' }, suyos)}>
            Cambiar ejercicio
          </BotonBorde>
        )}
        {suyos && (leFaltan || suyos.enSuRutina.carga) && (
          <BotonBorde aria-haspopup="dialog" onClick={() => alElegir({ hacer: 'ajustar' }, suyos)}>
            Ajustar la carga
          </BotonBorde>
        )}
      </div>
      <p role="status" className={estilos.guardado}>
        {guardado}
      </p>
    </article>
  );
}

/** Si estaba a la vista y terminó, no desaparece de golpe. */
export function YaNoEsta({ persona, encabezado }: Pick<Props, 'encabezado'> & { persona?: EnLaSala }) {
  return (
    <article className={estilos.ficha}>
      <Encabezado {...encabezado} persona={persona}>
        Ya no está entrenando
      </Encabezado>
    </article>
  );
}

function Encabezado({ titulo, volver, persona, children }: Props['encabezado'] & { persona?: EnLaSala; children: ReactNode }) {
  return (
    <header>
      <Volver
        className={estilos.volver}
        href="/sala"
        aria-label="Volver a la sala"
        onNavigate={(evento) => {
          evento.preventDefault();
          volver();
        }}
      />
      <div>
        <h2 ref={titulo} tabIndex={-1}>
          {persona ? `${persona.nombre} ${persona.apellido}` : 'Terminó'}
        </h2>
        <p>{children}</p>
      </div>
    </header>
  );
}

/** Lo que hizo. Sin peso, lo más grande son las repeticiones. */
const UnaSerie = ({ reps, peso }: SerieHecha) => (
  <>
    <strong>{peso === null ? reps : enKilos(peso)}</strong> <span>{peso === null ? 'reps' : contar(reps, 'rep')}</span>
  </>
);

/** Una que le falta, con lo que le puso el instructor. */
const PorHacer = ({ peso, ...rango }: SeriePorHacer) => (
  <>
    <Oculto>Le falta: </Oculto>
    <strong>{peso === null ? describirRango(rango) : enKilos(peso)}</strong> <span>{peso === null ? 'reps' : describirRango(rango)}</span>
  </>
);
