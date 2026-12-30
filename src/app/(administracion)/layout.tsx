import type { ReactNode } from 'react';
import { MarcaGimnasio } from '@/ui/MarcaGimnasio';
import { Panel } from '../Panel';
import { exigirEquipo } from '../pedido';

const SECCIONES_DEL_ADMIN = [
  { nombre: 'Socios', ruta: '/socios' },
  { nombre: 'Equipo', ruta: '/equipo' },
];

/** Las pantallas del equipo de un gimnasio. Por ahora el instructor tiene una sola, así que no lleva menú. */
export default async function PantallasDelEquipo({ children }: { children: ReactNode }) {
  const { gimnasio, esAdmin } = await exigirEquipo(); // acá y también en cada página: si no, a un socio le aparece la barra
  return (
    <Panel marca={<MarcaGimnasio nombre={gimnasio.nombre} chica />} secciones={esAdmin ? SECCIONES_DEL_ADMIN : undefined}>
      {children}
    </Panel>
  );
}
