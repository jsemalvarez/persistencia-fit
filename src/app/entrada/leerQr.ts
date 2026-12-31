import jsQR from 'jsqr';

const LADO = 720; // más grande tarda más en leerse, y más chico no se lee de lejos

let lienzo: CanvasRenderingContext2D | null = null;

/** Lo que dice el QR que ve la cámara, o null. Busca en el cuadrado del centro, que es lo que se ve en la pantalla. */
export function leerQr(video: HTMLVideoElement): string | null {
  const lado = Math.min(video.videoWidth, video.videoHeight);
  if (lado === 0) return null; // todavía no llegó la primera imagen
  lienzo ??= document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  if (!lienzo) return null;
  const final = Math.min(lado, LADO);
  if (lienzo.canvas.width !== final) lienzo.canvas.width = lienzo.canvas.height = final;
  lienzo.drawImage(video, (video.videoWidth - lado) / 2, (video.videoHeight - lado) / 2, lado, lado, 0, 0, final, final);
  return jsQR(lienzo.getImageData(0, 0, final, final).data, final, final, { inversionAttempts: 'dontInvert' })?.data || null;
}
