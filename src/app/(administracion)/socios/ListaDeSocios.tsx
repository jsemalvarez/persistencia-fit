'use client';

import type { SocioDeLaLista } from '@/servidor/socios';
import { Renglon } from '../Lista';
import { ListaConBuscador } from './ListaConBuscador';

export const ListaDeSocios = ({ socios }: { socios: SocioDeLaLista[] }) => (
  <ListaConBuscador gente={socios} rotulo="Buscar un socio">
    {({ id, nombre, apellido, correo, conRutina }) => (
      <Renglon
        key={id}
        id={id}
        ruta={`/socios/${id}`}
        titulo={`${apellido}, ${nombre}`}
        detalle={correo ?? 'Sin correo: no puede entrar a la app'}
        etiqueta={conRutina ? undefined : 'Sin rutina'}
      />
    )}
  </ListaConBuscador>
);
