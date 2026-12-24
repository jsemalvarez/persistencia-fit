// Para que Node entienda los imports con '@/' igual que Next.
import { registerHooks } from 'node:module';

registerHooks({
  resolve(nombre, contexto, seguir) {
    if (!nombre.startsWith('@/')) return seguir(nombre, contexto);
    return seguir(new URL(`../src/${nombre.slice(2)}.ts`, import.meta.url).href, contexto);
  },
});
