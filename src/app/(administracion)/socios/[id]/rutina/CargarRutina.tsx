'use client';

import { useActionState, useEffect, useRef, useState } from 'react';
import { AVISOS, Formulario } from '@/app/Formulario';
import { mandar } from '@/app/mandar';
import { useAvisoAlSalir } from '@/app/useAvisoAlSalir';
import { type ErroresDeRutina, leerRutina, TOPES } from '@/comun/rutina';
import type { RutinaCargada } from '@/servidor/armar-rutina';
import type { EjercicioDelCatalogo } from '@/servidor/ejercicios';
import { agregarEjercicios, cambiarDia, cambiarEjercicio, DIAS_VACIOS, escribirDias, moverEjercicio, nombreDelDia, sacarEjercicio, sinErrores } from './borrador';
import estilos from './CargarRutina.module.css';
import { DiaPorCargar } from './DiaPorCargar';
import { ElegirEjercicios } from './ElegirEjercicios';
import type { Eleccion } from './ElegirMusculo';

const AVISOS_DE_RUTINA: typeof AVISOS = {
  ...AVISOS,
  ejercicio: { titulo: 'Un ejercicio ya no está disponible', texto: 'Copiá lo que necesites, recargá la página y armala de nuevo.' },
  otra_rutina: { titulo: 'Ya no usa esta rutina', texto: 'Le cargaron otra mientras la corregías, así que no se guardó nada. Volvé a su ficha para verla.' },
};

type Props = {
  socio: { id: string; nombre: string };
  catalogo: EjercicioDelCatalogo[];
  corrige?: RutinaCargada; // la que se corrige. Sin ella, se carga una nueva
  reemplaza?: boolean; // si la nueva va a reemplazar a otra
};

