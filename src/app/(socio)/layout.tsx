import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { enLaPlataforma, gimnasioActual } from '../pedido';
import { RenovarSesion } from '../RenovarSesion';
import estilos from './layout.module.css';
import { Menu } from './Menu';

/** Lo que tienen en común las pantallas del socio, después de entrar. */
export default async function PantallasDelSocio({ children }: { children: ReactNode }) {
  // Sin gimnasio no hay menú que mostrar. A la plataforma la manda a su panel cada pantalla.
  if (!(await gimnasioActual()) && !(await enLaPlataforma())) notFound();
  return (
    <div className={estilos.pantalla}>
      <RenovarSesion />
      {children}
      <Menu />
    </div>
  );
}
