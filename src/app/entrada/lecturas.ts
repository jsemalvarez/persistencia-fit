import type { Respuesta } from '@/app/mandar';
import type { Entrada } from '@/comun/entrada';

/** Lo que dice la pantalla: el saludo a quien entró, o por qué no se pudo. */
export type Cartel = { entrada: Entrada } | { motivo: string };

const DURA = 5_000; // un cartel, aunque el celular ya no esté
const SE_FUE = 1_500; // sin ver un código: la cámara a veces se pierde alguno
const REINTENTO = 3_000;

/**
 * Qué hacer con lo que ve la cámara, varias veces por segundo: el código que leyó, o null si no hay ninguno.
 * Cada código se manda una sola vez mientras sigue delante. Si se renueva y es la misma persona, que se quedó ahí, el saludo no cambia;
 * si se fue y volvió, sí. El cartel queda hasta que se va, y el que viene atrás no tiene que esperar.
 */
export function crearLector(registrar: (codigo: string) => Promise<Respuesta<Entrada>>, mostrar: (cartel: Cartel | null) => void) {
  let codigo = '';
  let visto = -Infinity;
  let hasta = 0; // hasta cuándo queda el cartel. Cero: no hay
  let ingreso = ''; // el del último saludo, si el cartel sigue siendo ese
  let ocupado = false;

  function poner(cartel: Cartel) {
    hasta = Date.now() + DURA;
    mostrar(cartel);
  }

  return async function mirar(leido: string | null) {
    const ahora = Date.now();
    const seguia = ahora - visto < SE_FUE;
    if (leido) visto = ahora;
    else if (hasta && ahora >= hasta && !seguia) {
      hasta = 0;
      mostrar(null);
    }
    if (!leido || ocupado || (seguia && leido === codigo)) return;

    ocupado = true;
    codigo = leido;
    const respuesta = await registrar(leido);
    if ('datos' in respuesta) {
      const esElMismo = seguia && respuesta.datos.ingreso === ingreso;
      ingreso = respuesta.datos.ingreso;
      if (!esElMismo) poner({ entrada: respuesta.datos });
    } else {
      ingreso = '';
      poner(respuesta);
      if (respuesta.motivo !== 'pase') {
        await new Promise((seguir) => setTimeout(seguir, REINTENTO));
        codigo = ''; // no era culpa del código: si sigue ahí, prueba de nuevo
      }
    }
    ocupado = false;
  };
}
