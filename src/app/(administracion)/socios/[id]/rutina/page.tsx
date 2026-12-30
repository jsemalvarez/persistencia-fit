import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { exigirEquipo } from '@/app/pedido';
import { rutinaCargada } from '@/servidor/armar-rutina';
import { catalogoDeEjercicios } from '@/servidor/ejercicios';
import { socioDelGimnasio } from '@/servidor/socios';
import { CargarRutina } from './CargarRutina';

export const metadata: Metadata = { title: 'Cargar rutina' };

export default async function PaginaCargarRutina({ params }: PageProps<'/socios/[id]/rutina'>) {
  const { gimnasio } = await exigirEquipo();
  const socio = await socioDelGimnasio(gimnasio, (await params).id);
  if (!socio) notFound();
  const [catalogo, anterior] = await Promise.all([catalogoDeEjercicios(gimnasio), rutinaCargada(gimnasio, socio.id)]);
  return <CargarRutina socio={{ id: socio.id, nombre: `${socio.nombre} ${socio.apellido}` }} catalogo={catalogo} reemplaza={anterior !== null} />;
}
