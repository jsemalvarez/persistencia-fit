import type { ComponentProps } from 'react';
import estilos from './Boton.module.css';

/** El botón de la acción principal: lleno, con las dos esquinas cortadas. */
export function Boton(props: Omit<ComponentProps<'button'>, 'className'>) {
  return (
    <span className={estilos.brillo}>
      <button {...props} className={estilos.boton} />
    </span>
  );
}

/** Un botón de solo texto, para lo secundario. */
export function BotonTexto(props: Omit<ComponentProps<'button'>, 'className' | 'type'>) {
  return <button {...props} type="button" className={estilos.texto} />;
}
