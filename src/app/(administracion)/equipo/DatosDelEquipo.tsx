'use client';

import { Formulario, Par, useFormulario } from '@/app/Formulario';
import { mandar } from '@/app/mandar';
import { type DatosDelEquipo as Datos, limpiarEquipo, revisarEquipo, ROLES } from '@/comun/equipo';
import { Campo } from '@/ui/Campo';
import { Opciones } from '@/ui/Opciones';

const VACIO: Datos = { nombre: '', apellido: '', correo: '', rol: '' };
const OPCIONES = Object.entries(ROLES).map(([valor, { nombre, hace }]) => ({ valor, nombre, detalle: hace }));

type Props = {
  integrante?: Datos & { id: string };
  /** Si son los datos de quien está mirando: el correo y el rol se los tiene que cambiar otro. */
  propio?: boolean;
};

/** Para sumar a alguien al equipo o, si ya está, para corregir sus datos. */
export function DatosDelEquipo({ integrante, propio = false }: Props) {
  const { de, formulario } = useFormulario({
    inicial: integrante ? { nombre: integrante.nombre, apellido: integrante.apellido, correo: integrante.correo, rol: integrante.rol } : VACIO,
    limpiar: limpiarEquipo,
    revisar: revisarEquipo,
    guardar: (datos) => (integrante ? mandar<{ id: string }>(`equipo/${integrante.id}`, datos, 'PUT') : mandar<{ id: string }>('equipo', datos)),
    rechazos: { repetido: { correo: 'Ese correo ya lo tiene otra persona del equipo.' } },
    alGuardar: ({ id }) => window.location.replace(`/equipo#${id}`), // la lista lo marca
  });

  return (
    <Formulario
      {...formulario}
      titulo={propio ? 'Tus datos' : integrante ? 'Editar a alguien del equipo' : 'Sumar al equipo'}
      boton={integrante ? 'Guardar' : 'Sumar al equipo'}
      esperando={integrante ? 'Guardando…' : 'Sumando…'}
      volver="/equipo"
    >
      <Par>
        <Campo {...de('nombre')} rotulo="Nombre" />
        <Campo {...de('apellido')} rotulo="Apellido" />
      </Par>
      <Campo
        {...de('correo')}
        rotulo="Correo"
        ayuda={
          propio
            ? 'Tu correo y tu rol los puede cambiar otro admin.'
            : integrante
              ? 'Con este correo entra al gimnasio. Si lo cambiás, va a tener que entrar de nuevo con el otro.'
              : 'Con este correo entra al gimnasio, por la misma dirección que vos.'
        }
        type="email"
        maxLength={254}
        autoCapitalize="none"
        spellCheck={false}
        disabled={propio}
      />
      <Opciones {...de('rol')} rotulo="Rol" opciones={OPCIONES} disabled={propio} />
    </Formulario>
  );
}
