import type { ComponentProps, ReactNode } from 'react';
import estilos from './Campo.module.css';

type Props = Omit<ComponentProps<'input'>, 'className' | 'id' | 'name'> & {
  name: string;
  rotulo: string;
  ayuda?: ReactNode;
  error?: string;
  final?: string; // va pegado después de lo que se escribe, como el final de una dirección
};

/** Un dato de un formulario: cómo se llama, dónde se escribe y, abajo, una ayuda o qué hay que corregir. */
export function Campo({ rotulo, ayuda, error, final, ...props }: Props) {
  const id = `campo-${props.name}`;
  return (
    <div className={estilos.campo}>
      <label htmlFor={id}>{rotulo}</label>
      <div className={estilos.caja} data-mal={error ? true : undefined}>
        <input {...props} id={id} aria-invalid={Boolean(error)} aria-describedby={error || ayuda ? `${id}-abajo` : undefined} />
        {final && <span aria-hidden="true">{final}</span>}
      </div>
      {(error || ayuda) && (
        <p id={`${id}-abajo`} className={error ? estilos.error : estilos.ayuda}>
          {error ?? ayuda}
        </p>
      )}
    </div>
  );
}