/** Para armar la rutina de un socio, o corregir la que ya usa: cuántos días por semana, y los ejercicios de cada día. Se guarda toda junta. */
export function CargarRutina({ socio, catalogo: delGimnasio, corrige, reemplaza = false }: Props) {
  const volver = `/socios/${socio.id}`;
  const [catalogo, setCatalogo] = useState(delGimnasio); // crece si en el camino suma un ejercicio
  const [cuantos, setCuantos] = useState(corrige?.dias.length ?? 0);
  const [dias, setDias] = useState(corrige ? escribirDias(corrige.dias) : DIAS_VACIOS);
  const [cambiada, setCambiada] = useState(false);
  const [errores, setErrores] = useState<ErroresDeRutina>({});
  const [motivo, setMotivo] = useState<string | null>(null);
  const [eligiendo, setEligiendo] = useState<{ d: number; eleccion: Eleccion | null } | null>(null); // para qué día está eligiendo ejercicios, y de qué músculos
  const formulario = useRef<HTMLFormElement>(null);

  const [guardada, accion, guardando] = useActionState(async () => {
    setMotivo(null);
    const leida = leerRutina(dias.slice(0, cuantos).map((dia) => ({ ...dia, nombre: nombreDelDia(dia, catalogo) })));
    if ('errores' in leida) {
      setErrores(leida.errores);
      const campos = formulario.current?.querySelectorAll<HTMLElement>('[name]') ?? [];
      [...campos].find((campo) => campo.getAttribute('name')! in leida.errores)?.focus();
      return false;
    }
    const ruta = `socios/${socio.id}/rutina`;
    const respuesta = await (corrige ? mandar(ruta, { rutina: corrige.id, ...leida }, 'PUT') : mandar(ruta, leida));
    if ('datos' in respuesta) return true;
    setMotivo(respuesta.motivo);
    return false;
  }, false);

  useAvisoAlSalir(cambiada && !guardada, corrige ? '¿Salir sin guardar los cambios?' : '¿Salir sin guardar la rutina?');
  useEffect(() => {
    if (guardada) window.location.replace(volver); // acá y no al guardar, para que ya no pregunte si quiere salir
  }, [guardada, volver]);

  const ocupado = guardando || guardada;

  /** Cambia los días. Lo que se tocó deja de estar marcado. */
  function cambiar(nuevos: typeof dias, ...lugares: string[]) {
    setDias(nuevos);
    setCambiada(true);
    setErrores(sinErrores(errores, lugares));
  }

  /** Un ejercicio que se sumó o se corrigió desde acá: ya está guardado, aparte de la rutina. */
  function actualizarCatalogo(ejercicio: EjercicioDelCatalogo) {
    const otros = catalogo.filter(({ id }) => id !== ejercicio.id);
    setCatalogo([...otros, ejercicio].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')));
  }

  return (
    <>
      <Formulario
        referencia={formulario}
        accion={accion}
        ocupado={ocupado}
        aviso={motivo && !guardando ? (AVISOS_DE_RUTINA[motivo] ?? AVISOS.falla) : null}
        titulo={corrige ? `Corregir la rutina de ${socio.nombre}` : `Rutina de ${socio.nombre}`}
        boton={corrige ? 'Guardar cambios' : 'Guardar rutina'}
        esperando="Guardando…"
        volver={volver}
        ancho
      >
        {corrige && <p className={estilos.ayuda}>El socio ve los cambios apenas guardás, y sigue por el día que le toca.</p>}
        {reemplaza && <p className={estilos.ayuda}>Va a reemplazar a la que usa hoy, que queda guardada.</p>}
        <fieldset className={estilos.cuantos} aria-describedby="cuantos-abajo">
          <legend>Días por semana</legend>
          <div>
            {Array.from({ length: TOPES.dias }, (_, i) => i + 1).map((cantidad) => (
              <label key={cantidad} data-mal={errores.dias ? true : undefined}>
                <input
                  type="radio"
                  name="dias"
                  value={cantidad}
                  checked={cantidad === cuantos}
                  onChange={() => {
                    if (ocupado) return;
                    setCuantos(cantidad);
                    setCambiada(true);
                    setErrores({});
                  }}
                />
                {cantidad}
              </label>
            ))}
          </div>
          <p id="cuantos-abajo" className={errores.dias ? estilos.error : estilos.ayuda}>
            {errores.dias ?? 'Cada día lleva sus ejercicios. El socio los hace en ese orden, venga el día que venga.'}
          </p>
        </fieldset>
        {dias.slice(0, cuantos).map((dia, d) => (
          <DiaPorCargar
            key={d}
            numero={d}
            dia={dia}
            catalogo={catalogo}
            errores={errores}
            ocupado={ocupado}
            alNombrar={(nombre) => cambiar(cambiarDia(dias, d, { nombre }), `${d}.nombre`)}
            alCambiar={(e, cambios, ...campos) =>
              cambiar(cambiarEjercicio(dias, d, e, cambios), ...(campos.length > 0 ? campos.map((campo) => `${d}.${e}.${campo}`) : [`${d}.${e}`]))
            }
            alMover={(e, a) => cambiar(moverEjercicio(dias, d, e, a), `${d}`)}
            alSacar={(e) => cambiar(sacarEjercicio(dias, d, e), `${d}`)}
            alElegir={(eleccion) => setEligiendo({ d, eleccion })}
          />
        ))}
      </Formulario>
      {eligiendo !== null && (
        <ElegirEjercicios
          titulo={`Ejercicios del día ${eligiendo.d + 1}`}
          primera={eligiendo.eleccion}
          catalogo={catalogo}
          yaEstan={dias[eligiendo.d].ejercicios.map(({ ejercicio }) => ejercicio)}
          alGuardar={actualizarCatalogo}
          alElegir={(ids) => cambiar(agregarEjercicios(dias, eligiendo.d, ids), `${eligiendo.d}.ejercicios`, `${eligiendo.d}.nombre`)}
          alCerrar={() => setEligiendo(null)}
        />
      )}
    </>
  );
}
