import { EnlaceTexto } from '@/ui/Boton';
import { TituloDelPanel } from '../Panel';

/** Un socio que ya no está, o una dirección mal escrita. Va adentro del panel. */
export default function NoEncontrado() {
  return (
    <>
      <TituloDelPanel titulo="Esta página no existe" />
      <EnlaceTexto href="/socios">Ver los socios</EnlaceTexto>
    </>
  );
}
