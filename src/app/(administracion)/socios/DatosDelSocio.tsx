'use client';

import { useState } from 'react';
import { Formulario, Par, useFormulario } from '@/app/Formulario';
import { mandar } from '@/app/mandar';
import { limpiarSocio, revisarSocio, type DatosDelSocio as Datos } from '@/comun/socio';
import type { DuenoDelCorreo } from '@/servidor/socios';
import { Campo } from '@/ui/Campo';
import { DarDeAlta } from './DarDeAlta';

const VACIO: Datos = { nombre: '', apellido: '', correo: '' };

/** Para crear un socio o, si ya existe, para corregir sus datos. */
export function DatosDelSocio({ socio }: { socio?: Datos & { id: string } }) {
  const volver = socio ? `/socios/${socio.id}` : '/socios';
  const [yaEstuvo, setYaEstuvo] = useState<DuenoDelCorreo | null>(null);

  async function crear(datos: Datos) {
    const respuesta = await mandar<{ id: string }>('socios', datos);
    if ('motivo' in respuesta && respuesta.motivo === 'de_baja') setYaEstuvo(respuesta.detalle as DuenoDelCorreo);
    return respuesta;
  }

  const { de, formulario } = useFormulario({
    inicial: socio ? { nombre: socio.nombre, apellido: socio.apellido, correo: socio.correo } : VACIO,
    limpiar: limpiarSocio,
    revisar: revisarSocio,
    guardar: (datos) => (socio ? mandar<{ id: string }>(`socios/${socio.id}`, datos, 'PUT') : crear(datos)),
    rechazos: { repetido: { correo: 'Ese correo ya lo tiene otro socio.' }, de_baja: { correo: 'Ese correo lo tiene un socio dado de baja.' } },
    alGuardar: ({ id }) => window.location.replace(socio ? volver : `${volver}#${id}`), // la lista marca al nuevo
  });

  return (
    <>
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
      {yaEstuvo && (
        <DarDeAlta
          id={yaEstuvo.id}
          titulo={`${yaEstuvo.nombre} ${yaEstuvo.apellido} ya fue socio`}
          detalle="Ese correo es el suyo, y está dado de baja."
          alCerrar={() => setYaEstuvo(null)}
        />
      )}
    </>
  );
}
