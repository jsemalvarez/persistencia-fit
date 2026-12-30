'use client';

import { type ReactNode, useEffect, useRef } from 'react';
import estilos from './Hoja.module.css';

/**
 * Una hoja que sube desde abajo y tapa la pantalla. Se monta para abrirla.
 * Se cierra tocando afuera, con Escape, o con un <form method="dialog"> adentro. Al cerrarse, el foco vuelve a donde estaba.
 */
export function Hoja({ titulo, ancha = false, alCerrar, children }: { titulo: string; ancha?: boolean; alCerrar: () => void; children: ReactNode }) {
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
        <h2 ref={encabezado} tabIndex={-1} className={estilos.titulo}>
          {titulo}
        </h2>
        {children}
      </div>
    </dialog>
  );
}
