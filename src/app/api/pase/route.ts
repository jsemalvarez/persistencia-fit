import { conSocio, responder } from '@/servidor/api';
import { mostrarPase } from '@/servidor/pase';

/** El pase que vale ahora. La pantalla lo pide seguido, para enterarse también de que se lo leyeron. */
export const GET = conSocio(async (_, { gimnasio, socio }) => responder(await mostrarPase(gimnasio, socio.id)));
