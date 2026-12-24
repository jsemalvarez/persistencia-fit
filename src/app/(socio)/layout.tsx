import type { ReactNode } from 'react';
import estilos from './layout.module.css';
import { Menu } from './Menu';
import { RenovarSesion } from './RenovarSesion';

/** Lo que tienen en común las pantallas del socio, después de entrar. */
export default function PantallasDelSocio({ children }: { children: ReactNode }) {
  return (
    <div className={estilos.pantalla}>
      <RenovarSesion />
      {children}
      <Menu />
    </div>
  );
}
