import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { exigirAdmin } from '@/app/pedido';
import { planDelGimnasio } from '@/servidor/planes';
import { DatosDelPlan } from '../DatosDelPlan';

export const metadata: Metadata = { title: 'Editar plan' };

export default async function PaginaEditarPlan({ params }: PageProps<'/cuotas/planes/[id]'>) {
  const { gimnasio } = await exigirAdmin();
  const plan = await planDelGimnasio(gimnasio, (await params).id);
  if (!plan) notFound();
  return <DatosDelPlan plan={plan} />;
}
