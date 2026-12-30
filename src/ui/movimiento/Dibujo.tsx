import type { ComponentProps } from 'react';
import type { MusculoTrabajado } from '@/comun/musculos';
import { curva, DETALLES, MUSCULOS_DE_PERFIL, type Parte, PIEL, type Punto } from './cuerpo';
import estilos from './Dibujo.module.css';
import type { Movimiento, Postura } from './movimientos';

const BRAZOS: Parte[] = ['brazo', 'antebrazo', 'puno'];

export const ubicar = ([[x, y], grados]: Postura[string]) => `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${grados.toFixed(1)})`;

type Datos = { movimiento: Movimiento; musculos: MusculoTrabajado[]; chico?: boolean };

/**
 * Una persona de perfil en la posición final del ejercicio, con los músculos que trabaja encendidos.
 * Chico es para una lista: va sin lo que a ese tamaño no se distingue.
 */
export function Dibujo({ movimiento, musculos, chico, ...svg }: Datos & Omit<ComponentProps<'svg'>, 'className' | 'viewBox'>) {
  const { recorte, recorteChico, pies, otraPierna, largoDelBrazo, detras, delante } = movimiento;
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
        if (chico && !trabaja) return [];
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
      {!chico && DETALLES[parte]?.map((d) => <path key={d} d={d} className={estilos.detalle} />)}
    </g>
  );
  const equipo = (piezas: Movimiento['detras']) =>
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
    <svg {...svg} viewBox={(chico ? recorteChico : recorte).join(' ')} className={chico ? `${estilos.dibujo} ${estilos.chico}` : estilos.dibujo}>
      {!chico && (
        <>
          <path d="M-1000 18H1000" className={estilos.reflejo} />
          <path d="M-1000 18H1000" className={estilos.piso} />
          <g transform={`translate(${otraPierna.join(' ')})`} className={estilos.lejos}>
            {pierna.map(borde)}
            {pierna.map(piel)}
          </g>
        </>
      )}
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
