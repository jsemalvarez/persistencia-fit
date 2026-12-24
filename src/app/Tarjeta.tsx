import type { ReactNode } from 'react';
import estilos from './Tarjeta.module.css';

type Datos = { rotulo: string; valor: string; alerta?: boolean; children?: ReactNode };

/** Un dato del Inicio: de qué es, cómo está y un detalle abajo. Con alerta va en el color de contraste. */
export function Tarjeta({ rotulo, valor, alerta, children }: Datos) {
  return (
    <section className={estilos.tarjeta} data-alerta={alerta || undefined}>
      <h2 className={estilos.rotulo}>{rotulo}</h2>
      <p className={estilos.valor}>{valor}</p>
      <div className={estilos.detalle}>{children}</div>
    </section>
  );
}
