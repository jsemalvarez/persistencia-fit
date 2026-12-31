'use client';

import type { PaseALaVista } from '@/comun/pase';
import { Aviso } from '@/ui/Aviso';
import { Qr } from '@/ui/Qr';
import estilos from './page.module.css';
import { useCodigo } from './useCodigo';

/** El QR, que se renueva solo. Sin conexión, cuando el último vence, en su lugar dice qué pasa. */
export function Codigo({ inicial }: { inicial: PaseALaVista }) {
  const { codigo, motivo } = useCodigo(inicial);
  return (
    <>
      <div className={estilos.codigo}>
        {codigo ? (
          <Qr texto={codigo} nombre="Tu código QR" />
        ) : (
          motivo && (
            <Aviso
              titulo={motivo === 'conexion' ? 'No hay conexión' : 'Algo falló de nuestro lado'}
              texto="Seguimos probando: tu código vuelve solo."
            />
          )
        )}
      </div>
      <p className={estilos.donde}>{codigo && 'Mostralo en la entrada'}</p>
    </>
  );
}
