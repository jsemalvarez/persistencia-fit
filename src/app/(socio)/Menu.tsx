'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import estilos from './Menu.module.css';

// Cada sección se suma cuando existe su pantalla.
const SECCIONES = [
  { nombre: 'Inicio', ruta: '/', icono: 'M3 11L12 4L21 11M5.5 9.5V20H18.5V9.5' },
  { nombre: 'Rutina', ruta: '/rutina', icono: 'M3 9.5V14.5M6.5 6V18M17.5 6V18M21 9.5V14.5M6.5 12H17.5' },
];

/** El menú de abajo. La línea de arriba se levanta, encendida, sobre la sección en la que está. */
export function Menu() {
  const rutaActual = usePathname();
  if (rutaActual.startsWith('/rutina/')) return null; // está haciendo un ejercicio, o viendo el resumen
  return (
    <nav aria-label="Menú principal" className={estilos.menu}>
      {SECCIONES.map(({ nombre, ruta, icono }) => (
        <Link key={ruta} href={ruta} aria-current={ruta === rutaActual ? 'page' : undefined}>
          {ruta === rutaActual && (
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
      ))}
    </nav>
  );
}
