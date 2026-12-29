'use client';

import { useLayoutEffect, useRef } from 'react';
import { type MusculoTrabajado, nombrarMusculos } from '@/comun/musculos';
import { curva, DETALLES, MUSCULOS_DE_PERFIL, type Parte, PIEL, type Punto } from './cuerpo';
import { avanzar, type Movimiento as Datos, type Postura, REPETICION } from './movimientos';
import estilos from './Movimiento.module.css';

const BRAZOS: Parte[] = ['brazo', 'antebrazo', 'puno'];

const ubicar = ([[x, y], grados]: Postura[string]) => `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${grados.toFixed(1)})`;

/** Una persona de perfil haciendo el ejercicio, con los músculos que trabaja encendidos. Repite el movimiento sin parar. */
export function Movimiento({ movimiento, ejercicio, musculos }: { movimiento: Datos; ejercicio: string; musculos: MusculoTrabajado[] }) {
  const { recorte, pies, otraPierna, largoDelBrazo, detras, delante } = movimiento;
  const dibujo = useRef<SVGSVGElement>(null);

  // Antes de que se vea, para que no aparezca un instante en la posición final.
  useLayoutEffect(() => {
    // Si el celular pide menos movimiento, queda quieta en la posición final, que es como se dibuja abajo.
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

  const final = movimiento.postura(1);
  const largo = (parte: Parte) => (parte === 'brazo' || parte === 'antebrazo' ? largoDelBrazo : 1);
  const contorno = (parte: Parte, forma: Punto[] = PIEL[parte]) => curva(forma.map(([x, y]) => [x, y * largo(parte)]));

  const borde = (parte: Parte) => (
    <g key={`${parte}-borde`} data-parte={parte} transform={ubicar(final[parte])}>
      <path d={contorno(parte)} className={estilos.borde} />
    </g>
  );
  const piel = (parte: Parte) => (
    <g key={`${parte}-piel`} data-parte={parte} transform={ubicar(final[parte])}>
      <path d={contorno(parte)} className={estilos.piel} />
    </g>
  );
  const interior = (parte: Parte) => (
    <g key={`${parte}-interior`} data-parte={parte} transform={ubicar(final[parte])}>
      {Object.entries(MUSCULOS_DE_PERFIL[parte] ?? {}).flatMap(([nombre, formas]) => {
        const trabaja = musculos.find(({ musculo }) => musculo === nombre);
        return formas.map((forma, i) => {
          const d = contorno(parte, forma);
          if (!trabaja) return <path key={`${nombre}-${i}`} d={d} className={estilos.musculo} />;
          if (trabaja.series === 0) return <path key={`${nombre}-${i}`} d={d} className={estilos.apoyo} />;
          return (
            <g key={`${nombre}-${i}`} className={estilos.principal}>
              <path d={d} strokeWidth="11" strokeOpacity="0.16" />
              <path d={d} strokeWidth="6" strokeOpacity="0.3" />
              <path d={d} />
            </g>
          );
        });
      })}
      {DETALLES[parte]?.map((d) => (
        <path key={d} d={d} className={estilos.detalle} />
      ))}
    </g>
  );
  const equipo = (piezas: Datos['detras']) =>
    piezas.map(({ parte, trazos }) => (
      <g key={parte} data-parte={parte} transform={ubicar(final[parte])}>
        {trazos.map(([tipo, d]) => (
          <path key={d} d={d} className={estilos[tipo]} />
        ))}
      </g>
    ));

  // De atrás para adelante. Los bordes van todos juntos y la piel los tapa: así no se ve dónde se une cada parte.
  const pierna: Parte[] = [...pies, 'pierna', 'muslo'];
  const cuerpo: Parte[] = ['cabeza', 'cuello', 'torso', ...pies, 'pierna'];
  return (
    <svg
      ref={dibujo}
      role="img"
      aria-label={`Una persona haciendo ${ejercicio.toLowerCase()}. Encendidos: ${nombrarMusculos(musculos)}.`}
      viewBox={recorte.join(' ')}
      className={estilos.dibujo}
    >
      <path d="M-1000 18H1000" className={estilos.reflejo} />
      <path d="M-1000 18H1000" className={estilos.piso} />
      <g transform={`translate(${otraPierna.join(' ')})`} className={estilos.lejos}>
        {pierna.map(borde)}
        {pierna.map(piel)}
      </g>
      {equipo(detras)}
      {[...cuerpo, 'gluteo' as const, 'muslo' as const].map(borde)}
      {cuerpo.flatMap((parte) => [piel(parte), interior(parte)])}
      {[piel('gluteo'), piel('muslo'), interior('gluteo'), interior('muslo')]}
      {BRAZOS.map(borde)}
      {BRAZOS.flatMap((parte) => [piel(parte), interior(parte)])}
      {equipo(delante)}
    </svg>
  );
}
