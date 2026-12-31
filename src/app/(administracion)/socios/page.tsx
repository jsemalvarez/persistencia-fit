import type { Metadata } from 'next';
import { TituloDelPanel } from '@/app/Panel';
import { exigirEquipo } from '@/app/pedido';
import { cuantosDadosDeBaja, sociosDelGimnasio } from '@/servidor/socios';
import { EnlaceBoton, EnlaceTexto } from '@/ui/Boton';
import { ListaDeSocios } from './ListaDeSocios';

export const metadata: Metadata = { title: 'Socios' };

/** La ve todo el equipo. Crear socios y ver los dados de baja es solo del admin. */
export default async function Socios() {
  const { gimnasio, esAdmin } = await exigirEquipo();
  const [socios, bajas] = await Promise.all([sociosDelGimnasio(gimnasio), esAdmin ? cuantosDadosDeBaja(gimnasio) : 0]);

  return (
    <>
      <TituloDelPanel titulo="Socios" accion={esAdmin && <EnlaceBoton href="/socios/nuevo">Crear socio</EnlaceBoton>}>
        {socios.length === 0 ? 'Todavía no hay ninguno.' : `${socios.length} en total`}
      </TituloDelPanel>
      {socios.length > 0 && <ListaDeSocios socios={socios} />}
      {bajas > 0 && <EnlaceTexto href="/socios/bajas">Dados de baja ({bajas})</EnlaceTexto>}
    </>
  );
}
