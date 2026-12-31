'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { AVISOS } from '@/app/Formulario';
import type { DiaDeEntradas } from '@/comun/entrada';
import { diaConNumero } from '@/comun/fecha';
import { conMayuscula } from '@/comun/texto';
import { Aviso } from '@/ui/Aviso';
import { Boton } from '@/ui/Boton';
import { Oculto } from '@/ui/Oculto';
import { HojaConCruz } from '../../HojaConCruz';
import hoja from '../../HojaConCruz.module.css';
import { useGuardar } from '../../useGuardar';
import estilos from './Entradas.module.css';

const CAMBIARON = {
  no_existe: { titulo: 'Esa entrada ya no está', texto: 'Cerrá para ver cómo quedó.' },
  fecha: { titulo: 'Ese día ya no se puede cargar', texto: 'Se puede hasta seis días para atrás.' },
};

type Socio = { id: string; nombre: string };

/** Los días que vino en la última semana. Se tocan los que se pueden cambiar: los que faltan y los cargados a mano. */
export function Entradas({ socio, dias }: { socio: Socio; dias: DiaDeEntradas[] }) {
  const [tocado, tocar] = useState<DiaDeEntradas | null>(null); // como estaba al tocarlo
  const hoy = dias.at(-1)?.dia;

  return (
    <>
      <section className={estilos.entradas}>
        <div>
          <h2>Entradas</h2>
          <p>Si se olvidó de mostrar su pase, tocá el día que vino.</p>
        </div>
        <ol>
          {dias.map((dia) => {
            const { entro } = dia;
            const [nombre, numero] = diaConNumero(dia.dia).split(' ');
            const cual = `${dia.dia === hoy ? 'Hoy, ' : ''}${nombre} ${numero}`;
            const contenido = (
              <>
                <span aria-hidden="true">{dia.dia === hoy ? 'Hoy' : nombre[0].toUpperCase()}</span>
                <i aria-hidden="true" />
                <span aria-hidden="true">{numero}</span>
              </>
            );
            return (
              <li key={dia.dia} data-vino={entro !== null || undefined} data-hoy={dia.dia === hoy || undefined}>
                {entro && entro.cargo === null ? (
                  <div>
                    <Oculto>{`${conMayuscula(cual)}: entró a las ${entro.hora}`}</Oculto>
                    {contenido}
                  </div>
                ) : (
                  <button type="button" aria-haspopup="dialog" onClick={() => tocar(dia)}>
                    <Oculto>{`${conMayuscula(cual)}: ${entro ? `la cargó ${entro.cargo}` : 'cargar la entrada'}`}</Oculto>
                    {contenido}
                  </button>
                )}
              </li>
            );
          })}
        </ol>
      </section>
      {tocado && <UnDia socio={socio} dia={tocado} esHoy={tocado.dia === hoy} alCerrar={() => tocar(null)} />}
    </>
  );
}

/** Cargar la entrada de un día o, si ya la cargaron a mano, quitarla. */
function UnDia({ socio, dia: { dia, entro }, esHoy, alCerrar }: { socio: Socio; dia: DiaDeEntradas; esHoy: boolean; alCerrar: () => void }) {
  const router = useRouter();
  const { esperando, guardar, motivo, aviso } = useGuardar(`socios/${socio.id}/ingresos/${dia}`, { ...AVISOS, ...CAMBIARON }, entro ? 'DELETE' : 'PUT');
  const nombre = diaConNumero(dia);

  function cerrar() {
    if (motivo in CAMBIARON) router.refresh(); // lo que se ve quedó viejo
    alCerrar();
  }

  return (
    <HojaConCruz
      titulo={entro ? `Entrada ${esHoy ? 'de hoy' : `del ${nombre}`}` : `¿Vino ${esHoy ? 'hoy' : `el ${nombre}`}?`}
      detalle={entro ? `La cargó ${entro.cargo} a mano.` : `Va a contar en la semana de ${socio.nombre}.`}
      alCerrar={cerrar}
    >
      <div className={hoja.accion}>
        <Boton type="button" onClick={(evento) => guardar(evento, {}, () => router.refresh())} disabled={esperando}>
          {entro ? 'Quitar la entrada' : 'Cargar la entrada'}
        </Boton>
        {aviso && <Aviso {...aviso} />}
      </div>
    </HojaConCruz>
  );
}
