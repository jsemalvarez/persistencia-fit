# Persistencia Fit

App para gimnasios: el socio entrena con su rutina en el celular y el instructor ve la sala en vivo.

Estado: recién empieza. El socio ya puede entrar con su correo y un código, y ver su Inicio: qué día de la rutina le toca, los días que vino en la semana, cómo está su cuota y el último aviso del gimnasio. Desde ahí o desde el menú abre Mi rutina, con los ejercicios de cada día, cuáles ya hizo esta semana y cómo se hace cada ejercicio. Ahí entrena: marca cada serie, con el descanso, y al terminar ve el resumen de lo que hizo. En su Perfil elige el color de la app y cierra la sesión. Desde el Inicio también abre su pase: el QR para entrar al gimnasio, que cambia solo. Lo lee con la cámara una tablet o una compu que el admin deja en la puerta: saluda al socio y anota que entró. Al celular del socio le aparece a qué hora entró, y la rutina queda a un toque. El admin del gimnasio entra por el mismo lugar, ve la lista de sus socios, los crea y edita, les carga la cuota cuando pagan y ve lo que pagó cada uno. En Cuotas ve quién la tiene vencida o por vencer, y carga los planes que vende, con su precio. En Equipo suma a otros admins y a los instructores. El instructor también entra por ahí, a la sala: ve en vivo quién está entrenando, en qué ejercicio y si está en serie o descansando. Arriba van los que conviene recibir: quien viene por primera vez o vuelve después de una semana. Al tocar a alguien ve sus series de hoy y las de la última vez, puede corregir una que quedó mal anotada, y ajustarle la carga o cambiarle el ejercicio, solo por hoy o también en su rutina. Los dos ven la sala y la lista de socios, y pueden abrir a un socio y cargarle la rutina: cuántos días por semana y los ejercicios de cada día. Ahí mismo, o desde la sala, le cargan la entrada si se olvidó de mostrar su pase. El super admin tiene su propia entrada, donde ve los gimnasios y crea otros.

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

Para entrar como socio, usá `martin@example.com` o `lucia@example.com`; como admin del gimnasio, `carla@example.com`; como instructor, `diego@example.com`. No sale ningún correo: el código aparece en la consola donde corre `npm run dev`. Para volver a ver el ingreso, abrí una ventana de incógnito.

Para probar la entrada con una sola compu:

1. Entrá como `carla@example.com`, abrí Equipo y tocá "Usar este equipo".
2. En otra pestaña entrá como `martin@example.com`, tocá QR y sacale una foto al código con el celular.
3. Mostrale la foto a la cámara enseguida: sirve un minuto como mucho. La pestaña de Martín vuelve sola al Inicio, que cambia porque ya entró.

Para empezar de nuevo con Martín sin haber entrado, corré `npm run db:demo`.

El panel del super admin está en http://admin.localhost:3100. Para poder entrar, primero agregate:

```
npm run db:super-admin -- tu@correo.com Tu nombre
```

| Comando | Para qué |
|---|---|
| `npm run lint` | Revisar el código |
| `npm run typecheck` | Revisar los tipos |
| `npm run build` | Compilar para producción |
| `npm run db:subir` | Prender la base |
| `npm run db:bajar` | Apagar la base, sin perder los datos |
| `npm run db:migrar` | Crear las tablas que falten |
| `npm run db:ejercicios` | Cargar los ejercicios comunes a todos los gimnasios, o ponerlos al día. La demo ya los trae |
| `npm run db:demo` | Cargar el gimnasio, su admin y los socios ficticios, con todo lo suyo. Si pasaron los días, corrido de nuevo pone al día las cuotas, los ingresos, las sesiones y los avisos |
| `npm run db:super-admin` | Agregar un super admin, con su correo y su nombre |
| `npm run stage:migrar`, `stage:demo` y `stage:super-admin` | Lo mismo que los `db:`, en la base de stage. Usan `.env.stage`, que se arma como el `.env` y tampoco se sube |
| `npm run probar` | Probar los permisos de la base, el ingreso, el panel, el entrenamiento y lo que calcula el Inicio. Necesita la base prendida |

## Carpetas

- `src/app`: las pantallas. Las del socio, que comparten el menú de abajo, están en `(socio)`; las del admin del gimnasio, en `(administracion)`, y las del super admin, en `(plataforma)`. Los colores y medidas de toda la app están en `globals.css`.
- `src/app/api`: la API. La usan las pantallas, y más adelante las apps de Android y iOS.
- `src/servidor`: lo que hay detrás de la API. Es la única carpeta que sabe qué base se usa y cómo se mandan los correos.
- `src/ui`: las piezas que comparten las pantallas. En `movimiento` está la figura que hace el ejercicio.
- `src/comun`: lo que usan tanto las pantallas como el servidor.
- `db/migraciones`: las tablas, en SQL y en orden. Una migración que ya se aplicó no se edita: se agrega otra.
- `pruebas`: las del servidor. Las de la base están en `db`.
- `docs`: el diseño y las decisiones, en [arquitectura.md](docs/arquitectura.md).
