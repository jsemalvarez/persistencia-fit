import { conAdmin, responder } from '@/servidor/api';
import { darDeAlta, darDeBaja } from '@/servidor/socios';

type Contexto = { params: Promise<{ id: string }> };

const segun = (encontrado: boolean) => (encontrado ? responder({ ok: true }) : responder({ error: 'no_existe' }, 404));

/** Da de baja al socio. Pedirlo dos veces es lo mismo que una. */
export const PUT = conAdmin(async (_, { gimnasio, admin }, { params }: Contexto) => segun(await darDeBaja(gimnasio, admin.id, (await params).id)));

/** Le saca la baja: vuelve a ser socio, con todo lo que tenía. */
export const DELETE = conAdmin(async (_, { gimnasio, admin }, { params }: Contexto) => segun(await darDeAlta(gimnasio, admin.id, (await params).id)));
