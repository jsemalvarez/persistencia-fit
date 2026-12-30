'use client';

import { useState } from 'react';
import { BotonTexto } from '@/ui/Boton';

export function CerrarSesion() {
  const [estado, setEstado] = useState<'lista' | 'cerrando' | 'fallo'>('lista');

  async function cerrar() {
    setEstado('cerrando');
    const respuesta = await fetch('/api/ingreso/sesion', { method: 'DELETE' }).catch(() => null);
    if (respuesta?.ok) window.location.replace('/ingreso');
    else setEstado('fallo');
  }

  return (
    <BotonTexto onClick={cerrar} disabled={estado === 'cerrando'}>
      <span role="status">{{ lista: 'Cerrar sesión', cerrando: 'Cerrando…', fallo: 'No se pudo cerrar. Probá de nuevo' }[estado]}</span>
    </BotonTexto>
  );
}
