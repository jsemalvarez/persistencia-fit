import { errorDeCorreo, errorDeNombre, sinEspaciosDeMas, soloErrores } from '@/comun/campos';
import { limpiarCorreo } from '@/comun/correo';

/** Lo que el admin carga de un socio. El correo puede quedar vacío: ese socio todavía no entra a la app. */
export const CAMPOS_DEL_SOCIO = ['nombre', 'apellido', 'correo'] as const;
export type DatosDelSocio = Record<(typeof CAMPOS_DEL_SOCIO)[number], string>;

/** Los datos como se guardan: sin espacios de más, y el correo en minúsculas. */
export const limpiarSocio = (datos: DatosDelSocio): DatosDelSocio => ({
  nombre: sinEspaciosDeMas(datos.nombre),
  apellido: sinEspaciosDeMas(datos.apellido),
  correo: limpiarCorreo(datos.correo),
});

/** Qué hay que corregir en cada campo, con los datos ya limpios. Si está todo bien, no devuelve nada. */
export const revisarSocio = ({ nombre, apellido, correo }: DatosDelSocio) =>
  soloErrores({
    nombre: errorDeNombre(nombre, 'Falta el nombre.'),
    apellido: errorDeNombre(apellido, 'Falta el apellido.'),
    correo: correo ? errorDeCorreo(correo) : undefined,
  });
