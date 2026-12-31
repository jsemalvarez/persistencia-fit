import type { MouseEvent } from 'react';
import type { Ficha } from '@/comun/sala';
import { Aviso } from '@/ui/Aviso';
import { Boton, BotonBorde } from '@/ui/Boton';
import estilos from '../HojaConCruz.module.css';
import { useGuardar } from '../useGuardar';

const AVISOS = {
  no_existe: { titulo: 'Ya no tiene ese ejercicio', texto: 'Se lo cambiaron mientras tanto. Cerrá para ver cómo quedó.' },
  ya_la_hizo: { titulo: 'Mientras tanto siguió entrenando', texto: 'Eso ya lo hizo. Cerrá para ver por dónde va.' },
  rutina: { titulo: 'Su rutina cambió', texto: 'Ese ejercicio ya no está ahí. Podés guardarlo solo por hoy.' },
  ya_esta: { titulo: 'Ese ejercicio ya está en el día', texto: 'Elegí otro.' },
  ejercicio: { titulo: 'Ese ejercicio ya no está en la lista', texto: 'Elegí otro.' },
};

type Props = {
  ruta: string;
  ficha: Ficha; // como estaba al abrir la hoja
  enSuRutina: boolean; // si ahí se puede
  falta?: boolean; // todavía no eligió
  leer: () => object | null; // lo que se manda. Si está mal, nada
  alGuardar: (siempre: boolean) => void;
};

/** Solo por hoy, o también en su rutina. Si ya hizo todas las series, para hoy no queda nada que cambiar. */
export function GuardarCambio({ ruta, ficha: { sesion, ejercicio, series, hechas }, enSuRutina, falta = false, leer, alGuardar }: Props) {
  const { esperando, guardar, aviso } = useGuardar(ruta, AVISOS);
  const hoy = hechas.length < series.length;

  const al = (siempre: boolean) => (evento: MouseEvent) => {
    const datos = leer();
    if (datos) guardar(evento, { sesion, ejercicio, siempre, ...datos }, () => alGuardar(siempre));
  };
  const Segundo = hoy ? BotonBorde : Boton;

  return (
    <div className={estilos.accion} data-falta={falta || undefined}>
      {hoy && (
        <Boton type="button" onClick={al(false)} disabled={esperando || falta}>
          Guardar solo por hoy
        </Boton>
      )}
      {enSuRutina && (
        <Segundo type="button" onClick={al(true)} disabled={esperando || falta}>
          Guardar en su rutina
        </Segundo>
      )}
      {aviso && <Aviso {...aviso} />}
    </div>
  );
}
