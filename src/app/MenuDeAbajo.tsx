'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import estilos from './MenuDeAbajo.module.css';

/** Una sección de la app. El ícono es el dibujo, en 24 por 24. */
export type Seccion = { nombre: string; ruta: string; icono: string };

/** El menú de una app en el celular. La línea de arriba se levanta, encendida, sobre la sección en la que está. */
export function MenuDeAbajo({ secciones }: { secciones: Seccion[] }) {
  const rutaActual = usePathname();
  return (
    <nav aria-label="Menú principal" className={estilos.menu}>
      {secciones.map(({ nombre, ruta, icono }) => {
        const actual = estaEn(ruta, rutaActual);
        return (
          <Link key={ruta} href={ruta} aria-current={actual}>
            {actual && (
              <svg aria-hidden="true" className={estilos.luz} width="66" height="12" viewBox="0 0 66 12">
                <path d="M0 10L7 3H59L66 10V12H0Z" fill="var(--panel)" />
                <g fill="none" stroke="var(--luz)">
                  <path d="M0 10L7 3H59L66 10" strokeWidth="9" strokeOpacity="0.22" />
                  <path d="M0 10L7 3H59L66 10" strokeWidth="3.5" />
                  <path d="M0 10L7 3H59L66 10" stroke="#fff" strokeWidth="1.2" strokeOpacity="0.9" />
                </g>
              </svg>
            )}
            <svg aria-hidden="true" width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d={icono} />
            </svg>
            {nombre}
          </Link>
        );
      })}
    </nav>
  );
}

/** Para aria-current: 'page' si es esa pantalla, 'true' si es una de adentro, como al crear o editar algo. */
export const estaEn = (ruta: string, rutaActual: string) =>
  ruta === rutaActual ? 'page' : rutaActual.startsWith(`${ruta}/`) ? 'true' : undefined;
