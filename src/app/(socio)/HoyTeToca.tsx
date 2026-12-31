import { contar, enUnaFrase } from '@/comun/texto';
import type { DiaDeRutina, EnCurso, Rutina } from '@/servidor/rutina';
import { EnlaceBoton, EnlacePrincipal } from '@/ui/Boton';
import { Figura } from '@/ui/Figura';
import { Suelo } from '@/ui/Suelo';
import estilos from './HoyTeToca.module.css';
import { NombreDelDia } from './NombreDelDia';
import { Terminar } from './Terminar';

/**
 * Lo primero del Inicio: qué día de la rutina toca, con los músculos que trabaja. Si dejó un entrenamiento abierto, por dónde iba.
 * Lo que sigue después de entrar al gimnasio es la rutina: ahí su botón pasa a ser el principal.
 */
export function HoyTeToca({ rutina, yaEntro }: { rutina: Rutina | null; yaEntro: boolean }) {
  const enCurso = rutina?.enCurso;
  const dia = rutina?.dias[enCurso?.dia ?? rutina.toca];
  return (
    <section className={estilos.hoy}>
      <div className={estilos.piso}>
        <Suelo hasta={100} />
      </div>
      {dia ? (
        <>
          <div className={estilos.texto}>
            {enCurso ? (
              <PorDondeIba dia={dia} enCurso={enCurso} />
            ) : (
              <>
                <p>{rutina.loDeHoy ? 'La próxima te toca' : 'Hoy te toca'}</p>
                <NombreDelDia>{dia.nombre}</NombreDelDia>
                <p>{contar(dia.ejercicios.length, 'ejercicio')}</p>
                {rutina.loDeHoy ? (
                  <EnlaceBoton href={`/rutina/resumen/${rutina.loDeHoy}`}>Ver lo de hoy</EnlaceBoton>
                ) : yaEntro ? (
                  <EnlacePrincipal href="/rutina">Ir a mi rutina</EnlacePrincipal>
                ) : (
                  <EnlaceBoton href="/rutina">Ver mi rutina</EnlaceBoton>
                )}
              </>
            )}
          </div>
          <Figura musculos={dia.musculos} />
        </>
      ) : (
        <h2 className={estilos.sinRutina}>Tu instructor todavía no cargó tu rutina</h2>
      )}
    </section>
  );
}

/** "Seguir" va derecho a la serie. Si ya las hizo todas, lo que falta es terminar. */
function PorDondeIba({ dia, enCurso: { sigue, hechas } }: { dia: DiaDeRutina; enCurso: EnCurso }) {
  if (sigue === null) {
    return (
      <>
        <p>Ya hiciste todo</p>
        <NombreDelDia>{dia.nombre}</NombreDelDia>
        <p>Falta terminarlo</p>
        <Terminar />
      </>
    );
  }
  const { id, nombre, series } = dia.ejercicios[sigue];
  return (
    <>
      <p>Vas por</p>
      <NombreDelDia>{nombre}</NombreDelDia>
      <p>
        Serie {hechas[sigue] + 1} de {series.length}
      </p>
      <EnlacePrincipal href={`/rutina/${id}`} aria-label={`Seguir con ${enUnaFrase(nombre)}`}>
        Seguir
      </EnlacePrincipal>
    </>
  );
}
