import Link from 'next/link';
import { Encabezado } from '@/ui/Encabezado';
import { Escena } from '@/ui/Escena';
import { MarcaGimnasio } from '@/ui/MarcaGimnasio';
import { gimnasioActual } from './pedido';

export default async function NoEncontrada() {
  const gimnasio = await gimnasioActual();
  if (!gimnasio) {
    return (
      <Escena>
        <Encabezado titulo="No encontramos este gimnasio">
          Fijate si la dirección está bien escrita, o pedísela a recepción.
        </Encabezado>
      </Escena>
    );
  }
  return (
    <Escena>
      <MarcaGimnasio nombre={gimnasio.nombre} />
      <Encabezado titulo="Esta página no existe">
        <Link href="/">Ir al inicio</Link>
      </Encabezado>
    </Escena>
  );
}
