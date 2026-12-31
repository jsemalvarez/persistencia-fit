'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { AVISOS } from '@/app/Formulario';
import { mandar } from '@/app/mandar';
import { fechaCorta } from '@/comun/fecha';
import type { EntradaAutorizada } from '@/servidor/entrada';
import { Aviso } from '@/ui/Aviso';
import { Boton, BotonBorde, BotonTexto } from '@/ui/Boton';
import { HojaConCruz } from '../HojaConCruz';
import estilos from './Entradas.module.css';

/** Los equipos que leen los pases en la puerta. Acá se deja uno, y se quita si se rompe o se lo llevan. */
export function Entradas({ entradas }: { entradas: EntradaAutorizada[] }) {
  const router = useRouter();
  const [abierta, abrir] = useState<EntradaAutorizada | 'nueva' | null>(null);

  return (
    <section className={estilos.entradas}>
      <div className={estilos.titulo}>
        <div>
          <h2>Entrada</h2>
          <p>La tablet o la compu que lee los pases en la puerta</p>
        </div>
        <BotonBorde onClick={() => abrir('nueva')}>Usar este equipo</BotonBorde>
      </div>
      <ul>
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
    </section>
  );
}

const describir = ({ desde, hora, quien }: EntradaAutorizada) => `Desde el ${fechaCorta(desde, { conAnio: true })} a las ${hora}, la autorizó ${quien}`;

type Props = { titulo: string; detalle: string; boton: string; pedir: () => ReturnType<typeof mandar>; alTerminar: () => void; alCerrar: () => void };

function Confirmar({ titulo, detalle, boton, pedir, alTerminar, alCerrar }: Props) {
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
