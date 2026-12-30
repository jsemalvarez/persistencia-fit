import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { MarcaPlataforma } from '@/ui/MarcaPlataforma';
import { Panel } from '../Panel';
import { enLaPlataforma } from '../pedido';

/** Las pantallas del super admin. */
export default async function PantallasDeLaPlataforma({ children }: { children: ReactNode }) {
  if (!(await enLaPlataforma())) notFound(); // acá y no solo en la página: si no, en un gimnasio aparece la barra
  return <Panel marca={<MarcaPlataforma chica />}>{children}</Panel>;
}
