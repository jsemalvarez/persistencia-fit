import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { TituloDelPanel } from '@/app/Panel';
import { exigirEquipo } from '@/app/pedido';
import { rutinaCargada } from '@/servidor/armar-rutina';
import { ultimosDias } from '@/servidor/ingresos';
import { socioDelGimnasio } from '@/servidor/socios';
import { EnlaceBoton, EnlaceTexto } from '@/ui/Boton';
import { Entradas } from './Entradas';
import { RutinaDelSocio } from './RutinaDelSocio';

export const metadata: Metadata = { title: 'Socio' };

/** Un socio, los días que vino y su rutina. La ve todo el equipo; los datos los edita solo el admin. */
export default async function PaginaSocio({ params }: PageProps<'/socios/[id]'>) {
  const { gimnasio, esAdmin } = await exigirEquipo();
  const { id } = await params;
  const socio = await socioDelGimnasio(gimnasio, id);
  if (!socio) notFound();
  const [dias, rutina] = await Promise.all([ultimosDias(gimnasio, id), rutinaCargada(gimnasio, id)]);

  return (
    <>
      <EnlaceTexto href="/socios">Volver a socios</EnlaceTexto>
      <TituloDelPanel
        titulo={`${socio.nombre} ${socio.apellido}`}
        accion={esAdmin && <EnlaceBoton href={`/socios/${id}/datos`}>Editar datos</EnlaceBoton>}
      >
        {socio.correo ?? 'Sin correo: no puede entrar a la app'}
      </TituloDelPanel>
      <Entradas socio={{ id, nombre: socio.nombre }} dias={dias} />
      <RutinaDelSocio rutina={rutina} cargar={`/socios/${id}/rutina`} />
    </>
  );
}
