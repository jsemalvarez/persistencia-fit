import { conEquipo, responder } from '@/servidor/api';
import { quienesEntrenan } from '@/servidor/sala';

/** Quiénes están entrenando ahora. Con ?socio=, también la ficha de esa persona. La sala lo pregunta cada pocos segundos. */
export const GET = conEquipo(async (pedido, { gimnasio }) => responder(await quienesEntrenan(gimnasio, new URL(pedido.url).searchParams.get('socio'))));
