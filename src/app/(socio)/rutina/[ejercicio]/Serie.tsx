'use client';

import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { mandar } from '@/app/mandar';
import { comoSeEscribe, type Escrito, PesoYReps } from '@/app/PesoYReps';
import { type Descanso, type ErroresDeSerie, leerSerie, proponerSerie, type SerieHecha } from '@/comun/entrenamiento';
import { describirCambios, describirCorrecciones, describirHechas, describirRepeticiones, enUnaFrase } from '@/comun/texto';
import type { EjercicioEnCurso } from '@/servidor/entrenamiento';
import { Aviso } from '@/ui/Aviso';
import { Boton, BotonTexto, EnlacePrincipal } from '@/ui/Boton';
import { Volver } from '@/ui/Volver';
import { ComoSeHace } from '../ComoSeHace';
import { usePedido } from '../usePedido';
import { Disco } from './Disco';
import estilos from './page.module.css';
import { useBorrador } from './useBorrador';
import { useNovedades } from './useNovedades';

type Hecha = SerieHecha & { corrigio?: string | null };

/** La serie que sigue, con lo planificado ya puesto: corrige solo lo que cambió y toca "Hecha". Se guarda en ese momento. */
export function Serie({ ejercicio }: { ejercicio: EjercicioEnCurso }) {
  const { sesion, id, nombre, series, ultima, mejor, otro, reemplazo } = ejercicio;
  const router = useRouter();
  useNovedades(id, ejercicio.version);
  const { esperando, pedir, aviso } = usePedido();
  const [guardadas, setGuardadas] = useState(ejercicio.hechas); // las últimas que trajo el servidor
  const [hechas, setHechas] = useState<Hecha[]>(guardadas);
  const [errores, setErrores] = useState<ErroresDeSerie>({});
  const [viendoComo, setViendoComo] = useState(false);
  const [yaDescanso, setYaDescanso] = useState(0); // de cuál avisó que ya estaba: cuándo empezó
  const botonHecha = useRef<HTMLButtonElement>(null);
  // Si llegan otras, valen esas: el instructor puede haber corregido una.
  if (ejercicio.hechas !== guardadas) {
    setGuardadas(ejercicio.hechas);
    setHechas(ejercicio.hechas);
  }

  const completo = hechas.length >= series.length;
  const numero = Math.min(hechas.length + 1, series.length);
  const proponer = (hechas: Hecha[]) => comoSeEscribe(proponerSerie(series, hechas, ultima));
  // Lo que escribió vale para esa serie y ese día, y mientras le toque la misma carga: si el instructor se la cambia, va la nueva.
  const deCual = (hechas: Hecha[]) => [sesion, id, hechas.length + 1, proponer(hechas).peso].join(' ');
  const [escrito, escribir] = useBorrador(deCual(hechas), proponer(hechas));
  const descanso = completo || ejercicio.descanso?.desde === yaDescanso ? null : ejercicio.descanso;
  const novedades = [
    describirCorrecciones(hechas),
    describirCambios(ejercicio),
    reemplazo && `${reemplazo.quien} lo cambió por ${enUnaFrase(reemplazo.nombre)}`,
  ].filter(Boolean);

  function anotar(campo: keyof Escrito, valor: string) {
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
      const quedan = hechas.slice(0, -1);
      setHechas(quedan);
      escribir(comoSeEscribe(hechas[quedan.length]), deCual(quedan)); // quedan los números que había puesto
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
        <Volver href="/rutina" aria-label="Volver a la rutina" />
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
      {!completo && <PesoYReps escrito={escrito} errores={errores} alAnotar={anotar} />}
      <div className={estilos.hecha}>
        {completo ? (
          <EnlacePrincipal href={reemplazo ? `/rutina/${reemplazo.id}` : '/rutina'}>
            {reemplazo ? `Seguir con ${enUnaFrase(reemplazo.nombre)}` : 'Volver a la rutina'}
          </EnlacePrincipal>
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
          <dd>
            {hechas.length > 0 ? describirHechas(hechas) : 'Todavía nada'}
            {novedades.length > 0 && <small>{novedades.join('. ')}</small>}
          </dd>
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
