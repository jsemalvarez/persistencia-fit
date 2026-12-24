import { delEntorno } from '@/servidor/entorno';

type Codigo = { para: string; codigo: string; gimnasio: string; minutos: number };

/** Manda el código al socio. Es el único lugar que sabe con qué se mandan los correos. */
export async function mandarCodigo({ para, codigo, gimnasio, minutos }: Codigo) {
  // Por ahora no hay servicio de correo. Se elige a propósito, para que nunca pase solo en producción.
  if (delEntorno('CORREO') !== 'consola') throw new Error('CORREO: la única opción por ahora es "consola".');
  console.log(`\n  Correo para ${para}\n  ${gimnasio}: tu código es ${codigo}. Vence en ${minutos} minutos.\n`);
}
