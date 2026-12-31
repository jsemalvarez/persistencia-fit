import Link from 'next/link';
import type { ReactNode } from 'react';
import estilos from './Lista.module.css';

/** Una lista de personas, en renglones bajos: en un gimnasio son cientos. */
export function Lista({ children }: { children: ReactNode }) {
  return <ul className={estilos.lista}>{children}</ul>;
}

type Props = { id: string; titulo: string; detalle: string; etiqueta?: string } & ({ ruta: string } | { alTocar: () => void });

/** Alguien de la lista. Al tocarlo se abre su página, o una hoja; al guardar se vuelve a la lista con su id, y queda marcado. */
export function Renglon({ id, titulo, detalle, etiqueta, ...alAbrir }: Props) {
  return (
    <li id={id}>
      <h2>
        {'ruta' in alAbrir ? (
          <Link href={alAbrir.ruta}>{titulo}</Link>
        ) : (
          <button type="button" onClick={alAbrir.alTocar} aria-haspopup="dialog">
            {titulo}
          </button>
        )}
      </h2>
      <p>{detalle}</p>
      {etiqueta && <span>{etiqueta}</span>}
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--luz)" strokeWidth="2.4">
        <path d="M8 4L16 12L8 20" />
      </svg>
    </li>
  );
}
