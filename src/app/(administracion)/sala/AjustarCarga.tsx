import { useState } from 'react';
import { comoSeEscribe } from '@/app/PesoYReps';
import { faltanIguales, leerCarga, proponerSerie } from '@/comun/entrenamiento';
import { TOPES } from '@/comun/rutina';
import type { Ficha } from '@/comun/sala';
import { Contador } from '@/ui/Contador';
import { GuardarCambio } from './GuardarCambio';
import { HojaConCruz } from '../HojaConCruz';

type Props = { nombre: string; ficha: Ficha; alGuardar: (siempre: boolean) => void; alCerrar: () => void };

/** La carga de las series que le faltan. Arranca con la que le toca ahora. Si son distintas entre sí, es solo la de la que sigue. */
export function AjustarCarga({ nombre, ficha, alGuardar, alCerrar }: Props) {
  const { series, hechas, ultima } = ficha;
  const numero = Math.min(hechas.length + 1, series.length);
  const [peso, setPeso] = useState(() => comoSeEscribe(proponerSerie(series, hechas, ultima)).peso);
  const [error, setError] = useState<string>();

  function leer() {
    const leida = leerCarga(peso);
    if ('peso' in leida) return { numero, peso: leida.peso };
    setError(leida.error);
    return null;
  }

  return (
    <HojaConCruz titulo="Carga sugerida" detalle={faltanIguales(series, hechas) ? nombre : `${nombre}, serie ${numero}`} alCerrar={alCerrar}>
      <Contador
        rotulo="Peso en kg"
        valor={peso}
        paso={2.5}
        minimo={0}
        maximo={TOPES.peso}
        menos="Bajar 2,5 kg"
        mas="Subir 2,5 kg"
        error={error}
        alCambiar={(valor) => {
          setPeso(valor);
          setError(undefined);
        }}
      />
      <GuardarCambio ruta="sala/carga" ficha={ficha} enSuRutina={ficha.enSuRutina.carga} leer={leer} alGuardar={alGuardar} />
    </HojaConCruz>
  );
}
