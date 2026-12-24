import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import type { ReactNode } from 'react';
import { gimnasioActual, socioActual } from './pedido';
import './globals.css';

const oxanium = localFont({
  src: '../../node_modules/@fontsource-variable/oxanium/files/oxanium-latin-wght-normal.woff2',
  weight: '200 800',
  variable: '--oxanium',
});

const saira = localFont({
  src: '../../node_modules/@fontsource-variable/saira/files/saira-latin-wght-normal.woff2',
  weight: '100 900',
  variable: '--saira',
});

// El nombre es el del gimnasio: nuestra marca no aparece en la app.
export async function generateMetadata(): Promise<Metadata> {
  const gimnasio = await gimnasioActual();
  return { title: gimnasio ? { default: gimnasio.nombre, template: `%s - ${gimnasio.nombre}` } : 'Página no encontrada' };
}

export const viewport: Viewport = {
  themeColor: '#03070b',
  viewportFit: 'cover',
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const socio = await socioActual();
  return (
    <html lang="es-AR" data-color={socio?.color ?? 'azul'} className={`${oxanium.variable} ${saira.variable}`}>
      <body>{children}</body>
    </html>
  );
}
