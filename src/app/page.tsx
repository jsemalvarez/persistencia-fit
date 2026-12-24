import { notFound, redirect } from 'next/navigation';
import { Encabezado } from '@/ui/Encabezado';
import { Escena } from '@/ui/Escena';
import { MarcaGimnasio } from '@/ui/MarcaGimnasio';
import { gimnasioActual, socioActual } from './pedido';
import { RenovarSesion } from './RenovarSesion';

// Provisorio: muestra que el ingreso funciona. Acá va el Inicio del socio, que está en el prototipo.
export default async function Inicio() {
  const gimnasio = await gimnasioActual();
  if (!gimnasio) notFound();
  const socio = await socioActual();
  if (!socio) redirect('/ingreso');

  return (
    <Escena>
      <RenovarSesion />
      <MarcaGimnasio nombre={gimnasio.nombre} />
      <Encabezado titulo={`Hola, ${socio.nombre}`}>Ya entraste. Acá va a estar tu inicio.</Encabezado>
    </Escena>
  );
}
