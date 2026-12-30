'use client';

import { Aviso } from '@/ui/Aviso';
import { Boton } from '@/ui/Boton';
import { usePedido } from './rutina/usePedido';

/** Cierra el entrenamiento desde el Inicio, cuando ya hizo todas las series. */
export function Terminar() {
  const { esperando, terminar, aviso } = usePedido();
  return (
    <>
      {aviso && <Aviso {...aviso} />}
      <Boton type="button" onClick={terminar} disabled={esperando}>
        Terminar
      </Boton>
    </>
  );
}
