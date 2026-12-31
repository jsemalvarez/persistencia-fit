'use client';

import { type FormEvent, type ReactNode, type RefObject, startTransition, useActionState, useRef, useState, useSyncExternalStore } from 'react';
import { LARGO } from '@/comun/campos';
import { Aviso, type DatosAviso } from '@/ui/Aviso';
import { Boton, EnlaceTexto } from '@/ui/Boton';
import estilos from './Formulario.module.css';
import { AVISOS_DE_SIEMPRE, type Respuesta } from './mandar';

/** Lo que puede fallar al guardar, además de lo que se corrige en un campo. */
export const AVISOS: Record<string, DatosAviso> = {
  ...AVISOS_DE_SIEMPRE,
  sesion: { titulo: 'Se cerró tu sesión', texto: 'Entrá de nuevo en otra pestaña y volvé a tocar el botón.' },
};

type Opciones<C extends string, R> = {
  inicial: Record<C, string>; // el orden de los campos es el de la pantalla
  limpiar: (datos: Record<C, string>) => Record<C, string>;
  revisar: (datos: Record<C, string>) => Partial<Record<C, string>>;
  guardar: (datos: Record<C, string>) => Promise<Respuesta<R>>;
  /** Los motivos del servidor que se corrigen en un campo. Los demás van en un aviso. */
  rechazos?: Record<string, Partial<Record<C, string>>>;
  /** Los que solo tiene este formulario y van en un aviso. */
  avisos?: Record<string, DatosAviso>;
  alGuardar: (resultado: R) => void;
};

/** Lo que tienen en común los formularios: guardar lo escrito, revisarlo, mandarlo y decir qué hay que corregir. */
export function useFormulario<C extends string, R>({ inicial, limpiar, revisar, guardar, rechazos = {}, avisos, alGuardar }: Opciones<C, R>) {
  const [datos, setDatos] = useState(inicial);
  const [errores, setErrores] = useState<Partial<Record<C, string>>>({});
  const [motivo, setMotivo] = useState<string | null>(null);
  const formulario = useRef<HTMLFormElement>(null);

  function corregir(nuevos: Partial<Record<C, string>>) {
    setErrores(nuevos);
    const primero = Object.keys(inicial).find((campo) => campo in nuevos);
    if (primero) formulario.current?.querySelector<HTMLInputElement>(`[name=${primero}]`)?.focus();
  }

  const [guardado, accion, guardando] = useActionState(async () => {
    const limpios = limpiar(datos);
    setDatos(limpios);
    setMotivo(null);
    const mal = revisar(limpios);
    corregir(mal);
    if (Object.keys(mal).length > 0) return false;

    const respuesta = await guardar(limpios);
    if ('datos' in respuesta) {
      alGuardar(respuesta.datos);
      return true;
    }
    if (rechazos[respuesta.motivo]) corregir(rechazos[respuesta.motivo]);
    else setMotivo(respuesta.motivo);
    return false;
  }, false);

  const ocupado = guardando || guardado; // después de guardar cambia de página: hasta entonces no se puede tocar de nuevo

  /** Cambia uno o más campos. Lo que se corrige deja de estar marcado. */
  function escribir(cambios: Partial<Record<C, string>>) {
    setDatos({ ...datos, ...cambios });
    setErrores(Object.fromEntries(Object.entries(errores).filter(([campo]) => !(campo in cambios))) as typeof errores);
  }

  return {
    datos,
    escribir,
    /** Lo que necesita cada <Campo>. */
    de: (campo: C) => ({
      name: campo,
      value: datos[campo],
      error: errores[campo],
      onChange: (evento: { target: HTMLInputElement }) => escribir({ [campo]: evento.target.value } as Partial<Record<C, string>>),
      readOnly: ocupado,
      maxLength: LARGO,
      autoComplete: 'off',
    }),
    /** Lo que necesita el <Formulario>. */
    formulario: { referencia: formulario, accion, ocupado, aviso: motivo && !guardando ? (avisos?.[motivo] ?? AVISOS[motivo] ?? AVISOS.falla) : null },
  };
}

type Props = {
  referencia: RefObject<HTMLFormElement | null>;
  accion: () => void;
  ocupado: boolean;
  aviso: DatosAviso | null;
  titulo: string;
  boton: string;
  esperando: string; // lo que dice el botón mientras guarda
  volver: string;
  ancho?: boolean; // si ocupa todo el panel
  children: ReactNode;
};

const sinCambios = () => () => {};

/** Un formulario del panel, con su botón y cómo salir sin guardar. */
export function Formulario({ referencia, accion, ocupado, aviso, titulo, boton, esperando, volver, ancho, children }: Props) {
  // La página se ve antes de terminar de cargar. Lo que se escribiera en ese rato quedaría a la vista y no se guardaría.
  const listo = useSyncExternalStore(sinCambios, () => true, () => false);

  // Y no con action={accion}: al terminar, React vacía el formulario, y las opciones elegidas se ven sin elegir.
  function mandarlo(evento: FormEvent) {
    evento.preventDefault();
    startTransition(accion);
  }

  return (
    <form ref={referencia} onSubmit={mandarlo} noValidate inert={!listo} className={estilos.formulario} data-ancho={ancho}>
      <h1 className={estilos.titulo}>{titulo}</h1>
      {children}
      {aviso && <Aviso {...aviso} />}
      <div className={estilos.acciones}>
        <Boton type="submit" disabled={ocupado}>
          {ocupado ? esperando : boton}
        </Boton>
        <EnlaceTexto href={volver}>Cancelar</EnlaceTexto>
      </div>
    </form>
  );
}

/** Dos campos uno al lado del otro. En un celular van uno abajo del otro. */
export function Par({ children }: { children: ReactNode }) {
  return <div className={estilos.par}>{children}</div>;
}

/** Una parte del formulario con su propio título. */
export function Grupo({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <fieldset className={estilos.grupo}>
      <legend>{titulo}</legend>
      {children}
    </fieldset>
  );
}
