import { notFound, redirect } from 'next/navigation';
import { Escena } from '@/ui/Escena';
import { MarcaGimnasio } from '@/ui/MarcaGimnasio';
import { gimnasioActual, socioActual } from '../pedido';
import { Ingreso } from './Ingreso';

export default async function PaginaIngreso() {
  const gimnasio = await gimnasioActual();
  if (!gimnasio) notFound();
  if (await socioActual()) redirect('/');

  return (
    <Escena>
      <MarcaGimnasio nombre={gimnasio.nombre} />
      <Ingreso />
    </Escena>
  );
}
