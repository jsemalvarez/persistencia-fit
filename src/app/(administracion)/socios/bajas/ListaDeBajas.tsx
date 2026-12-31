'use client';

import { useState } from 'react';
import { fechaCorta } from '@/comun/fecha';
import type { DadoDeBaja } from '@/servidor/socios';
import { Renglon } from '../../Lista';
import { DarDeAlta } from '../DarDeAlta';
import { ListaConBuscador } from '../ListaConBuscador';

const dia = (fecha: string) => fechaCorta(fecha, { conAnio: true });

/** Los dados de baja, primero los últimos. Al tocar uno se lo da de alta. */
export function ListaDeBajas({ bajas }: { bajas: DadoDeBaja[] }) {
  const [tocado, tocar] = useState<DadoDeBaja | null>(null);

  return (
    <>
      <ListaConBuscador gente={bajas} rotulo="Buscar entre los dados de baja">
        {(baja) => (
          <Renglon
            key={baja.id}
            id={baja.id}
            alTocar={() => tocar(baja)}
            titulo={`${baja.apellido}, ${baja.nombre}`}
            detalle={baja.correo ?? 'Sin correo'}
            etiqueta={dia(baja.desde)}
          />
        )}
      </ListaConBuscador>
      {tocado && (
        <DarDeAlta
          id={tocado.id}
          titulo={`¿Dar de alta a ${tocado.nombre} ${tocado.apellido}?`}
          detalle={`La baja la hizo ${tocado.quien} el ${dia(tocado.desde)}.`}
          alCerrar={() => tocar(null)}
        />
      )}
    </>
  );
}
