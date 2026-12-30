import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { TituloDelPanel } from '@/app/Panel';
import { exigirEquipo } from '@/app/pedido';
import { rutinaCargada } from '@/servidor/armar-rutina';
import { socioDelGimnasio } from '@/servidor/socios';
import { EnlaceBoton, EnlaceTexto } from '@/ui/Boton';
import { RutinaDelSocio } from './RutinaDelSocio';

export const metadata: Metadata = { title: 'Socio' };

/** Un socio y su rutina. La ve todo el equipo; los datos los edita solo el admin. */
export default async function PaginaSocio({ params }: PageProps<'/socios/[id]'>) {
  const { gimnasio, esAdmin } = await exigirEquipo();
  const { id } = await params;
  const socio = await socioDelGimnasio(gimnasio, id);
  if (!socio) notFound();
  const rutina = await rutinaCargada(gimnasio, id);

  return (
    <>
      <EnlaceTexto href="/socios">Volver a socios</EnlaceTexto>
      <TituloDelPanel
        titulo={`${socio.nombre} ${socio.apellido}`}
        accion={esAdmin && <EnlaceBoton href={`/socios/${id}/datos`}>Editar datos</EnlaceBoton>}
      >
        {socio.correo ?? 'Sin correo: no puede entrar a la app'}
      </TituloDelPanel>
      <RutinaDelSocio rutina={rutina} cargar={`/socios/${id}/rutina`} />
    </>
  );
}
