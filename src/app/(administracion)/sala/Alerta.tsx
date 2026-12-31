import { type ReactNode, useState } from 'react';
import { AVISOS_DE_SIEMPRE, mandar, type Respuesta } from '@/app/mandar';
import { type Alerta as DatosDeLaAlerta, describirAlerta } from '@/comun/sala';
import { Aviso, type DatosAviso } from '@/ui/Aviso';
import { BotonBorde } from '@/ui/Boton';
import estilos from './Alerta.module.css';

const AVISOS: Record<string, DatosAviso> = AVISOS_DE_SIEMPRE;

/** Por qué conviene acercarse. Cuando alguien ya le habló, dice quién: así no van dos a lo mismo. */
export const Alerta = ({ socio, alerta, alHablar }: { socio: string; alerta: DatosDeLaAlerta; alHablar: () => void }) => (
  <Recuadro boton={alerta.hablo === null && 'Ya hablamos'} pedir={() => mandar('sala/hablamos', { socio })} alSalirBien={alHablar}>
    <strong>{describirAlerta(alerta)}</strong>
    <span role="status">{alerta.hablo && ` Ya habló ${alerta.hablo}`}</span>
  </Recuadro>
);

/** Empezó a entrenar sin mostrar su pase. Al cargarle la entrada, deja de estar. */
export const SinEntrada = ({ socio, alCargar }: { socio: string; alCargar: () => void }) => (
  <Recuadro boton="Cargarla" pedir={() => mandar(`socios/${socio}/ingresos/hoy`, {}, 'PUT')} alSalirBien={alCargar}>
    <strong>No marcó la entrada</strong>
    <span> Hoy no le cuenta</span>
  </Recuadro>
);

type Props = { boton: string | false; pedir: () => Promise<Respuesta<unknown>>; alSalirBien: () => void; children: ReactNode };

/** Algo para resolver con esa persona, y el botón para dejarlo resuelto. */
function Recuadro({ boton, pedir, alSalirBien, children }: Props) {
  const [esperando, setEsperando] = useState(false);
  const [motivo, setMotivo] = useState('');

  async function resolver() {
    setEsperando(true); // hasta que llegue la novedad, y el botón ya no esté
    setMotivo('');
    const respuesta = await pedir();
    if ('datos' in respuesta) return alSalirBien();
    setMotivo(respuesta.motivo);
    setEsperando(false);
  }

  return (
    <div className={estilos.alerta}>
      <div>
        <p>{children}</p>
        {boton && (
          <BotonBorde onClick={resolver} disabled={esperando}>
            {boton}
          </BotonBorde>
        )}
      </div>
      {motivo && <Aviso {...(AVISOS[motivo] ?? AVISOS.falla)} />}
    </div>
  );
}
