import type { Metadata } from 'next';
import { TituloDelPanel } from '@/app/Panel';
import { exigirAdmin } from '@/app/pedido';
import { dadosDeBaja } from '@/servidor/socios';
import { EnlaceTexto } from '@/ui/Boton';
import { ListaDeBajas } from './ListaDeBajas';

export const metadata: Metadata = { title: 'Dados de baja' };

/** Los que dejaron de ser socios, para darlos de alta si vuelven. Es solo del admin. */
export default async function PaginaBajas() {
  const { gimnasio } = await exigirAdmin();
  const bajas = await dadosDeBaja(gimnasio);

  return (
    <>
      <EnlaceTexto href="/socios">Volver a socios</EnlaceTexto>
      <TituloDelPanel titulo="Dados de baja">{bajas.length === 0 ? 'No hay ninguno.' : 'Si alguien vuelve, tocá su nombre para darlo de alta.'}</TituloDelPanel>
      {bajas.length > 0 && <ListaDeBajas bajas={bajas} />}
    </>
  );
}
