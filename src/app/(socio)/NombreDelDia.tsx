import type { CSSProperties } from 'react';
import estilos from './NombreDelDia.module.css';

/** El nombre lo escribe el instructor: la letra se achica lo justo para que la palabra más larga entre en un renglón. */
export function NombreDelDia({ children: nombre }: { children: string }) {
  const letras = Math.max(...nombre.split(/\s+/).map((palabra) => palabra.length));
  const medidas = { '--letras': letras, '--tope': nombre.length > 8 ? '31px' : '40px' } as CSSProperties;
  return (
    <h2 className={estilos.nombre} style={medidas}>
      {nombre}
    </h2>
  );
}
