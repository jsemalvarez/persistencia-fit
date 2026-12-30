'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { estaEn, type Seccion } from './MenuDeAbajo';
import estilos from './Panel.module.css';

/** Las secciones del panel, en la barra. En un celular no entra: ahí va el menú de abajo. */
export function MenuDelPanel({ secciones }: { secciones: Seccion[] }) {
  const rutaActual = usePathname();
  return (
    <nav aria-label="Secciones" className={estilos.menu}>
      {secciones.map(({ nombre, ruta }) => (
        <Link key={ruta} href={ruta} aria-current={estaEn(ruta, rutaActual)}>
          {nombre}
        </Link>
      ))}
    </nav>
  );
}
