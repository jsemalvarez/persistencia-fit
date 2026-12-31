'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { mandar } from '@/app/mandar';
import type { Entrada } from '@/comun/entrada';
import { BotonBorde } from '@/ui/Boton';
import { type Cartel, crearLector } from './lecturas';
import { leerQr } from './leerQr';
import estilos from './page.module.css';
import { type Camara, useCamara } from './useCamara';
import { useSiempreEncendida } from './useSiempreEncendida';

type Mensaje = { titulo: string; texto: string };

const DESCANSO = 120; // milisegundos entre una lectura y la que sigue

const SIN_CAMARA: Record<Exclude<Camara, 'lista'>, Mensaje> = {
  prendiendo: { titulo: 'Prendiendo la cámara', texto: 'Si el navegador pregunta, dale permiso.' },
  permiso: { titulo: 'Falta el permiso de la cámara', texto: 'Dáselo a esta página en el navegador y probá de nuevo.' },
  no_hay: { titulo: 'No encontramos ninguna cámara', texto: 'Enchufá una: apenas aparezca, empieza sola.' },
  falla: { titulo: 'No se pudo prender la cámara', texto: 'Fijate que no la esté usando otro programa.' },
};

const NO_SE_PUDO: Record<string, Mensaje> = {
  pase: { titulo: 'Ese código no sirve', texto: 'Abrí tu pase en la app y mostralo de nuevo.' },
  conexion: { titulo: 'No hay conexión', texto: 'Dejá el celular ahí: seguimos probando.' },
  falla: { titulo: 'Algo falló de nuestro lado', texto: 'Dejá el celular ahí: seguimos probando.' },
};

/** Lee los pases que le muestran a la cámara y saluda a cada uno, con su color. */
export function Lector() {
  const router = useRouter();
  const { video, estado, reintentar } = useCamara();
  const [cartel, setCartel] = useState<Cartel | null>(null);
  useSiempreEncendida();

  useEffect(() => {
    if (estado !== 'lista') return;
    const mirar = crearLector(async (codigo) => {
      const respuesta = await mandar<Entrada>('entrada', { codigo });
      if ('motivo' in respuesta && respuesta.motivo === 'sesion') router.refresh(); // quitaron este equipo: lo manda al ingreso
      return respuesta;
    }, setCartel);

    let turno: ReturnType<typeof setTimeout>;
    function leer() {
      if (video.current) mirar(leerQr(video.current));
      turno = setTimeout(leer, DESCANSO); // recién al terminar: en una tablet lenta no se juntan
    }
    leer();
    return () => clearTimeout(turno);
  }, [video, estado, router]);

  const entrada = cartel && 'entrada' in cartel ? cartel.entrada : null;
  const problema = estado !== 'lista' ? SIN_CAMARA[estado] : cartel && 'motivo' in cartel ? (NO_SE_PUDO[cartel.motivo] ?? NO_SE_PUDO.falla) : null;
  const estaMal = problema !== null && estado !== 'prendiendo';
  const { titulo, texto } = problema ?? (entrada ? saludar(entrada) : { titulo: 'Mostrá tu pase', texto: 'En la app, tocá QR.' });

  return (
    <div className={estilos.lector} data-color={entrada?.color} data-como={estaMal ? 'mal' : entrada ? 'bien' : undefined}>
      <div className={estilos.visor}>
        <video ref={video} muted playsInline aria-hidden="true" data-apagado={estado !== 'lista' || undefined} />
        <svg aria-hidden="true" viewBox="0 0 100 100" fill="none" stroke="currentColor">
          <path d={cartel ? 'M1 1H99V99H1Z' : 'M1 18V1H18M82 1H99V18M99 82V99H82M18 99H1V82'} strokeWidth="1.6" />
          {entrada && !problema && <path d="M28 52L44 68L74 34" strokeWidth="5" />}
          {estaMal && <path d="M50 26L78 74H22ZM50 42V57M50 62V66" strokeWidth="3.4" />}
        </svg>
      </div>
      <div className={estilos.mensaje} role="status">
        <h1>{titulo}</h1>
        <p>{texto}</p>
      </div>
      {estaMal && estado !== 'lista' && <BotonBorde onClick={reintentar}>Probar de nuevo</BotonBorde>}
    </div>
  );
}

const saludar = ({ nombre, hora, nuevo }: Entrada): Mensaje => ({
  titulo: `Hola, ${nombre}`,
  texto: nuevo ? `Entraste a las ${hora}` : `Ya habías entrado a las ${hora}`,
});
