import type { Metadata } from 'next';
import { exigirSocio } from '@/app/pedido';
import { rutinaDelSocio } from '@/servidor/rutina';
import { Dias } from './Dias';
import estilos from './page.module.css';

export const metadata: Metadata = { title: 'Mi rutina' };

export default async function MiRutina() {
  const { gimnasio, socio } = await exigirSocio();
  const rutina = await rutinaDelSocio(gimnasio, socio.id);

  return (
    <main className={estilos.rutina}>
      <h1 className={estilos.titulo}>Mi rutina</h1>
      {rutina ? (
        <Dias rutina={rutina} />
      ) : (
        <div className={estilos.cabecera}>
          <h2 className={estilos.sinRutina}>Tu instructor todavía no cargó tu rutina</h2>
        </div>
      )}
    </main>
  );
}
