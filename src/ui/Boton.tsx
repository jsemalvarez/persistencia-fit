import Link from 'next/link';
import type { ComponentProps, ReactNode } from 'react';
import estilos from './Boton.module.css';

/** El botón de la acción principal: lleno, con las dos esquinas cortadas. */
export function Boton(props: Omit<ComponentProps<'button'>, 'className'>) {
  return (
    <span className={estilos.brillo}>
      <button {...props} className={estilos.boton} />
    </span>
  );
}

/** Un enlace con la misma forma, cuando lo principal es ir a otra pantalla. */
export function EnlacePrincipal(props: Omit<ComponentProps<typeof Link>, 'className'>) {
  return (
    <span className={estilos.brillo}>
      <Link {...props} className={estilos.boton} />
    </span>
  );
}

/** Un botón sin tanto peso como el de la acción principal: solo el borde. */
export function BotonBorde(props: Omit<ComponentProps<'button'>, 'className' | 'type'>) {
  return <button {...props} type="button" className={estilos.enlace} />;
}

/** Un botón de solo texto, para lo secundario. */
export function BotonTexto(props: Omit<ComponentProps<'button'>, 'className' | 'type'>) {
  return <button {...props} type="button" className={estilos.texto} />;
}

/** Un enlace de solo texto, para salir o volver. */
export function EnlaceTexto(props: Omit<ComponentProps<typeof Link>, 'className'>) {
  return <Link {...props} className={estilos.texto} />;
}

/** Un enlace a otra pantalla con forma de botón, sin tanto peso como el de la acción principal. */
export function EnlaceBoton(props: Omit<ComponentProps<typeof Link>, 'className'>) {
  return <Link {...props} className={estilos.enlace} />;
}

/**
 * Igual, para una pantalla en la que se escribe mucho antes de guardar. La carga entera, como si se hubiera escrito la dirección:
 * si no, el "Atrás" del navegador no pasa por useAvisoAlSalir y se pierde lo escrito sin preguntar.
 */
export function EnlaceBotonEntero(props: { href: string; children: ReactNode }) {
  return <a {...props} className={estilos.enlace} />;
}
