import Link from 'next/link';
import type { ComponentProps } from 'react';
import estilos from './Volver.module.css';

/** La flecha que vuelve a la pantalla de antes, al lado del título. Adónde va, lo dice aria-label. */
export const Volver = ({ className = '', ...props }: ComponentProps<typeof Link> & { 'aria-label': string }) => (
  <Link {...props} className={`${estilos.volver} ${className}`}>
    <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
      <path d="M15 4L7 12L15 20" />
    </svg>
  </Link>
);
