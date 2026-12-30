import type { Metadata } from 'next';
import { exigirSuperAdmin } from '@/app/pedido';
import { dominioDeLosGimnasios } from '../../dominio';
import { CrearGimnasio } from './CrearGimnasio';

export const metadata: Metadata = { title: 'Crear gimnasio' };

export default async function PaginaCrearGimnasio() {
  await exigirSuperAdmin();
  return <CrearGimnasio dominio={await dominioDeLosGimnasios()} />;
}
