'use client';

import { useState } from 'react';
import { Formulario, Grupo, Par, useFormulario } from '@/app/Formulario';
import { mandar } from '@/app/mandar';
import { aDireccion, direccionSugerida, LARGO_DIRECCION, limpiarGimnasio, revisarGimnasio } from '@/comun/gimnasio';
import { Campo } from '@/ui/Campo';

export function CrearGimnasio({ dominio }: { dominio: string }) {
  const [elegida, setElegida] = useState(false); // si la dirección la escribió, ya no se la cambiamos
  const { de, escribir, formulario } = useFormulario({
    inicial: { nombre: '', direccion: '', adminNombre: '', adminApellido: '', adminCorreo: '' },
    limpiar: limpiarGimnasio,
    revisar: revisarGimnasio,
    guardar: (datos) => mandar<{ direccion: string }>('gimnasios', datos),
    rechazos: { ocupada: { direccion: 'Esa dirección ya está ocupada. Probá con otra.' } },
    alGuardar: ({ direccion }) => window.location.replace(`/gimnasios#${direccion}`), // la lista lo marca
  });

  return (
    <Formulario {...formulario} titulo="Crear gimnasio" boton="Crear gimnasio" esperando="Creando…" volver="/gimnasios">
      <Campo
        {...de('nombre')}
        rotulo="Nombre del gimnasio"
        onChange={({ target: { value: nombre } }) => escribir(elegida ? { nombre } : { nombre, direccion: direccionSugerida(nombre) })}
      />
      <Campo
        {...de('direccion')}
        rotulo="Dirección de su app"
        ayuda="Es por donde van a entrar sus socios."
        final={`.${dominio}`}
        onChange={({ target }) => {
          const direccion = aDireccion(target.value);
          setElegida(direccion !== ''); // si la borra, se la volvemos a proponer
          escribir({ direccion });
        }}
        maxLength={LARGO_DIRECCION}
        autoCapitalize="none"
        spellCheck={false}
      />
      <Grupo titulo="Su admin">
        <Par>
          <Campo {...de('adminNombre')} rotulo="Nombre" />
          <Campo {...de('adminApellido')} rotulo="Apellido" />
        </Par>
        <Campo
          {...de('adminCorreo')}
          rotulo="Correo"
          ayuda="Con este correo va a entrar a manejar su gimnasio."
          type="email"
          maxLength={254}
          autoCapitalize="none"
          spellCheck={false}
        />
      </Grupo>
    </Formulario>
  );
}
