'use client';

import { type ReactNode, useEffect, useRef } from 'react';
import estilos from './Hoja.module.css';

type Props = {
  titulo: string;
  ancha?: boolean;
  conCruz?: boolean; // si adentro va una cruz arriba a la derecha, el título le deja lugar
  alCerrar: () => void;
  children: ReactNode;
};

/**
 * Una hoja que sube desde abajo y tapa la pantalla. Se monta para abrirla.
 * Se cierra tocando afuera, con Escape, o con un <form method="dialog"> adentro. Al cerrarse, el foco vuelve a donde estaba.
 */
export function Hoja({ titulo, ancha = false, conCruz = false, alCerrar, children }: Props) {
  const hoja = useRef<HTMLDialogElement>(null);
  const encabezado = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (!hoja.current?.open) hoja.current?.showModal();
    // Si no, el foco va al botón del final y, en un celular chico, la hoja abre por abajo.
    encabezado.current?.focus();
  }, []);

  return (
    <dialog
      ref={hoja}
      aria-label={titulo}
      className={ancha ? `${estilos.hoja} ${estilos.ancha}` : estilos.hoja}
      onClose={alCerrar}
      onClick={(evento) => evento.target === hoja.current && hoja.current.close()}
    >
      <div className={estilos.contenido}>
        <h2 ref={encabezado} tabIndex={-1} className={estilos.titulo} data-con-cruz={conCruz || undefined}>
          {titulo}
        </h2>
        {children}
      </div>
    </dialog>
  );
}
