/** Como se guarda en la base: sin espacios alrededor y en minúsculas. */
export const limpiarCorreo = (texto: string) => texto.trim().toLowerCase();

export const esCorreo = (correo: string) => correo.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(correo);
