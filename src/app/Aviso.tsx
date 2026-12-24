import estilos from './Aviso.module.css';

/** Lo último que avisó el gimnasio, entero: todavía no hay otra pantalla donde leerlo. */
export function Aviso({ texto }: { texto: string }) {
  return (
    <section aria-label="Aviso del gimnasio" className={estilos.aviso}>
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="var(--luz)" strokeWidth="2">
        <path d="M5 17.5H19L17 14.5V9L14 5.5H10L7 9V14.5ZM10 20.5H14" />
      </svg>
      <p>{texto}</p>
    </section>
  );
}
