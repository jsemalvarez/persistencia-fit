import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { exigirEquipo } from '@/app/pedido';
import { fechaCorta } from '@/comun/fecha';
import { quienesEntrenan, rutinasPorArmar } from '@/servidor/sala';
import { EnlaceTexto } from '@/ui/Boton';
import { Lista, Renglon } from '../Lista';
import { SalaEnVivo } from './SalaEnVivo';
import estilos from './SalaEnVivo.module.css';

export const metadata: Metadata = { title: 'Sala' };

/** La primera pantalla del instructor: quién está entrenando y en qué anda. Con ?socio=, abierta en la ficha de alguien. La ve todo el equipo. */
export default async function PaginaSala({ searchParams }: PageProps<'/sala'>) {
  const { gimnasio } = await exigirEquipo();
  const { socio } = await searchParams;
  const [sala, { total, socios }] = await Promise.all([quienesEntrenan(gimnasio, String(socio)), rutinasPorArmar(gimnasio)]);
  if (socio !== undefined && !sala.ficha) redirect('/sala'); // ya no está entrenando

  return (
    <SalaEnVivo inicial={sala}>
      {total > 0 && (
        <section className={estilos.porArmar}>
          <h2>{total === 1 ? 'Una rutina por armar' : `${total} rutinas por armar`}</h2>
          <Lista>
            {socios.map(({ id, nombre, apellido, alta, hoy }) => (
              <Renglon
                key={id}
                id={id}
                ruta={`/socios/${id}/rutina`}
                titulo={`${nombre} ${apellido}`}
                detalle={hoy ? 'Se anotó hoy' : `Se anotó el ${fechaCorta(alta, { conAnio: true })}`}
              />
            ))}
          </Lista>
          {total > socios.length && <EnlaceTexto href="/socios">Ver todos los socios</EnlaceTexto>}
        </section>
      )}
    </SalaEnVivo>
  );
}
