import { type Cuota, describirFecha, ESTADOS_DE_LA_CUOTA } from '@/comun/cuota';
import { Tarjeta } from './Tarjeta';

/** Cómo está la cuota y cuándo vence. Solo informa: vencida o no, la app se usa igual. */
export function TuCuota({ cuota }: { cuota: Cuota | null }) {
  return (
    <Tarjeta rotulo="Tu cuota" valor={cuota ? ESTADOS_DE_LA_CUOTA[cuota.estado] : 'Sin cargar'} alerta={cuota?.estado === 'vencida'}>
      {cuota && describirFecha(cuota)}
    </Tarjeta>
  );
}
