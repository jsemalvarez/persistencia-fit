'use client';

import { useEffect, useRef, useState } from 'react';
import { MUSCULOS, type Musculo, sumarMusculos } from '@/comun/musculos';
import { conMayuscula, contar } from '@/comun/texto';
import type { EjercicioDelCatalogo } from '@/servidor/ejercicios';
import { Boton, BotonTexto } from '@/ui/Boton';
import { Hoja } from '@/ui/Hoja';
import { DatosDelEjercicio } from './DatosDelEjercicio';
import estilos from './ElegirEjercicios.module.css';
import { type Eleccion, ElegirMusculo } from './ElegirMusculo';

type Props = {
  titulo: string; // mientras no ve los de un músculo
  primera: Eleccion | null; // de qué músculos abre. Sin eso, abre con todos y para escribir en el buscador
  catalogo: EjercicioDelCatalogo[];
  yaEstan: string[];
  alGuardar: (ejercicio: EjercicioDelCatalogo) => void; // uno propio, que acaba de sumar o de corregir
  alElegir: (ids: string[]) => void; // en el orden en que los tocó
  alCerrar: () => void;
};

/**
 * Los ejercicios de un músculo o de una zona, para elegir uno o varios de una vez. El buscador busca en todos.
 * En una tablet, al lado está la figura para pasar a otro músculo sin perder lo elegido. Desde acá también se suman y se corrigen los propios.
 */
export function ElegirEjercicios({ titulo, primera, catalogo, yaEstan, alGuardar, alElegir, alCerrar }: Props) {
  const [viendo, ver] = useState(primera);
  const [buscado, buscar] = useState('');
  const [elegidos, setElegidos] = useState<string[]>([]);
  const [escribiendo, escribir] = useState<EjercicioDelCatalogo | 'nuevo' | null>(null);
  const buscador = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!primera) buscador.current?.focus();
  }, [primera]);

  function guardado(ejercicio: EjercicioDelCatalogo) {
    alGuardar(ejercicio);
    if (escribiendo === 'nuevo') setElegidos([...elegidos, ejercicio.id]);
    buscar(ejercicio.nombre); // para que se vea cómo quedó
    escribir(null);
  }

  function pasarA(eleccion: Eleccion) {
    ver(eleccion);
    buscar('');
    buscador.current?.closest('dialog')?.scrollTo(0, 0);
  }

  const eleccion = buscado.trim() ? null : viendo;
  const grupos = (eleccion ? deEsosMusculos(catalogo, eleccion.musculos) : todos(catalogo, buscado)).filter(({ ejercicios }) => ejercicios.length > 0);

  if (escribiendo) {
    const ejercicio = escribiendo === 'nuevo' ? undefined : escribiendo;
    return (
      <Hoja titulo={ejercicio ? 'Corregir ejercicio' : 'Ejercicio nuevo'} alCerrar={alCerrar}>
        <DatosDelEjercicio
          ejercicio={ejercicio}
          nombre={grupos.length === 0 ? buscado : ''}
          musculo={eleccion?.musculos.length === 1 ? eleccion.musculos[0] : undefined}
          alGuardar={guardado}
          alVolver={() => escribir(null)}
        />
      </Hoja>
    );
  }

  const mostrar = ({ nombre: grupo, deApoyo, ejercicios }: Grupo) => (
    <fieldset key={grupo} aria-label={grupo} className={estilos.grupo}>
      {(deApoyo || eleccion?.musculos.length !== 1) && <legend>{grupo}</legend>}
      {ejercicios.map((ejercicio) => {
        const { id, nombre, principal, propio } = ejercicio;
        const yaEsta = yaEstan.includes(id);
        return (
          <div key={id}>
            <label>
              <input
                type="checkbox"
                checked={elegidos.includes(id) || yaEsta}
                disabled={yaEsta}
                onChange={() => setElegidos(elegidos.includes(id) ? elegidos.filter((otro) => otro !== id) : [...elegidos, id])}
              />
              <span>{nombre}</span>
              {(yaEsta || deApoyo) && <small>{yaEsta ? 'Ya está' : MUSCULOS[principal]}</small>}
            </label>
            {propio && (
              <button type="button" aria-label={`Corregir ${nombre}`} onClick={() => escribir(ejercicio)}>
                Corregir
              </button>
            )}
          </div>
        );
      })}
    </fieldset>
  );

  const delDia = catalogo.filter(({ id }) => yaEstan.includes(id) || elegidos.includes(id));
  return (
    <Hoja titulo={eleccion?.nombre ?? titulo} ancha alCerrar={alCerrar}>
      <div className={estilos.columnas}>
        <div className={estilos.figura}>
          <ElegirMusculo trabajados={sumarMusculos(delDia.map((ejercicio) => ({ ...ejercicio, series: 1 })))} elegida={eleccion} alElegir={pasarA} />
        </div>
        <div>
          <input
            ref={buscador}
            type="search"
            aria-label="Buscar un ejercicio o un músculo"
            placeholder="Buscar ejercicio o músculo"
            className={estilos.buscar}
            value={buscado}
            onChange={(evento) => buscar(evento.target.value)}
            autoComplete="off"
          />
          <div className={estilos.lista}>
            {grupos.length === 0 && <p className={estilos.nada}>No hay ninguno con ese nombre.</p>}
            {grupos.filter(({ deApoyo }) => !deApoyo).map(mostrar)}
            <BotonTexto onClick={() => escribir('nuevo')}>Crear un ejercicio</BotonTexto>
            {grupos.filter(({ deApoyo }) => deApoyo).map(mostrar)}
          </div>
        </div>
      </div>
      <form method="dialog" className={estilos.accion} onSubmit={() => elegidos.length > 0 && alElegir(elegidos)}>
        <Boton>{elegidos.length === 0 ? 'Cerrar' : `Agregar ${contar(elegidos.length, 'ejercicio')}`}</Boton>
      </form>
    </Hoja>
  );
}

type Grupo = { nombre: string; deApoyo?: boolean; ejercicios: EjercicioDelCatalogo[] };

const delMusculo = (catalogo: EjercicioDelCatalogo[], musculo: Musculo): Grupo => ({
  nombre: conMayuscula(MUSCULOS[musculo]),
  ejercicios: catalogo.filter(({ principal }) => principal === musculo),
});

/** Los que más trabajan esos músculos y, al final, los que los trabajan de apoyo. */
const deEsosMusculos = (catalogo: EjercicioDelCatalogo[], musculos: Musculo[]): Grupo[] => [
  ...musculos.map((musculo) => delMusculo(catalogo, musculo)),
  {
    nombre: musculos.length === 1 ? 'También lo trabajan' : 'También los trabajan',
    deApoyo: true,
    ejercicios: catalogo.filter(({ principal, secundarios }) => !musculos.includes(principal) && secundarios.some((musculo) => musculos.includes(musculo))),
  },
];

/** Todos los que tienen lo que busca en el nombre o en el músculo que más trabajan. */
function todos(catalogo: EjercicioDelCatalogo[], buscado: string): Grupo[] {
  const palabras = simple(buscado).split(/\s+/);
  const encontrados = catalogo.filter(({ nombre, principal }) => {
    const donde = simple(`${nombre} ${MUSCULOS[principal]}`);
    return palabras.every((palabra) => donde.includes(palabra));
  });
  return (Object.keys(MUSCULOS) as Musculo[]).map((musculo) => delMusculo(encontrados, musculo));
}

/** Sin tildes ni mayúsculas, para que "triceps" encuentre "Tríceps en polea". */
const simple = (texto: string) => texto.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
