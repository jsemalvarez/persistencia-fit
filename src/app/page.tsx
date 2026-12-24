import { notFound, redirect } from 'next/navigation';
import { fechaLarga } from '@/comun/fecha';
import { ultimoAviso } from '@/servidor/avisos';
import { cuotaDelSocio } from '@/servidor/cuota';
import { diaQueToca } from '@/servidor/rutina';
import { semanaDelSocio } from '@/servidor/semana';
import { MarcaGimnasio } from '@/ui/MarcaGimnasio';
import { Aviso } from './Aviso';
import { HoyTeToca } from './HoyTeToca';
import estilos from './page.module.css';
import { gimnasioActual, socioActual } from './pedido';
import { RenovarSesion } from './RenovarSesion';
import { TuCuota } from './TuCuota';
import { TuSemana } from './TuSemana';

export default async function Inicio() {
  const gimnasio = await gimnasioActual();
  if (!gimnasio) notFound();
  const socio = await socioActual();
  if (!socio) redirect('/ingreso');
  const [dia, semana, cuota, aviso] = await Promise.all([
    diaQueToca(gimnasio, socio.id),
    semanaDelSocio(gimnasio, socio.id),
    cuotaDelSocio(gimnasio, socio.id),
    ultimoAviso(gimnasio),
  ]);

  return (
    <main className={estilos.inicio}>
      <RenovarSesion />
      <MarcaGimnasio nombre={gimnasio.nombre} chica />
      <h1 className={estilos.saludo}>Hola, {socio.nombre}</h1>
      <p className={estilos.fecha}>{fechaLarga(new Date(), gimnasio.zonaHoraria)}</p>
      <HoyTeToca dia={dia} />
      <div className={estilos.resumen}>
        <TuSemana semana={semana} />
        <TuCuota cuota={cuota} />
      </div>
      {aviso && <Aviso texto={aviso} />}
    </main>
  );
}
