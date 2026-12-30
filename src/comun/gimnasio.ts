import { errorDeCorreo, errorDeNombre, sinEspaciosDeMas, soloErrores } from '@/comun/campos';
import { limpiarCorreo } from '@/comun/correo';

/** Lo que hace falta para crear un gimnasio. Lo revisan igual el formulario y el servidor. */
export const CAMPOS_DEL_GIMNASIO = ['nombre', 'direccion', 'adminNombre', 'adminApellido', 'adminCorreo'] as const;
export type DatosDeGimnasio = Record<(typeof CAMPOS_DEL_GIMNASIO)[number], string>;

export const LARGO_DIRECCION = 40;

/** Deja solo letras sin acento, números y guiones, que es lo que puede ir en una dirección: "Peñarol Sur" → "penarol-sur" */
export const aDireccion = (texto: string) =>
  texto
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-/, '')
    .slice(0, LARGO_DIRECCION);

/** La dirección que se le propone según el nombre. "Gimnasio" al principio no suma: Gimnasio Vértice → vertice */
export const direccionSugerida = (nombre: string) => sinGuionAlFinal(aDireccion(nombre).replace(/^(gimnasio|gym)-(?=.)/, ''));

/** Los datos como se guardan: sin espacios de más, y el correo y la dirección en minúsculas. */
export const limpiarGimnasio = (datos: DatosDeGimnasio): DatosDeGimnasio => ({
  nombre: sinEspaciosDeMas(datos.nombre),
  direccion: sinGuionAlFinal(datos.direccion.trim().toLowerCase()),
  adminNombre: sinEspaciosDeMas(datos.adminNombre),
  adminApellido: sinEspaciosDeMas(datos.adminApellido),
  adminCorreo: limpiarCorreo(datos.adminCorreo),
});

/** Qué hay que corregir en cada campo, con los datos ya limpios. Si está todo bien, no devuelve nada. */
export const revisarGimnasio = (datos: DatosDeGimnasio) =>
  soloErrores({
    nombre: errorDeNombre(datos.nombre, 'Falta el nombre del gimnasio.'),
    direccion: errorDeDireccion(datos.direccion),
    adminNombre: errorDeNombre(datos.adminNombre, 'Falta el nombre.'),
    adminApellido: errorDeNombre(datos.adminApellido, 'Falta el apellido.'),
    adminCorreo: datos.adminCorreo ? errorDeCorreo(datos.adminCorreo) : 'Falta el correo.',
  });

function errorDeDireccion(direccion: string) {
  if (!direccion) return 'Falta la dirección.';
  if (direccion.length > LARGO_DIRECCION || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(direccion)) {
    return `Usá letras sin acento, números y guiones. Hasta ${LARGO_DIRECCION}.`;
  }
}

const sinGuionAlFinal = (texto: string) => texto.replace(/-$/, '');
