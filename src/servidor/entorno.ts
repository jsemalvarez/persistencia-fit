/** Lee un dato del .env, y avisa cuál falta si no está. */
export function delEntorno(nombre: string) {
  const valor = process.env[nombre];
  if (!valor) throw new Error(`Falta ${nombre}. Está explicado en .env.example.`);
  return valor;
}

/** Si es la versión de prueba: tiene datos ficticios y tiene que notarse en todos lados. */
export const esStage = () => process.env.ETAPA === 'stage';
