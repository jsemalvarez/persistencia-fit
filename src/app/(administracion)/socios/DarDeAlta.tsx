import { mandar } from '@/app/mandar';
import { Confirmar } from '../Confirmar';

type Props = { id: string; titulo: string; detalle: string; alCerrar: () => void };

/** Para que vuelva alguien dado de baja. Después abre su página: lo que sigue suele ser cargarle la cuota. */
export const DarDeAlta = ({ id, titulo, detalle, alCerrar }: Props) => (
  <Confirmar
    titulo={titulo}
    detalle={`${detalle} Al darlo de alta recupera sus pagos, sus entradas y su rutina.`}
    boton="Dar de alta"
    pedir={() => mandar(`socios/${id}/baja`, {}, 'DELETE')}
    alTerminar={() => window.location.replace(`/socios/${id}`)}
    alCerrar={alCerrar}
  />
);
