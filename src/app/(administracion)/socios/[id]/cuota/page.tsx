import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { TituloDelPanel } from '@/app/Panel';
import { exigirAdmin } from '@/app/pedido';
import { antesDeCargar } from '@/servidor/cargar-cuota';
import { planesDelGimnasio } from '@/servidor/planes';
import { socioDelGimnasio } from '@/servidor/socios';
import { EnlaceBoton, EnlaceTexto } from '@/ui/Boton';
import { CargarCuota } from './CargarCuota';

export const metadata: Metadata = { title: 'Cargar la cuota' };

export default async function PaginaCargarCuota({ params }: PageProps<'/socios/[id]/cuota'>) {
  const { gimnasio } = await exigirAdmin();
  const socio = await socioDelGimnasio(gimnasio, (await params).id);
  if (!socio) notFound();
  const [antes, todos] = await Promise.all([antesDeCargar(gimnasio, socio.id), planesDelGimnasio(gimnasio)]);
  const planes = todos.filter(({ activo }) => activo);
  const nombre = `${socio.nombre} ${socio.apellido}`;

  if (planes.length > 0) return <CargarCuota socio={{ id: socio.id, nombre }} antes={antes} planes={planes} />;
  return (
    <>
      <EnlaceTexto href={`/socios/${socio.id}`}>Volver</EnlaceTexto>
      <TituloDelPanel titulo={`Cuota de ${nombre}`} accion={<EnlaceBoton href="/cuotas/planes/nuevo">Crear plan</EnlaceBoton>}>
        Primero hace falta un plan, con su precio.
      </TituloDelPanel>
    </>
  );
}
