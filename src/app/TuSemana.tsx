import type { Semana } from '@/servidor/semana';
import { Tarjeta } from './Tarjeta';
import estilos from './TuSemana.module.css';

const DIAS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
const nombrar = new Intl.ListFormat('es');

/** Los días que vino esta semana. A los que faltó no les pone ninguna marca: es para animar, no para retar. */
export function TuSemana({ semana: { vino, hoy, meta } }: { semana: Semana }) {
  const dias = vino.length === 1 ? '1 día' : `${vino.length} días`;
  // Si no tiene rutina, o ya vino más de lo que marca, "4 de 3 días" no diría nada.
  const valor = meta && vino.length <= meta ? `${vino.length} de ${meta} ${meta === 1 ? 'día' : 'días'}` : dias;
  const viniste = vino.length > 0 ? `Viniste ${nombrar.format(vino.map((dia) => `el ${DIAS[dia]}`))}` : 'Todavía no viniste';

  return (
    <Tarjeta rotulo="Tu semana" valor={valor}>
      <div role="img" aria-label={viniste} className={estilos.tira}>
        {DIAS.map((nombre, dia) => (
          <span key={nombre} className={estilos.dia} data-vino={vino.includes(dia) || undefined} data-hoy={dia === hoy || undefined}>
            {nombre[0].toUpperCase()}
          </span>
        ))}
      </div>
    </Tarjeta>
  );
}
