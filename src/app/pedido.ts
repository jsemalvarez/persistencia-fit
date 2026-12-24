import { headers } from 'next/headers';
import { cache } from 'react';
import { gimnasioDelPedido } from '@/servidor/gimnasio';
import { socioDeLaSesion } from '@/servidor/ingreso';

// Lo piden el marco y la página: con cache() se busca una sola vez por pedido.

export const gimnasioActual = cache(async () => gimnasioDelPedido(await headers()));

export const socioActual = cache(async () => {
  const gimnasio = await gimnasioActual();
  return gimnasio && socioDeLaSesion(gimnasio, await headers());
});
