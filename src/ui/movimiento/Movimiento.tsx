'use client';

import { useLayoutEffect, useRef } from 'react';
import { type MusculoTrabajado, nombrarMusculos } from '@/comun/musculos';
import { Dibujo, ubicar } from './Dibujo';
import { avanzar, type Movimiento as Datos, REPETICION } from './movimientos';

/** El dibujo de un ejercicio, haciéndolo. Repite el movimiento sin parar. */
export function Movimiento({ movimiento, ejercicio, musculos }: { movimiento: Datos; ejercicio: string; musculos: MusculoTrabajado[] }) {
  const dibujo = useRef<SVGSVGElement>(null);

  // Antes de que se vea, para que no aparezca un instante en la posición final.
  useLayoutEffect(() => {
    // Si el celular pide menos movimiento, queda quieta en la posición final, que es como está dibujada.
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const partes = [...dibujo.current!.querySelectorAll<SVGGElement>('[data-parte]')];
    const inicio = performance.now();
    let cuadro = 0;
    const mover = (ahora: number) => {
      const postura = movimiento.postura(avanzar(((ahora - inicio) / REPETICION) % 1, movimiento.ritmo));
      for (const parte of partes) parte.setAttribute('transform', ubicar(postura[parte.dataset.parte!]));
      cuadro = requestAnimationFrame(mover);
    };
    mover(inicio);
    return () => cancelAnimationFrame(cuadro);
  }, [movimiento]);

  return (
    <Dibujo
      ref={dibujo}
      movimiento={movimiento}
      musculos={musculos}
      role="img"
      aria-label={`Una persona haciendo ${ejercicio.toLowerCase()}. Encendidos: ${nombrarMusculos(musculos)}.`}
    />
  );
}
