import type { Metadata } from 'next';
import { exigirAdmin } from '@/app/pedido';
import { DatosDelSocio } from '../DatosDelSocio';

export const metadata: Metadata = { title: 'Crear socio' };

export default async function PaginaCrearSocio() {
  await exigirAdmin();
  return <DatosDelSocio />;
}
