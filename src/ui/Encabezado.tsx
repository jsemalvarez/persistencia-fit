import type { ReactNode } from 'react';
import estilos from './Encabezado.module.css';

/** El título de una pantalla y la frase que lo explica. */
export function Encabezado({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <>
      <h1 className={estilos.titulo}>{titulo}</h1>
      <p className={estilos.bajada}>{children}</p>
    </>
  );
}
