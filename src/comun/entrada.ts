/** Lo que la pantalla de la entrada sabe de quien pasó: lo justo para saludar. La ve cualquiera que esté en la puerta. */
export type Entrada = {
  ingreso: string; // para reconocer que es la misma persona, que sigue ahí
  nombre: string;
  color: string;
  hora: string;
  nuevo: boolean; // si no, ya había entrado hace un rato
};

/** Un día de un socio, para el equipo: '2026-12-29', y a qué hora entró si vino. Si la cargaron a mano, quién. */
export type DiaDeEntradas = { dia: string; entro: { hora: string; cargo: string | null } | null };
