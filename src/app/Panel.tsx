import type { ReactNode } from 'react';
import { CerrarSesion } from './CerrarSesion';
import { MenuDeAbajo, type Seccion } from './MenuDeAbajo';
import { MenuDelPanel } from './MenuDelPanel';
import estilos from './Panel.module.css';
import { RenovarSesion } from './RenovarSesion';

/** El marco para administrar: el del gimnasio y el de la plataforma. Las secciones van en la barra; en un celular, en un menú abajo, como en la app del socio. */
export function Panel({ marca, secciones, children }: { marca: ReactNode; secciones?: Seccion[]; children: ReactNode }) {
  return (
    <div className={estilos.pantalla}>
      <RenovarSesion />
      <header className={estilos.barra}>
        {marca}
        {secciones && <MenuDelPanel secciones={secciones} />}
        <CerrarSesion />
      </header>
      <main className={estilos.contenido}>{children}</main>
      {secciones && (
        <div className={estilos.abajo}>
          <MenuDeAbajo secciones={secciones} />
        </div>
      )}
    </div>
  );
}

/** Una parte de una pantalla del panel, con su título y lo que se puede hacer en ella. */
export function SeccionDelPanel({ titulo, detalle, accion, children }: { titulo: string; detalle?: string; accion?: ReactNode; children: ReactNode }) {
  return (
    <section className={estilos.seccion}>
      <div className={estilos.titulo}>
        <div>
          <h2>{titulo}</h2>
          {detalle && <p>{detalle}</p>}
        </div>
        {accion}
      </div>
      {children}
    </section>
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
