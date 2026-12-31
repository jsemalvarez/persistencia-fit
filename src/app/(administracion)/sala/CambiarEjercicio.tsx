import { useEffect, useState } from 'react';
import { AVISOS_DE_SIEMPRE, traer } from '@/app/mandar';
import { MUSCULOS } from '@/comun/musculos';
import type { Ficha, Reemplazos } from '@/comun/sala';
import { Aviso, type DatosAviso } from '@/ui/Aviso';
import estilos from './CambiarEjercicio.module.css';
import { GuardarCambio } from './GuardarCambio';
import { HojaConCruz } from '../HojaConCruz';

const AVISOS: Record<string, DatosAviso> = {
  ...AVISOS_DE_SIEMPRE,
  conexion: { ...AVISOS_DE_SIEMPRE.conexion, texto: 'Cerrá y probá de nuevo cuando tengas internet.' },
  no_existe: { titulo: 'Ya no tiene ese ejercicio', texto: 'Cerrá para ver cómo quedó.' },
};

type Props = { ficha: Ficha; alGuardar: (siempre: boolean, nuevo: string) => void; alCerrar: () => void };

/** Otro ejercicio para las series que le faltan, de los que más trabajan el mismo músculo. */
export function CambiarEjercicio({ ficha, alGuardar, alCerrar }: Props) {
  const { sesion, ejercicio } = ficha;
  const [opciones, setOpciones] = useState<Reemplazos | null>(null);
  const [motivo, setMotivo] = useState('');
  const [nuevo, setNuevo] = useState('');

  useEffect(() => {
    let sirve = true;
    traer<Reemplazos>(`sala/ejercicio?${new URLSearchParams({ sesion, ejercicio })}`).then((respuesta) => {
      if (!sirve) return;
      if ('datos' in respuesta) setOpciones(respuesta.datos);
      else setMotivo(respuesta.motivo);
    });
    return () => {
      sirve = false;
    };
  }, [sesion, ejercicio]);

  const musculo = opciones && MUSCULOS[opciones.musculo];
  return (
    <HojaConCruz titulo="Cambiar ejercicio" detalle={musculo ? `También trabajan ${musculo}` : 'Con cuál se puede cambiar'} alCerrar={alCerrar}>
      {motivo ? (
        <Aviso {...(AVISOS[motivo] ?? AVISOS.falla)} />
      ) : opciones?.ejercicios.length === 0 ? (
        <p>No hay otro de {musculo} en la lista de ejercicios.</p>
      ) : (
        <>
          <fieldset className={estilos.opciones} aria-label="Ejercicios" aria-busy={!opciones}>
            {opciones
              ? opciones.ejercicios.map(({ id, nombre, tenia }) => (
                  <label key={id}>
                    <input type="radio" name="ejercicio" checked={id === nuevo} onChange={() => setNuevo(id)} />
                    <span>{nombre}</span>
                    {tenia && <small>El que tenía</small>}
                  </label>
                ))
              : [1, 2, 3, 4].map((lugar) => <div key={lugar} />)}
          </fieldset>
          <GuardarCambio
            ruta="sala/ejercicio"
            ficha={ficha}
            enSuRutina={ficha.enSuRutina.ejercicio}
            falta={!nuevo}
            leer={() => ({ nuevo })}
            alGuardar={(siempre) => alGuardar(siempre, nuevo)}
          />
        </>
      )}
    </HojaConCruz>
  );
}
