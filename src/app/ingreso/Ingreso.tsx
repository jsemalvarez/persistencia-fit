'use client';

import { useState } from 'react';
import { PedirCodigo } from './PedirCodigo';
import { PedirCorreo } from './PedirCorreo';

/** Primero el correo y después el código. Con "plataforma" es el del super admin, que no es de ningún gimnasio. */
export function Ingreso({ plataforma }: { plataforma: boolean }) {
  const [correo, setCorreo] = useState('');
  const [espera, setEspera] = useState<number | null>(null); // null: todavía no se mandó el código

  if (espera === null) {
    return (
      <PedirCorreo
        plataforma={plataforma}
        inicial={correo}
        alMandar={(aQuien, segundos) => {
          setCorreo(aQuien);
          setEspera(segundos);
        }}
      />
    );
  }
  return <PedirCodigo correo={correo} espera={espera} alCambiarCorreo={() => setEspera(null)} />;
}
