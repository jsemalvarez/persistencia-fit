import { createHmac } from 'node:crypto';
import { betterAuth } from 'better-auth';
import { emailOTP } from 'better-auth/plugins/email-otp';
import { base } from '@/servidor/base';
import { delEntorno } from '@/servidor/entorno';

const DIA = 60 * 60 * 24;
const secreto = delEntorno('SECRETO_SESION');

export const MINUTOS_CODIGO = 5;
export const INTENTOS_CODIGO = 3;

/** Un resumen que no se puede dar vuelta sin el secreto, aunque alguien se lleve la base. */
export const resumir = (texto: string) => createHmac('sha256', secreto).update(texto).digest('base64url');

/** Better Auth: crea y revisa los códigos, y guarda las sesiones. Se usa solo desde esta carpeta. */
export const autenticacion = betterAuth({
  secret: secreto,
  baseURL: `https://${delEntorno('DOMINIO')}`,
  database: base,
  user: { modelName: 'usuarios' },
  account: { modelName: 'usuario_cuentas' },
  verification: { modelName: 'usuario_codigos' },
  // 90 días sin usar la app. Cada día que la usa, vuelven a empezar.
  session: { modelName: 'usuario_sesiones', expiresIn: 90 * DIA, updateAge: DIA },
  advanced: {
    cookiePrefix: 'ingreso',
    useSecureCookies: process.env.NODE_ENV === 'production',
    database: { generateId: 'uuid' },
    ipAddress: { disableIpTracking: true },
  },
  plugins: [
    emailOTP({
      expiresIn: MINUTOS_CODIGO * 60,
      allowedAttempts: INTENTOS_CODIGO,
      storeOTP: { hash: async (codigo) => resumir(codigo) },
      sendVerificationOTP: async () => {
        throw new Error('El código se manda desde src/servidor/ingreso.ts, que sabe de qué gimnasio es.');
      },
    }),
  ],
});
