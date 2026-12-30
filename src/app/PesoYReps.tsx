import { type ErroresDeSerie, type SerieHecha } from '@/comun/entrenamiento';
import { TOPES } from '@/comun/rutina';
import { Contador } from '@/ui/Contador';
import estilos from './PesoYReps.module.css';

/** El peso y las repeticiones, como están escritos en los campos. */
export type Escrito = { peso: string; reps: string };

/** Una serie, como se escribe en los campos. Sin peso se ve un cero. */
export const comoSeEscribe = ({ reps, peso }: SerieHecha): Escrito => ({ reps: String(reps), peso: (peso ?? 0).toLocaleString('es-AR') });

type Props = { escrito: Escrito; errores: ErroresDeSerie; alAnotar: (campo: keyof Escrito, valor: string) => void };

/** Los dos números de una serie. */
export const PesoYReps = ({ escrito, errores, alAnotar }: Props) => (
  <div className={estilos.numeros}>
    <Contador
      rotulo="Peso en kg"
      valor={escrito.peso}
      paso={2.5}
      minimo={0}
      maximo={TOPES.peso}
      menos="Bajar 2,5 kg"
      mas="Subir 2,5 kg"
      error={errores.peso}
      alCambiar={(valor) => alAnotar('peso', valor)}
    />
    <Contador
      rotulo="Repeticiones"
      valor={escrito.reps}
      paso={1}
      minimo={1}
      maximo={TOPES.reps}
      menos="Una repetición menos"
      mas="Una repetición más"
      error={errores.reps}
      alCambiar={(valor) => alAnotar('reps', valor)}
    />
  </div>
);
