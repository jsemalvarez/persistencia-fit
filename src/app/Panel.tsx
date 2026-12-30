import type { ReactNode } from 'react';
import { CerrarSesion } from './CerrarSesion';
import { MenuDelPanel, type Seccion } from './MenuDelPanel';
import estilos from './Panel.module.css';
import { RenovarSesion } from './RenovarSesion';

/** El marco para administrar: el del gimnasio y el de la plataforma. Está pensado para la computadora, y también entra en un celular. */
export function Panel({ marca, secciones, children }: { marca: ReactNode; secciones?: Seccion[]; children: ReactNode }) {
  return (
    <>
      <RenovarSesion />
      <header className={estilos.barra}>
        {marca}
        {secciones && <MenuDelPanel secciones={secciones} />}
        <CerrarSesion />
      </header>
      <main className={estilos.contenido}>{children}</main>
    </>
  );
}

/** El título de una pantalla del panel, con lo que se puede hacer en ella. */
export function TituloDelPanel({ titulo, accion, children }: { titulo: string; accion?: ReactNode; children?: ReactNode }) {
  return (
    <div className={estilos.titulo}>
      <div>
        <h1>{titulo}</h1>
        {children && <p>{children}</p>}
      </div>
      {accion}
    </div>
  );
}
