'use client';

import { useActionState, useState } from 'react';
import { esCorreo, limpiarCorreo } from '@/comun/correo';
import { Aviso } from '@/ui/Aviso';
import { Boton } from '@/ui/Boton';
import { Encabezado } from '@/ui/Encabezado';
import { avisoDe, pedirCodigo, type Motivo } from './api';
import estilos from './Ingreso.module.css';

type Props = { plataforma: boolean; inicial: string; alMandar: (correo: string, espera: number) => void };

export function PedirCorreo({ plataforma, inicial, alMandar }: Props) {
  const [correo, setCorreo] = useState(inicial);
  const [motivo, setMotivo] = useState<Motivo | null>(null);

  // Va como acción del formulario para que sirva aunque toquen el botón antes de que termine de cargar.
  const [, mandar, enviando] = useActionState(async (_: null, datos: FormData) => {
    const limpio = limpiarCorreo(String(datos.get('correo') ?? ''));
    setCorreo(limpio);
    if (!esCorreo(limpio)) {
      setMotivo(limpio ? 'incompleto' : 'vacio');
      return null;
    }
    const respuesta = await pedirCodigo(limpio);
    if ('motivo' in respuesta) setMotivo(plataforma && respuesta.motivo === 'desconocido' ? 'sinPermiso' : respuesta.motivo);
    else alMandar(limpio, respuesta.datos.espera);
    return null;
  }, null);

  const hayAviso = motivo !== null && !enviando;
  return (
    <form action={mandar} noValidate>
      <Encabezado titulo="Entrá con tu correo">
        {plataforma ? 'Es la entrada para manejar los gimnasios.' : 'El mismo que le diste al gimnasio.'}
      </Encabezado>
      <input
        className={estilos.correo}
        type="email"
        name="correo"
        value={correo}
        onChange={(evento) => {
          setCorreo(evento.target.value);
          setMotivo(null);
        }}
        readOnly={enviando}
        placeholder="Tu correo"
        aria-label="Tu correo"
        aria-invalid={hayAviso}
        aria-describedby={hayAviso ? 'aviso' : undefined}
        autoComplete="email"
        autoCapitalize="none"
        spellCheck={false}
      />
      {hayAviso && <Aviso id="aviso" {...avisoDe(motivo)} />}
      <div className={estilos.accion}>
        <Boton type="submit" disabled={enviando}>
          {enviando ? 'Enviando…' : 'Enviarme el código'}
        </Boton>
      </div>
      <p className={estilos.nota}>Es una sola vez: después entrás directo.</p>
    </form>
  );
}
