import type { ReactNode } from 'react';
import estilos from './Aro.module.css';

type Props = {
  apagado: string; // el recorrido entero, tenue
  encendido: string; // lo que va
  contraste?: boolean; // cambia de color, para avisar
  className?: string;
  children: ReactNode; // lo del medio: un párrafo, con lo más importante en <strong>
};

/** Un disco grande, con texto en el medio. El color sale de --luz, y el ancho lo pone quien lo usa. */
export const Aro = ({ apagado, encendido, contraste, className = '', children }: Props) => (
  <div className={`${estilos.aro} ${className}`} data-contraste={contraste || undefined}>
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
