import { dibujarQr } from './dibujarQr';

/** Un código QR. Va oscuro sobre blanco con cualquier color de la app: es como lo leen las cámaras. */
export function Qr({ texto, nombre }: { texto: string; nombre: string }) {
  const { lado, trazo } = dibujarQr(texto);
  return (
    <svg role="img" aria-label={nombre} viewBox={`0 0 ${lado} ${lado}`} shapeRendering="crispEdges">
      <rect width={lado} height={lado} fill="#fff" />
      <path d={trazo} fill="var(--sobre-luz)" />
    </svg>
  );
}
