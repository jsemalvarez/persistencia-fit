import { type Cuota, describirFecha, ESTADOS_DE_LA_CUOTA } from '@/comun/cuota';
import { EnlaceBoton } from '@/ui/Boton';
import estilos from './CuotaDelSocio.module.css';

type Props = { cuota: Cuota | null; cargar: string; pagos?: string };

/** Cómo está la cuota de un socio, igual que la ve él en su Inicio, y desde dónde cargarle una o ver lo que pagó. Es solo del admin. */
export function CuotaDelSocio({ cuota, cargar, pagos }: Props) {
  return (
    <section className={estilos.cuota}>
      <div>
        <h2>Cuota</h2>
        <p>{cuota ? <ComoEsta cuota={cuota} /> : 'No tiene.'}</p>
      </div>
      <div className={estilos.acciones}>
        {pagos && <EnlaceBoton href={pagos}>Ver los pagos</EnlaceBoton>}
        <EnlaceBoton href={cargar}>Cargar la cuota</EnlaceBoton>
      </div>
    </section>
  );
}

/** "Vencida · Venció el 21/12" */
export const ComoEsta = ({ cuota }: { cuota: Cuota }) => (
  <>
    <b className={estilos.estado} data-vencida={cuota.estado === 'vencida' || undefined}>
      {ESTADOS_DE_LA_CUOTA[cuota.estado]}
    </b>{' '}
    · {describirFecha(cuota)}
  </>
);
