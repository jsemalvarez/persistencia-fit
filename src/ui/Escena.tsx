import type { ReactNode } from 'react';
import estilos from './Escena.module.css';
import { ALTO, ANCHO, estela, grilla } from './suelo';

const lineas = grilla();
const { muros, filo } = estela();

/** Pantalla con el suelo en perspectiva y la estela de luz. El contenido va arriba, donde no lo tapa el teclado. */
export function Escena({ children }: { children: ReactNode }) {
  return (
    <div className={estilos.escena}>
      <main className={estilos.contenido}>{children}</main>
      <div aria-hidden="true" className={estilos.fondo}>
        <svg className={estilos.suelo} viewBox={`${-ANCHO / 2} 0 ${ANCHO} ${ALTO}`}>
          <defs>
            <linearGradient id="suelo" x1="0" y1="0" x2="0" y2={ALTO} gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor="var(--luz)" stopOpacity="0.6" />
              <stop offset="0.5" stopColor="var(--luz)" stopOpacity="0.2" />
              <stop offset="1" stopColor="var(--luz)" stopOpacity="0.04" />
            </linearGradient>
          </defs>
          <path d={lineas} fill="none" stroke="url(#suelo)" strokeWidth="1.2" />
          <g fill="none" stroke="var(--luz)">
            <path d={`M${-ANCHO / 2} 0H${ANCHO / 2}`} strokeWidth="8" opacity="0.22" />
            <path d={`M${-ANCHO / 2} 0H${ANCHO / 2}`} stroke="#fff" strokeWidth="1.4" opacity="0.85" />
            {muros.map((muro) => (
              <g key={muro.pie}>
                <path d={muro.cara} stroke="none" fill="var(--luz)" fillOpacity={muro.deFrente ? 0.3 : 0.16} />
                <path d={muro.pie} strokeOpacity="0.5" strokeWidth={muro.grosor} />
              </g>
            ))}
            <path d={filo} strokeOpacity="0.22" strokeWidth="12" />
            <path d={filo} strokeWidth="4" />
            <path d={filo} stroke="#fff" strokeOpacity="0.9" strokeWidth="1.5" />
          </g>
        </svg>
      </div>
    </div>
  );
}
