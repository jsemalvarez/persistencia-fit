import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import type { ReactNode } from 'react';
import { PLATAFORMA } from '@/comun/plataforma';
import { esStage } from '@/servidor/entorno';
import { CartelDeStage } from '@/ui/CartelDeStage';
import { enLaPlataforma, gimnasioActual, personaActual } from './pedido';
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

// En la app de un gimnasio el nombre es el suyo: nuestra marca no aparece.
export async function generateMetadata(): Promise<Metadata> {
  const nombre = (await enLaPlataforma()) ? PLATAFORMA : (await gimnasioActual())?.nombre;
  const conEtapa = nombre && esStage() ? `${nombre} (Stage)` : nombre;
  return {
    title: conEtapa ? { default: conEtapa, template: `%s - ${conEtapa}` } : 'Página no encontrada',
    robots: esStage() ? { index: false, follow: false } : undefined, // que stage no aparezca en Google
  };
}

export const viewport: Viewport = {
  themeColor: '#03070b',
  viewportFit: 'cover',
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const persona = await personaActual();
  return (
    <html lang="es-AR" data-color={persona?.color ?? 'azul'} className={`${oxanium.variable} ${saira.variable}`}>
      <body>
        {esStage() && <CartelDeStage />}
        {children}
      </body>
    </html>
  );
}
