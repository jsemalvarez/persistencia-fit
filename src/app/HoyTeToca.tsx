import type { CSSProperties } from 'react';
import type { DiaQueToca } from '@/servidor/rutina';
import { Figura } from '@/ui/Figura';
import { Suelo } from '@/ui/Suelo';
import estilos from './HoyTeToca.module.css';

/** Lo primero del Inicio: qué día de la rutina toca, con los músculos que trabaja. Sin cargas ni series. */
export function HoyTeToca({ dia }: { dia: DiaQueToca | null }) {
  return (
    <section className={estilos.hoy}>
      <div className={estilos.piso}>
        <Suelo hasta={100} />
      </div>
      {dia ? (
        <>
          <div className={estilos.texto}>
            <p>{dia.yaEntrenoHoy ? 'La próxima te toca' : 'Hoy te toca'}</p>
            <h2 className={estilos.nombre} style={medidas(dia.nombre)}>
              {dia.nombre}
            </h2>
            <p>{dia.ejercicios === 1 ? '1 ejercicio' : `${dia.ejercicios} ejercicios`}</p>
          </div>
          <Figura musculos={dia.musculos} />
        </>
      ) : (
        <h2 className={estilos.sinRutina}>Tu instructor todavía no cargó tu rutina</h2>
      )}
    </section>
  );
}

/** El nombre lo escribe el instructor: la letra se achica lo justo para que la palabra más larga entre en un renglón. */
function medidas(nombre: string) {
  const letras = Math.max(...nombre.split(/\s+/).map((palabra) => palabra.length));
  return { '--letras': letras, '--tope': nombre.length > 8 ? '31px' : '40px' } as CSSProperties;
}
