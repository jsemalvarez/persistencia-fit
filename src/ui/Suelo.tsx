import type { ReactNode } from 'react';
import estilos from './Suelo.module.css';
import { ALTO, ANCHO, grilla } from './perspectiva';

const lineas = grilla();

/**
 * El suelo en perspectiva, a todo el ancho de la pantalla. Ocupa el alto de quien lo contiene, con el horizonte arriba.
 * "hasta" es cuánto se ve antes de apagarse, en las medidas del dibujo.
 */
export function Suelo({ hasta = ALTO, children }: { hasta?: number; children?: ReactNode }) {
  return (
    <svg
      aria-hidden="true"
      className={estilos.suelo}
      viewBox={`${-ANCHO / 2} 0 ${ANCHO} ${hasta}`}
      style={{ aspectRatio: `${ANCHO} / ${hasta}` }}
    >
      <defs>
        <linearGradient id="suelo" x1="0" y1="0" x2="0" y2={hasta} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="var(--luz)" stopOpacity="0.6" />
          <stop offset="0.5" stopColor="var(--luz)" stopOpacity="0.2" />
          <stop offset="1" stopColor="var(--luz)" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={lineas} fill="none" stroke="url(#suelo)" strokeWidth="1.2" />
      <g fill="none" stroke="var(--luz)">
        <path d={`M${-ANCHO / 2} 0H${ANCHO / 2}`} strokeWidth="8" opacity="0.22" />
        <path d={`M${-ANCHO / 2} 0H${ANCHO / 2}`} stroke="#fff" strokeWidth="1.4" opacity="0.85" />
        {children}
      </g>
    </svg>
  );
}
