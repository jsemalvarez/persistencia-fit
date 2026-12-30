import type { ReactNode } from 'react';
import { Hoja } from '@/ui/Hoja';
import estilos from './HojaConCruz.module.css';

type Props = { titulo: string; detalle: string; alCerrar: () => void; children: ReactNode };

/** Una hoja de la sala: qué se cambia, a qué, y una cruz para salir sin guardar. */
export const HojaConCruz = ({ titulo, detalle, alCerrar, children }: Props) => (
  <Hoja titulo={titulo} alCerrar={alCerrar}>
    <p className={estilos.detalle}>{detalle}</p>
    {children}
    <form method="dialog" className={estilos.cerrar}>
      <button aria-label="Cerrar sin guardar">
        <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
          <path d="M5 5L19 19M19 5L5 19" />
        </svg>
      </button>
    </form>
  </Hoja>
);
