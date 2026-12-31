import { headers } from 'next/headers';
import { notFound, redirect } from 'next/navigation';
import { cache } from 'react';
import { entradaDelPedido } from '@/servidor/entrada';
import { esDeLaPlataforma, gimnasioDelPedido } from '@/servidor/gimnasio';
import { personaDeLaSesion } from '@/servidor/ingreso';
import { PUERTA_DE_LA_PLATAFORMA, puertaDelGimnasio } from '@/servidor/puertas';

// Lo piden el marco y la página: con cache() se busca una sola vez por pedido.

export const gimnasioActual = cache(async () => gimnasioDelPedido(await headers()));

/** Si es el panel del super admin, que no es de ningún gimnasio. */
export const enLaPlataforma = async () => esDeLaPlataforma(await headers());

/** Quien ya entró: alguien del equipo o un socio en la dirección de su gimnasio, o un super admin en la plataforma. */
export const personaActual = cache(async () => {
  if (await enLaPlataforma()) return personaDeLaSesion(PUERTA_DE_LA_PLATAFORMA, await headers());
  const gimnasio = await gimnasioActual();
  return gimnasio && personaDeLaSesion(puertaDelGimnasio(gimnasio), await headers());
});

/** Quien entró a la app de un gimnasio. Si todavía no entró, lo manda al ingreso. */
async function exigirPersona() {
  const gimnasio = await gimnasioActual();
  if (!gimnasio) notFound();
  const persona = await personaActual();
  if (!persona) redirect('/ingreso');
  return { gimnasio, persona };
}

/** Para las pantallas del socio, que incluyen la primera de la app: a los demás los manda a la suya. El instructor arranca en la sala. */
export async function exigirSocio() {
  if (await enLaPlataforma()) redirect('/gimnasios');
  const { gimnasio, persona } = await exigirPersona();
  if (persona.rol !== 'socio') redirect(persona.rol === 'instructor' ? '/sala' : '/socios');
  return { gimnasio, socio: persona };
}

/** Para el panel del gimnasio, donde entra su equipo. Para un socio no existe. */
export async function exigirEquipo() {
  const { gimnasio, persona } = await exigirPersona();
  if (persona.rol === 'socio') notFound();
  return { gimnasio, persona, esAdmin: persona.rol === 'admin' };
}

/** Para las pantallas del panel que son solo del admin. Para los demás no existen. */
export async function exigirAdmin() {
  const { gimnasio, persona, esAdmin } = await exigirEquipo();
  if (!esAdmin) notFound();
  return { gimnasio, admin: persona };
}

/** Si este equipo es el que lee los pases en la puerta del gimnasio. */
export async function esLaEntrada() {
  const gimnasio = await gimnasioActual();
  return gimnasio !== null && (await entradaDelPedido(gimnasio, await headers())) !== null;
}

/** Para las pantallas de la plataforma. En la dirección de un gimnasio no existen. */
export async function exigirSuperAdmin() {
  if (!(await enLaPlataforma())) notFound();
  const superAdmin = await personaActual();
  if (!superAdmin) redirect('/ingreso');
  return superAdmin;
}
