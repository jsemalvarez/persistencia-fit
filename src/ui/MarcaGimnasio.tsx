import estilos from './MarcaGimnasio.module.css';

/** Logo y nombre del gimnasio. El dibujo es el del gimnasio ficticio de la demo. */
export function MarcaGimnasio({ nombre, chica = false }: { nombre: string; chica?: boolean }) {
  return (
    <div className={chica ? `${estilos.marca} ${estilos.chica}` : estilos.marca}>
      <svg aria-hidden="true" width="40" height="40" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="2.4">
        <path d="M2 18L11 4L20 18" />
        <path d="M7.5 18L11 12.5L14.5 18" />
      </svg>
      <span>{nombre}</span>
    </div>
  );
}
