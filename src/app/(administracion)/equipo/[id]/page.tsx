import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { exigirAdmin } from '@/app/pedido';
import { delEquipo } from '@/servidor/equipo';
import { DatosDelEquipo } from '../DatosDelEquipo';

export const metadata: Metadata = { title: 'Editar a alguien del equipo' };

export default async function PaginaEditarDelEquipo({ params }: PageProps<'/equipo/[id]'>) {
  const { gimnasio, admin } = await exigirAdmin();
  const integrante = await delEquipo(gimnasio, (await params).id);
  if (!integrante) notFound();
  return <DatosDelEquipo integrante={integrante} propio={integrante.id === admin.id} />;
}
