'use client';

import { useRouter } from 'next/navigation';
import { useLayoutEffect, useRef, useState } from 'react';
import { AVISOS_DE_SIEMPRE, mandar } from '@/app/mandar';
import { COLORES } from '@/comun/perfil';
import { conMayuscula } from '@/comun/texto';
import { Aviso } from '@/ui/Aviso';
import estilos from './TuColor.module.css';

/** Toda la app toma el color de <html>. */
const pintar = (color: string) => {
  document.documentElement.dataset.color = color;
};

/** Para elegir el color de la app. Se ve al tocarlo y se guarda solo; si no se pudo guardar, vuelve al que estaba. */
export function TuColor({ inicial }: { inicial: string }) {
  const router = useRouter();
  const [elegido, setElegido] = useState(inicial);
  const [fallo, setFallo] = useState('');
  const guardado = useRef(inicial);
  const ultimo = useRef(inicial); // el último que tocó
  const guardando = useRef(false);

  // Al ponerse al día, la página puede traer uno de antes: manda el que tocó.
  useLayoutEffect(() => pintar(elegido));

  function poner(color: string) {
    ultimo.current = color;
    setElegido(color);
    pintar(color); // también si mientras tanto se fue a otra pantalla
  }

  async function elegir(color: string) {
    poner(color);
    setFallo('');
    if (guardando.current) return; // lo guarda la vuelta que sigue: van de a uno, para que quede el último
    guardando.current = true;
    while (ultimo.current !== guardado.current) {
      const este = ultimo.current;
      const respuesta = await mandar('perfil/color', { color: este }, 'PUT');
      if ('datos' in respuesta) guardado.current = este;
      else if (ultimo.current === este) {
        poner(guardado.current);
        setFallo(respuesta.motivo);
      }
    }
    guardando.current = false;
    router.refresh();
  }

  return (
    <fieldset className={estilos.colores}>
      <legend>Tu color</legend>
      <p>Es la luz de toda la app.</p>
      <div>
        {COLORES.map((color) => (
          <label key={color} data-color={color}>
            <input type="radio" name="color" value={color} checked={color === elegido} onChange={() => elegir(color)} />
            <svg aria-hidden="true" width="46" height="46" viewBox="0 0 46 46" fill="none" stroke="var(--luz)">
              <circle cx="23" cy="23" r="17" strokeWidth="12" strokeOpacity="0.25" />
              <circle cx="23" cy="23" r="17" strokeWidth="6" />
              <circle cx="23" cy="23" r="17" stroke="#fff" strokeWidth="1.8" strokeOpacity="0.95" />
            </svg>
            {conMayuscula(color)}
          </label>
        ))}
      </div>
      {fallo && <Aviso {...(fallo === 'conexion' ? AVISOS_DE_SIEMPRE.conexion : AVISOS_DE_SIEMPRE.falla)} />}
    </fieldset>
  );
}
