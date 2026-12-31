import { notFound, redirect } from 'next/navigation';
import { EnlaceTexto } from '@/ui/Boton';
import { Escena } from '@/ui/Escena';
import { MarcaGimnasio } from '@/ui/MarcaGimnasio';
import { MarcaPlataforma } from '@/ui/MarcaPlataforma';
import { enLaPlataforma, esLaEntrada, gimnasioActual, personaActual } from '../pedido';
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
      {(await esLaEntrada()) && <EnlaceTexto href="/entrada">Volver a la entrada</EnlaceTexto>}
    </Escena>
  );
}
