import type { Metadata } from 'next';
import { TituloDelPanel } from '@/app/Panel';
import { exigirEquipo } from '@/app/pedido';
import { sociosDelGimnasio } from '@/servidor/socios';
import { EnlaceBoton } from '@/ui/Boton';
import { Lista, Renglon } from '../Lista';

export const metadata: Metadata = { title: 'Socios' };

/** La ve todo el equipo. Crear socios es solo del admin. */
export default async function Socios() {
  const { gimnasio, esAdmin } = await exigirEquipo();
  const socios = await sociosDelGimnasio(gimnasio);

  return (
    <>
      <TituloDelPanel titulo="Socios" accion={esAdmin && <EnlaceBoton href="/socios/nuevo">Crear socio</EnlaceBoton>}>
        {socios.length === 0 ? 'Todavía no hay ninguno.' : `${socios.length} en total`}
      </TituloDelPanel>
      <Lista>
        {socios.map(({ id, nombre, apellido, correo, conRutina }) => (
          <Renglon
            key={id}
            id={id}
            ruta={`/socios/${id}`}
            titulo={`${apellido}, ${nombre}`}
            detalle={correo ?? 'Sin correo: no puede entrar a la app'}
            etiqueta={conRutina ? undefined : 'Sin rutina'}
          />
        ))}
      </Lista>
    </>
  );
}
