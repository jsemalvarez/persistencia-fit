import { delEntorno } from '@/servidor/entorno';

type Codigo = { para: string; codigo: string; firma: string; minutos: number };

/** Manda el código para entrar. Es el único lugar que sabe con qué se mandan los correos. */
export async function mandarCodigo(datos: Codigo) {
  // Se elige a propósito, para que en producción nunca quede en la consola sin querer.
  const como = delEntorno('CORREO');
  if (como === 'consola') enLaConsola(datos);
  else if (como === 'resend') await porResend(datos);
  else throw new Error('CORREO: las opciones son "consola" y "resend".');
}

function enLaConsola({ para, codigo, firma, minutos }: Codigo) {
  console.log(`\n  Correo para ${para}\n  ${firma}: tu código es ${codigo}. Vence en ${minutos} minutos.\n`);
}

async function porResend({ para, codigo, firma, minutos }: Codigo) {
  const esStage = process.env.ETAPA === 'stage';
  const nombre = firma.replace(/["\\<>\r\n]/g, '') + (esStage ? ' (Stage)' : '');
  const respuesta = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { authorization: `Bearer ${delEntorno('RESEND_API_KEY')}`, 'content-type': 'application/json' },
    body: JSON.stringify({
      from: `"${nombre}" <${delEntorno('CORREO_DESDE')}>`,
      to: [para],
      subject: `${esStage ? '[Stage] ' : ''}Tu código es ${codigo}`, // así se lee sin abrir el correo
      text: `Tu código para entrar a ${firma} es ${codigo}.\n\nVence en ${minutos} minutos. Si no lo pediste, no hagas nada: sin el código no se puede entrar.${esStage ? '\n\nEsto es Stage, la versión de prueba.' : ''}`,
      html: enHtml({ codigo, firma, minutos, esStage }),
    }),
    signal: AbortSignal.timeout(10_000),
  });
  if (respuesta.ok) return;
  // Va a los registros del servidor: solo el motivo, sin el correo ni el código.
  const { name = 'sin motivo' } = Object(await respuesta.json().catch(() => null)) as { name?: string };
  throw new Error(`Resend no lo mandó: ${respuesta.status} ${name}`);
}

const escapar = (texto: string) => texto.replace(/[&<>"]/g, (letra) => `&#${letra.charCodeAt(0)};`);

// Los programas de correo no leen hojas de estilo: va todo en cada etiqueta.
const enHtml = ({ codigo, firma, minutos, esStage }: Omit<Codigo, 'para'> & { esStage: boolean }) => `<!doctype html>
<html lang="es-AR">
<body style="margin:0;padding:32px 16px;background:#f4f6f8;font-family:Arial,Helvetica,sans-serif;color:#10202c">
<div style="max-width:420px;margin:0 auto;padding:32px 24px;background:#ffffff;border-radius:12px">
${esStage ? '<p style="margin:0 0 24px;padding:8px 12px;background:#ffe08a;border-radius:6px;font-size:14px;color:#3d2c00"><strong>Stage</strong>: es la versión de prueba.</p>\n' : ''}<p style="margin:0 0 8px;font-size:16px">Tu código para entrar a ${escapar(firma)}:</p>
<p style="margin:0 0 24px;font-size:36px;font-weight:bold;letter-spacing:6px">${codigo}</p>
<p style="margin:0;font-size:14px;line-height:1.5;color:#4a5b67">Vence en ${minutos} minutos. Si no lo pediste, no hagas nada: sin el código no se puede entrar.</p>
</div>
</body>
</html>`;
