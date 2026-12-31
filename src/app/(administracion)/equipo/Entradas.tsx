'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { mandar } from '@/app/mandar';
import { SeccionDelPanel } from '@/app/Panel';
import { fechaCorta } from '@/comun/fecha';
import type { EntradaAutorizada } from '@/servidor/entrada';
import { BotonBorde, BotonTexto } from '@/ui/Boton';
import { Confirmar } from '../Confirmar';
import estilos from './Entradas.module.css';

/** Los equipos que leen los pases en la puerta. Acá se deja uno, y se quita si se rompe o se lo llevan. */
export function Entradas({ entradas }: { entradas: EntradaAutorizada[] }) {
  const router = useRouter();
  const [abierta, abrir] = useState<EntradaAutorizada | 'nueva' | null>(null);

  return (
    <SeccionDelPanel
      titulo="Entrada"
      detalle="La tablet o la compu que lee los pases en la puerta"
      accion={<BotonBorde onClick={() => abrir('nueva')}>Usar este equipo</BotonBorde>}
    >
      <ul className={estilos.entradas}>
        {entradas.map((entrada) => (
          <li key={entrada.id}>
            <p>{describir(entrada)}</p>
            <BotonTexto onClick={() => abrir(entrada)} aria-label={`Quitar la entrada: ${describir(entrada)}`}>
              Quitar
            </BotonTexto>
          </li>
        ))}
      </ul>
      {abierta === 'nueva' && (
        <Confirmar
          titulo="Usar este equipo como entrada"
          detalle="Queda solo para leer pases. Tu sesión se cierra acá, así nadie que pase por la puerta puede abrir el panel."
          boton="Dejarlo en la entrada"
          pedir={() => mandar('dispositivos', {})}
          alTerminar={() => window.location.replace('/entrada')}
          alCerrar={() => abrir(null)}
        />
      )}
      {abierta && abierta !== 'nueva' && (
        <Confirmar
          titulo="Quitar esta entrada"
          detalle={`${describir(abierta)}. Deja de leer pases al instante. Para volver a usarla, hay que entrar al panel desde ese equipo.`}
          boton="Quitar"
          pedir={() => mandar(`dispositivos/${abierta.id}`, {}, 'DELETE')}
          alTerminar={() => {
            abrir(null);
            router.refresh();
          }}
          alCerrar={() => abrir(null)}
        />
      )}
    </SeccionDelPanel>
  );
}

const describir = ({ desde, hora, quien }: EntradaAutorizada) => `Desde el ${fechaCorta(desde, { conAnio: true })} a las ${hora}, la autorizó ${quien}`;
