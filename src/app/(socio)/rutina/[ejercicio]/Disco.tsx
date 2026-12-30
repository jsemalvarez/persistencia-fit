import type { CSSProperties, ReactNode } from 'react';
import { type Descanso, describirDescanso } from '@/comun/entrenamiento';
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
      <Aro apagado={arco(0, 360)} encendido={arco(0, sePaso ? 360 : (360 * queda) / descanso.dura)} contraste={sePaso}>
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
  const tramo = 360 / series;
  const hueco = Math.min(10, tramo * 0.3);
  const tramos = Array.from({ length: series }, (_, i) => arco(i * tramo + hueco / 2, (i + 1) * tramo - hueco / 2));
  return (
    <Aro apagado={tramos.join('')} encendido={tramos.slice(0, hechas).join('')}>
      <p role="status">
        <span>{hechas < series ? 'Serie' : 'Listas'} </span>
        <strong>{Math.min(hechas + 1, series)}</strong>
        <span> de {series}</span>
      </p>
    </Aro>
  );
}

/** El dibujo. Con contraste cambia de color, para avisar. */
const Aro = ({ apagado, encendido, contraste, children }: { apagado: string; encendido: string; contraste?: boolean; children: ReactNode }) => (
  <div className={estilos.disco} data-contraste={contraste || undefined}>
    <svg aria-hidden="true" viewBox="0 0 260 260" fill="none" stroke="var(--luz)">
      <circle cx="130" cy="130" r="126" strokeOpacity="0.3" />
      <path d={apagado} strokeOpacity="0.2" strokeWidth="11" />
      <path d={encendido} strokeOpacity="0.2" strokeWidth="28" />
      <path d={encendido} strokeWidth="11" />
      <path d={encendido} stroke="#fff" strokeOpacity="0.85" strokeWidth="3" />
      <circle cx="130" cy="130" r="88" strokeOpacity="0.45" />
    </svg>
    {children}
  </div>
);

const RADIO = 108;

/** El pedazo de círculo entre dos ángulos, desde arriba y como las agujas del reloj. */
function arco(desde: number, hasta: number) {
  if (hasta <= desde) return '';
  const punto = (grados: number) => {
    const angulo = ((grados - 90) * Math.PI) / 180;
    return `${(130 + RADIO * Math.cos(angulo)).toFixed(2)} ${(130 + RADIO * Math.sin(angulo)).toFixed(2)}`;
  };
  // Un arco que termina donde empezó no se dibuja: la vuelta entera se queda apenas corta.
  return `M${punto(desde)}A${RADIO} ${RADIO} 0 ${hasta - desde > 180 ? 1 : 0} 1 ${punto(Math.min(hasta, desde + 359.9))}`;
}
