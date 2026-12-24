'use client';

import { useEffect } from 'react';

/** Al abrir la app corre el vencimiento de la sesión: una página no puede renovar la cookie, la API sí. */
export function RenovarSesion() {
  useEffect(() => {
    fetch('/api/ingreso/sesion').catch(() => {}); // sin conexión no pasa nada: se renueva la próxima vez
  }, []);
  return null;
}
