import type { ReactNode } from 'react';
import estilos from './Oculto.module.css';

/** Un texto que no se ve, para el lector de pantalla. */
export const Oculto = ({ children }: { children: ReactNode }) => <span className={estilos.oculto}>{children}</span>;
