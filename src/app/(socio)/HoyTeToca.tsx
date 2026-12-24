import { contar } from '@/comun/texto';
import type { Rutina } from '@/servidor/rutina';
import { EnlaceBoton } from '@/ui/Boton';
import { Figura } from '@/ui/Figura';
import { Suelo } from '@/ui/Suelo';
import estilos from './HoyTeToca.module.css';
import { NombreDelDia } from './NombreDelDia';

/** Lo primero del Inicio: qué día de la rutina toca, con los músculos que trabaja. Sin cargas ni series. */
export function HoyTeToca({ rutina }: { rutina: Rutina | null }) {
  const dia = rutina?.dias[rutina.toca];
  return (
    <section className={estilos.hoy}>
      <div className={estilos.piso}>
        <Suelo hasta={100} />
      </div>
      {dia ? (
        <>
          <div className={estilos.texto}>
            <p>{rutina.yaEntrenoHoy ? 'La próxima te toca' : 'Hoy te toca'}</p>
            <NombreDelDia>{dia.nombre}</NombreDelDia>
            <p>{contar(dia.ejercicios.length, 'ejercicio')}</p>
            <EnlaceBoton href="/rutina">Ver mi rutina</EnlaceBoton>
          </div>
          <Figura musculos={dia.musculos} />
        </>
      ) : (
        <h2 className={estilos.sinRutina}>Tu instructor todavía no cargó tu rutina</h2>
      )}
    </section>
  );
}
