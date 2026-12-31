'use client';

import { type ReactNode, useState } from 'react';
import { crearBusqueda } from '@/comun/texto';
import type { Socio } from '@/servidor/socios';
import { Buscador } from '@/ui/Buscador';
import { Lista } from '../Lista';
import estilos from './ListaConBuscador.module.css';

type Props<S> = { gente: S[]; rotulo: string; children: (persona: S) => ReactNode };

/** Una lista de socios con un buscador arriba. Llegan todos juntos, así cambia con cada letra sin esperar al servidor. */
export function ListaConBuscador<S extends Socio>({ gente, rotulo, children }: Props<S>) {
  const [buscado, buscar] = useState('');
  const coincide = crearBusqueda(buscado);
  const encontrados = gente.filter(({ nombre, apellido, correo }) => coincide(`${apellido} ${nombre} ${correo ?? ''}`));

  return (
    <>
      <div className={estilos.buscador}>
        <Buscador rotulo={rotulo} ejemplo="Buscar por nombre o correo" buscado={buscado} alBuscar={buscar} />
      </div>
      <p role="status" className={estilos.cuantos}>
        {buscado.trim() && decir(encontrados.length)}
      </p>
      <Lista>{encontrados.map(children)}</Lista>
    </>
  );
}

const decir = (cuantos: number) => (cuantos === 0 ? 'No hay ninguno con ese nombre o correo.' : `${cuantos} ${cuantos === 1 ? 'encontrado' : 'encontrados'}`);
