import { notFound, redirect } from 'next/navigation';
import { Escena } from '@/ui/Escena';
import { MarcaGimnasio } from '@/ui/MarcaGimnasio';
import { MarcaPlataforma } from '@/ui/MarcaPlataforma';
import { enLaPlataforma, gimnasioActual, personaActual } from '../pedido';
import { Ingreso } from './Ingreso';

export default async function PaginaIngreso() {
  const plataforma = await enLaPlataforma();
  const gimnasio = await gimnasioActual();
  if (!gimnasio && !plataforma) notFound();
  if (await personaActual()) redirect('/');

  return (
    <Escena>
      {gimnasio ? <MarcaGimnasio nombre={gimnasio.nombre} /> : <MarcaPlataforma />}
      <Ingreso plataforma={plataforma} />
    </Escena>
  );
}
