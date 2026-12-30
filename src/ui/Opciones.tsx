import type { ComponentProps } from 'react';
import estilos from './Opciones.module.css';

type Props = Pick<ComponentProps<'input'>, 'value' | 'onChange' | 'readOnly' | 'disabled'> & {
  name: string;
  rotulo: string;
  opciones: { valor: string; nombre: string; detalle: string }[];
  error?: string;
};

/** Para elegir una entre pocas opciones, todas a la vista y con lo que significa cada una. */
export function Opciones({ name, value, onChange, readOnly, disabled, rotulo, opciones, error }: Props) {
  const abajo = `campo-${name}-abajo`;
  return (
    <fieldset className={estilos.opciones} disabled={disabled} aria-describedby={error ? abajo : undefined}>
      <legend>{rotulo}</legend>
      {opciones.map(({ valor, nombre, detalle }) => (
        <label key={valor} data-mal={error ? true : undefined}>
          {/* Un radio no conoce readOnly: mientras se guarda, no cambia lo elegido. */}
          <input type="radio" name={name} value={valor} checked={value === valor} onChange={readOnly ? () => {} : onChange} />
          <span>
            <b>{nombre}</b>
            {detalle}
          </span>
        </label>
      ))}
      {error && (
        <p id={abajo} className={estilos.error}>
          {error}
        </p>
      )}
    </fieldset>
  );
}
