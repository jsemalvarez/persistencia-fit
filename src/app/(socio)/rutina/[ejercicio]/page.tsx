import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { exigirSocio } from '@/app/pedido';
import { ejercicioEnCurso } from '@/servidor/entrenamiento';
import { Serie } from './Serie';

export const metadata: Metadata = { title: 'Entrenando' };

/** Un ejercicio del entrenamiento abierto. Si no hay ninguno, o el ejercicio no es de ese día, vuelve a la lista. */
export default async function Entrenando({ params }: { params: Promise<{ ejercicio: string }> }) {
  const { gimnasio, socio } = await exigirSocio();
  const ejercicio = await ejercicioEnCurso(gimnasio, socio.id, (await params).ejercicio);
  if (!ejercicio) redirect('/rutina');
  return <Serie key={ejercicio.id} ejercicio={ejercicio} />; // al pasar a otro, arranca con lo de ese
}
