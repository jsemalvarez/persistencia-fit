import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import type { CSSProperties } from 'react';
import { exigirSocio } from '@/app/pedido';
import { fechaLarga } from '@/comun/fecha';
import { abreviarHechas, contarDias, leerHechas } from '@/comun/texto';
import { resumenDelEntrenamiento } from '@/servidor/resumen';
import { type Semana, semanaDelSocio } from '@/servidor/semana';
import { EnlacePrincipal } from '@/ui/Boton';
import { Dibujo } from '@/ui/movimiento/Dibujo';
import { MOVIMIENTOS } from '@/ui/movimiento/movimientos';
import estilos from './page.module.css';

export const metadata: Metadata = { title: 'Tu entrenamiento' };

/** El cierre: lo que hizo en un entrenamiento que ya terminó. */
export default async function ResumenDelDia({ params }: { params: Promise<{ sesion: string }> }) {
  const { gimnasio, socio } = await exigirSocio();
  const [resumen, semana] = await Promise.all([
    resumenDelEntrenamiento(gimnasio, socio.id, (await params).sesion),
    semanaDelSocio(gimnasio, socio.id),
  ]);
  if (!resumen) redirect('/rutina');
  const { dia, inicio, esDeHoy, minutos, ejercicios } = resumen;
  const series = ejercicios.reduce((suma, { hechas }) => suma + hechas.length, 0);
  // Con dibujo van todos o ninguno, para que la lista sea pareja.
  const conDibujo = ejercicios.every(({ movimiento }) => MOVIMIENTOS[movimiento ?? '']);

  return (
    <main className={estilos.resumen}>
      <h1>{esDeHoy ? 'Listo por hoy' : fechaLarga(inicio, gimnasio.zonaHoraria)}</h1>
      {/* Si hoy no hizo el check-in, este día no cuenta en la semana: acá no se le dice nada. */}
      {esDeHoy && semana.vino.includes(semana.hoy) && <p className={estilos.semana}>{comoVaLaSemana(semana)}</p>}
      <div className={estilos.numeros}>
        <Numero valor={minutos} que={minutos === 1 ? 'minuto' : 'minutos'} />
        <Numero valor={series} que={series === 1 ? 'serie' : 'series'} />
      </div>
      <h2>{dia}</h2>
      <ul className={estilos.ejercicios}>
        {ejercicios.map(({ id, nombre, movimiento, musculos, hechas }, i) => (
          <li key={id}>
            {conDibujo && (
              <span className={estilos.dibujo} style={{ '--turno': i } as CSSProperties}>
                <Dibujo movimiento={MOVIMIENTOS[movimiento!]!} musculos={musculos} chico aria-hidden="true" />
              </span>
            )}
            <div>
              <h3>{nombre}</h3>
              <p role="img" aria-label={leerHechas(hechas)}>
                {abreviarHechas(hechas)}
              </p>
            </div>
          </li>
        ))}
      </ul>
      <div className={estilos.accion}>
        <EnlacePrincipal href="/">Volver al inicio</EnlacePrincipal>
      </div>
    </main>
  );
}

const Numero = ({ valor, que }: { valor: number; que: string }) => (
  <p style={{ '--letras': String(valor).length } as CSSProperties}>
    <strong>{valor}</strong> {que}
  </p>
);

function comoVaLaSemana({ vino, meta }: Semana): string {
  const dias = contarDias(vino.length, meta);
  return meta && vino.length >= meta ? `Semana completa, ${dias}` : `${dias} esta semana`;
}
