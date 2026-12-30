'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { type Descanso, describirDescanso } from '@/comun/entrenamiento';
import { contar, enUnaFrase } from '@/comun/texto';
import type { Rutina } from '@/servidor/rutina';
import { Aviso } from '@/ui/Aviso';
import { Boton, BotonBorde, BotonTexto, EnlaceBoton, EnlacePrincipal } from '@/ui/Boton';
import { Hoja } from '@/ui/Hoja';
import estilos from './page.module.css';
import { useDescanso } from './useDescanso';
import { usePedido } from './usePedido';

/** El descanso sigue corriendo aunque haya vuelto a la lista. */
function Descansando({ descanso }: { descanso: Descanso | null }) {
  const queda = useDescanso(descanso);
  if (queda === null) return null;
  return (
    <p role="timer" className={estilos.descanso} data-contraste={queda < 0 || undefined}>
      {queda < 0 ? 'Te pasaste' : 'Descanso'} <strong>{describirDescanso(queda)}</strong>
    </p>
  );
}

/** Lo que puede hacer con el día que está mirando. Con un entrenamiento abierto, siempre es seguirlo o terminarlo. */
export function Acciones({ rutina, mirado }: { rutina: Rutina; mirado: number }) {
  const { dias, toca, hoy, loDeHoy, enCurso } = rutina;
  const router = useRouter();
  const { esperando, pedir, terminar, aviso } = usePedido();
  const [confirmando, setConfirmando] = useState(false);

  if (!enCurso) {
    const { id, ejercicios, hecho } = dias[mirado];
    if (ejercicios.length === 0) return null;
    const empezar = () => pedir('', { dia: id }, () => router.push(`/rutina/${ejercicios[0].id}`));
    const otro = hecho === hoy ? 'Hacerlo de nuevo' : 'Hacer este día hoy';
    if (loDeHoy) {
      return (
        <>
          <div className={estilos.accion}>
            {aviso && <Aviso {...aviso} />}
            <EnlaceBoton href={`/rutina/resumen/${loDeHoy}`}>Ver lo de hoy</EnlaceBoton>
          </div>
          <div className={estilos.salida}>
            <BotonTexto onClick={empezar} disabled={esperando}>
              {otro}
            </BotonTexto>
          </div>
        </>
      );
    }
    return (
      <div className={estilos.accion}>
        {aviso && <Aviso {...aviso} />}
        {mirado === toca ? (
          <Boton type="button" onClick={empezar} disabled={esperando}>
            Empezar
          </Boton>
        ) : (
          <BotonBorde onClick={empezar} disabled={esperando}>
            {otro}
          </BotonBorde>
        )}
      </div>
    );
  }

  const { ejercicios } = dias[enCurso.dia];
  const sigue = enCurso.sigue === null ? null : ejercicios[enCurso.sigue];
  const faltan = ejercicios.reduce((suma, { series }, i) => suma + Math.max(0, series.length - enCurso.hechas[i]), 0);
  const empezo = enCurso.hechas.some((cuantas) => cuantas > 0);

  return (
    <>
      <div className={estilos.accion}>
        {aviso && <Aviso {...aviso} />}
        {sigue && <Descansando descanso={enCurso.descanso} />}
        {sigue ? (
          <EnlacePrincipal href={`/rutina/${sigue.id}`}>
            {empezo ? 'Seguir' : 'Empezar'} con {enUnaFrase(sigue.nombre)}
          </EnlacePrincipal>
        ) : (
          <Boton type="button" onClick={terminar} disabled={esperando}>
            Terminar el entrenamiento
          </Boton>
        )}
      </div>
      {sigue && (
        <div className={estilos.salida}>
          {/* Sin ninguna serie hecha no hay nada que perder: no pregunta. */}
          <BotonTexto onClick={empezo ? () => setConfirmando(true) : terminar} disabled={esperando}>
            {empezo ? 'Terminar el entrenamiento' : 'Cancelar'}
          </BotonTexto>
        </div>
      )}
      {confirmando && (
        <Hoja titulo="¿Terminás acá?" alCerrar={() => setConfirmando(false)}>
          <p className={estilos.pregunta}>
            {faltan === 1 ? 'Te queda 1 serie' : `Te quedan ${contar(faltan, 'serie')}`} de hoy. Lo que hiciste ya está guardado.
          </p>
          <form method="dialog" className={estilos.respuestas}>
            <Boton onClick={terminar}>Terminar</Boton>
            <button className={estilos.seguir}>Seguir entrenando</button>
          </form>
        </Hoja>
      )}
    </>
  );
}
