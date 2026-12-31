import type { Metadata } from 'next';
import Link from 'next/link';
import { exigirSocio } from '@/app/pedido';
import { fraseDelDia } from '@/comun/pase';
import { mostrarPase } from '@/servidor/pase';
import { Cruz } from '@/ui/Cruz';
import { Suelo } from '@/ui/Suelo';
import { Codigo } from './Codigo';
import estilos from './page.module.css';

export const metadata: Metadata = { title: 'Tu pase' };

/** Lo que muestra en la entrada del gimnasio para hacer el check-in. */
export default async function TuPase() {
  const { gimnasio, socio } = await exigirSocio();
  return (
    <main className={estilos.pase}>
      <div className={estilos.piso}>
        <Suelo />
      </div>
      <div className={estilos.encabezado}>
        <h1>Tu pase</h1>
        <Link href="/" replace aria-label="Cerrar">
          <Cruz />
        </Link>
      </div>
      <p className={estilos.frase}>{fraseDelDia(new Date(), gimnasio.zonaHoraria)}</p>
      <Codigo inicial={await mostrarPase(gimnasio, socio.id)} />
    </main>
  );
}
