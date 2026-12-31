import { useCallback, useEffect, useRef, useState } from 'react';

export type Camara = 'prendiendo' | 'lista' | 'permiso' | 'no_hay' | 'falla';

const MOTIVOS: Record<string, Camara> = { NotAllowedError: 'permiso', NotFoundError: 'no_hay' };
const REINTENTO = 10_000;

/** Prende la cámara que mira a quien está enfrente. Si la desenchufan o la ocupa otro programa, prueba sola hasta que vuelva. */
export function useCamara() {
  const video = useRef<HTMLVideoElement>(null); // donde se ve
  const [estado, setEstado] = useState<Camara>('prendiendo');
  const [intento, setIntento] = useState(0);
  const reintentar = useCallback(() => setIntento((cual) => cual + 1), []);

  useEffect(() => {
    let sirve = true;
    let camara: MediaStream | undefined;
    let espera: ReturnType<typeof setTimeout>;

    async function prender() {
      try {
        camara = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } } });
        if (!sirve || !video.current) return apagar();
        camara.getVideoTracks()[0].addEventListener('ended', reintentar);
        video.current.srcObject = camara;
        await video.current.play();
        if (sirve) setEstado('lista');
      } catch (error) {
        if (!sirve) return;
        const motivo = MOTIVOS[(error as Error).name] ?? 'falla';
        setEstado(motivo);
        // Sin permiso no: preguntaría una y otra vez.
        if (motivo !== 'permiso') espera = setTimeout(reintentar, REINTENTO);
      }
    }
    const apagar = () => camara?.getTracks().forEach((pista) => pista.stop());

    prender();
    return () => {
      sirve = false;
      clearTimeout(espera);
      apagar();
    };
  }, [intento, reintentar]);

  return { video, estado, reintentar };
}
