'use client';

import { useState } from 'react';
import { DIAS_DE_LA_SEMANA } from '@/comun/fecha';
import { contar } from '@/comun/texto';
import type { EjercicioDeRutina, Rutina } from '@/servidor/rutina';
import { Figura } from '@/ui/Figura';
import { NombreDelDia } from '../NombreDelDia';
import { ComoSeHace } from './ComoSeHace';
import estilos from './page.module.css';

/** Los días de la rutina y los ejercicios del que está mirando, sin cargas: esas se ven recién al entrar a cada uno. */
export function Dias({ rutina }: { rutina: Rutina }) {
  const { dias, toca } = rutina;
  const [mirado, mirar] = useState(toca);
  const [abierto, abrir] = useState<EjercicioDeRutina | null>(null);
  const dia = dias[mirado];

  return (
    <>
      {dias.length > 1 && (
        <div role="group" aria-label="Días de tu rutina" className={estilos.dias}>
          {dias.map(({ nombre, hecho }, i) => (
            <button
              key={i}
              type="button"
              aria-pressed={i === mirado}
              aria-label={[`Día ${i + 1}`, nombre, hecho !== null && `lo hiciste ${cuando(rutina, hecho)}`, i === toca && 'es el que te toca'].filter(Boolean).join(', ')}
              data-hecho={hecho !== null || undefined}
              data-toca={i === toca || undefined}
              onClick={() => mirar(i)}
            >
              <span>
                <span className={estilos.palabra}>Día </span>
                {i + 1}
              </span>
              <svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none">
                <circle cx="10" cy="10" r="8" strokeWidth="2" />
                {hecho !== null && <path d="M6 10.4L9 13.2L14 7.4" stroke="var(--sobre-luz)" strokeWidth="2.4" />}
              </svg>
            </button>
          ))}
        </div>
      )}
      <div className={estilos.cabecera}>
        <div className={estilos.texto}>
          <NombreDelDia>{dia.nombre}</NombreDelDia>
          <p>{estado(rutina, mirado)}</p>
        </div>
        <Figura musculos={dia.musculos} chica />
      </div>
      <ol className={estilos.ejercicios} data-hecho={(dia.hecho !== null && mirado !== toca) || undefined}>
        {dia.ejercicios.map((ejercicio) => (
          <li key={ejercicio.id}>
            <button type="button" aria-haspopup="dialog" onClick={() => abrir(ejercicio)}>
              <span className={estilos.nombre}>{ejercicio.nombre}</span>
              <span className={estilos.series}>{contar(ejercicio.series.length, 'serie')}</span>
              <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--luz)" strokeWidth="2.4">
                <path d="M9 5L16 12L9 19" />
              </svg>
            </button>
          </li>
        ))}
      </ol>
      {abierto && <ComoSeHace ejercicio={abierto} alCerrar={() => abrir(null)} />}
    </>
  );
}

/** El renglón debajo del nombre del día. */
function estado(rutina: Rutina, i: number): string {
  const { dias, toca, yaEntrenoHoy } = rutina;
  const { hecho, ejercicios } = dias[i];
  if (hecho !== null) {
    const texto = `Lo hiciste ${cuando(rutina, hecho)}`;
    // Le puede tocar de nuevo en la misma semana, si entrena más veces que los días que tiene la rutina.
    return i === toca ? `${texto} y ${yaEntrenoHoy ? 'la próxima' : 'hoy'} te toca de nuevo` : texto;
  }
  return i === toca && yaEntrenoHoy ? 'Te toca la próxima' : contar(ejercicios.length, 'ejercicio');
}

const cuando = ({ hoy }: Rutina, dia: number) => (dia === hoy ? 'hoy' : `el ${DIAS_DE_LA_SEMANA[dia]}`);
