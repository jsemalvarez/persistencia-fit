'use client';

import { useEffect, useRef, useState } from 'react';
import { Aviso } from '@/ui/Aviso';
import { BotonTexto } from '@/ui/Boton';
import { Encabezado } from '@/ui/Encabezado';
import { avisoDe, entrar, pedirCodigo, type Motivo } from './api';
import estilos from './Ingreso.module.css';

const LARGO = 6;
const reloj = (segundos: number) => `${Math.floor(segundos / 60)}:${String(segundos % 60).padStart(2, '0')}`;

type Props = { correo: string; espera: number; alCambiarCorreo: () => void };

export function PedirCodigo({ correo, espera, alCambiarCorreo }: Props) {
  const [codigo, setCodigo] = useState('');
  const [motivo, setMotivo] = useState<Motivo | null>(null);
  const [ocupado, setOcupado] = useState<'entrando' | 'pidiendo' | null>(null);
  const [faltan, volverAContar] = useCuentaAtras(espera);
  const campo = useRef<HTMLInputElement>(null);

  useEffect(() => campo.current?.focus({ preventScroll: true }), []);

  async function escribir(texto: string) {
    if (ocupado) return;
    const numeros = texto.replace(/\D/g, '').slice(0, LARGO);
    setCodigo(numeros);
    setMotivo(null);
    if (numeros.length < LARGO) return;

    setOcupado('entrando');
    const respuesta = await entrar(correo, numeros);
    if ('datos' in respuesta) {
      window.location.replace('/'); // carga de nuevo para tomar el color del socio, y "atrás" no vuelve acá
      return;
    }
    setOcupado(null);
    setCodigo('');
    setMotivo(respuesta.motivo);
  }

  async function pedirOtro() {
    setOcupado('pidiendo');
    setCodigo('');
    setMotivo(null);
    const respuesta = await pedirCodigo(correo);
    setOcupado(null);
    if ('motivo' in respuesta) setMotivo(respuesta.motivo);
    else volverAContar(respuesta.datos.espera);
    campo.current?.focus({ preventScroll: true });
  }

  return (
    <>
      <Encabezado titulo="Revisá tu correo">Te mandamos un código de 6 números a</Encabezado>
      <div className={estilos.destino}>
        <span>{correo}</span>
        <BotonTexto onClick={alCambiarCorreo} disabled={ocupado !== null} aria-label="Cambiar el correo">
          Cambiar
        </BotonTexto>
      </div>

      <div className={estilos.codigo} data-mal={motivo !== null}>
        <div aria-hidden="true" className={estilos.casillas}>
          {Array.from({ length: LARGO }, (_, i) => (
            <span key={i} data-llena={i < codigo.length} data-toca={i === codigo.length}>
              {codigo[i]}
            </span>
          ))}
        </div>
        <input
          ref={campo}
          value={codigo}
          onChange={(evento) => escribir(evento.target.value)}
          readOnly={ocupado !== null}
          aria-label="Código de 6 números"
          aria-invalid={motivo !== null}
          aria-describedby={motivo ? 'aviso' : undefined}
          autoComplete="one-time-code"
          inputMode="numeric"
        />
      </div>
      {motivo && <Aviso id="aviso" {...avisoDe(motivo)} />}

      {ocupado === 'entrando' ? (
        <p role="status" className={estilos.entrando}>
          Entrando…
        </p>
      ) : (
        <>
          <p className={estilos.nota}>¿No llega? Mirá en correo no deseado.</p>
          <BotonTexto onClick={pedirOtro} disabled={faltan > 0 || ocupado !== null}>
            {ocupado ? 'Enviando…' : faltan > 0 ? `Podés pedir otro en ${reloj(faltan)}` : 'Mandame otro código'}
          </BotonTexto>
        </>
      )}
    </>
  );
}

/** Cuenta con la hora y no con los tics: si va a mirar el correo y vuelve, sigue bien. */
function useCuentaAtras(inicial: number) {
  const [cuenta, setCuenta] = useState({ segundos: inicial });
  const [faltan, setFaltan] = useState(inicial);

  useEffect(() => {
    const fin = Date.now() + cuenta.segundos * 1000;
    const tic = setInterval(() => {
      const quedan = Math.max(0, Math.ceil((fin - Date.now()) / 1000));
      setFaltan(quedan);
      if (quedan === 0) clearInterval(tic);
    }, 250);
    return () => clearInterval(tic);
  }, [cuenta]);

  const volverAContar = (segundos: number) => {
    setFaltan(segundos);
    setCuenta({ segundos });
  };
  return [faltan, volverAContar] as const;
}
