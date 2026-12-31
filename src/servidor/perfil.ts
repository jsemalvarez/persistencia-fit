import type { Perfil } from '@/comun/perfil';
import { comoSocio, conRechazos, enGimnasio } from '@/servidor/base';
import type { Gimnasio } from '@/servidor/gimnasio';

/** Los datos con los que lo cargó el gimnasio. El color no viene acá: ya se sabe por la sesión. */
export async function perfilDelSocio(gimnasio: Gimnasio, socioId: string): Promise<Perfil> {
  const { rows } = await enGimnasio(gimnasio.id, (db) =>
    db.query<Perfil>('select nombre, apellido, email as correo from socios where id = $1', [socioId]),
  );
  return rows[0];
}

/** Cambia el color de su app. */
export const elegirColor = (gimnasio: Gimnasio, socioId: string, color: string): Promise<{ ok: true } | { error: 'color' }> =>
  conRechazos({ socios_color_check: 'color' } as const, async () => {
    await comoSocio(gimnasio.id, socioId, (db) => db.query('select elegir_color($1)', [color]));
    return { ok: true } as const;
  });
