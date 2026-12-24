import { headers } from 'next/headers';
import { notFound, redirect } from 'next/navigation';
import { cache } from 'react';
import { gimnasioDelPedido } from '@/servidor/gimnasio';
import { socioDeLaSesion } from '@/servidor/ingreso';

// Lo piden el marco y la página: con cache() se busca una sola vez por pedido.

export const gimnasioActual = cache(async () => gimnasioDelPedido(await headers()));

export const socioActual = cache(async () => {
  const gimnasio = await gimnasioActual();
  return gimnasio && socioDeLaSesion(gimnasio, await headers());
});

/** Para las pantallas del socio: si no entró, lo manda al ingreso. */
export async function exigirSocio() {
  const gimnasio = await gimnasioActual();
  if (!gimnasio) notFound();
  const socio = await socioActual();
  if (!socio) redirect('/ingreso');
  return { gimnasio, socio };
}
