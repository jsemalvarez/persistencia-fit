import { fechaCorta } from '@/comun/fecha';
import type { Cuota } from '@/servidor/cuota';
import { Tarjeta } from './Tarjeta';

const ESTADOS: Record<Cuota['estado'], string> = {
  activa: 'Al día',
  por_vencer: 'Por vencer',
  vencida: 'Vencida',
  pausada: 'Pausada',
  pendiente: 'Por empezar', // "Pendiente" se podría leer como que la debe
  cancelada: 'Cancelada',
};

/** Cómo está la cuota y cuándo vence. Solo informa: vencida o no, la app se usa igual. */
export function TuCuota({ cuota }: { cuota: Cuota | null }) {
  return (
    <Tarjeta rotulo="Tu cuota" valor={cuota ? ESTADOS[cuota.estado] : 'Sin cargar'} alerta={cuota?.estado === 'vencida'}>
      {cuota && cuando(cuota)}
    </Tarjeta>
  );
}

function cuando({ estado, fecha, faltan }: Cuota): string {
  // El año va solo si es de hace mucho, para que no parezca una fecha reciente.
  const dia = fechaCorta(fecha, { conAnio: faltan < -300 });
  switch (estado) {
    case 'activa':
    case 'por_vencer':
      if (faltan === 0) return 'Vence hoy';
      return faltan === 1 ? 'Vence mañana' : `Vence el ${dia}`;
    case 'vencida':
      return `Venció el ${dia}`;
    case 'pendiente':
      return `Empieza el ${dia}`;
    case 'pausada':
    case 'cancelada':
      return `Desde el ${dia}`;
  }
}
