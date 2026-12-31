import type { Cuota } from '@/comun/cuota';
import { comoEsta, cuotasQueCuentan } from '@/servidor/cuota';
import type { Gimnasio } from '@/servidor/gimnasio';
import { sociosDelGimnasio } from '@/servidor/socios';

export type Deudor = { id: string; nombre: string; apellido: string; cuota: Cuota };

const UN_MES = 31;

/**
 * Los socios con la cuota vencida, primero la que venció hace menos, y los que la tienen por vencer, primero la que vence antes.
 * Las vencidas hace más de un mes van aparte: suelen ser de los que dejaron de venir, y con el tiempo taparían a las demás.
 * Es lo mismo que ve cada uno en su Inicio: el que ya pagó la que sigue no aparece, y el que la tiene en pausa o cancelada tampoco.
 */
export async function quienDebe(gimnasio: Gimnasio): Promise<Record<'vencidas' | 'porVencer' | 'deAntes', Deudor[]>> {
  const [socios, cuotas] = await Promise.all([sociosDelGimnasio(gimnasio), cuotasQueCuentan(gimnasio)]);
  const deCadaUno = Map.groupBy(cuotas, ({ socio }) => socio);
  const deudores = socios.flatMap(({ id, nombre, apellido }): Deudor[] => {
    const cuota = comoEsta(deCadaUno.get(id) ?? []);
    return cuota ? [{ id, nombre, apellido, cuota }] : [];
  });
  // Vienen por apellido, y así quedan los que vencen el mismo día.
  const conEstado = (estado: Cuota['estado']) => deudores.filter(({ cuota }) => cuota.estado === estado);
  const vencidas = conEstado('vencida').sort((uno, otro) => otro.cuota.faltan - uno.cuota.faltan);
  return {
    vencidas: vencidas.filter(({ cuota }) => cuota.faltan >= -UN_MES),
    deAntes: vencidas.filter(({ cuota }) => cuota.faltan < -UN_MES),
    porVencer: conEstado('por_vencer').sort((uno, otro) => uno.cuota.faltan - otro.cuota.faltan),
  };
}
