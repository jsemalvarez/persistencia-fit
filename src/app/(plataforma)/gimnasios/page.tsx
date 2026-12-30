import type { Metadata } from 'next';
import { TituloDelPanel } from '@/app/Panel';
import { exigirSuperAdmin } from '@/app/pedido';
import { contar } from '@/comun/texto';
import { gimnasiosDeLaPlataforma } from '@/servidor/plataforma';
import { EnlaceBoton } from '@/ui/Boton';
import { Oculto } from '@/ui/Oculto';
import { dominioDeLosGimnasios } from '../dominio';
import estilos from './page.module.css';

export const metadata: Metadata = { title: 'Gimnasios' };

export default async function Gimnasios() {
  const superAdmin = await exigirSuperAdmin();
  const gimnasios = await gimnasiosDeLaPlataforma(superAdmin.id);
  const dominio = await dominioDeLosGimnasios();

  return (
    <>
      <TituloDelPanel titulo="Gimnasios" accion={<EnlaceBoton href="/gimnasios/nuevo">Crear gimnasio</EnlaceBoton>}>
        {gimnasios.length === 0 && 'Todavía no hay ninguno.'}
      </TituloDelPanel>
      <ul className={estilos.lista}>
        {gimnasios.map(({ id, nombre, direccion, socios, admins }) => (
          <li key={id} id={direccion}>
            <h2>{nombre}</h2>
            <p className={estilos.socios}>{contar(socios, 'socio')}</p>
            <a href={`//${direccion}.${dominio}`} target="_blank" rel="noreferrer">
              {direccion}.{dominio}
              <Oculto> (se abre en otra pestaña)</Oculto>
            </a>
            {admins.length === 0 && <p className={estilos.admin}>Todavía no tiene admin</p>}
            {admins.map(({ nombre: admin, correo }) => (
              <p key={correo} className={estilos.admin}>
                Admin: {admin}, {correo}
              </p>
            ))}
          </li>
        ))}
      </ul>
    </>
  );
}
