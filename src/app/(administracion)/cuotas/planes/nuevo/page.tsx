import type { Metadata } from 'next';
import { exigirAdmin } from '@/app/pedido';
import { DatosDelPlan } from '../DatosDelPlan';

export const metadata: Metadata = { title: 'Crear plan' };

export default async function PaginaCrearPlan() {
  await exigirAdmin();
  return <DatosDelPlan />;
}
