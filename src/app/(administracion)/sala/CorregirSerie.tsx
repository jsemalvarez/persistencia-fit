import { type MouseEvent, useState } from 'react';
import { comoSeEscribe, type Escrito, PesoYReps } from '@/app/PesoYReps';
import { type ErroresDeSerie, leerSerie, type SerieGuardada } from '@/comun/entrenamiento';
import { Aviso } from '@/ui/Aviso';
import { Boton } from '@/ui/Boton';
import { HojaConCruz } from '../HojaConCruz';
import estilos from '../HojaConCruz.module.css';
import { useGuardar } from '../useGuardar';

const AVISOS = {
  no_existe: { titulo: 'Esa serie ya no está', texto: 'La deshicieron desde el celular. Cerrá para ver cómo quedó.' },
};

/** La serie que se va a corregir, como estaba al tocarla. */
export type PorCorregir = { serie: SerieGuardada; numero: number; ejercicio: string };

type Props = PorCorregir & { alGuardar: (corregida: SerieGuardada) => void; alCerrar: () => void };

/** El peso y las repeticiones que marcó el socio, para arreglarlos. */
export function CorregirSerie({ serie, numero, ejercicio, alGuardar, alCerrar }: Props) {
  const [escrito, setEscrito] = useState(() => comoSeEscribe(serie));
  const [errores, setErrores] = useState<ErroresDeSerie>({});
  const { esperando, guardar, aviso } = useGuardar(`sala/series/${serie.id}`, AVISOS);

  function anotar(campo: keyof Escrito, valor: string) {
    setEscrito({ ...escrito, [campo]: valor });
    setErrores({ ...errores, [campo]: undefined });
  }

  function corregir(evento: MouseEvent) {
    const leida = leerSerie(escrito);
    if ('errores' in leida) return setErrores(leida.errores);
    const { reps, peso } = leida.serie;
    const cambio = reps !== serie.reps || peso !== serie.peso;
    guardar(evento, cambio ? leida.serie : null, () => alGuardar({ ...serie, reps, peso }));
  }

  return (
    <HojaConCruz titulo={`Corregir la serie ${numero}`} detalle={ejercicio} alCerrar={alCerrar}>
      <PesoYReps escrito={escrito} errores={errores} alAnotar={anotar} />
      <div className={estilos.accion}>
        <Boton type="button" onClick={corregir} disabled={esperando}>
          Guardar
        </Boton>
        {aviso && <Aviso {...aviso} />}
      </div>
    </HojaConCruz>
  );
}
