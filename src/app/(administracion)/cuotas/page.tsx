import type { Metadata } from 'next';
import { SeccionDelPanel, TituloDelPanel } from '@/app/Panel';
import { exigirAdmin } from '@/app/pedido';
import { describirFecha } from '@/comun/cuota';
import { enPesos, ESTADOS_DEL_PLAN, VENCIMIENTOS } from '@/comun/plan';
import { enUnaFrase } from '@/comun/texto';
import { planesDelGimnasio } from '@/servidor/planes';
import { type Deudor, quienDebe } from '@/servidor/quien-debe';
import { EnlaceBoton } from '@/ui/Boton';
import { Lista, Renglon } from '../Lista';
import estilos from './Cuotas.module.css';

export const metadata: Metadata = { title: 'Cuotas' };

/** Quién debe, y los planes que vende el gimnasio. Es solo del admin. */
export default async function Cuotas() {
  const { gimnasio } = await exigirAdmin();
  const [{ vencidas, porVencer, deAntes }, planes] = await Promise.all([quienDebe(gimnasio), planesDelGimnasio(gimnasio)]);
  const nadie = vencidas.length + porVencer.length + deAntes.length === 0;

  return (
    <>
      <TituloDelPanel titulo="Cuotas">{nadie && planes.length > 0 && 'Nadie la tiene vencida ni por vencer.'}</TituloDelPanel>
      {vencidas.length > 0 && (
        <SeccionDelPanel titulo={vencidas.length === 1 ? 'Una vencida' : `${vencidas.length} vencidas`}>
          <Deudores deudores={vencidas} />
        </SeccionDelPanel>
      )}
      {porVencer.length > 0 && (
        <SeccionDelPanel titulo={porVencer.length === 1 ? 'Una por vencer' : `${porVencer.length} por vencer`}>
          <Deudores deudores={porVencer} />
        </SeccionDelPanel>
      )}
      {deAntes.length > 0 && (
        <details className={estilos.deAntes}>
          <summary>{deAntes.length === 1 ? 'Una vencida' : `${deAntes.length} vencidas`} hace más de un mes</summary>
          <Deudores deudores={deAntes} />
        </details>
      )}
      <SeccionDelPanel
        titulo="Planes"
        detalle={planes.length === 0 ? 'Todavía no hay ninguno.' : 'Los que vende el gimnasio'}
        accion={<EnlaceBoton href="/cuotas/planes/nuevo">Crear plan</EnlaceBoton>}
      >
        <Lista>
          {planes.map(({ id, nombre, precio, vencimiento, activo }) => (
            <Renglon
              key={id}
              id={id}
              ruta={`/cuotas/planes/${id}`}
              titulo={nombre}
              detalle={`${enPesos(precio)} · Vence ${enUnaFrase(VENCIMIENTOS[vencimiento].nombre)}`}
              etiqueta={activo ? undefined : ESTADOS_DEL_PLAN.retirado.nombre}
            />
          ))}
        </Lista>
      </SeccionDelPanel>
    </>
  );
}

/** Al tocar uno se abre su página, y ahí se le carga la cuota cuando paga. */
const Deudores = ({ deudores }: { deudores: Deudor[] }) => (
  <Lista>
    {deudores.map(({ id, nombre, apellido, cuota }) => (
      <Renglon key={id} id={id} ruta={`/socios/${id}`} titulo={`${nombre} ${apellido}`} detalle={describirFecha(cuota)} />
    ))}
  </Lista>
);
