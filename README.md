# Persistencia Fit

App para gimnasios: el socio entrena con su rutina en el celular y el instructor ve la sala en vivo.

Estado: recién empieza. El socio ya puede entrar con su correo y un código; sigue su pantalla de inicio.

## Correrlo

Hace falta Node 24 y Docker.

1. Copiá `.env.example` como `.env` y completalo.
2. Instalá, prepará la base y arrancá:

```
npm install
npm run db:subir
npm run db:migrar
npm run db:demo
npm run dev
```

Abre en http://vertice.localhost:3100: la primera parte de la dirección dice de qué gimnasio es. La base queda en el puerto 5440 y solo se puede entrar desde la misma máquina.

Para entrar, usá `martin@example.com` o `lucia@example.com`. No sale ningún correo: el código aparece en la consola donde corre `npm run dev`. Para volver a ver el ingreso, abrí una ventana de incógnito.

| Comando | Para qué |
|---|---|
| `npm run lint` | Revisar el código |
| `npm run typecheck` | Revisar los tipos |
| `npm run build` | Compilar para producción |
| `npm run db:subir` | Prender la base |
| `npm run db:bajar` | Apagar la base, sin perder los datos |
| `npm run db:migrar` | Crear las tablas que falten |
| `npm run db:demo` | Cargar el gimnasio y los socios ficticios |
| `npm run probar` | Probar los permisos de la base y el ingreso completo. Necesita la base prendida |

## Carpetas

- `src/app`: las pantallas. Los colores y medidas de toda la app están en `globals.css`.
- `src/app/api`: la API. La usan las pantallas, y más adelante las apps de Android y iOS.
- `src/servidor`: lo que hay detrás de la API. Es la única carpeta que sabe qué base se usa y cómo se mandan los correos.
- `src/ui`: las piezas que comparten las pantallas.
- `src/comun`: lo que usan tanto las pantallas como el servidor.
- `db/migraciones`: las tablas, en SQL y en orden. Una migración que ya se aplicó no se edita: se agrega otra.
- `pruebas`: las del ingreso. Las de la base están en `db`.
- `docs`: el diseño y las decisiones, en [arquitectura.md](docs/arquitectura.md).
