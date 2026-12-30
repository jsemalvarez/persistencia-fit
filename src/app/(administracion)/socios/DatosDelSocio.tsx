'use client';

import { Formulario, Par, useFormulario } from '@/app/Formulario';
import { mandar } from '@/app/mandar';
import { limpiarSocio, revisarSocio, type DatosDelSocio as Datos } from '@/comun/socio';
import { Campo } from '@/ui/Campo';

const VACIO: Datos = { nombre: '', apellido: '', correo: '' };

/** Para crear un socio o, si ya existe, para corregir sus datos. */
export function DatosDelSocio({ socio }: { socio?: Datos & { id: string } }) {
  const volver = socio ? `/socios/${socio.id}` : '/socios';
  const { de, formulario } = useFormulario({
    inicial: socio ? { nombre: socio.nombre, apellido: socio.apellido, correo: socio.correo } : VACIO,
    limpiar: limpiarSocio,
    revisar: revisarSocio,
    guardar: (datos) => (socio ? mandar<{ id: string }>(`socios/${socio.id}`, datos, 'PUT') : mandar<{ id: string }>('socios', datos)),
    rechazos: { repetido: { correo: 'Ese correo ya lo tiene otro socio.' } },
    alGuardar: ({ id }) => window.location.replace(socio ? volver : `${volver}#${id}`), // la lista marca al nuevo
  });

  return (
    <Formulario
      {...formulario}
      titulo={socio ? 'Editar socio' : 'Crear socio'}
      boton={socio ? 'Guardar' : 'Crear socio'}
      esperando={socio ? 'Guardando…' : 'Creando…'}
      volver={volver}
    >
      <Par>
        <Campo {...de('nombre')} rotulo="Nombre" />
        <Campo {...de('apellido')} rotulo="Apellido" />
      </Par>
      <Campo
        {...de('correo')}
        rotulo="Correo (opcional)"
        ayuda={
          socio?.correo
            ? 'Con este correo entra a la app. Si lo cambiás, va a tener que entrar de nuevo con el otro.'
            : 'Con este correo entra a la app. Si no tiene, lo podés cargar después.'
        }
        type="email"
        maxLength={254}
        autoCapitalize="none"
        spellCheck={false}
      />
    </Formulario>
  );
}
