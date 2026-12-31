import { exigirSocio } from '@/app/pedido';
import { fechaLarga } from '@/comun/fecha';
import { ultimoAviso } from '@/servidor/avisos';
import { cuotaDelSocio } from '@/servidor/cuota';
import { rutinaDelSocio } from '@/servidor/rutina';
import { semanaDelSocio } from '@/servidor/semana';
import { MarcaGimnasio } from '@/ui/MarcaGimnasio';
import { Aviso } from './Aviso';
import { BotonQr } from './BotonQr';
import { HoyTeToca } from './HoyTeToca';
import estilos from './page.module.css';
import { PonerAlDia } from './PonerAlDia';
import { TuCuota } from './TuCuota';
import { TuSemana } from './TuSemana';

export default async function Inicio() {
  const { gimnasio, socio } = await exigirSocio();
  const [rutina, semana, cuota, aviso] = await Promise.all([
    rutinaDelSocio(gimnasio, socio.id),
    semanaDelSocio(gimnasio, socio.id),
    cuotaDelSocio(gimnasio, socio.id),
    ultimoAviso(gimnasio),
  ]);

  return (
    <main className={estilos.inicio}>
      <PonerAlDia />
      <div className={estilos.arriba}>
        <MarcaGimnasio nombre={gimnasio.nombre} chica />
        <BotonQr yaEntro={semana.entro !== null} />
      </div>
      <h1 className={estilos.saludo}>Hola, {socio.nombre}</h1>
      <p className={estilos.fecha}>{semana.entro ? `Entraste a las ${semana.entro}` : fechaLarga(new Date(), gimnasio.zonaHoraria)}</p>
      <HoyTeToca rutina={rutina} yaEntro={semana.entro !== null} />
      <div className={estilos.resumen}>
        <TuSemana semana={semana} />
        <TuCuota cuota={cuota} />
      </div>
      {aviso && <Aviso texto={aviso} />}
    </main>
  );
}
