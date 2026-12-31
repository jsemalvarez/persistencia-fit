'use client';

import { type ComponentProps, type ReactNode, useEffect, useRef, useState } from 'react';
import { useHora } from '@/app/hora';
import { TituloDelPanel } from '@/app/Panel';
import type { SerieGuardada } from '@/comun/entrenamiento';
import type { EnLaSala, Ficha as DatosDeLaFicha, Sala } from '@/comun/sala';
import { contar } from '@/comun/texto';
import { Aviso } from '@/ui/Aviso';
import { arco } from '@/ui/disco';
import { Suelo } from '@/ui/Suelo';
import { AjustarCarga } from './AjustarCarga';
import { CambiarEjercicio } from './CambiarEjercicio';
import { CorregirSerie } from './CorregirSerie';
import { type Accion, Ficha, YaNoEsta } from './Ficha';
import { Gente } from './Gente';
import estilos from './SalaEnVivo.module.css';
import { useElegido } from './useElegido';
import { useSala } from './useSala';

/**
 * Quiénes entrenan y en qué anda cada uno. Se pone al día sola. Con la sala vacía muestra lo que hay para hacer mientras tanto.
 * Al tocar a alguien se abre su ficha: en un celular tapa la lista, y en una tablet va al lado.
 */
export function SalaEnVivo({ inicial, children }: { inicial: Sala; children: ReactNode }) {
  const { socio, elegir, volver } = useElegido();
  const { sala, alDia, actualizar } = useSala(inicial, socio);
  const ahora = useHora(sala.ahora);
  const { gente, ficha } = sala;
  const titulo = useRef<HTMLHeadingElement>(null);
  const lista = useRef<HTMLDivElement>(null);
  const antes = useRef(socio);

  const elegido = gente.find(({ id }) => id === socio);
  const [visto, setVisto] = useState(elegido); // el último que miró, para saber quién era si termina
  if (elegido && elegido !== visto) setVisto(elegido);

  // Lleva a la ficha y, al volver, a la persona que estaba mirando: así no pierde el lugar en la lista.
  useEffect(() => {
    if (antes.current === socio) return;
    if (socio) titulo.current?.focus();
    else lista.current?.querySelector<HTMLElement>(`[data-socio="${antes.current}"]`)?.focus();
    antes.current = socio;
  }, [socio]);

  function alResolver() {
    titulo.current?.focus(); // el botón que tocó desaparece
    actualizar();
  }

  return (
    <div className={estilos.sala} data-ficha={socio !== null || undefined}>
      <div ref={lista} className={estilos.lista}>
        <TituloDelPanel titulo="Sala">{gente.length > 0 && `${contar(gente.length, 'persona')} entrenando`}</TituloDelPanel>
        {gente.length > 0 ? (
          <Gente gente={gente} ahora={ahora} elegido={socio} alElegir={elegir} />
        ) : (
          <>
            <Nadie />
            {children}
          </>
        )}
      </div>
      {socio !== null && (
        <div className={estilos.alLado}>
          <DeCerca
            key={socio}
            persona={elegido}
            visto={visto?.id === socio ? visto : undefined}
            datos={ficha}
            ahora={ahora}
            encabezado={{ titulo, volver }}
            alResolver={alResolver}
            alCorregir={(corregida) => actualizar((sala) => conLaSerie(sala, corregida))}
            alCambiar={() => actualizar()}
          />
        </div>
      )}
      {!alDia && (
        <div className={estilos.aviso}>
          <Aviso titulo="Esto puede no estar al día" texto="No llegan las novedades. Seguimos probando." />
        </div>
      )}
    </div>
  );
}

type DeCercaProps = Omit<ComponentProps<typeof Ficha>, 'persona' | 'guardado' | 'alElegir'> & {
  persona?: EnLaSala; // si terminó, no está
  visto?: EnLaSala;
  alCorregir: (corregida: SerieGuardada) => void;
  alCambiar: () => void;
};

/** La ficha y, encima, lo que se está cambiando, como estaba al tocarlo: si la persona sigue o termina justo ahí, lo escrito no se pierde. */
function DeCerca({ persona, visto, alCorregir, alCambiar, ...props }: DeCercaProps) {
  const [abierta, abrir] = useState<{ accion: Accion; nombre: string; ficha: DatosDeLaFicha } | null>(null);
  const [guardado, setGuardado] = useState<{ siempre: boolean; en: string[] } | null>(null); // en qué ejercicios se muestra: al pasar a otro, no

  const alGuardar = (siempre: boolean, ...en: string[]) => {
    setGuardado({ siempre, en });
    alCambiar();
  };
  const hoja = () => {
    if (!abierta) return null;
    const { accion, nombre, ficha } = abierta;
    const alCerrar = () => abrir(null);
    if (accion.hacer === 'corregir') return <CorregirSerie {...accion} ejercicio={nombre} alGuardar={alCorregir} alCerrar={alCerrar} />;
    if (accion.hacer === 'ajustar') return <AjustarCarga nombre={nombre} ficha={ficha} alGuardar={(siempre) => alGuardar(siempre, ficha.ejercicio)} alCerrar={alCerrar} />;
    return <CambiarEjercicio ficha={ficha} alGuardar={(siempre, nuevo) => alGuardar(siempre, ficha.ejercicio, nuevo)} alCerrar={alCerrar} />;
  };

  return (
    <>
      {persona ? (
        <Ficha
          {...props}
          persona={persona}
          guardado={guardado?.en.includes(persona.ejercicio.id) ? (guardado.siempre ? 'Listo, quedó en su rutina' : 'Listo, vale solo por hoy') : ''}
          alElegir={(accion, ficha) => {
            abrir({ accion, nombre: persona.ejercicio.nombre, ficha });
            setGuardado(null);
          }}
        />
      ) : (
        <YaNoEsta persona={visto} encabezado={props.encabezado} />
      )}
      {hoja()}
    </>
  );
}

/** La sala, con esa serie ya corregida en la ficha. */
const conLaSerie = ({ ficha, ...sala }: Sala, corregida: SerieGuardada): Sala => ({
  ...sala,
  ficha: ficha && { ...ficha, hechas: ficha.hechas.map((serie) => (serie.id === corregida.id ? corregida : serie)) },
});

const Nadie = () => (
  <div className={estilos.nadie}>
    <div className={estilos.piso}>
      <Suelo hasta={100} />
    </div>
    <p>
      <svg aria-hidden="true" viewBox="0 0 260 260" fill="none" stroke="var(--luz)">
        <circle cx="130" cy="130" r="126" strokeOpacity="0.45" />
        <path d={arco(0, 360)} strokeOpacity="0.25" strokeWidth="13" />
        <circle cx="130" cy="130" r="88" strokeOpacity="0.45" />
      </svg>
      Nadie entrenando
    </p>
  </div>
);
