import { MUSCULOS } from '@/comun/musculos';
import { describirSeries } from '@/comun/texto';
import type { EjercicioDeRutina } from '@/servidor/rutina';
import { Boton } from '@/ui/Boton';
import { Figura } from '@/ui/Figura';
import { Hoja } from '@/ui/Hoja';
import { Movimiento } from '@/ui/movimiento/Movimiento';
import { MOVIMIENTOS } from '@/ui/movimiento/movimientos';
import estilos from './ComoSeHace.module.css';

/** Lo que hay que saber antes de hacer un ejercicio: series y repeticiones, qué músculos trabaja y la nota del instructor. */
export function ComoSeHace({ ejercicio, alCerrar }: { ejercicio: EjercicioDeRutina; alCerrar: () => void }) {
  const { nombre, series, musculos, nota } = ejercicio;
  const movimiento = MOVIMIENTOS[ejercicio.movimiento ?? ''];
  return (
    <Hoja titulo={nombre} alCerrar={alCerrar}>
      <p className={estilos.plan}>{describirSeries(series)}</p>
      <div className={estilos.cuerpo} data-dibujo={movimiento && forma(movimiento.recorte)}>
        {movimiento ? (
          <div className={estilos.movimiento}>
            <Movimiento movimiento={movimiento} ejercicio={nombre} musculos={musculos} />
          </div>
        ) : (
          <Figura musculos={musculos} />
        )}
        <ul className={estilos.musculos}>
          {musculos.map(({ musculo, series }) => (
            <li key={musculo} data-apoyo={series === 0 || undefined}>
              <span>{series === 0 ? 'De apoyo' : 'Trabaja'}</span>
              <strong>{MUSCULOS[musculo]}</strong>
            </li>
          ))}
        </ul>
      </div>
      {nota && (
        <>
          <h3 className={estilos.rotulo}>Nota de tu instructor</h3>
          <p className={estilos.nota}>{nota}</p>
        </>
      )}
      <form method="dialog" className={estilos.accion}>
        <Boton>Entendido</Boton>
      </form>
    </Hoja>
  );
}

/** Un dibujo ancho lleva los músculos abajo; uno alto, al costado. */
const forma = ([, , ancho, alto]: [number, number, number, number]) => (ancho > alto ? 'ancho' : 'alto');
