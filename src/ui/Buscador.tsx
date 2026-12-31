import type { Ref } from 'react';
import estilos from './Buscador.module.css';

type Props = { rotulo: string; ejemplo: string; buscado: string; alBuscar: (texto: string) => void; ref?: Ref<HTMLInputElement> };

/** Donde se escribe para achicar una lista, que va cambiando con cada letra. */
export function Buscador({ rotulo, ejemplo, buscado, alBuscar, ref }: Props) {
  return (
    <input
      ref={ref}
      type="search"
      aria-label={rotulo}
      placeholder={ejemplo}
      className={estilos.buscador}
      value={buscado}
      onChange={(evento) => alBuscar(evento.target.value)}
      onKeyDown={(evento) => {
        if (evento.key !== 'Enter') return;
        evento.preventDefault();
        evento.currentTarget.blur(); // ya está buscado: guarda el teclado del celular, que tapa la lista
      }}
      enterKeyHint="search"
      autoComplete="off"
      autoCorrect="off"
      spellCheck={false}
    />
  );
}
