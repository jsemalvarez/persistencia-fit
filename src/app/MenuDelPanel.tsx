'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import estilos from './Panel.module.css';

export type Seccion = { nombre: string; ruta: string };

/** Las secciones del panel, en la barra. Al crear o editar algo sigue marcada la suya. */
export function MenuDelPanel({ secciones }: { secciones: Seccion[] }) {
  const rutaActual = usePathname();
  return (
    <nav aria-label="Secciones" className={estilos.menu}>
      {secciones.map(({ nombre, ruta }) => (
        <Link key={ruta} href={ruta} aria-current={ruta === rutaActual ? 'page' : rutaActual.startsWith(`${ruta}/`) ? 'true' : undefined}>
          {nombre}
        </Link>
      ))}
    </nav>
  );
}
