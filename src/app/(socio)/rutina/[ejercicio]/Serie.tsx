'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { mandar } from '@/app/mandar';
import { type Descanso, type ErroresDeSerie, leerSerie, proponerSerie, type SerieHecha } from '@/comun/entrenamiento';
import { TOPES } from '@/comun/rutina';
import { describirHechas, describirRepeticiones } from '@/comun/texto';
import type { EjercicioEnCurso } from '@/servidor/entrenamiento';
import { Aviso } from '@/ui/Aviso';
import { Boton, BotonTexto, EnlacePrincipal } from '@/ui/Boton';
import { ComoSeHace } from '../ComoSeHace';
import { usePedido } from '../usePedido';
import { Contador } from './Contador';
import { Disco } from './Disco';
import estilos from './page.module.css';
import { useBorrador } from './useBorrador';

/** La serie que sigue, con lo planificado ya puesto: corrige solo lo que cambió y toca "Hecha". Se guarda en ese momento. */
export function Serie({ ejercicio }: { ejercicio: EjercicioEnCurso }) {
  const { sesion, id, nombre, series, ultima, mejor, otro } = ejercicio;
  const router = useRouter();
  const { esperando, pedir, aviso } = usePedido();
  const [hechas, setHechas] = useState(ejercicio.hechas);
  const [errores, setErrores] = useState<ErroresDeSerie>({});
  const [viendoComo, setViendoComo] = useState(false);
  const [yaDescanso, setYaDescanso] = useState(0); // de cuál avisó que ya estaba: cuándo empezó
  const botonHecha = useRef<HTMLButtonElement>(null);

  const completo = hechas.length >= series.length;
  const numero = Math.min(hechas.length + 1, series.length);
  const [escrito, escribir] = useBorrador(sesion, id, numero, comoSeEscribe(proponerSerie(series, hechas, ultima)));
  const descanso = completo || ejercicio.descanso?.desde === yaDescanso ? null : ejercicio.descanso;

  function anotar(campo: keyof SerieHecha, valor: string) {
    escribir({ ...escrito, [campo]: valor });
    setErrores({ ...errores, [campo]: undefined });
  }

  function marcar() {
    const leida = leerSerie(escrito);
    if ('errores' in leida) return setErrores(leida.errores);
    const { serie } = leida;
    pedir('/series', { ejercicio: id, numero, ...serie }, () => {
      const nuevas = [...hechas, serie];
      setHechas(nuevas);
      if (nuevas.length >= series.length) router.push('/rutina');
    });
  }

  function deshacer() {
    pedir('/series', { ejercicio: id, numero: hechas.length }, () => {
      setHechas(hechas.slice(0, -1));
      escribir(comoSeEscribe(hechas[hechas.length - 1]), hechas.length); // quedan los números que había puesto
      setErrores({});
    }, 'DELETE');
  }

  /** El disco cambia en el momento, sin esperar. Si no se llega a guardar no avisa: acá el descanso ya no se ve, y no se pierde nada. */
  async function terminarDescanso({ ejercicio, numero, desde }: Descanso) {
    setYaDescanso(desde);
    botonHecha.current?.focus({ preventScroll: true }); // el del disco desaparece
    const respuesta = await mandar('entrenamiento/descanso', { ejercicio, numero });
    if ('datos' in respuesta) router.refresh(); // sin conexión no: Next cargaría la página de nuevo, y no podría
  }

  return (
    <main className={estilos.serie}>
      <div className={estilos.encabezado}>
        <Link href="/rutina" aria-label="Volver a la rutina" className={estilos.volver}>
          <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
            <path d="M15 4L7 12L15 20" />
          </svg>
        </Link>
        <div>
          <h1>{nombre}</h1>
          <p>{describirRepeticiones(series[numero - 1])}</p>
          {/* Se puede tocar todo el nombre, no solo el signo. */}
          <button type="button" aria-haspopup="dialog" aria-label={`Cómo se hace: ${nombre}`} onClick={() => setViendoComo(true)}>
            <span aria-hidden="true">?</span>
          </button>
        </div>
      </div>
      <Disco series={series.length} hechas={hechas.length} descanso={descanso} alTerminar={terminarDescanso} />
      {!completo && (
        <div className={estilos.numeros}>
          <Contador
            rotulo="Peso en kg"
            valor={escrito.peso}
            paso={2.5}
            minimo={0}
            maximo={TOPES.peso}
            menos="Bajar 2,5 kg"
            mas="Subir 2,5 kg"
            error={errores.peso}
            alCambiar={(valor) => anotar('peso', valor)}
          />
          <Contador
            rotulo="Repeticiones"
            valor={escrito.reps}
            paso={1}
            minimo={1}
            maximo={TOPES.reps}
            menos="Una repetición menos"
            mas="Una repetición más"
            error={errores.reps}
            alCambiar={(valor) => anotar('reps', valor)}
          />
        </div>
      )}
      <div className={estilos.hecha}>
        {completo ? (
          <EnlacePrincipal href="/rutina">Volver a la rutina</EnlacePrincipal>
        ) : (
          <Boton ref={botonHecha} type="button" onClick={marcar} disabled={esperando}>
            Serie {numero} hecha
          </Boton>
        )}
        {aviso && <Aviso {...aviso} />}
      </div>
      {!completo && otro && (
        <div className={estilos.despues}>
          <BotonTexto onClick={() => pedir('/pasar', { ejercicio: otro }, () => router.push(`/rutina/${otro}`))} disabled={esperando}>
            Lo hago después
          </BotonTexto>
        </div>
      )}
      <dl className={estilos.datos}>
        <div>
          <dt>Hoy</dt>
          <dd>{hechas.length > 0 ? describirHechas(hechas) : 'Todavía nada'}</dd>
          {hechas.length > 0 && (
            <dd>
              <BotonTexto onClick={deshacer} disabled={esperando} aria-label={`Deshacer la serie ${hechas.length}`}>
                Deshacer
              </BotonTexto>
            </dd>
          )}
        </div>
        {ultima.length > 0 && (
          <div>
            <dt>Última vez</dt>
            <dd>{describirHechas(ultima)}</dd>
          </div>
        )}
        {mejor && (
          <div>
            <dt>Mejor carga</dt>
            <dd>{describirHechas([mejor])}</dd>
          </div>
        )}
      </dl>
      {viendoComo && <ComoSeHace ejercicio={ejercicio} alCerrar={() => setViendoComo(false)} />}
    </main>
  );
}

/** Como se escribe en los campos. Sin peso se ve un cero. */
const comoSeEscribe = ({ reps, peso }: SerieHecha) => ({ reps: String(reps), peso: (peso ?? 0).toLocaleString('es-AR') });
