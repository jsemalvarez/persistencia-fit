import type { CSSProperties } from 'react';
import { type Descanso, describirDescanso } from '@/comun/entrenamiento';
import { Aro } from '@/ui/Aro';
import { arco, tramos } from '@/ui/disco';
import { useDescanso } from '../useDescanso';
import estilos from './page.module.css';

type Props = {
  series: number;
  hechas: number;
  descanso: Descanso | null;
  alTerminar: (descanso: Descanso) => void; // avisó que ya estaba
};

/** El disco de la serie. Mientras descansa muestra cuánto le queda, y tocándolo pasa a la serie que sigue. */
export function Disco({ series, hechas, descanso, alTerminar }: Props) {
  const queda = useDescanso(descanso);
  if (descanso && queda !== null) {
    const sePaso = queda < 0;
    const tiempo = describirDescanso(queda);
    return (
      <Aro className={estilos.disco} apagado={arco(0, 360)} encendido={arco(0, sePaso ? 360 : (360 * queda) / descanso.dura)} contraste={sePaso}>
        <p role="timer">
          <span>{sePaso ? 'Te pasaste' : 'Descanso'} </span>
          <strong style={{ '--letras': tiempo.length } as CSSProperties}>{tiempo}</strong>
        </p>
        <button type="button" onClick={() => alTerminar(descanso)}>
          Ya estoy
        </button>
      </Aro>
    );
  }

  // Un tramo por cada serie, encendidos los de las que ya hizo.
  const porSerie = tramos(series);
  return (
    <Aro className={estilos.disco} apagado={porSerie.join('')} encendido={porSerie.slice(0, hechas).join('')}>
      <p role="status">
        <span>{hechas < series ? 'Serie' : 'Listas'} </span>
        <strong>{Math.min(hechas + 1, series)}</strong>
        <span> de {series}</span>
      </p>
    </Aro>
  );
}
