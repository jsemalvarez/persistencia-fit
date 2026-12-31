'use client';

import { usePathname } from 'next/navigation';
import { MenuDeAbajo } from '../MenuDeAbajo';

// Cada sección se suma cuando existe su pantalla.
const SECCIONES = [
  { nombre: 'Inicio', ruta: '/', icono: 'M3 11L12 4L21 11M5.5 9.5V20H18.5V9.5' },
  { nombre: 'Rutina', ruta: '/rutina', icono: 'M3 9.5V14.5M6.5 6V18M17.5 6V18M21 9.5V14.5M6.5 12H17.5' },
  { nombre: 'Perfil', ruta: '/perfil', icono: 'M12 4L15.5 6V9.5L12 11.5L8.5 9.5V6ZM4.5 20V17L8 14.5H16L19.5 17V20' },
];

/** El menú del socio. No aparece mientras hace un ejercicio, ni en el resumen, ni en su pase. */
export function Menu() {
  return /^\/(rutina\/|pase$)/.test(usePathname()) ? null : <MenuDeAbajo secciones={SECCIONES} />;
}
