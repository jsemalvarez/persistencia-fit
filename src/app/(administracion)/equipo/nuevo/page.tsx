import type { Metadata } from 'next';
import { exigirAdmin } from '@/app/pedido';
import { DatosDelEquipo } from '../DatosDelEquipo';

export const metadata: Metadata = { title: 'Sumar al equipo' };

export default async function PaginaSumarAlEquipo() {
  await exigirAdmin();
  return <DatosDelEquipo />;
}
