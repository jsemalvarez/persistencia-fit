import { DIAS_DE_LA_SEMANA } from '@/comun/fecha';
import { contarDias } from '@/comun/texto';
import type { Semana } from '@/servidor/semana';
import { Tarjeta } from './Tarjeta';
import estilos from './TuSemana.module.css';

const nombrar = new Intl.ListFormat('es');

/** Los días que vino esta semana. A los que faltó no les pone ninguna marca: es para animar, no para retar. */
export function TuSemana({ semana: { vino, hoy, meta } }: { semana: Semana }) {
  const viniste = vino.length > 0 ? `Viniste ${nombrar.format(vino.map((dia) => `el ${DIAS_DE_LA_SEMANA[dia]}`))}` : 'Todavía no viniste';

  return (
    <Tarjeta rotulo="Tu semana" valor={contarDias(vino.length, meta)}>
      <div role="img" aria-label={viniste} className={estilos.tira}>
        {DIAS_DE_LA_SEMANA.map((nombre, dia) => (
          <span key={nombre} className={estilos.dia} data-vino={vino.includes(dia) || undefined} data-hoy={dia === hoy || undefined}>
            {nombre[0].toUpperCase()}
          </span>
        ))}
      </div>
    </Tarjeta>
  );
}
