import { headers } from 'next/headers';

/** Lo que va después de la dirección de cada gimnasio: en vertice.localhost:3100, "localhost:3100". */
export const dominioDeLosGimnasios = async () => ((await headers()).get('host') ?? '').replace(/^admin\./, '');
