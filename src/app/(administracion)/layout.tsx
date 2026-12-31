import type { ReactNode } from 'react';
import { MarcaGimnasio } from '@/ui/MarcaGimnasio';
import { Panel } from '../Panel';
import { exigirEquipo } from '../pedido';

const SALA = { nombre: 'Sala', ruta: '/sala', icono: 'M2 12H7L10 5L14 19L17 12H22' };
const SOCIOS = {
  nombre: 'Socios',
  ruta: '/socios',
  icono: 'M9 4.5L12 6.5V10L9 12L6 10V6.5ZM2.5 20V17.5L5.5 15H12.5L15.5 17.5V20M15.5 5L18 6.5V10L15.5 11.5M18 15L21.5 17.5V20',
};
const CUOTAS = { nombre: 'Cuotas', ruta: '/cuotas', icono: 'M2.5 6.5H21.5V17.5H2.5ZM12 9.2L14.8 12L12 14.8L9.2 12ZM5.5 12H6.5M17.5 12H18.5' };
const EQUIPO = { nombre: 'Equipo', ruta: '/equipo', icono: 'M5 7H19V20.5H5ZM9.5 7V3.5H14.5V7M12 10L14 11.3V13.5L12 14.8L10 13.5V11.3ZM8.5 17.5H15.5' };

/** Las pantallas del equipo de un gimnasio. Cada sección se suma cuando existe su pantalla; Cuotas y Equipo son solo del admin. */
export default async function PantallasDelEquipo({ children }: { children: ReactNode }) {
  const { gimnasio, esAdmin } = await exigirEquipo(); // acá y también en cada página: si no, a un socio le aparece la barra
  return (
    <Panel marca={<MarcaGimnasio nombre={gimnasio.nombre} chica />} secciones={esAdmin ? [SALA, SOCIOS, CUOTAS, EQUIPO] : [SALA, SOCIOS]}>
      {children}
    </Panel>
  );
}
