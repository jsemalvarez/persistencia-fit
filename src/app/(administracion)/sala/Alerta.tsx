import { useState } from 'react';
import { AVISOS_DE_SIEMPRE, mandar } from '@/app/mandar';
import { type Alerta as DatosDeLaAlerta, describirAlerta } from '@/comun/sala';
import { Aviso, type DatosAviso } from '@/ui/Aviso';
import { BotonBorde } from '@/ui/Boton';
import estilos from './Alerta.module.css';

const AVISOS: Record<string, DatosAviso> = AVISOS_DE_SIEMPRE;

type Props = { socio: string; alerta: DatosDeLaAlerta; alHablar: () => void };

/** Por qué conviene acercarse. Cuando alguien ya le habló, dice quién: así no van dos a lo mismo. */
export function Alerta({ socio, alerta, alHablar }: Props) {
  const [esperando, setEsperando] = useState(false);
  const [motivo, setMotivo] = useState('');

  async function yaHablamos() {
    setEsperando(true); // hasta que llegue la novedad, y el botón ya no esté
    setMotivo('');
    const respuesta = await mandar('sala/hablamos', { socio });
    if ('datos' in respuesta) return alHablar();
    setMotivo(respuesta.motivo);
    setEsperando(false);
  }

  return (
    <div className={estilos.alerta}>
      <div>
        <p>
          <strong>{describirAlerta(alerta)}</strong>
          <span role="status">{alerta.hablo && ` Ya habló ${alerta.hablo}`}</span>
        </p>
        {alerta.hablo === null && (
          <BotonBorde onClick={yaHablamos} disabled={esperando}>
            Ya hablamos
          </BotonBorde>
        )}
      </div>
      {motivo && <Aviso {...(AVISOS[motivo] ?? AVISOS.falla)} />}
    </div>
  );
}
