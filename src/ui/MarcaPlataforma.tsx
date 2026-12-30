import { PLATAFORMA } from '@/comun/plataforma';
import estilos from './MarcaGimnasio.module.css';

/** El nombre de la plataforma, donde en los gimnasios va el suyo. */
export function MarcaPlataforma({ chica = false }: { chica?: boolean }) {
  return <div className={chica ? `${estilos.marca} ${estilos.chica}` : estilos.marca}>{PLATAFORMA}</div>;
}
