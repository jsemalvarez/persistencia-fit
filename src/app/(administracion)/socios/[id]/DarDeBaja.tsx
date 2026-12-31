'use client';

import { useState } from 'react';
import { mandar } from '@/app/mandar';
import { BotonTexto } from '@/ui/Boton';
import { Confirmar } from '../../Confirmar';
import estilos from './DarDeBaja.module.css';

/** Es solo del admin. Va al final de la página, lejos de lo que se toca todos los días. */
export function DarDeBaja({ socio }: { socio: { id: string; nombre: string } }) {
  const [abierta, abrir] = useState(false);

  return (
    <div className={estilos.baja}>
      <BotonTexto onClick={() => abrir(true)} aria-haspopup="dialog">
        Dar de baja
      </BotonTexto>
      {abierta && (
        <Confirmar
          titulo={`¿Dar de baja a ${socio.nombre}?`}
          detalle="Deja de poder entrar a la app y al gimnasio con su pase. Sus pagos, sus entradas y su rutina quedan guardados."
          boton="Dar de baja"
          pedir={() => mandar(`socios/${socio.id}/baja`, {}, 'PUT')}
          alTerminar={() => window.location.replace('/socios')} // su página ya no existe: que "Atrás" no vuelva a ella
          alCerrar={() => abrir(false)}
        />
      )}
    </div>
  );
}
