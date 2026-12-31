'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { AVISOS } from '@/app/Formulario';
import { type Cuota, MEDIOS, type Pago } from '@/comun/cuota';
import { fechaCorta } from '@/comun/fecha';
import { enPesos } from '@/comun/plan';
import { conMayuscula } from '@/comun/texto';
import { Aviso } from '@/ui/Aviso';
import { Boton, BotonTexto } from '@/ui/Boton';
import { HojaConCruz } from '../../../HojaConCruz';
import hoja from '../../../HojaConCruz.module.css';
import { useGuardar } from '../../../useGuardar';
import { ComoEsta } from '../CuotaDelSocio';
import estilos from './Pagos.module.css';

const CAMBIARON = {
  no_existe: { titulo: 'Esa cuota ya no está', texto: 'Cerrá para ver cómo quedó.' },
  no_es_la_ultima: { titulo: 'Le cargaron otra cuota después', texto: 'Cerrá para verla. Primero hay que quitar esa.' },
};

type Socio = { id: string; nombre: string };
type Ultima = { id: string; sinElla: Cuota | null } | null;

const dia = (fecha: string) => fechaCorta(fecha, { conAnio: true });
const queCubre = ({ desde, vence }: Pago) => `del ${dia(desde)} al ${dia(vence)}`;

/** Cada cuota con lo que se pagó, de la más nueva a la más vieja. Se quita de la última para atrás. */
export function Pagos({ socio, pagos, ultima }: { socio: Socio; pagos: Pago[]; ultima: Ultima }) {
  const [quitando, quitar] = useState<{ pago: Pago; sinElla: Cuota | null } | null>(null); // como estaba al tocarla

  return (
    <>
      <ul className={estilos.pagos}>
        {pagos.map((pago) => {
          const { id, plan, monto, medio, cargo, quito, cancelada } = pago;
          return (
            <li key={id} data-quitada={quito !== null || undefined}>
              <h2>
                {plan} · {enPesos(monto)}
              </h2>
              <p>
                {conMayuscula(queCubre(pago))}
                {medio && `\u00a0· ${MEDIOS[medio].nombre}`}
              </p>
              {cargo && (
                <p>
                  La cargó {cargo.quien} el {dia(cargo.dia)}
                </p>
              )}
              {quito && (
                <p>
                  La quitó {quito.quien} el {dia(quito.dia)}
                </p>
              )}
              <div>
                {(quito || cancelada) && <span>{quito ? 'Quitada' : 'Cancelada'}</span>}
                {id === ultima?.id && (
                  <BotonTexto onClick={() => quitar({ pago, sinElla: ultima.sinElla })} aria-haspopup="dialog" aria-label={`Quitar la cuota ${queCubre(pago)}`}>
                    Quitar
                  </BotonTexto>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      {pagos.filter(({ quito }) => !quito).length > 1 && <p className={estilos.ayuda}>Para quitar una anterior, primero quitá las que le siguen.</p>}
      {quitando && <Quitar {...quitando} socio={socio} alCerrar={() => quitar(null)} />}
    </>
  );
}

/** Antes de quitarla dice cómo queda el socio. */
function Quitar({ pago, sinElla, socio, alCerrar }: { pago: Pago; sinElla: Cuota | null; socio: Socio; alCerrar: () => void }) {
  const router = useRouter();
  const { esperando, guardar, motivo, aviso } = useGuardar(`socios/${socio.id}/cuotas/${pago.id}`, { ...AVISOS, ...CAMBIARON }, 'DELETE');

  function cerrar() {
    if (motivo in CAMBIARON) router.refresh(); // lo que se ve quedó viejo
    alCerrar();
  }

  return (
    <HojaConCruz titulo="Quitar esta cuota" detalle={`${pago.plan}, ${enPesos(pago.monto)}, ${queCubre(pago)}.`} alCerrar={cerrar}>
      <p className={estilos.queda}>
        {sinElla ? (
          <>
            {socio.nombre} queda así: <ComoEsta cuota={sinElla} />
          </>
        ) : (
          `${socio.nombre} queda sin cuota.`
        )}
      </p>
      <div className={hoja.accion}>
        <Boton type="button" onClick={(evento) => guardar(evento, {}, () => router.refresh())} disabled={esperando}>
          Quitar la cuota
        </Boton>
        {aviso && <Aviso {...aviso} />}
      </div>
    </HojaConCruz>
  );
}
