import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { TituloDelPanel } from '@/app/Panel';
import { exigirAdmin } from '@/app/pedido';
import { pagosDelSocio } from '@/servidor/pagos';
import { socioDelGimnasio } from '@/servidor/socios';
import { EnlaceBoton, EnlaceTexto } from '@/ui/Boton';
import { ComoEsta } from '../CuotaDelSocio';
import { Pagos } from './Pagos';

export const metadata: Metadata = { title: 'Pagos' };

/** Lo que pagó un socio y quién lo cargó. Es solo del admin. */
export default async function PaginaPagos({ params }: PageProps<'/socios/[id]/pagos'>) {
  const { gimnasio } = await exigirAdmin();
  const socio = await socioDelGimnasio(gimnasio, (await params).id);
  if (!socio) notFound();
  const { cuota, pagos, ultima } = await pagosDelSocio(gimnasio, socio.id);
  const ruta = `/socios/${socio.id}`;

  return (
    <>
      <EnlaceTexto href={ruta}>Volver</EnlaceTexto>
      <TituloDelPanel titulo={`Pagos de ${socio.nombre} ${socio.apellido}`} accion={<EnlaceBoton href={`${ruta}/cuota`}>Cargar la cuota</EnlaceBoton>}>
        {/* Al quitar una cambia, y así lo dice el lector de pantalla. */}
        <span role="status">{cuota ? <ComoEsta cuota={cuota} /> : 'No tiene cuota.'}</span>
      </TituloDelPanel>
      <Pagos socio={{ id: socio.id, nombre: socio.nombre }} pagos={pagos} ultima={ultima} />
    </>
  );
}
