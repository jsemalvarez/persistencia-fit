import type { Metadata } from 'next';
import { CerrarSesion } from '@/app/CerrarSesion';
import { exigirSocio } from '@/app/pedido';
import { perfilDelSocio } from '@/servidor/perfil';
import { Aro } from '@/ui/Aro';
import { arco } from '@/ui/disco';
import estilos from './page.module.css';
import { TuColor } from './TuColor';

export const metadata: Metadata = { title: 'Perfil' };

export default async function PerfilDelSocio() {
  const { gimnasio, socio } = await exigirSocio();
  const { nombre, apellido, correo } = await perfilDelSocio(gimnasio, socio.id);

  return (
    <main className={estilos.perfil}>
      <h1>Perfil</h1>
      <Aro className={estilos.disco} apagado="" encendido={arco(24, 336)}>
        <p aria-hidden="true">
          <strong>{[...nombre][0]}</strong>
        </p>
      </Aro>
      <h2>
        {nombre} {apellido}
      </h2>
      <p className={estilos.correo}>{correo}</p>
      <TuColor inicial={socio.color} />
      <div className={estilos.salir}>
        <CerrarSesion />
      </div>
    </main>
  );
}
