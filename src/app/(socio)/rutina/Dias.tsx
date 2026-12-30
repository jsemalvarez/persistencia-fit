'use client';

import Link from 'next/link';
import { type ReactNode, useState } from 'react';
import { DIAS_DE_LA_SEMANA } from '@/comun/fecha';
import { contar } from '@/comun/texto';
import type { EjercicioDeRutina, Rutina } from '@/servidor/rutina';
import { Figura } from '@/ui/Figura';
import { NombreDelDia } from '../NombreDelDia';
import { Acciones } from './Acciones';
import { ComoSeHace } from './ComoSeHace';
import estilos from './page.module.css';

/**
 * Los días de la rutina y los ejercicios del que está mirando, sin cargas: esas se ven recién al entrar a cada uno.
 * Con un entrenamiento abierto muestra por dónde va, y tocar un ejercicio lleva a hacerlo.
 */
export function Dias({ rutina }: { rutina: Rutina }) {
  const { dias, enCurso } = rutina;
  const elDeHoy = enCurso?.dia ?? rutina.toca;
  const [mirado, mirar] = useState(elDeHoy);
  const [abierto, abrir] = useState<EjercicioDeRutina | null>(null);
  const dia = dias[mirado];
  const va = enCurso?.dia === mirado ? enCurso : null;
  const loHizo = !va && dia.hecho !== null && mirado !== elDeHoy;

  return (
    <>
      {dias.length > 1 && (
        <div role="group" aria-label="Días de tu rutina" className={estilos.dias}>
          {dias.map(({ nombre, hecho }, i) => (
            <button
              key={i}
              type="button"
              aria-pressed={i === mirado}
              aria-label={[`Día ${i + 1}`, nombre, hecho !== null && `lo hiciste ${cuando(rutina, hecho)}`, i === elDeHoy && (enCurso ? 'lo estás haciendo' : 'es el que te toca')].filter(Boolean).join(', ')}
              data-hecho={hecho !== null || undefined}
              data-toca={i === elDeHoy || undefined}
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
      <ol className={estilos.ejercicios}>
        {dia.ejercicios.map((ejercicio, i) => {
          const { id, nombre, series } = ejercicio;
          const hechas = va ? va.hechas[i] : 0;
          const listo = loHizo || hechas >= series.length;
          const sigue = va?.sigue === i;
          const paraDespues = va !== null && hechas === 0 && i < (va.sigue ?? 0); // va por uno de más abajo
          return (
            // La línea llega encendida hasta el ejercicio que sigue. Si ya no queda ninguno, está encendida entera.
            <li key={id} data-encendido={loHizo || (va && i < (va.sigue ?? Infinity)) || undefined} data-listo={listo || undefined} data-sigue={sigue || undefined}>
              {sigue && <Desvio />}
              {va ? (
                <Link href={`/rutina/${id}`} aria-label={`${nombre}, ${listo ? 'listo' : paraDespues ? 'para después' : `${hechas} de ${contar(series.length, 'serie')}`}`}>
                  <Renglon nombre={nombre} series={series.length}>
                    <span className={estilos.cuenta}>{listo ? 'Listo' : paraDespues ? 'Después' : hechas > 0 && `${hechas}/${series.length}`}</span>
                  </Renglon>
                </Link>
              ) : (
                <button type="button" aria-haspopup="dialog" onClick={() => abrir(ejercicio)}>
                  <Renglon nombre={nombre} series={series.length}>
                    <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--luz)" strokeWidth="2.4">
                      <path d="M9 5L16 12L9 19" />
                    </svg>
                  </Renglon>
                </button>
              )}
            </li>
          );
        })}
      </ol>
      <Acciones rutina={rutina} mirado={mirado} />
      {abierto && <ComoSeHace ejercicio={abierto} alCerrar={() => abrir(null)} />}
    </>
  );
}

const Renglon = ({ nombre, series, children }: { nombre: string; series: number; children: ReactNode }) => (
  <>
    <span className={estilos.nombre}>{nombre}</span>
    <span className={estilos.series}>{contar(series, 'serie')}</span>
    {children}
  </>
);

/** En el ejercicio que sigue, la línea se abre hacia él: llega encendida y sale apagada. */
const Desvio = () => (
  <svg aria-hidden="true" className={estilos.desvio} width="48" height="60" viewBox="0 0 48 60" fill="none" stroke="var(--luz)">
    <path d="M30 30V42L12 60" strokeOpacity="0.3" strokeWidth="2" />
    <path d="M12 0L30 18V30" strokeOpacity="0.22" strokeWidth="12" />
    <path d="M12 0L30 18V30" strokeWidth="4" />
    <path d="M12 0L30 18V30" stroke="#fff" strokeOpacity="0.9" strokeWidth="1.5" />
    <circle cx="30" cy="30" r="7" fill="#fff" strokeWidth="4" />
  </svg>
);

/** El renglón debajo del nombre del día. */
function estado(rutina: Rutina, i: number): string {
  const { dias, toca, loDeHoy, enCurso } = rutina;
  const { hecho, ejercicios } = dias[i];
  if (enCurso?.dia === i) {
    const total = ejercicios.reduce((suma, { series }) => suma + series.length, 0);
    return `${enCurso.hechas.reduce((suma, cuantas) => suma + cuantas, 0)} de ${contar(total, 'serie')}`;
  }
  if (hecho !== null) {
    const texto = `Lo hiciste ${cuando(rutina, hecho)}`;
    // Le puede tocar de nuevo en la misma semana, si entrena más veces que los días que tiene la rutina.
    return i === toca && !enCurso ? `${texto} y ${loDeHoy ? 'la próxima' : 'hoy'} te toca de nuevo` : texto;
  }
  return i === toca && loDeHoy ? 'Te toca la próxima' : contar(ejercicios.length, 'ejercicio');
}

const cuando = ({ hoy }: Rutina, dia: number) => (dia === hoy ? 'hoy' : `el ${DIAS_DE_LA_SEMANA[dia]}`);
