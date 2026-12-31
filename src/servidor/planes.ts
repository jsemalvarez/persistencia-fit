import { type DatosDelPlan, leerPrecio, type Vencimiento } from '@/comun/plan';
import { comoStaff, conRechazos, enGimnasio, esId } from '@/servidor/base';
import type { Gimnasio } from '@/servidor/gimnasio';

// Lo que vende el gimnasio. Cada cuota que se carga es de uno de sus planes.

export type Plan = { id: string; nombre: string; precio: number; vencimiento: Vencimiento; activo: boolean };

const COLUMNAS = 'id, nombre, precio::float8, vencimiento, activo';

/** Los planes del gimnasio, por nombre. Los retirados van al final. */
export function planesDelGimnasio(gimnasio: Gimnasio): Promise<Plan[]> {
  return enGimnasio(gimnasio.id, async (db) => {
    const { rows } = await db.query<Plan>(`select ${COLUMNAS} from planes order by activo desc, nombre`);
    return rows;
  });
}

/** Un plan del gimnasio, o null si no hay ninguno con ese id. */
export async function planDelGimnasio(gimnasio: Gimnasio, id: string): Promise<Plan | null> {
  if (!esId(id)) return null;
  return enGimnasio(gimnasio.id, async (db) => {
    const { rows } = await db.query<Plan>(`select ${COLUMNAS} from planes where id = $1`, [id]);
    return rows[0] ?? null;
  });
}

const RECHAZOS = { un_plan_por_nombre: 'repetido' } as const;

const comoSeGuarda = ({ nombre, precio, vencimiento, estado }: DatosDelPlan) => [nombre, leerPrecio(precio), vencimiento, estado === 'activo'];

/** Crea un plan. Los datos tienen que venir limpios y revisados. */
export const crearPlan = (gimnasio: Gimnasio, adminId: string, datos: DatosDelPlan) =>
  conRechazos(RECHAZOS, () =>
    comoStaff(gimnasio.id, adminId, async (db) => {
      const { rows } = await db.query<{ id: string }>('select crear_plan($1, $2, $3, $4) as id', comoSeGuarda(datos));
      return rows[0];
    }),
  );

/** Corrige un plan. Lo nuevo vale para las cuotas que se carguen desde ahora. */
export async function editarPlan(
  gimnasio: Gimnasio,
  adminId: string,
  id: string,
  datos: DatosDelPlan,
): Promise<{ id: string } | { error: 'repetido' | 'no_existe' }> {
  if (!esId(id)) return { error: 'no_existe' };
  return conRechazos(RECHAZOS, () =>
    comoStaff(gimnasio.id, adminId, async (db) => {
      const { rows } = await db.query<{ encontrado: boolean }>('select editar_plan($1, $2, $3, $4, $5) as encontrado', [id, ...comoSeGuarda(datos)]);
      return rows[0].encontrado ? { id } : { error: 'no_existe' as const };
    }),
  );
}
