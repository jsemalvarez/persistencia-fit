import { type CSSProperties, useId } from 'react';
import { numero } from '@/comun/campos';
import estilos from './Contador.module.css';

type Props = {
  rotulo: string;
  valor: string;
  paso: number;
  minimo: number;
  maximo: number;
  menos: string; // qué hace cada botón, para el lector de pantalla
  mas: string;
  error?: string;
  alCambiar: (valor: string) => void;
};

/** Un número grande que se corrige con dos botones, o tocándolo y escribiendo. */
export function Contador({ rotulo, valor, paso, minimo, maximo, menos, mas, error, alCambiar }: Props) {
  const id = useId();
  const sumar = (cuanto: number) => {
    const actual = numero(valor) || 0; // si está vacío o mal escrito, arranca de cero
    alCambiar(Math.min(maximo, Math.max(minimo, actual + cuanto)).toLocaleString('es-AR', { useGrouping: false }));
  };
  return (
    <div className={estilos.contador}>
      <label htmlFor={id}>{rotulo}</label>
      <input
        id={id}
        value={valor}
        inputMode={Number.isInteger(paso) ? 'numeric' : 'decimal'}
        enterKeyHint="done"
        autoComplete="off"
        maxLength={6}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        style={{ '--letras': Math.max(3, valor.length) } as CSSProperties}
        onChange={(evento) => alCambiar(evento.target.value)}
        onFocus={(evento) => evento.target.select()}
        // "Listo" en el teclado del celular solo lo baja: la serie se marca con el botón.
        onKeyDown={(evento) => evento.key === 'Enter' && evento.currentTarget.blur()}
      />
      <div>
        <button type="button" aria-label={menos} onClick={() => sumar(-paso)}>
          −
        </button>
        <button type="button" aria-label={mas} onClick={() => sumar(paso)}>
          +
        </button>
      </div>
      {error && (
        <p id={`${id}-error`} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
