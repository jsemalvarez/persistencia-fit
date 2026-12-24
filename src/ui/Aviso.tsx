import estilos from './Aviso.module.css';

export type DatosAviso = { titulo: string; texto: string };

/** Algo salió mal: qué pasó y qué hacer. Lo lee en voz alta el lector de pantalla. */
export function Aviso({ id, titulo, texto }: DatosAviso & { id?: string }) {
  return (
    <div id={id} role="alert" className={estilos.aviso}>
      <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="var(--contraste)" strokeWidth="2.4">
        <path d="M12 3L22 21H2ZM12 10V15M12 17V19" />
      </svg>
      <p>
        <strong>{titulo}</strong> {texto}
      </p>
    </div>
  );
}
