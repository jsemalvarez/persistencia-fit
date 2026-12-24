import type { ReactNode } from 'react';
import estilos from './Escena.module.css';
import { Suelo } from './Suelo';
import { estela } from './perspectiva';

const { muros, filo } = estela();

/** Pantalla con el suelo en perspectiva y la estela de luz. El contenido va arriba, donde no lo tapa el teclado. */
export function Escena({ children }: { children: ReactNode }) {
  return (
    <div className={estilos.escena}>
      <main className={estilos.contenido}>{children}</main>
      <div className={estilos.fondo}>
        <Suelo>
          {muros.map((muro) => (
            <g key={muro.pie}>
              <path d={muro.cara} stroke="none" fill="var(--luz)" fillOpacity={muro.deFrente ? 0.3 : 0.16} />
              <path d={muro.pie} strokeOpacity="0.5" strokeWidth={muro.grosor} />
            </g>
          ))}
          <path d={filo} strokeOpacity="0.22" strokeWidth="12" />
          <path d={filo} strokeWidth="4" />
          <path d={filo} stroke="#fff" strokeOpacity="0.9" strokeWidth="1.5" />
        </Suelo>
      </div>
    </div>
  );
}
