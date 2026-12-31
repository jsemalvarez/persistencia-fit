'use client';

import { useState, useTransition } from 'react';
import { AVISOS } from '@/app/Formulario';
import type { mandar } from '@/app/mandar';
import { Aviso } from '@/ui/Aviso';
import { Boton } from '@/ui/Boton';
import { HojaConCruz } from './HojaConCruz';

type Props = { titulo: string; detalle: string; boton: string; pedir: () => ReturnType<typeof mandar>; alTerminar: () => void; alCerrar: () => void };

/** Una hoja que dice qué va a pasar antes de hacerlo. Si falla queda abierta y lo explica. */
export function Confirmar({ titulo, detalle, boton, pedir, alTerminar, alCerrar }: Props) {
  const [esperando, esperar] = useTransition();
  const [motivo, setMotivo] = useState('');

  const confirmar = () =>
    esperar(async () => {
      const respuesta = await pedir();
      if ('datos' in respuesta) alTerminar();
      else setMotivo(respuesta.motivo);
    });

  return (
    <HojaConCruz titulo={titulo} detalle={detalle} alCerrar={alCerrar}>
      {motivo && !esperando && <Aviso {...(AVISOS[motivo] ?? AVISOS.falla)} />}
      <Boton onClick={confirmar} disabled={esperando}>
        {boton}
      </Boton>
    </HojaConCruz>
  );
}
