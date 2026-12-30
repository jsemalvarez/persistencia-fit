import { useEffect, useSyncExternalStore } from 'react';
import { horaDelServidor, reloj } from '@/app/hora';
import { type Descanso, TOPE_PASADO } from '@/comun/entrenamiento';

/** Cuántos segundos le quedan de descanso. Si se pasó da negativo, y si no está descansando, null. */
export function useDescanso(descanso: Descanso | null): number | null {
  const lleva = useSyncExternalStore(
    reloj,
    () => descanso && Math.floor((horaDelServidor(descanso.ahora) - descanso.desde) / 1000),
    () => descanso && Math.floor((descanso.ahora - descanso.desde) / 1000),
  );
  const queda = descanso === null || lleva === null ? null : descanso.dura - lleva;
  useEffect(() => {
    if (queda === 0) navigator.vibrate?.(400); // en los iPhone no existe
  }, [queda]);
  return queda !== null && queda >= -TOPE_PASADO ? queda : null;
}
