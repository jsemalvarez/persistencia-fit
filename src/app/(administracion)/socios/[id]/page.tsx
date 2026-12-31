import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { TituloDelPanel } from '@/app/Panel';
import { exigirEquipo } from '@/app/pedido';
import { rutinaCargada } from '@/servidor/armar-rutina';
import { ultimosDias } from '@/servidor/ingresos';
import { pagosDelSocio } from '@/servidor/pagos';
import { socioDelGimnasio } from '@/servidor/socios';
import { EnlaceBoton, EnlaceTexto } from '@/ui/Boton';
import { CuotaDelSocio } from './CuotaDelSocio';
import { DarDeBaja } from './DarDeBaja';
import { Entradas } from './Entradas';
import { RutinaDelSocio } from './RutinaDelSocio';

export const metadata: Metadata = { title: 'Socio' };

/** Un socio, los días que vino y su rutina. La ve todo el equipo; la cuota, los datos y darlo de baja son solo del admin. */
export default async function PaginaSocio({ params }: PageProps<'/socios/[id]'>) {
  const { gimnasio, esAdmin } = await exigirEquipo();
  const { id } = await params;
  const socio = await socioDelGimnasio(gimnasio, id);
  if (!socio) notFound();
  const [pago, dias, rutina] = await Promise.all([esAdmin && pagosDelSocio(gimnasio, id), ultimosDias(gimnasio, id), rutinaCargada(gimnasio, id)]);

  return (
    <>
      <EnlaceTexto href="/socios">Volver a socios</EnlaceTexto>
      <TituloDelPanel
        titulo={`${socio.nombre} ${socio.apellido}`}
        accion={esAdmin && <EnlaceBoton href={`/socios/${id}/datos`}>Editar datos</EnlaceBoton>}
      >
        {socio.correo ?? 'Sin correo: no puede entrar a la app'}
      </TituloDelPanel>
      {pago && <CuotaDelSocio cuota={pago.cuota} cargar={`/socios/${id}/cuota`} pagos={pago.pagos.length > 0 ? `/socios/${id}/pagos` : undefined} />}
      <Entradas socio={{ id, nombre: socio.nombre }} dias={dias} />
      <RutinaDelSocio rutina={rutina} cargar={`/socios/${id}/rutina`} />
      {esAdmin && <DarDeBaja socio={{ id, nombre: socio.nombre }} />}
    </>
  );
}
