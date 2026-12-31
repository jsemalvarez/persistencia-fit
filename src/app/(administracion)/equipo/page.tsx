import type { Metadata } from 'next';
import { TituloDelPanel } from '@/app/Panel';
import { exigirAdmin } from '@/app/pedido';
import { ROLES } from '@/comun/equipo';
import { entradasDelGimnasio } from '@/servidor/entrada';
import { equipoDelGimnasio } from '@/servidor/equipo';
import { EnlaceBoton } from '@/ui/Boton';
import { Lista, Renglon } from '../Lista';
import { Entradas } from './Entradas';

export const metadata: Metadata = { title: 'Equipo' };

export default async function Equipo() {
  const { gimnasio, admin } = await exigirAdmin();
  const [equipo, entradas] = await Promise.all([equipoDelGimnasio(gimnasio), entradasDelGimnasio(gimnasio)]);

  return (
    <>
      <TituloDelPanel titulo="Equipo" accion={<EnlaceBoton href="/equipo/nuevo">Sumar a alguien</EnlaceBoton>}>
        Los que trabajan en el gimnasio
      </TituloDelPanel>
      <Lista>
        {equipo.map(({ id, rol, nombre, apellido, correo }) => (
          <Renglon
            key={id}
            id={id}
            ruta={`/equipo/${id}`}
            titulo={`${apellido}, ${nombre}${id === admin.id ? ' (vos)' : ''}`}
            detalle={correo}
            etiqueta={ROLES[rol].nombre}
          />
        ))}
      </Lista>
      <Entradas entradas={entradas} />
    </>
  );
}
