import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { exigirEquipo } from '@/app/pedido';
import { rutinaCargada } from '@/servidor/armar-rutina';
import { catalogoDeEjercicios } from '@/servidor/ejercicios';
import { socioDelGimnasio } from '@/servidor/socios';
import { CargarRutina } from '../CargarRutina';

export const metadata: Metadata = { title: 'Corregir rutina' };

/** Para cambiar algo de la rutina que el socio ya usa. */
export default async function PaginaCorregirRutina({ params }: PageProps<'/socios/[id]/rutina/corregir'>) {
  const { gimnasio } = await exigirEquipo();
  const socio = await socioDelGimnasio(gimnasio, (await params).id);
  if (!socio) notFound();
  const [catalogo, rutina] = await Promise.all([catalogoDeEjercicios(gimnasio), rutinaCargada(gimnasio, socio.id)]);
  if (!rutina) redirect(`/socios/${socio.id}`);
  return <CargarRutina socio={{ id: socio.id, nombre: `${socio.nombre} ${socio.apellido}` }} catalogo={catalogo} corrige={rutina} />;
}
