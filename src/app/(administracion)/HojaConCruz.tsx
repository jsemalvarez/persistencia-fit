import type { ReactNode } from 'react';
import { Cruz } from '@/ui/Cruz';
import { Hoja } from '@/ui/Hoja';
import estilos from './HojaConCruz.module.css';

type Props = { titulo: string; detalle: string; alCerrar: () => void; children: ReactNode };

/** Una hoja del panel: qué se cambia, a qué, y una cruz para salir sin guardar. */
export const HojaConCruz = ({ titulo, detalle, alCerrar, children }: Props) => (
  <Hoja titulo={titulo} conCruz alCerrar={alCerrar}>
    <p className={estilos.detalle}>{detalle}</p>
    {children}
    <form method="dialog" className={estilos.cerrar}>
      <button aria-label="Cerrar sin guardar">
        <Cruz />
      </button>
    </form>
  </Hoja>
);
