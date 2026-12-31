import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { MarcaGimnasio } from '@/ui/MarcaGimnasio';
import { Suelo } from '@/ui/Suelo';
import { esLaEntrada, gimnasioActual } from '../pedido';
import { Lector } from './Lector';
import estilos from './page.module.css';

export const metadata: Metadata = { title: 'Entrada' };

/** La pantalla que queda en la puerta. No la abre una persona con su sesión: el equipo tiene que estar autorizado, desde Equipo. */
export default async function PaginaEntrada() {
  const gimnasio = await gimnasioActual();
  if (!gimnasio) notFound();
  if (!(await esLaEntrada())) redirect('/ingreso');

  return (
    <main className={estilos.entrada} data-color="azul">
      <div className={estilos.piso}>
        <Suelo />
      </div>
      <MarcaGimnasio nombre={gimnasio.nombre} />
      <Lector />
    </main>
  );
}
