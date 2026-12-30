import { MUSCULOS, type Musculo, type MusculoTrabajado, type Zona, ZONAS } from '@/comun/musculos';
import { conMayuscula } from '@/comun/texto';
import { Figura } from '@/ui/Figura';
import estilos from './ElegirMusculo.module.css';

/** De qué ver los ejercicios: un músculo que tocó en la figura, o todos los de una zona. */
export type Eleccion = { nombre: string; musculos: Musculo[] };

type Props = {
  trabajados: MusculoTrabajado[];
  elegida?: Eleccion | null; // la que está viendo. Sin ella, tocar abre la lista
  ocupado?: boolean;
  alElegir: (eleccion: Eleccion) => void;
};

/** La figura para tocar un músculo y, abajo, las zonas: con el dedo hay músculos difíciles de acertar, y con el teclado no se puede. */
export function ElegirMusculo({ trabajados, elegida, ocupado = false, alElegir }: Props) {
  const abre = elegida === undefined;
  return (
    <div className={estilos.elegir}>
      <Figura
        musculos={trabajados}
        marcados={elegida?.musculos}
        alTocar={ocupado ? undefined : (musculo) => alElegir({ nombre: conMayuscula(MUSCULOS[musculo]), musculos: [musculo] })}
      />
      <div role="group" aria-label="Ver los ejercicios de una zona" className={estilos.zonas}>
        {(Object.entries(ZONAS) as [Zona, Musculo[]][]).map(([zona, musculos]) => (
          <button
            key={zona}
            type="button"
            aria-haspopup={abre ? 'dialog' : undefined}
            aria-pressed={abre ? undefined : elegida?.musculos.join() === musculos.join()}
            disabled={ocupado}
            onClick={() => alElegir({ nombre: conMayuscula(zona), musculos })}
          >
            {conMayuscula(zona)}
          </button>
        ))}
      </div>
    </div>
  );
}
