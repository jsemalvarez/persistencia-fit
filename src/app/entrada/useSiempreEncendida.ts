import { useEffect } from 'react';

/** Que la pantalla no se apague sola. Si el navegador no puede, hay que configurarlo en el equipo. */
export function useSiempreEncendida() {
  useEffect(() => {
    let sirve = true;
    let traba: WakeLockSentinel | undefined;

    // Se suelta sola cuando la pantalla deja de verse: al volver hay que pedirla otra vez.
    async function pedir() {
      if (document.hidden) return;
      traba = await navigator.wakeLock?.request('screen').catch(() => undefined);
      if (!sirve) traba?.release();
    }

    pedir();
    document.addEventListener('visibilitychange', pedir);
    return () => {
      sirve = false;
      document.removeEventListener('visibilitychange', pedir);
      traba?.release();
    };
  }, []);
}
