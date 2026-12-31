import Link from 'next/link';
import estilos from './BotonQr.module.css';

/** Abre el pase para entrar al gimnasio. Está encendido porque es lo primero que se usa al llegar; cuando ya entró, se apaga. */
export const BotonQr = ({ yaEntro }: { yaEntro: boolean }) => (
  <Link href="/pase" className={estilos.qr} data-apagado={yaEntro || undefined} aria-label={yaEntro ? 'QR, ya entraste' : 'QR para entrar'}>
    <span>
      <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
        <path d="M4 4H10V10H4ZM14 4H20V10H14ZM4 14H10V20H4ZM14 13V17H17M20 13V14M14 20H15M18 20H20V17" />
      </svg>
      QR
    </span>
  </Link>
);
