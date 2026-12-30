import type { DatosDeGimnasio } from '@/comun/gimnasio';
import { comoSuperAdmin, conRechazos } from '@/servidor/base';

export type GimnasioDeLaLista = {
  id: string;
  nombre: string;
  direccion: string;
  socios: number;
  admins: { nombre: string; correo: string }[];
};

/** Todos los gimnasios, por nombre. De los socios se sabe solo cuántos son. */
export function gimnasiosDeLaPlataforma(superAdminId: string): Promise<GimnasioDeLaLista[]> {
  return comoSuperAdmin(superAdminId, async (db) => {
    const { rows } = await db.query<GimnasioDeLaLista>(
      `select g.id, g.nombre, g.slug as direccion, coalesce(s.cantidad, 0) as socios, a.admins
       from gimnasios g
       left join socios_por_gimnasio() s on s.gimnasio_id = g.id
       cross join lateral (
         select coalesce(json_agg(json_build_object('nombre', nombre || ' ' || apellido, 'correo', email) order by creado_en), '[]') as admins
         from staff where gimnasio_id = g.id and rol = 'admin'
       ) a
       order by g.nombre`,
    );
    return rows;
  });
}

// La tiene otro gimnasio, o es una de las que nos guardamos.
const RECHAZOS = { gimnasios_slug_key: 'ocupada', direccion_reservada: 'ocupada' } as const;

/** Crea el gimnasio con su admin. Los datos tienen que venir limpios y revisados. */
export const crearGimnasio = (superAdminId: string, datos: DatosDeGimnasio) =>
  conRechazos(RECHAZOS, () =>
    comoSuperAdmin(superAdminId, async (db) => {
      const { rows } = await db.query<{ id: string }>('select crear_gimnasio($1, $2, $3, $4, $5) as id', [
        datos.nombre,
        datos.direccion,
        datos.adminNombre,
        datos.adminApellido,
        datos.adminCorreo,
      ]);
      return rows[0];
    }),
  );
