import Link from 'next/link';
import type { ReactNode } from 'react';
import estilos from './Lista.module.css';

/** Una lista de personas, en renglones bajos: en un gimnasio son cientos. */
export function Lista({ children }: { children: ReactNode }) {
  return <ul className={estilos.lista}>{children}</ul>;
}

type Props = { id: string; ruta: string; titulo: string; detalle: string; etiqueta?: string };

/** Alguien de la lista. Al tocarlo se abre; al guardar se vuelve a la lista con su id, y queda marcado. */
export function Renglon({ id, ruta, titulo, detalle, etiqueta }: Props) {
  return (
    <li id={id}>
      <h2>
        <Link href={ruta}>{titulo}</Link>
      </h2>
      <p>{detalle}</p>
      {etiqueta && <span>{etiqueta}</span>}
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--luz)" strokeWidth="2.4">
        <path d="M8 4L16 12L8 20" />
      </svg>
    </li>
  );
}
