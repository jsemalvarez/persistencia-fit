import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { exigirAdmin } from '@/app/pedido';
import { socioDelGimnasio } from '@/servidor/socios';
import { DatosDelSocio } from '../../DatosDelSocio';

export const metadata: Metadata = { title: 'Editar socio' };

export default async function PaginaEditarSocio({ params }: PageProps<'/socios/[id]/datos'>) {
  const { gimnasio } = await exigirAdmin();
  const socio = await socioDelGimnasio(gimnasio, (await params).id);
  if (!socio) notFound();
  return <DatosDelSocio socio={{ ...socio, correo: socio.correo ?? '' }} />;
}
