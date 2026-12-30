import { MUSCULOS, type Musculo, nombrarMusculos, type MusculoTrabajado } from '@/comun/musculos';
import dibujo from './figura.svg';
import estilos from './Figura.module.css';

const LADOS = [
  { id: 'frente', recorte: '40 125 645 1228' },
  { id: 'atras', recorte: '764 125 645 1228' },
];
const LUZ_DE_APOYO = 0.15;
const LUZ_MINIMA = 0.35; // para que el que menos series tiene no se confunda con uno de apoyo

const TODOS = Object.keys(MUSCULOS) as Musculo[];

type Props = {
  musculos: MusculoTrabajado[]; // los que van encendidos
  chica?: boolean;
  marcados?: Musculo[]; // llevan el borde más fuerte
  alTocar?: (musculo: Musculo) => void; // solo con el dedo o el mouse: al lado tiene que haber botones que hagan lo mismo
};

/** El cuerpo de frente y de espalda. A más series, más brillo; los músculos de apoyo se ven tenues. */
export function Figura({ musculos, chica = false, marcados = [], alTocar }: Props) {
  const tope = Math.max(...musculos.map(({ series }) => series));
  const encendidos = musculos.length > 0 ? ` Encendidos: ${nombrarMusculos(musculos)}.` : '';
  return (
    <div role="img" aria-label={`Figura de frente y de espalda.${encendidos}`} className={chica ? `${estilos.figura} ${estilos.chica}` : estilos.figura}>
      {LADOS.map(({ id, recorte }) => (
        <svg key={id} aria-hidden="true" viewBox={recorte} strokeWidth={chica ? 5 : 4}>
          <use href={`${dibujo.src}#${id}`} fill="var(--cuerpo)" stroke="var(--luz)" strokeOpacity="0.5" />
          {/* El músculo que no se ve de este lado no está en el dibujo, y no aparece nada. */}
          {musculos.map(({ musculo, series }) => {
            const luz = series > 0 ? LUZ_MINIMA + (1 - LUZ_MINIMA) * (series / tope) : LUZ_DE_APOYO;
            return (
              <use
                key={musculo}
                href={`${dibujo.src}#${id}-${musculo}`}
                fill="var(--luz)"
                fillOpacity={0.1 + 0.75 * luz}
                stroke="#fff"
                strokeOpacity={0.25 + 0.65 * luz}
              />
            );
          })}
          {marcados.map((musculo) => (
            <use key={musculo} href={`${dibujo.src}#${id}-${musculo}`} fill="var(--luz)" fillOpacity="0.25" stroke="#fff" strokeWidth="9" />
          ))}
          {/* Abajo, cada músculo con un borde ancho que no se ve, para acertarle con el dedo. Arriba, su forma justa: si dos bordes se pisan, manda esa. */}
          {alTocar &&
            [estilos.borde, estilos.justo].map((capa) => (
              <g key={capa} className={capa}>
                {TODOS.map((musculo) => (
                  <use key={musculo} href={`${dibujo.src}#${id}-${musculo}`} onClick={() => alTocar(musculo)} />
                ))}
              </g>
            ))}
        </svg>
      ))}
    </div>
  );
}
