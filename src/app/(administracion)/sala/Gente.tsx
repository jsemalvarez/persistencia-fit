import Link from 'next/link';
import { describirAlerta, type EnLaSala, enQueEsta, teNecesita } from '@/comun/sala';
import { contar } from '@/comun/texto';
import { tramos } from '@/ui/disco';
import { Oculto } from '@/ui/Oculto';
import estilos from './Gente.module.css';
import { rutaDeLaFicha } from './useElegido';

type Props = { gente: EnLaSala[]; ahora: number; elegido: string | null; alElegir: (socio: string) => void };

/** Los que están entrenando. Cada uno va una sola vez: arriba si conviene acercarse, o en la lista de siempre. */
export function Gente({ gente, ...props }: Props) {
  const primero = gente.filter(teNecesita);
  const resto = gente.filter((persona) => !teNecesita(persona));
  return (
    <div className={estilos.gente}>
      {primero.length > 0 && <TeNecesitan gente={primero} {...props} />}
      {resto.length > 0 && <Entrenando gente={resto} conTitulo={primero.length > 0} {...props} />}
    </div>
  );
}

/** Con quién conviene hablar, y por qué. */
function TeNecesitan({ gente, elegido, alElegir }: Omit<Props, 'ahora'>) {
  return (
    <section className={estilos.teNecesitan}>
      <h2>Te necesitan</h2>
      <ul>
        {gente.map((persona) => (
          <li key={persona.id} data-elegida={persona.id === elegido || undefined}>
            <Nombre persona={persona} elegido={elegido} alElegir={alElegir} />
            <p>{persona.alerta && describirAlerta(persona.alerta)}</p>
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--luz)" strokeWidth="2.4">
              <path d="M8 4L16 12L8 20" />
            </svg>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** En qué anda cada uno. El color lo dice, siempre con la palabra al lado. */
function Entrenando({ gente, ahora, elegido, alElegir, conTitulo }: Props & { conTitulo: boolean }) {
  return (
    <section className={estilos.entrenando}>
      <h2>{conTitulo ? 'Entrenando ahora' : <Oculto>Entrenando ahora</Oculto>}</h2>
      <ul>
        {gente.map((persona) => {
          const { estado, palabra, tiempo } = enQueEsta(persona, ahora);
          const porSerie = tramos(persona.series, 20);
          return (
            <li key={persona.id} data-estado={estado} data-elegida={persona.id === elegido || undefined}>
              <svg
                role="img"
                aria-label={`Hizo ${persona.hechas} de ${contar(persona.series, 'serie')}`}
                viewBox="0 0 260 260"
                fill="none"
                stroke="currentColor"
                strokeWidth="34"
              >
                <path d={porSerie.join('')} strokeOpacity="0.28" />
                <path d={porSerie.slice(0, persona.hechas).join('')} />
              </svg>
              <Nombre persona={persona} elegido={elegido} alElegir={alElegir} />
              <p>{persona.ejercicio.nombre}</p>
              <strong>
                {palabra} {tiempo}
              </strong>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Abre su ficha. Se puede tocar todo el renglón. */
const Nombre = ({ persona: { id, nombre, apellido }, elegido, alElegir }: Pick<Props, 'elegido' | 'alElegir'> & { persona: EnLaSala }) => (
  <h3>
    <Link
      href={rutaDeLaFicha(id)}
      prefetch={false}
      data-socio={id}
      aria-current={id === elegido || undefined}
      onNavigate={(evento) => {
        evento.preventDefault();
        alElegir(id);
      }}
    >
      {nombre} {apellido}
    </Link>
  </h3>
);
