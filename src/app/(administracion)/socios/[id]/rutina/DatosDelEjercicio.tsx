'use client';

import { type FormEvent, useState, useTransition } from 'react';
import { AVISOS } from '@/app/Formulario';
import { mandar } from '@/app/mandar';
import { LARGO } from '@/comun/campos';
import { type ErroresDelEjercicio, leerEjercicio } from '@/comun/ejercicio';
import { MUSCULOS, type Musculo, sumarMusculos } from '@/comun/musculos';
import type { EjercicioDelCatalogo } from '@/servidor/ejercicios';
import { Aviso } from '@/ui/Aviso';
import { Boton, BotonTexto } from '@/ui/Boton';
import { Campo } from '@/ui/Campo';
import { Figura } from '@/ui/Figura';
import estilos from './DatosDelEjercicio.module.css';

const LISTA = Object.entries(MUSCULOS) as [Musculo, string][];

type Props = {
  ejercicio?: EjercicioDelCatalogo; // el que se corrige. Sin él, se suma uno
  nombre: string; // con qué nombre arranca uno nuevo
  musculo?: Musculo; // y con qué músculo
  alGuardar: (ejercicio: EjercicioDelCatalogo) => void;
  alVolver: () => void;
};

/** Para sumar un ejercicio propio del gimnasio, o corregirlo: cómo se llama y qué músculos trabaja. */
export function DatosDelEjercicio({ ejercicio, nombre: buscado, musculo, alGuardar, alVolver }: Props) {
  const [nombre, setNombre] = useState(ejercicio?.nombre ?? buscado);
  const [principal, setPrincipal] = useState<Musculo | ''>(ejercicio?.principal ?? musculo ?? '');
  const [secundarios, setSecundarios] = useState<Musculo[]>(ejercicio?.secundarios ?? []);
  const [errores, setErrores] = useState<ErroresDelEjercicio>({});
  const [motivo, setMotivo] = useState<string | null>(null);
  const [guardando, guardar] = useTransition();

  function mandarlo(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const formulario = evento.currentTarget;
    const corregir = (nuevos: ErroresDelEjercicio) => {
      setErrores(nuevos);
      formulario.querySelector<HTMLElement>(`[name=${Object.keys(nuevos)[0]}]`)?.focus();
    };
    setMotivo(null);
    const leido = leerEjercicio({ nombre, principal, secundarios });
    if ('errores' in leido) return corregir(leido.errores);

    guardar(async () => {
      const respuesta = await (ejercicio
        ? mandar<{ id: string }>(`ejercicios/${ejercicio.id}`, leido.ejercicio, 'PUT')
        : mandar<{ id: string }>('ejercicios', leido.ejercicio));
      if ('datos' in respuesta) alGuardar({ ...leido.ejercicio, id: respuesta.datos.id, propio: true });
      else if (respuesta.motivo === 'repetido') corregir({ nombre: 'Ya hay un ejercicio con ese nombre en la lista.' });
      else setMotivo(respuesta.motivo);
    });
  }

  return (
    <form className={estilos.datos} onSubmit={mandarlo} noValidate>
      {ejercicio && <p className={estilos.ayuda}>Los cambios se ven en todas las rutinas que lo usan.</p>}
      <Campo
        name="nombre"
        rotulo="Nombre"
        value={nombre}
        error={errores.nombre}
        onChange={(evento) => {
          setNombre(evento.target.value);
          setErrores({ ...errores, nombre: undefined });
        }}
        readOnly={guardando}
        maxLength={LARGO}
        autoComplete="off"
        autoFocus
      />
      <div className={estilos.principal}>
        <div>
          <label htmlFor="principal">Músculo que más trabaja</label>
          <select
            id="principal"
            name="principal"
            value={principal}
            aria-invalid={Boolean(errores.principal)}
            aria-describedby={errores.principal ? 'principal-abajo' : undefined}
            disabled={guardando}
            onChange={(evento) => {
              setPrincipal(evento.target.value as Musculo);
              setErrores({ ...errores, principal: undefined });
            }}
          >
            <option value="" disabled>
              Elegí uno
            </option>
            {LISTA.map(([musculo, nombre]) => (
              <option key={musculo} value={musculo}>
                {nombre}
              </option>
            ))}
          </select>
          {errores.principal && (
            <p id="principal-abajo" className={estilos.error}>
              {errores.principal}
            </p>
          )}
        </div>
        {principal && <Figura musculos={sumarMusculos([{ series: 1, principal, secundarios: secundarios.filter((musculo) => musculo !== principal) }])} chica />}
      </div>
      <fieldset className={estilos.apoyo} disabled={guardando}>
        <legend>
          También trabaja <small>(opcional)</small>
        </legend>
        {LISTA.filter(([musculo]) => musculo !== principal).map(([musculo, nombre]) => (
          <label key={musculo}>
            <input
              type="checkbox"
              checked={secundarios.includes(musculo)}
              onChange={() => setSecundarios(secundarios.includes(musculo) ? secundarios.filter((otro) => otro !== musculo) : [...secundarios, musculo])}
            />
            {nombre}
          </label>
        ))}
      </fieldset>
      {motivo && !guardando && <Aviso {...(AVISOS[motivo] ?? AVISOS.falla)} />}
      <div>
        <Boton type="submit" disabled={guardando}>
          {guardando ? 'Guardando…' : 'Guardar ejercicio'}
        </Boton>
        <BotonTexto disabled={guardando} onClick={alVolver}>
          Volver a la lista
        </BotonTexto>
      </div>
    </form>
  );
}
