import { useEffect, useSyncExternalStore } from 'react';
import { type Descanso, TOPE_PASADO } from '@/comun/entrenamiento';

/** Cuánto adelanta el reloj de este celular al del servidor. Cada dato tarda algo en llegar: el que menos tardó es el más exacto. */
let adelanto = Infinity;

function segundosDesdeQue({ desde, ahora }: Descanso) {
  adelanto = Math.min(adelanto, Date.now() - ahora);
  return Math.floor((Date.now() - adelanto - desde) / 1000);
}

/** Mira la hora seguido y no suma de a uno: si el celular se durmió, al volver está bien. */
const reloj = (avisar: () => void) => {
  const id = setInterval(avisar, 250);
  return () => clearInterval(id);
};

/** Cuántos segundos le quedan de descanso. Si se pasó da negativo, y si no está descansando, null. */
export function useDescanso(descanso: Descanso | null): number | null {
  const lleva = useSyncExternalStore(
    reloj,
    () => descanso && segundosDesdeQue(descanso),
    () => descanso && Math.floor((descanso.ahora - descanso.desde) / 1000),
  );
  const queda = descanso === null || lleva === null ? null : descanso.dura - lleva;
  useEffect(() => {
    if (queda === 0) navigator.vibrate?.(400); // en los iPhone no existe
  }, [queda]);
  return queda !== null && queda >= -TOPE_PASADO ? queda : null;
}
