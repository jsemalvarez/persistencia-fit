import { errorDeCorreo, errorDeNombre, sinEspaciosDeMas, soloErrores } from '@/comun/campos';
import { limpiarCorreo } from '@/comun/correo';

/** Lo que puede ser alguien del equipo de un gimnasio. Recepción se suma cuando exista su pantalla. */
export const ROLES = {
  admin: { nombre: 'Admin', hace: 'Maneja el gimnasio: los socios, las cuotas y el equipo.' },
  instructor: { nombre: 'Instructor', hace: 'Ve a los socios y les arma la rutina.' },
} as const;
export type Rol = keyof typeof ROLES;

/** Lo que el admin carga de cada uno. */
export const CAMPOS_DEL_EQUIPO = ['nombre', 'apellido', 'correo', 'rol'] as const;
export type DatosDelEquipo = Record<(typeof CAMPOS_DEL_EQUIPO)[number], string>;

/** Los datos como se guardan: sin espacios de más, y el correo en minúsculas. */
export const limpiarEquipo = ({ nombre, apellido, correo, rol }: DatosDelEquipo): DatosDelEquipo => ({
  nombre: sinEspaciosDeMas(nombre),
  apellido: sinEspaciosDeMas(apellido),
  correo: limpiarCorreo(correo),
  rol,
});

/** Qué hay que corregir en cada campo, con los datos ya limpios. Si está todo bien, no devuelve nada. */
export const revisarEquipo = ({ nombre, apellido, correo, rol }: DatosDelEquipo) =>
  soloErrores({
    nombre: errorDeNombre(nombre, 'Falta el nombre.'),
    apellido: errorDeNombre(apellido, 'Falta el apellido.'),
    correo: correo ? errorDeCorreo(correo) : 'Falta el correo.',
    rol: Object.hasOwn(ROLES, rol) ? undefined : 'Elegí uno.',
  });
