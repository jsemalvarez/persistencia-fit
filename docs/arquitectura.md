# Persistencia Fit: modelo de datos

Actualizado el 29/12/2026. En el código ya están:
- **El socio:** el ingreso, su Inicio, Mi rutina, y entrenar marcando cada serie, con el descanso, retomar si cerró la app y ver el resumen al terminar.
- **El gimnasio:** la entrada del admin y del instructor, los socios, el equipo y las rutinas.
- **La plataforma:** la entrada del super admin y los gimnasios.

El resto es diseño.

Marcas que uso:
- **[OK]** lo acordamos.
- **[Falta OK]** es una sugerencia que todavía no confirmaste.
- **[Supuesto]** lo completé yo para que la regla cierre. Corregilo si no va.

## Estado de las decisiones

| Tema | Decisión | Estado |
|---|---|---|
| Varios gimnasios | Cada tabla lleva `gimnasio_id` y los permisos filtran por gimnasio | [OK] |
| Marca | Marca blanca por gimnasio, más una landing para cada uno | [OK] |
| Ausencias | La app detecta que no vino; el motivo lo carga el socio o el instructor, y se pregunta en el check-in | [OK] |
| Observaciones del socio | Alertas activas (por ejemplo, una lesión) que el instructor ve hasta darlas de baja | [OK] |
| Contacto de retención | Administración y recepción, tocando el WhatsApp del perfil | [OK] |
| Recepción | No ve datos de salud | [OK] |
| Registro de series precargado | Ver ajuste 1 | [OK] |
| Series distintas | El instructor puede planificar cada serie con su peso y sus repeticiones (por ejemplo, una pirámide). Por defecto son todas iguales. Ver ajuste 1 | [OK] |
| Estados y vencimiento de cuotas | Ver ajuste 2 | [OK] |
| Retención por niveles | Ver ajuste 3. Reemplaza el corte único de 7 días | [OK] |
| Nuestra marca en la app | No aparece en ningún plan: sin "Con tecnología de Persistencia Fit" | [OK] |
| Color de la app | Azul por defecto; cada socio elige entre seis desde su perfil. El color del gimnasio queda en el logo y la landing | [OK] |
| App del socio | Es una PWA, con menú de navegación abajo | [OK] |
| Apps para Android y iOS | En una etapa posterior, todavía sin fecha. Hasta entonces, solo la PWA | [OK] |
| Secciones del menú | Inicio, Clases, Rutina, Progreso y Perfil. Rutina va en el centro, como acción principal. Se oculta mientras entrena | [OK] |
| Cargas y repeticiones | Se ven al entrar al ejercicio, no en el inicio ni en la lista de la rutina. La app no empuja a subir peso: eso depende de la rutina y del objetivo, y lo decide el instructor | [OK] |
| Ingreso del socio | Con su correo y un código de 6 números, sin contraseña. Antes lo da de alta el gimnasio. Ver "Ingreso" | [OK] |
| Super admin | Somos nosotros: maneja los gimnasios desde `admin.<dominio>`, con el mismo ingreso. Ve cuántos socios tiene cada uno, no quiénes son. Ver "Super admin" | [OK] |
| Admin del gimnasio | Entra por la misma dirección y la misma pantalla que los socios, y la app lo lleva a su panel. Ver "Panel del gimnasio" | [OK] |
| Check-in con QR | El socio muestra su pase y lo lee un equipo del gimnasio en la entrada. Es lo que cuenta como asistencia. Ver "Check-in" | [OK] |
| Clases en la app | El inicio muestra la próxima clase reservada. Cómo se reserva queda en pausa hasta hablarlo con un cliente | [OK] |
| Avisos del gimnasio | El último se ve en el inicio y el resto, en la campana. Los carga recepción o administración | [OK] |
| Pantalla de inicio del socio | Un resumen: qué le toca hoy, su próxima clase, su semana, su cuota y el último aviso. Ver "Pantalla de inicio del socio" | [OK] |
| Camino del entrenamiento | "Empezar" va directo a la primera serie. Suma "Cómo se hace", "Lo hago después" y retomar. Ver "Del check-in al cierre" | [OK] |
| Cierre del entrenamiento | Minutos, series, cómo va la semana y el resumen del día: cada ejercicio que hizo, con su figura y lo que trabajó (`4s x 8r x 60kg`). Sin comparación con la vez anterior | [OK] |
| Tiempo | Se mide solo el entrenamiento, desde "Empezar" hasta la última serie, y se muestra recién al terminar. No se mide cuánto está en el gimnasio: hay quien se cambia o busca al instructor antes, y nadie marca la salida | [OK] |
| Progreso del socio | Calendario del mes, figura de las últimas cuatro semanas y cada entrenamiento anterior, sin metas de peso. Ver "Progreso del socio" | [OK] |
| Sala del instructor | Es su primera pantalla, pensada para el celular: quién lo necesita y qué hace cada uno. Ver "La sala del instructor" | [OK] |
| Ficha en la sala | La alerta, el ejercicio con sus series y tres acciones: corregir una serie, cambiar el ejercicio y ajustar la carga sugerida | [OK] |
| Menú del instructor | Sala, Socios, Rutinas y Perfil. Las cuotas no aparecen: quedan para recepción y administración | [OK] |
| Días por semana | Los define el instructor, porque según los días arma la rutina. De ahí salen los días que ve el socio en Rutina y la racha | [OK] |
| Mi rutina | Abre con los ejercicios de hoy y tiene los días arriba (Día 1, Día 2, Día 3) para cambiar. Reemplaza al disco con "Empezar". Ver "Mi rutina" | [OK] |
| Figura muscular | En el inicio y en Mi rutina muestra lo que toca; en Progreso, lo trabajado. Ver "Figura muscular" | [OK] |
| Figura para elegir | Al cargar una rutina, se toca un músculo y aparecen sus ejercicios. Ver "Cargar una rutina" | [OK] |
| Figura como selector, en lo demás | En la sesión libre y para marcar una lesión | [Falta OK] |
| Costos | En 0 hasta que el proyecto traccione | [OK] |
| Stack | Next.js + Postgres, con el proveedor detrás de una capa propia. Mientras se desarrolla, Postgres corre en Docker; para stage y para publicar, Supabase. Ver "Proveedor y costos" | [OK] |
| Rutina del día | Por rotación; el instructor puede cambiarla | [Falta OK] |
| Descanso | Al marcar cada serie arranca solo la cuenta regresiva. Ver "Del check-in al cierre" | [OK] |
| Cuánto descansó | Si no toca "Ya estoy", se estima con la serie siguiente | [Falta OK] |
| Otros objetivos | Peso corporal y carga en un ejercicio | [Falta OK] |
| Secciones de la landing | Portada, actividades, horarios, planes y precios, instructores, ubicación y contacto, galería | [Falta OK] |
| Plan base y marca blanca | Base: subdominio y logo, con sus colores en la landing. Marca blanca: dominio, nombre e ícono propios | [Falta OK] |
| Demo | Con el logo y los colores del gimnasio al que se la mostrás | [Falta OK] |

## Tablas

Todas llevan `id` y `gimnasio_id`, salvo `gimnasios`, `super_admins` y las de `usuarios`: una misma persona puede ser socia de más de un gimnasio. En `ejercicios`, `gimnasio_id` vacío significa catálogo común.

### Gimnasio y marca
- `gimnasios`: nombre, `slug`, zona horaria, más la configuración de los ajustes 2 y 3.
- `gimnasio_marca`: logo, ícono de la app, colores (para la landing), nombre de la app.
- `gimnasio_dominios`: dominio, verificado, principal.
- `gimnasio_modulos`: módulo, contratado desde.
- `landing_secciones`: tipo, orden, visible, contenido.

### Personas y dispositivos
- `staff`: rol (`admin` | `instructor` | `recepcion`), nombre, apellido, email, `usuario_id` (vacío hasta que entra). Más adelante, foto y bio pública.
- `socios`: nombre, apellido, email, teléfono en formato internacional, fecha de nacimiento, fecha de alta, cuándo se lo dio de baja y quién (`baja_en`, `baja_por`; vacíos mientras sigue de alta), `codigo_kiosco` (cifrado), `usuario_id` (opcional), acepta contacto por WhatsApp, `color` (`azul` | `verde` | `amarillo` | `naranja` | `rojo` | `violeta`; arranca en azul).
- `dispositivos`: tipo (`entrada`; más adelante, `kiosco` e `instructor`), `clave` (un resumen), `autorizado_por`, `quitado_en` (vacío mientras sirve). Más adelante, un nombre.
- `usuarios`, `usuario_sesiones`, `usuario_cuentas`, `usuario_codigos`: quién puede entrar, sus sesiones abiertas y los códigos de 6 números. Son de Better Auth.
- `super_admins`: nombre, email, `usuario_id` (vacío hasta que entra). No son de ningún gimnasio.
- `intentos`: cuándo se pidió cada código, para poner un límite. Guarda un resumen cifrado, no el correo, y se borra al día siguiente. No lleva `gimnasio_id`.

### Rutinas
- `ejercicios`: nombre, músculo principal, músculos secundarios, equipamiento, `movimiento` (qué dibujo en movimiento usa; vacío si no tiene). Los músculos salen de una lista fija (ver "Figura muscular").
- `rutinas`: socio (vacío si es plantilla), `creada_por` (quién del equipo la cargó), vigencia, activa, `dias_por_semana`.
- `rutina_dias`: orden (vacío si se sacó al corregir la rutina, o si es la copia de un entrenamiento al que le cambiaron algo), nombre.
- `rutina_ejercicios`: orden, `series_objetivo`, **`reps_min`**, **`reps_max`**, `peso_sugerido_kg`, `descanso_sugerido_seg`, notas. En esas copias, también a cuál reemplaza y quién lo cambió (`en_lugar_de`, `cambiado_por`), y quién ajustó la carga (`ajustado_por`).
- **`rutina_series`**: ejercicio de la rutina, número, `reps_min`, `reps_max`, `peso_sugerido_kg`. Tiene filas solo si las series son distintas entre sí; en ese caso, el ejercicio de la rutina no lleva peso y sus repeticiones son el rango que las abarca.

Ya están creadas. Faltan las plantillas y el equipamiento: se suman con las vistas del instructor. Las rutinas se cargan solo desde el panel: ver "Cargar una rutina".
- [Supuesto] Un socio tiene una sola rutina activa. Las anteriores quedan guardadas.
- [Supuesto] La vigencia es hasta cuándo la pensó el instructor. Si se pasa, el socio la sigue viendo hasta que le carguen otra.
- El catálogo común está en `db/ejercicios-datos.mjs` y se carga con `npm run db:ejercicios`. Son 100 ejercicios, la primera tanda: la idea es llegar a unos 350. Los nombres y los músculos son nuestros, no salen del catálogo de otra app, y un instructor los tiene que revisar antes de que los usen socios. Con dibujo en movimiento hay cinco.

### Asistencia y avisos
- `ingresos`: socio, fecha y hora, dispositivo o persona que lo registró. De eso sale por qué medio fue: no se guarda aparte.
- `avisos`: texto, desde, hasta (el último día que se ve; puede faltar), quién lo cargó.
- Clases y reservas: se definen al diseñar cómo se reserva.

`ingresos` ya está creada. Si lo cargaron a mano dice quién y cuándo (`cargado_por`, `cargado_en`); si no, qué equipo lo leyó. `avisos` también, sin quién lo cargó: se suma con recepción.

### Entrenamiento
- `sesiones`: socio, `rutina_dia_id` (vacío si es sesión libre), origen (`celular` | `kiosco` | `instructor`), inicio, fin, estado, **`esfuerzo`** (1 a 10, opcional).
- `series`: sesión, ejercicio, **`rutina_ejercicio_id`** (vacío si no estaba planificada), número, `peso_kg`, `reps`, `duracion_seg`, `registrada_en`, `descanso_seg`, quién la cargó.

Ya están creadas. De `sesiones` están el día de la rutina, el inicio, el fin y `ejercicio_id`, que dice en qué ejercicio está, y quién del equipo le habló y cuándo (`hablado_por`, `hablado_en`), y `dia_de_hoy_id`, si el instructor le cambió algo solo por hoy; de `series`, el ejercicio, el número, el peso, las repeticiones, la hora, `descanso_seg`, que se llena si avisó que ya estaba, y quién del equipo la corrigió y cuándo (`corregida_por`, `corregida_en`). Con el día y el ejercicio alcanza para saber qué estaba planificado. Las demás columnas se suman cuando algo las use.
- Un socio tiene un solo entrenamiento abierto a la vez.
- [Supuesto] Si pasan cuatro horas sin actividad, se cierra solo. El fin es la hora de la última serie, también cuando lo cierra el socio.
- [Supuesto] Si no hizo ninguna serie, no queda guardado: no cuenta como hecho ni cambia el día que le toca.
- Las series de un ejercicio van en orden: se guarda la que sigue y se deshace la última.
- Una rutina con la que ya se entrenó no se puede borrar: queda guardada.

### Seguimiento del socio
- `ausencias`: desde, hasta, motivo, nota, quién la cargó.
- `observaciones_socio`: texto, tipo, desde, hasta, quién la creó.
- `mediciones_corporales`: fecha, peso, % de grasa, masa grasa, masa muscular, método.
- `objetivos`: período, tipo, valor, ejercicio (opcional).
- `contactos_retencion`: socio, fecha, quién contactó, canal, resultado, nota, **`nivel`** y **`dias_sin_venir`** al momento del contacto.

### Cuotas
- `planes`: nombre, precio, activo, **`vencimiento`** (`mes_desde_alta` | `fin_de_mes`).
- `suscripciones`: socio, plan, **`desde`**, **`hasta`**, **`precio`**, **`cancelada_en`**, y quién la quitó y cuándo, si estaba mal cargada.
- **`suscripcion_pausas`**: suscripción, desde, hasta (el último día en pausa; vacío mientras sigue pausada), quién la cargó.
- `pagos`: suscripción, fecha, monto, medio (`efectivo` | `transferencia` | `tarjeta`), quién lo cargó y cuándo.

Ya están creadas, menos quién cargó cada pausa: se suma cuando se puedan pausar desde la app. El admin crea los planes y carga cada suscripción con su pago: ver "Los planes" y "Cargar la cuota".
- La base no acepta dos pausas encimadas en la misma suscripción.

En **negrita**, lo que suman los tres ajustes.

## Ajuste 1: registro de series más rápido

1. El socio abre el ejercicio y ve las series ya cargadas con lo planificado. Corrige solo lo que cambió y toca "Hecha".
2. Recién ahí se crea la fila en `series`. Lo planificado no se guarda como hecho, así las métricas y la sala en vivo cuentan solo series reales.
3. Debajo se ve **la última vez** (las series de ese ejercicio en la sesión anterior) y **la mejor carga** (el mayor `peso_kg`, con sus repeticiones). Se calculan; no hay tabla aparte.
4. El esfuerzo del 1 al 10 salió del cierre el 23/12/2026, porque ahí va el resumen del día. La columna `esfuerzo` queda, opcional; dónde se carga, o si se saca, se ve con las vistas del instructor.

Detalles:
- `reps_min` y `reps_max` reemplazan al texto "8–10", porque la app necesita un número para precargar.
- **Series iguales:** precarga `reps_min` y `peso_sugerido_kg`. Si el socio cambia el peso, la serie siguiente conserva el que usó.
- **Series distintas:** si el ejercicio tiene filas en `rutina_series`, cada serie precarga las suyas. Tiene que haber una por serie, tantas como `series_objetivo`.
- [Supuesto] En las series distintas, si el socio cambia el peso de una, la siguiente sigue con su propio plan.
- [Supuesto] Si no hay peso sugerido, usa el de la última vez.
- Los botones suman y restan 2,5 kg y una repetición. [Supuesto] Al tocar el número se puede escribir cualquier otro, y cero kilos es sin peso.
- La mejor carga no cuenta lo que hizo hoy.
- Sin conexión no se guarda: la app avisa y deja los números como estaban para tocar de nuevo.
- [Supuesto] El esfuerzo es uno por sesión, no por serie, para no sumar toques.
- En una sesión libre no hay plan: se precarga con la última vez.

## Ajuste 2: estados y vencimiento de cuotas

El estado **se calcula** con las fechas, no se guarda. Así no queda una cuota "activa" vencida porque falló una tarea nocturna. Vale la primera regla que se cumpla, con "hoy" en la zona horaria del gimnasio:

| Orden | Estado | Regla |
|---|---|---|
| 1 | Cancelada | tiene `cancelada_en` |
| 2 | Pendiente | `desde` es posterior a hoy |
| 3 | Pausada | hay una pausa vigente hoy |
| 4 | Vencida | el vencimiento es anterior a hoy |
| 5 | Por vencer | faltan `dias_aviso_vencimiento` días o menos |
| 6 | Activa | todo lo demás |

Vencimiento, para un alta del 14 de abril:
- `mes_desde_alta`: vence el 14 de mayo. Si el mes siguiente no tiene ese día, vence el último (31 de enero → 28 de febrero).
- `fin_de_mes`: vence el 30 de abril.

Detalles:
- `precio` se copia del plan al crear la suscripción, para que un aumento no cambie lo ya cobrado.
- [Supuesto] Cada renovación es una suscripción nueva. Si paga antes, queda "pendiente" hasta que empieza.
- Las que van al mes empiezan el mismo día en que vence la anterior: del 14 de abril al 14 de mayo, y del 14 de mayo al 14 de junio. Si empezaran un día después, el vencimiento se correría todos los meses. Las de fin de mes empiezan el día siguiente.
- [Supuesto] El que empezó un 31 y pasó por un mes más corto sigue con el día en que venció ahí: 31 de enero, 28 de febrero, 28 de marzo.
- [Supuesto] Los días de pausa corren el vencimiento. `hasta` no se toca: se suman al calcular.
- [Supuesto] Si el socio tiene varias suscripciones, vale la que corre hoy. Si no hay ninguna, la que está por empezar; si tampoco, la última.
- [Supuesto] Si ya pagó la que sigue, sin días en el medio, ve el vencimiento de esa. Así no le aparece "por vencer" al que ya pagó.
- [Supuesto] `dias_aviso_vencimiento` arranca en 7 y cada gimnasio lo cambia. CrossHero usa 14, pero en una cuota mensual eso es la mitad del mes.

## Ajuste 3: retención por niveles

| Nivel | Días sin venir |
|---|---|
| Bajo | 7 a 10 |
| Medio | 11 a 15 |
| Alto | 16 a 31 |

Los cortes se guardan en `gimnasios` (`retencion_bajo_desde` = 7, `retencion_medio_desde` = 11, `retencion_alto_desde` = 16, `retencion_alto_hasta` = 31) y reemplazan a `dias_alerta_inactividad`.

Los días se cuentan desde lo más reciente entre:
- la última sesión, o la fecha de alta si nunca entrenó;
- [Supuesto] el fin de su última ausencia avisada. Si avisó vacaciones hasta el 17, el 18 lleva 1 día, no 15.

Quedan afuera de la lista:
- los que tienen una ausencia avisada vigente;
- los de cuota vencida o cancelada, que van a cobranza;
- [Supuesto] los de cuota pausada;
- los contactados hace poco.

Detalles:
- [Supuesto] Con 32 días o más, el socio pasa a una lista aparte, "para recuperar", así no tapa a los que todavía están a tiempo.
- Guardar `nivel` y `dias_sin_venir` en cada contacto permite medir en qué nivel conviene llamar ("de los contactados en nivel bajo, volvieron 8 de 10").
- No se envían mensajes solos: el nivel ordena la lista y la persona escribe por WhatsApp.

## Ingreso

1. El socio escribe el correo que le dio al gimnasio y le llega un código de 6 números.
2. Escribe el código y entra a su Inicio, sin tocar ningún botón. La sesión queda abierta en ese celular.
3. Si el correo no está cargado, la app le dice que hable con recepción. No se puede registrar solo.

La primera vez, el ingreso completa `usuario_id` en su fila de `socios`.

Por qué un código y no otra cosa: la contraseña se olvida y termina en recepción, el enlace por correo en iPhone abre Safari y no la app instalada, y WhatsApp o SMS se pagan por mensaje.

Detalles:
- [OK] Para volver a entrar (otro celular o sesión vencida) usa otro código, sin contraseña.
- [OK] La sesión se guarda en la base, sin JWT: así se puede cortar al instante y también les sirve a las apps. [Supuesto] Se vence a los 90 días sin usar la app.
- [Supuesto] Puede pedir otro código después de un minuto, o en el momento si el anterior ya lo usó. Vale solo el último, por 5 minutos, y se anula al tercer error.
- [Supuesto] El gimnasio se reconoce por la dirección de la app (su subdominio), así el socio no lo elige.
- Una app de tienda no tiene subdominio: hay que ver de qué otra forma sabe el gimnasio. Ver la pregunta 11.
- Avisar que un correo no está cargado deja averiguar quién es socio, por eso hay límites. [Supuesto] Por hora: 5 códigos por socio y 50 correos desconocidos por conexión. El segundo es alto porque en el gimnasio todos salen por el mismo wifi.
- [Supuesto] Si el gimnasio le pasa un correo a otro socio, entra el nuevo y el anterior deja de poder.
- [Supuesto] En un mismo gimnasio, un correo es de un solo socio: con el correo solo no se sabría quién entra. Ver la pregunta 9.
- El correo sale con el nombre del gimnasio. [Supuesto] El código va también en el asunto, así se lee en la notificación sin abrirlo.
- En desarrollo no se manda nada: el código aparece en la consola.
- El límite por conexión depende de que el servidor informe bien la dirección de quien se conecta. Vercel lo hace, y acepta cualquier gimnasio adelante del dominio sin configurarlo de a uno. Si se publica en otro lado, hay que revisar las dos cosas.
- El personal del gimnasio entra por acá mismo: la app reconoce qué es cada uno por su correo.
- El socio cierra su sesión desde su Perfil, y el equipo, arriba a la derecha del panel. Se cierra solo en ese navegador.
- Falta probar en un iPhone si, al entrar en Safari y después instalar la app, pide ingresar de nuevo.

## Super admin

Entra por `admin.<dominio>` (en desarrollo, `admin.localhost:3100`) con su correo y un código, igual que un socio. Ve la lista de gimnasios: nombre, dirección, quién es su admin y cuántos socios tiene cada uno.

Para crear uno carga el nombre, la dirección de su app, y el nombre, apellido y correo de su admin. La dirección se propone sola a partir del nombre (Gimnasio Vértice → `vertice`) y se puede cambiar.

- Se agrega con un comando, desde la máquina que maneja la base: la app no puede crear super admins. Su correo no se guarda en el repo.
- Un socio no puede entrar al panel, y un super admin no entra a la app de un gimnasio por serlo.
- La cantidad de socios sale de una función de la base que no devuelve nada más. La app no puede leer los datos de los socios sin indicar un gimnasio.
- [Supuesto] Un gimnasio no puede usar como dirección `admin`, `www`, `api` ni `app`.
- [Supuesto] Desde una misma conexión se pueden probar 10 correos desconocidos por hora. En los gimnasios son 50.
- Este panel es el único lugar donde aparece el nombre Persistencia Fit.
- El gimnasio y su admin se crean juntos, con una función de la base que solo puede usar un super admin. La app no tiene otra forma de agregar gimnasios.
- [Supuesto] Un gimnasio nuevo arranca con la hora de Buenos Aires.
- Al admin no le llega ningún aviso: por ahora hay que pasarle la dirección de su app, que es por donde entra.
- Falta corregir los datos de un gimnasio ya creado, y darlo de baja.

## Panel del gimnasio

Es lo que ven el admin y el instructor al entrar, por la dirección del gimnasio y con un código, igual que un socio. Está pensado para la computadora, y también entra en un celular. Además de la sala, tiene tres pantallas:

- **Socios**: la lista por apellido, con el correo de cada uno y quién está sin rutina. Arriba tiene un buscador por nombre, apellido o correo, que no mira tildes ni mayúsculas. Desde ahí se crea un socio. Al tocar uno se abre su página, con la rutina que usa hoy. Ahí se le carga una, y el admin le carga la cuota y le corrige los datos: nombre, apellido y correo. También lo da de baja: ver "Dar de baja a un socio".
- **Cuotas**: quién debe y, abajo, los planes que vende el gimnasio. Es solo del admin. Ver "Quién debe" y "Los planes".
- **Equipo**: los que trabajan en el gimnasio, con su rol. Desde ahí un admin suma a otros admins y a los instructores, o corrige sus datos: nombre, apellido, correo y rol. También es donde deja una tablet o una compu en la entrada: ver "La pantalla de la entrada".

De los socios:

- Apenas se carga, el socio ya puede entrar con su correo. Su app arranca sin rutina y con la cuota "Sin cargar".
- [Supuesto] El correo puede quedar vacío: ese socio figura en la lista, pero no puede entrar a la app. Ver la pregunta 9.
- [Supuesto] Si el admin cambia el correo de un socio, la sesión que tenía abierta se corta y vuelve a entrar con el nuevo. Es por si el anterior era de otra persona.
- [Supuesto] La fecha de alta es el día en que se carga.

Del equipo:

- [OK] Un gimnasio puede tener varios admins, sin límite. Todos pueden hacer lo mismo: no hay uno principal.
- En un mismo gimnasio cada uno tiene su correo. Con el mismo, una persona puede trabajar en varios gimnasios: entra a cada uno por su dirección.
- [Supuesto] Nadie se cambia a sí mismo el correo ni el rol: se los cambia otro admin. Así un gimnasio nunca se queda sin un admin que pueda entrar.
- Un admin que pasa a instructor deja de manejar el gimnasio al instante, sin tener que entrar de nuevo. Si le cambian el correo, vuelve a entrar con el nuevo.
- Falta sacar a alguien del equipo. Mientras tanto, a un admin se lo puede pasar a instructor.

Del instructor:

- Entra a la sala: ver "La sala del instructor". Desde Socios ve la página de cada uno, le carga la rutina y la entrada si se olvidó. No puede crear socios ni cambiar sus datos, y Cuotas y Equipo para él no existen.
- El menú tiene Sala y Socios. Rutinas y Perfil se suman cuando existan sus pantallas.

De todo el panel:

- En un celular, las secciones van en un menú abajo, igual al del socio. Desde 620 px de ancho van en la barra de arriba.
- [Supuesto] El admin también ve la sala, como una sección más. Su primera pantalla sigue siendo Socios.
- Solo el admin crea y edita socios, planes y equipo, y solo en su gimnasio. Las rutinas las cargan el admin y el instructor. Lo controla la base, no solo la app.
- Un socio no puede abrirlo: para él esa página no existe.
- Si el correo de alguien del equipo pasa a otra persona, ese correo deja de abrir el panel.
- [Supuesto] Quien trabaja en el gimnasio y también es socio entra al panel, y no ve su rutina. Ver la pregunta 15.
- Los de rol `recepcion` todavía no pueden entrar: falta su pantalla.

### Dar de baja a un socio

Está al final de su página, es solo del admin y pide confirmar.

- En el momento deja de poder entrar: se corta la app que tenía abierta y su pase no abre en la entrada, aunque haya entrado un rato antes.
- Si pide un código, en vez de mandárselo le dice que está dado de baja y que hable con el gimnasio. Cuenta para el mismo límite que un correo desconocido.
- En la entrada, su pase da el mismo aviso que cualquier código que no sirve: esa pantalla la ve todo el que pasa.
- Sale de Socios, de la sala, de las rutinas por armar, de quién debe y de cuántos socios ve la plataforma. Tampoco se le puede cargar nada nuevo: lo controla la base.
- No se borra nada: quedan sus datos, sus pagos, sus entradas, su rutina y sus entrenamientos, y también quién lo dio de baja y cuándo.
- [Supuesto] No pregunta el motivo.
- Si también trabaja en el gimnasio, sigue entrando al panel. En otro gimnasio no cambia nada.
- Dar de baja no es borrar sus datos para siempre: eso falta, y hay que verlo con el abogado.

Para que vuelva:

- Al final de Socios hay un enlace a "Dados de baja", si hay alguno. Es solo del admin. Van primero los últimos, con el día y el mismo buscador. Al tocar uno pide confirmar y dice quién lo dio de baja.
- Vuelve con todo como estaba: sus pagos, sus entradas, su rutina y su fecha de alta. Si no pasaron 90 días sin usar la app, entra sin pedir otro código. Después se abre su página, para cargarle la cuota.
- Si el admin crea un socio con el correo de uno dado de baja, la app no lo repite: dice de quién es y ofrece darlo de alta. Tampoco deja ponerle ese correo a otro.
- [Supuesto] Queda anotada solo la última baja: al darlo de alta, la anterior se olvida.

### Los planes

Van antes que las cuotas, porque cada cuota es de un plan. El admin los crea y los corrige en Cuotas.

- Cada plan tiene nombre, precio en pesos y cuándo vence: al mes o a fin de mes. Las reglas están en el ajuste 2. [Supuesto] Uno nuevo arranca en "Al mes".
- [OK] La app anota lo que se pagó, no cobra: el socio paga como siempre, en efectivo o por transferencia.
- Un cambio vale para las cuotas que se carguen desde ese momento. Las que ya están conservan su precio y sus fechas.
- [Supuesto] Un plan no se borra: se retira. Deja de aparecer al cargar una cuota, y queda al final de la lista por si se vuelve a vender.
- Dos planes no pueden llamarse igual, aunque cambien las mayúsculas o las tildes.
- El precio se escribe con el punto para los miles: "40.000" o "40000". Si se puede entender de dos formas, como "40.5", la app pide que se corrija.

### Cargar la cuota

En la página del socio, el admin ve cómo está la cuota, igual que la ve él en su Inicio, y le carga una cuando paga. Elige el plan, cuánto y con qué pagó, y desde cuándo corre. Antes de guardar dice "Queda al día hasta el 30 de enero".

- [OK] Es solo del admin. El instructor no ve la cuota de nadie. Recepción se suma cuando tenga su pantalla.
- Viene elegido el plan de la última vez, o el único que haya. El precio es el del plan, y se puede cambiar si hubo un descuento.
- [Supuesto] Con qué pagó hay que elegirlo siempre: efectivo, transferencia o tarjeta.
- **Desde cuándo**, si está vencida: desde que venció, desde hoy u otro día. [OK] Viene elegido "Desde que venció", así conserva su día de siempre. [Supuesto] Si hace tanto que ni con esa se pone al día, viene elegido "Desde hoy".
- "Otro día" es para lo que se pagó y no se cargó en el momento, y para los socios de un gimnasio que empieza a usar la app. [Supuesto] Se puede hasta un año para atrás y un mes para adelante.
- Si todavía no venció, la nueva empieza cuando termina la que tiene.
- No se puede cargar una que se encime con otra. Así tampoco se carga dos veces el mismo mes, aunque se toque dos veces el botón o la carguen dos admins a la vez.
- [Supuesto] El pago queda con la fecha en que se carga, y con quién lo cargó.
- Falta pausar una desde la app y cargar pagos en partes.

### Los pagos de un socio

Desde su página, "Ver los pagos" muestra cada cuota: el plan, cuánto y con qué pagó, qué días cubre, quién la cargó y cuándo. Es solo del admin.

- Si una está mal cargada, se quita y se carga de nuevo. Antes de quitarla dice cómo queda el socio: "Beto queda así: Vencida · Venció el 21/12".
- El socio queda como si nunca se hubiera cargado, y así la ve en su Inicio.
- [Supuesto] La quitada no se borra: queda tachada, con quién la quitó y cuándo. Como es plata, así se sabe qué pasó.
- [Supuesto] Se quita de la última para atrás. Si se pudiera sacar una del medio, quedarían días sin cubrir que después no se podrían cargar.
- No es lo mismo que cancelarla: una cancelada se pagó y se cortó antes de tiempo. Eso todavía no se puede hacer desde la app.

### Quién debe

Es lo primero de Cuotas: los que la tienen vencida y los que la tienen por vencer, con la fecha. Al tocar uno se abre su página, y ahí se le carga la cuota cuando paga.

- Dice lo mismo que ve cada socio en su Inicio. El que ya pagó la que sigue no aparece.
- Con cuántos días se avisa lo elige cada gimnasio: ver el ajuste 2.
- [Supuesto] De las vencidas, primero la que venció hace menos: es a quien más conviene reclamarle. De las que están por vencer, primero la que vence antes.
- [Supuesto] Las vencidas hace más de un mes van aparte y cerradas, abajo de las otras dos. Suelen ser de los que dejaron de venir, y con el tiempo taparían a las demás.
- [Supuesto] No aparecen los que la tienen en pausa o cancelada, ni los que nunca tuvieron una cargada.
- La app no le avisa a nadie: el admin le escribe o le habla.

### Cargar una rutina

Primero se eligen los días por semana y aparecen todos, uno abajo del otro. Cada día lleva sus ejercicios y un nombre. Se guarda toda junta, y el socio la ve al instante.

**Elegir los ejercicios.** Cada día tiene la figura, grande y apagada. Al tocar un músculo se abre la lista de sus ejercicios; se marcan uno o varios y se agregan de una vez. La figura queda encendida con lo que ya cubre el día, y se sigue con otro músculo.
- Abajo hay un botón por zona: pecho, espalda, hombros, brazos, piernas y abdomen. Muestra juntos los ejercicios de todos sus músculos.
- Al final de la lista, "También lo trabajan" trae los que usan ese músculo de apoyo.
- "Buscar por nombre" busca en todos.
- En una tablet, la figura queda fija a la izquierda y los ejercicios van a la derecha. También está en la lista, para pasar de un músculo a otro sin perder lo marcado.
- El nombre del día se arma solo con los músculos que más trabajan los ejercicios: "Bíceps, pecho y abdominales". Cambia con ellos hasta que alguien lo escribe; si lo borran, se vuelve a armar.
- [Supuesto] Si son más de tres músculos, o hay tres de la misma zona, el nombre dice la zona: "Pecho y piernas". Si son más de tres zonas, "Tren superior" o, con piernas, "Cuerpo completo".

**Los números y los días.**
- De cada uno van las series y las repeticiones. El peso, el descanso y una nota para el socio son opcionales. Las repeticiones pueden ser un número solo o un rango, de menor a mayor.
- [Supuesto] Un ejercicio nuevo arranca con las series, las repeticiones y el descanso del anterior, porque suelen repetirse. El peso no se copia.
- El orden se cambia con las flechas, y se pueden mezclar los músculos.
- [Supuesto] La cantidad de días es la de días por semana: una de tres días tiene tres días distintos.
- [Supuesto] Vale desde el día en que se carga y no tiene fecha de fin. El socio arranca por el Día 1.
- [Supuesto] Si ya tenía una, la nueva la reemplaza en el momento, y la anterior queda guardada. Si dos personas cargan a la vez, vale la última.
- [Supuesto] En un mismo día, un ejercicio va una sola vez.
- [Supuesto] Los topes son 7 días, 20 ejercicios por día y 20 series por ejercicio.
- Si toca "Cancelar" o "Atrás" con algo escrito, pregunta antes de salir. En iPhone el navegador no deja preguntar con "Atrás".

**Series distintas.** "Variar las series" abre un renglón por serie, cada uno con sus repeticiones y su peso. Arrancan con lo que ya estaba escrito, y "Igualar las series" las vuelve a juntar con lo de la primera.
- Si quedaron todas iguales, se guarda como si se hubieran escrito juntas.
- [Supuesto] El descanso y la nota son uno solo para todo el ejercicio.

**Corregir la que ya usa.** En la ficha del socio, "Corregir" abre la rutina con todo lo cargado, y "Cargar otra" empieza de cero.
- Al corregir sigue siendo la misma rutina: el socio no pierde los días que ya hizo ni cuál le toca, y no cambia desde cuándo vale.
- Si se sacan días, son los últimos. Quedan guardados sin orden, para las sesiones que se hicieron con ellos.
- [Supuesto] Lo anterior no se guarda: no hay un historial de correcciones.
- Si mientras tanto le cargaron otra, no guarda nada y avisa. [Supuesto] Si dos personas corrigen la misma a la vez, vale la última.

**Ejercicios propios.** Se crean desde la lista para elegir, con "Crear un ejercicio": nombre, el músculo que más trabaja y los de apoyo. Queda marcado para agregarlo.
- Los ve solo ese gimnasio, mezclados con los comunes. Los propios llevan un "Corregir" al lado, y el cambio se ve en todas las rutinas que los usan.
- [Supuesto] Los crean y los corrigen los admins y los instructores.
- Un nombre no se repite, tampoco con los comunes. Da lo mismo si cambian las mayúsculas o las tildes.
- Todavía no se pueden borrar. No tienen dibujo en movimiento: el socio ve la figura con los músculos.

**Las entradas.** Arriba de la rutina están sus últimos siete días, con los que vino encendidos. Desde ahí se le carga la que falta: ver "Si se olvida".

## Check-in

1. El socio toca el QR, al lado de la campana en el inicio, y muestra su pase. La pantalla lleva el código y una frase que cambia cada día.
2. Lo lee un equipo del gimnasio en la entrada, y se crea la fila en `ingresos`.
3. El pase se cierra solo y vuelve al Inicio, que ya dice a qué hora entró y destaca "Ir a mi rutina". Si vuelve después de faltar, ahí le pregunta qué pasó: eso falta en el código.

La asistencia y la racha se cuentan con el check-in, no con "Empezar". Si alguien se olvida, el equipo se lo carga: ver "Si se olvida".

Detalles:
- [Supuesto] El QR cambia solo cada 30 segundos, para que no se pueda pasar por captura. No se muestra la cuenta. El anterior sirve un turno más, porque puede cambiar justo cuando lo leen: una captura vale un minuto como mucho.
- [Supuesto] Después de leerlo no hay una pantalla aparte que diga "Listo, Martín": el Inicio ya lo dice, y la rutina queda a un toque.
- El celular se entera de que se lo leyeron porque pregunta cada 2 segundos mientras el pase está a la vista. Si es la misma visita no se cierra: la pantalla de la entrada le dice que ya había entrado.
- El código dice qué socio es y de qué momento, con una firma que solo puede hacer el servidor. No se guarda en la base, y en otro gimnasio no sirve.
- [Supuesto] El pase necesita conexión. Si se corta, el último código queda a la vista hasta que vence; después la pantalla lo explica en su lugar, y vuelve sola.
- [Supuesto] La frase es la misma para todos en el día y sale de una lista nuestra de 20. Habla de venir, nunca de cargas ni del cuerpo.
- El QR va oscuro sobre blanco con cualquier color de la app, porque es como lo leen las cámaras.

- "Prefiero no decirlo" es una respuesta más y también conserva la racha.
- [Supuesto] Si no elige ninguna opción, la racha se corta.
- [Supuesto] La pregunta aparece a partir de `retencion_bajo_desde` días sin venir.
- [Supuesto] Si marca enfermedad o lesión, le sugerimos hablar con su instructor antes de empezar.

### Si se olvida

**El socio se entera al empezar.** Si toca "Empezar" y hoy no entró, la app le dice "Todavía no marcaste la entrada", con dos botones: "Mostrar mi pase" y "Empezar igual". Entrena lo mismo, pero ese día no cuenta en su semana hasta que se la carguen.
- Aparece solo donde hay un equipo leyendo los pases. En un gimnasio sin entrada no hay nada que marcar.
- [Supuesto] Se lo dice al tocar el botón, y no antes: puede estar mirando la rutina en su casa.

**El equipo se la carga desde dos lugares.**
- En la sala, en la ficha de quien entrena sin haber entrado: "No marcó la entrada", con un botón que la carga de una. Tampoco aparece donde nadie lee los pases.
- En la página del socio, en Entradas. Se toca el día que vino y se confirma. Los días con borde se pueden tocar: los que faltan y los que se cargaron a mano. Si fue un error, esos se quitan desde ahí; los que leyó la entrada, no.

Detalles:
- Queda quién la cargó. El socio no ve ninguna diferencia: para él es un día que vino.
- [Supuesto] La puede cargar cualquiera del equipo, también recepción cuando tenga su pantalla.
- [Supuesto] Se puede hasta seis días para atrás. Un día que ya tiene entrada queda como estaba.
- [Supuesto] La hora es la de cuando empezó a entrenar ese día. Si no entrenó con la app, la de ese momento o, para otro día, el mediodía: en la base hace falta alguna. En el panel, de esas se ve quién la cargó y no la hora.

### La pantalla de la entrada

[OK] Una tablet o una compu del gimnasio lee el pase con su cámara. Se abre en `/entrada` y queda siempre en esa pantalla.

1. Se ve a sí mismo en un cuadrado, como en un espejo, y abajo "Mostrá tu pase".
2. Al leerlo dice "Hola, Martín" y "Entraste a las 18:05", con el color del socio y un tilde sobre la imagen.
3. El saludo queda mientras el celular siga ahí, y como mínimo 5 segundos. El que viene atrás no espera: apenas muestra el suyo, cambia.

Cómo se deja un equipo en la entrada:
- Un admin entra al panel desde ese equipo y en Equipo toca "Usar este equipo". Ahí se cierra su sesión, así nadie que pase por la puerta puede abrir el panel.
- Ese equipo se reconoce por una clave propia, no por una persona. Solo puede leer pases: ni ver socios ni nada más. Lo controla la base.
- En Equipo están los que hay, desde cuándo y quién los autorizó. "Quitar" los corta al instante, por si se rompe uno o se lo llevan.
- [Supuesto] Lo hace solo un admin. Un gimnasio puede tener más de una entrada.
- Para volver al panel desde ahí hay que entrar de nuevo con el correo. En el ingreso de ese equipo aparece "Volver a la entrada".

Detalles:
- [Supuesto] Si alguien muestra el pase otra vez antes de las 2 horas, es la misma visita: dice "Ya habías entrado a las 18:05" y no anota otra. Así también se nota si le pasó el código a otro.
- [Supuesto] La cuota vencida no frena la entrada ni se muestra: esa pantalla la ve cualquiera. Tampoco aparece el apellido.
- Si el código no sirve, pide abrir el pase de nuevo. Si no hay conexión, lo dice y sigue probando mientras el celular esté ahí.
- Si falta el permiso de la cámara, no hay ninguna o la usa otro programa, lo explica. Si la desenchufan y vuelve, arranca sola.
- La pantalla no se apaga mientras la página está abierta, si el navegador lo permite.
- Las imágenes se miran en el equipo y se descartan: no se guardan ni se mandan. No reconoce caras, solo el código.
- La cámara anda solo en una dirección segura (https) o en la misma máquina. Hasta publicar la app no se puede probar en una tablet.
- El código lo lee `jsqr` (Apache 2.0) y lo dibuja `uqr` (MIT).
- [Supuesto] Se usa la cámara de adelante. Falta poder elegir otra desde la pantalla: por ahora se elige en el navegador.
- [OK] La lectura con la cámara se prueba en stage, donde hay https. Falta hacerlo con una tablet de verdad, en la luz de un gimnasio.

## Pantalla de inicio del socio

| Momento | Qué cambia |
|---|---|
| Todavía no entró | El QR está encendido y "Ver mi rutina" queda en segundo plano |
| Ya entró | En lugar de la fecha dice "Entraste a las 18:05", el QR se apaga, su semana enciende el día y destaca "Ir a mi rutina" |
| Dejó un entrenamiento abierto | Dice por qué ejercicio y qué serie va, y destaca "Seguir". Si ya hizo todo, "Terminar" |
| Ya entrenó hoy | Muestra qué le toca la próxima y deja ver lo de hoy |

Siempre están la próxima clase, si reservó una, su semana, su cuota y el último aviso. Nunca muestra cargas, calorías ni porcentajes de objetivos.

Detalles:
- La tarjeta con lo que le toca muestra el nombre del día, cuántos ejercicios son y la figura. Qué día es sale de la regla de "Mi rutina".
- [Supuesto] Si todavía no tiene rutina, dice "Tu instructor todavía no cargó tu rutina", sin figura.
- [Supuesto] Para cancelar una clase hay que abrirla y confirmar.
- Su semana muestra los siete días, de lunes a domingo, con los que hizo el check-in encendidos y hoy con un círculo hasta que entra. A los que faltó no les pone ninguna marca.
- [Supuesto] Arriba dice cuántos días vino de los que marca su rutina: "2 de 3 días". Si no tiene rutina, o ya vino más de lo que marca, dice solo "4 días".
- [Supuesto] Si entra dos veces en el mismo día, cuenta uno.
- [Supuesto] El aviso que se ve es el que empezó último, entre los que se ven hoy. Cuando termina, vuelve el anterior. Si no hay ninguno, ese renglón no aparece.
- El aviso se lee entero en el Inicio. Cuando exista la pantalla de avisos, el renglón la abre.
- El QR abre el pase, también apagado: sirve si sale y vuelve a entrar.
- [Supuesto] Si entró más de una vez en el día, dice la última hora. A la medianoche del gimnasio vuelve a "Todavía no entró".
- Si la app quedó abierta desde ayer, al volver a mirarla se pone al día sola.
- Todavía faltan en el código la próxima clase y la campana. Llegan con las pantallas que abren.
- [OK] Por la misma razón, el menú de abajo tiene Inicio, Rutina y Perfil, y suma cada sección cuando existe su pantalla. Con tres, Rutina ya queda en el centro. [Supuesto] Por ahora van a la par: Rutina se destaca cuando estén las cinco.
- La cuota se ve siempre, con la fecha de vencimiento. Solo informa: vencida o no, la app se usa igual.

| Estado | Lo que ve el socio |
|---|---|
| Activa | "Al día" y "Vence el 10/1" |
| Por vencer | "Por vencer" y "Vence el 10/1", "Vence mañana" o "Vence hoy" |
| Vencida | "Vencida" y "Venció el 10/1", en el color de contraste |
| Pausada o cancelada | El estado y "Desde el 10/1" |
| Pendiente | "Por empezar" y "Empieza el 10/1". "Pendiente" se podría leer como que la debe |
| Nunca tuvo una | "Sin cargar" |

## Mi rutina

Es lo que abre "Ir a mi rutina": los ejercicios de hoy, con la figura y "Empezar". Arriba están los días de la rutina, con una marca en los que ya hizo esta semana.

- **Qué día abre:** el que sigue al último que hizo, según `rutina_dia_id` de su última sesión. No depende del día de la semana: si faltó, no se saltea ninguno.
  - Cuentan solo las sesiones terminadas, y una sesión libre no cambia el día que toca.
  - Con una rutina nueva arranca por el primer día.
- **Mirar otro día:** al tocarlo se ven sus ejercicios y, si ya lo hizo, cuándo. "Hacer este día hoy" lo arranca, y el que tocaba queda para la próxima. Si es el que ya hizo hoy, dice "Hacerlo de nuevo".
- **Con el entrenamiento abierto:** el botón dice "Seguir con…", aunque esté mirando otro día. Cada ejercicio muestra cuántas series lleva, o "Listo", y se puede tocar cualquiera para hacerlo.
- **Terminar:** debajo está "Terminar el entrenamiento". Si quedan series, pregunta antes. Si todavía no hizo ninguna, dice "Cancelar".
- **Después de entrenar:** abre en el que le toca la próxima. "Ver lo de hoy" muestra el resumen, también desde el Inicio, y debajo puede hacer otro día o repetirlo.

"Empezar" crea la sesión y abre la primera serie.

Detalles:
- [OK] Un socio sin rutina ve "Tu instructor todavía no cargó tu rutina", y en el Inicio no le aparece "Ver mi rutina".
- [OK] Si la rutina tiene más de cuatro días, arriba va solo el número. También con cuatro, si el celular es angosto.
- La marca es de esta semana, de lunes a domingo, por el reloj del gimnasio. Si hizo el mismo día dos veces, dice la última.
- [Supuesto] Si en la semana ya completó la rutina y le toca otra vez un día que hizo, dice "Lo hiciste el lunes y hoy te toca de nuevo".
- [Supuesto] Con una rutina de un solo día no hay nada para elegir: los botones no aparecen.

## La racha

Se ve en Progreso. Cuenta semanas seguidas en las que vino los días que marca su rutina. Se calcula con `ingresos`, `rutinas` y `ausencias`; no se guarda. Cada semana se mide con la rutina que estaba vigente en ese momento.

Detalles:
- [Supuesto] Una ausencia avisada pausa la racha, con cualquier motivo, aunque la avise al volver.
- [Supuesto] La semana va de lunes a domingo, en la zona horaria del gimnasio.

## Del check-in al cierre

Los cinco puntos ya están en la app.

1. **Empezar** abre la primera serie. Con la flecha vuelve a la lista de ejercicios, y también al terminar cada uno.
2. **Cómo se hace** se abre al tocar el nombre del ejercicio, que tiene al lado un signo de pregunta: las series y repeticiones, qué músculos trabaja y la nota del instructor. Desde la lista también se puede ver antes de empezar.
3. **Lo hago después** deja el ejercicio pendiente y pasa al siguiente. Las series ya hechas se conservan, y al terminar el otro la app lo vuelve a ofrecer. En la lista dice "Después", o cuántas series lleva.
4. **Retomar:** si sale o cierra la app, Inicio y Rutina ofrecen "Seguir" donde estaba. El descanso sigue corriendo. Las series están guardadas en la base, así que también puede seguir desde otro celular.
5. **El cierre** muestra los minutos, las series, cómo va la semana y el resumen del día. En el resumen están solo los ejercicios que hizo, con series, repeticiones y kilos: `4s x 8r x 60kg`. Sale de lo registrado, no de lo planificado. [Supuesto] Si varió entre series, va de menor a mayor (`3s x 8-12r x 110-130kg`), y sin peso van solo series y repeticiones. Si alguno de los que hizo no tiene figura, la lista va sin figuras.

Detalles:
- Mientras entrena no se muestra ningún reloj, salvo el del descanso.
- Al tocar "Terminar" ya queda guardado: el cierre solo lo muestra. [Supuesto] Por eso su botón dice "Volver al inicio" y no "Guardar y salir".
- [Supuesto] Los minutos van desde "Empezar" hasta la última serie. Los ejercicios, en el orden en que los hizo.
- [Supuesto] Cómo va la semana aparece solo si ese día hizo el check-in, porque sin eso el día no cuenta.
- [Supuesto] Si abre el resumen otro día, arriba va la fecha en lugar de "Listo por hoy".
- [Supuesto] Si hizo dos entrenamientos en el día, "Ver lo de hoy" muestra el último.
- **El descanso** se cuenta en el disco, con lo que puso el instructor. Sigue corriendo si vuelve a la lista o pasa a otro ejercicio. Si se pasa, el disco cambia de color y dice cuánto. Tocándolo ("Ya estoy") termina antes.
- [Supuesto] Si el instructor no puso cuánto dura, no hay cuenta. Si se pasa más de diez minutos, deja de mostrarse. Después de la última serie del día no aparece.
- [Supuesto] Al llegar a cero vibra, en los celulares que pueden y con la app a la vista. En los iPhone no.
- [Supuesto] Al deshacer una serie vuelve el descanso que corría antes.
- [Supuesto] Si corrigió el peso o las repeticiones y no llegó a marcar la serie, al volver están como los dejó. Eso queda solo en ese celular, y vale para esa serie de ese entrenamiento.
- [Supuesto] En la pantalla de la serie no está el menú de abajo, para no salir de un toque sin querer.
- [Supuesto] "Lo hago después" no aparece en el último ejercicio pendiente.
- [Supuesto] La nota sale de `rutina_ejercicios.notas`. Si el instructor no la escribió, esa parte no aparece.
- [Supuesto] "Cómo se hace" no muestra el peso: se ve al hacer cada serie.
- [Supuesto] El instructor no recibe un aviso cuando el socio cambia el orden; lo ve en la sala.

## Progreso del socio

| Parte | Qué ve |
|---|---|
| Racha | Las semanas seguidas, arriba a la derecha |
| Calendario | Los días que vino, encendidos. Al tocar uno aparece qué entrenó |
| Últimas 4 semanas | La figura con lo que trabajó, y los músculos con más y con menos series |
| Un entrenamiento | La figura de ese día y las series de cada ejercicio, con peso y repeticiones |

Los pesos aparecen solo al abrir un entrenamiento, como historial. No hay metas ni comparaciones.

Todo se calcula con las sesiones y sus series; no hay tabla aparte.

Detalles:
- [Supuesto] La línea que une los días brilla cuando completó la semana, con los días que marca su rutina.
- [Supuesto] Las cuatro semanas son los últimos 28 días, contando hoy, aunque mire otro mes.
- [Supuesto] El calendario llega hasta el mes de su primer entrenamiento.
- [Supuesto] "Menos series" elige entre los músculos que trabajó; los que no trabajó se ven apagados en la figura.

## Perfil del socio

Tiene su nombre y su correo, el color de la app y "Cerrar sesión".

- [OK] Elige entre seis colores; arranca en azul. Cambia toda la app apenas lo toca, sin botón de guardar. Si no se pudo guardar, vuelve al que tenía y lo explica.
- Cada color trae otro de contraste, para los avisos y para cuando se pasa del descanso. Ese no se elige.
- El color es del socio y no del celular: si entra en otro, ve el mismo. También es el del saludo en la pantalla de la entrada. En la sala no se usa.
- Lo puede cambiar solo él. Lo controla la base.
- [Supuesto] El nombre y el correo no los puede tocar: los corrige el admin, porque con el correo se entra.
- [Supuesto] "Cerrar sesión" no pide confirmar. Un entrenamiento abierto queda como está, y al volver a entrar lo retoma.
- El equipo no tiene Perfil todavía, y usa siempre el azul.

## La sala del instructor

| Parte | Qué ve |
|---|---|
| Te necesitan | Solo si hay alguien: una observación activa, su primer día o que vuelve después de faltar |
| Entrenando ahora | Cada persona con su disco, el ejercicio y en qué está |
| Sin nadie entrenando | Las rutinas por armar: socios nuevos y rutinas que vencen esta semana |

El color dice en qué está cada uno, siempre con la palabra al lado: blanco "En serie", azul "Descansa" y naranja "Se pasó". No se usa el color que eligió cada socio. El verde quedó descartado porque con un tipo de daltonismo se confunde con el azul.

Pasarse del descanso no pone a nadie en "Te necesitan": la app informa y el instructor decide.

Se hace en cinco pasos:

| Paso | Qué suma | Estado |
|---|---|---|
| 1 | La lista en vivo, y las rutinas por armar cuando no hay nadie | Hecho |
| 2 | La ficha de cada uno. En una tablet, la lista a la izquierda y la ficha a la derecha | Hecho |
| 3 | Te necesitan: su primer día, o vuelve después de una semana o más | Hecho |
| 4 | Corregir una serie, y que quede quién la corrigió | Hecho |
| 5 | Ajustar la carga o cambiar el ejercicio, solo por hoy o también en su rutina | Hecho |

Las observaciones, como una lesión, quedan para después: son datos de salud, y hay que definir quién las carga y verlo con el abogado.

### Te necesitan

Va arriba de la lista, y si no hay nadie no aparece. Cada persona está una sola vez: acá, o en "Entrenando ahora".

| Dice | Cuándo |
|---|---|
| Primer día | Nunca había venido |
| Vuelve después de 20 días | Pasaron siete días o más desde la última vez que vino |

- En la ficha está el motivo, con "Ya hablamos". Al tocarlo la persona pasa a "Entrenando ahora", y el motivo queda en la ficha con quién le habló, así no van dos a lo mismo.
- [Supuesto] Si dos lo tocan, queda el primero. No se puede deshacer.
- "Ya hablamos" vale para ese entrenamiento. Si vuelve a faltar una semana, aparece de nuevo.
- Los días van de fecha a fecha, con el reloj del gimnasio: el que vino un lunes y vuelve el lunes siguiente ya cuenta.
- [Supuesto] Cuenta la última vez que vino, haya entrenado con la app o solo hecho el check-in. El check-in de hoy no cuenta.
- [Supuesto] Cuando un gimnasio empiece a usar la app, todos van a figurar con "Primer día" la primera vez, aunque sean socios de hace años. Ver pregunta 16.
- Cuando estén las ausencias avisadas, va a decir el motivo que dio, como "Avisó vacaciones".

### La lista en vivo

El socio no hace nada extra: la sala muestra lo que ya marca para entrenar.

| Dice | Cuándo |
|---|---|
| En serie | Empezó, tocó "Ya estoy" o el instructor no le puso descanso |
| Descansa 0:50 | Marcó una serie y corre el descanso |
| Se pasó 0:37 | Se le terminó el descanso y no marcó nada |
| Última serie hace 12 min, o Empezó hace 12 min | Pasaron diez minutos sin novedades. Puede haberse ido sin terminar |
| Hizo todo | Marcó todas las series del día y le falta terminar |

- "En serie" es una suposición: la app sabe cuándo termina una serie, no cuándo empieza la otra.
- Aparece quien tocó "Empezar". El que entrena sin la app no figura: eso lo van a resolver el check-in y el kiosco.
- Al terminar un ejercicio sigue ahí mientras descansa, y después pasa al primero que le falta.
- La pantalla pregunta cada cinco segundos y los relojes corren solos en el medio. No suma servicios ni costo, y no ata a un proveedor. Si no está a la vista, no pregunta.
- Si no llegan las novedades, deja la lista como estaba y avisa que puede no estar al día. El aviso flota abajo: si empujara la lista, el instructor podría tocar a otro.
- El que se olvidó de terminar deja de verse a las cuatro horas, con la misma regla que cierra su entrenamiento (`sigue_en_pie()`). La sala solo mira: no cierra nada.
- Las rutinas por armar son las de socios que no tienen ninguna, primero los que se anotaron último. Las que vencen no se pueden mostrar: las rutinas todavía no tienen fecha de fin.

### La ficha

Se abre al tocar a alguien de la lista, y se pone al día igual que ella:

| Parte | Qué dice |
|---|---|
| Arriba | Quién es, qué día de su rutina hace y hace cuánto empezó |
| Te necesita | Por qué conviene acercarse, si hay un motivo, con "Ya hablamos" o quién le habló |
| El disco | Un tramo por serie, y en el medio en qué está: "Descansa 0:50", o "En serie 2 de 4" |
| Hoy | Lo que hizo en cada serie, y si alguien corrigió alguna. Las que faltan van en punteado, con lo que le puso el instructor |
| Última vez | Lo que hizo en ese ejercicio la última vez, en el día que haya sido |

- Sigue a la persona: si pasa a otro ejercicio, la ficha también.
- En un celular tapa la lista. Desde 760 px van las dos, y pasa de una persona a otra sin cerrar. La ficha queda a la vista al deslizar.
- A quién mira va en la dirección (`/sala?socio=`): "atrás" vuelve a la lista, y al recargar sigue ahí.
- Al volver, queda en la persona que estaba mirando.
- Si termina mientras la miran, dice "Ya no está entrenando" y no se cierra de golpe.
- Las series de hoy, la última vez y lo planificado salen de la misma consulta que usa el socio (`seriesDe()`), así los dos ven lo mismo.
- [Supuesto] No muestra "Mejor carga", para no sumar datos. Al socio sí se la muestra.

### Corregir una serie

Al tocar una serie que ya hizo se abre una hoja con el peso y las repeticiones, con los mismos botones que usa el socio. Se corrige lo que cambió y se toca "Guardar".

- Queda guardado quién la corrigió y cuándo (`corregida_por`, `corregida_en`). Si la corrigen dos veces, queda la última. No se guarda lo que decía antes.
- [Supuesto] El socio también lo ve: en ese ejercicio dice "Diego corrigió la serie 2". Le llega solo, como los otros cambios.
- Si a la que sigue le toca la misma carga, arranca con el peso corregido.
- No cambia la hora en que la hizo: el descanso sigue corriendo igual.
- Si guarda sin cambiar nada, no queda como corregida.
- Si mientras tanto el socio deshizo la serie, avisa y no guarda. Si la volvió a marcar, es otra: la nueva no se toca.
- Si el socio termina de entrenar mientras la corrigen, se guarda igual y cambia en su resumen.
- Se corrigen las del ejercicio en el que está. Cuando pasa a otro, las de antes ya no se ven en la ficha: queda para cuando el instructor pueda ver el historial.

### Ajustar la carga y cambiar el ejercicio

Abajo de la ficha hay dos botones. Cada uno abre una hoja, y ahí se elige: "Guardar solo por hoy" o "Guardar en su rutina".

| | Solo por hoy | En su rutina |
|---|---|---|
| Ajustar la carga | Las series que le faltan | Eso, y todas las series de la rutina |
| Cambiar el ejercicio | El nuevo, en las series que le faltan | Eso, y el nuevo reemplaza al que tenía |

Para los dos:
- Lo que ya hizo no se toca, y queda en su resumen.
- Queda quién lo cambió (`cambiado_por`, `ajustado_por`). Se lee en la ficha y en la pantalla del socio: "Diego ajustó la carga".
- Al socio le llega solo, sin tocar nada: su pantalla pregunta cada diez segundos y cuando vuelve a mirar el celular. Si estaba por marcar la serie, ya la ve con la carga nueva.
- Si ya hizo todas las series, para hoy no queda nada que cambiar: ofrece solo guardarlo en su rutina.
- Si la persona sigue entrenando con la hoja abierta, se guarda en las que le falten. Si ya no se puede, avisa y no guarda.

La carga:
- [Supuesto] Si las series que faltan son distintas entre sí, como en una pirámide, cambia solo la de la que sigue. La hoja lo dice: "Sentadilla con barra, serie 3". Ver pregunta 8.
- Tiene que ser de más de cero: en la rutina, sin peso quiere decir que lo elige el socio.
- Si el socio venía usando otra que la planificada, la que sigue arranca con la nueva.

El ejercicio:
- [Supuesto] Ofrece los que más trabajan el mismo músculo y no están en ese día, por orden alfabético. No recomienda según una lesión: eso lo decide el instructor.
- Primero va el que tenía, si ya se lo cambiaron. Al volver a ese, vuelve con su carga y su nota.
- El nuevo toma las series, las repeticiones y el descanso del que reemplaza. El peso y la nota no: eran de otro ejercicio. Las primeras veces, el peso lo pone el socio o el instructor con "Ajustar la carga".
- Si ya había hecho alguna serie, en la lista quedan los dos: el de antes, terminado, y el nuevo con las que faltan.

Dónde se guarda:
- La primera vez que le cambian algo, el entrenamiento pasa a tener una copia de su día (`sesiones.dia_de_hoy_id`), que usa solo él. Es un día de la misma rutina sin orden, así que en la rutina no se ve. Todo lo que muestra qué le toca hoy mira `plan_id`: esa copia o, si no hay, el día de la rutina.
- Si después corrigen la rutina desde Socios, hoy sigue con la copia, y lo corregido vale desde la próxima.
- Si cancela sin hacer ninguna serie, la copia se borra con el entrenamiento.

## Figura muscular

Se ve de frente y de espalda a la vez, con el color del socio.

Los músculos son una lista fija, porque cada uno tiene que existir en la figura: pecho, hombros, bíceps, tríceps, antebrazos, abdominales, oblicuos, trapecio, espalda, lumbares, glúteos, aductores, cuádriceps, isquiotibiales, gemelos y tibiales.

Detalles:
- [Supuesto] Las series suman solo al músculo principal; a más series, más brillo. Los secundarios se ven tenues y dicen "de apoyo".
- El dibujo sale de `react-native-body-highlighter` 3.2.0, con licencia MIT: se puede usar en un producto pago, conservando el aviso de copyright. Trae versión de hombre y de mujer.

### Figura haciendo el ejercicio

[OK] En "Cómo se hace", una figura de perfil hace el movimiento con el músculo encendido, en lugar del frente y la espalda. Están los cinco del día de piernas: sentadilla con barra, prensa a 45°, peso muerto rumano, curl femoral y gemelos de pie. Los ejercicios de los otros días siguen con frente y espalda: se dibujan junto con las vistas del instructor.

- Es un dibujo propio, sin licencias de terceros: un muñeco articulado con sus músculos. Cada ejercicio es una postura inicial, una final y el equipo que usa, no un dibujo nuevo.
- Cada ejercicio dice cuál es su dibujo en `ejercicios.movimiento`. Si un gimnasio le cambia el nombre o carga uno propio parecido, puede usar el mismo.
- [Supuesto] Máquinas elegidas para la demo: curl femoral acostado y gemelos en máquina con apoyo en los hombros y escalón. Si el gimnasio usa otras, cambia el equipo y la postura.
- Toma el color del socio. Si el celular pide menos movimiento, queda quieta en la posición final.
- De perfil no se entienden los movimientos hacia los costados, como las elevaciones laterales: necesitan otra vista.
- La técnica de cada movimiento la tiene que revisar un instructor antes de usarla con socios.

## Permisos por gimnasio

Los controla la base, no solo el código. La app entra con un usuario propio (`persistencia_app`) que no es dueño de las tablas, y antes de cada consulta indica en qué gimnasio está (`app.gimnasio_id`). Si no lo indica, no ve ningún socio.

Cada tabla nueva tiene que activar sus permisos por fila en la misma migración que la crea. Hay una prueba que falla si alguna no los tiene.

## Permisos sobre datos de salud

Recepción no accede a `observaciones_socio` ni a `mediciones_corporales`. De `ausencias` ve solo las fechas, a través de una vista. Esa vista tiene que filtrar por gimnasio y por rol en su propia definición, porque lee una tabla que recepción no puede leer.

[Supuesto] El `esfuerzo` de la sesión lo ven el socio, el instructor y administración.

## Proveedor y costos

Límites gratis consultados el 23/12/2026. Cambian seguido: revisarlos antes de crear cada cuenta.

| Opción | Gratis | Problema para nosotros |
|---|---|---|
| Firebase (Spark) | Firestore: 1 GB, 50.000 lecturas y 20.000 escrituras por día | No es relacional; el ingreso con enlace manda 5 correos por día y no trae código de 6 números; publicar Next.js ahí pide el plan Blaze, con tarjeta |
| AWS Amplify | Hasta USD 200 de crédito por 6 meses, solo para cuentas nuevas | Al vencer se suspende la cuenta si no se pasa al plan pago; DynamoDB tampoco es relacional |
| Neon (Postgres) | 1 GB y 100 horas de cómputo por mes, sin tarjeta | Si se pasa, se suspende hasta el mes siguiente. Falta confirmar en sus términos el uso comercial |
| Supabase (Postgres) | 2 proyectos activos; los pausados no cuentan | Al 31/12/2026, la base de stage ocupa el último lugar: falta ver dónde va la de producción. Se pausa con poca actividad en 7 días |

Las 26 tablas están relacionadas entre sí, así que pasar de Firestore o DynamoDB a Postgres obliga a rehacer datos, consultas y permisos, aunque el código esté en capas. De Postgres a Postgres se copia la base.

Cómo seguimos:
- [OK] Postgres en Docker mientras se desarrolla.
- [OK] Para stage y para publicar: Supabase.
- [OK] La base de stage es `persistencia-fit-stage`, en San Pablo. Tiene solo datos ficticios.
- [Supuesto] De Supabase se usa solo la base. Su API pública se cierra antes de crear las tablas: a los datos se entra únicamente por nuestra capa.
- Hacia Supabase la conexión va siempre cifrada, y la app revisa su certificado: si del otro lado hay otro, no se conecta.
- En stage los correos se mandan de verdad. Por eso los usuarios ficticios no usan los de ejemplo: a cada uno le toca una variante del correo de quien prueba, que se escribe en su máquina y no en el repo.
- Probado con la versión de Postgres que usa Supabase: las tablas, los datos de la demo y los recorridos de la app andan sin cambios.
- [OK] Las pantallas no conocen al proveedor: hablan con una capa propia, y una sola carpeta sabe qué base hay detrás.
- [OK] Esa capa se expone como una API, para que la PWA y después las apps de Android y iOS usen la misma.
- [OK] El ingreso con código, con Better Auth: guarda los usuarios en nuestra base, así se mudan con ella.
- [OK] Los correos de stage, con Resend (3.000 por mes y 100 por día gratis, que se comparten con otros proyectos). Dicen que son de stage en el remitente, en el asunto y adentro.
- [Falta OK] Los correos de producción: con qué servicio y desde qué dominio.
- [OK] La app de stage, en Vercel: el proyecto `persistencia-fit-stage`, en San Pablo, al lado de la base. Se actualiza con cada cambio que se sube a `main`.
- Stage se nota en todas las pantallas, con un cartel amarillo arriba y "(Stage)" en el título. Los buscadores no la muestran.
- [Falta OK] Para publicar la app, Netlify: su plan gratis permite uso comercial (300 créditos por mes; cada publicación gasta 15). El plan gratis de Vercel es solo para uso no comercial.

## Fuera de la demo

Reservas con créditos, lista de espera, tienda, facturación, datos de relojes, CrossFit y reconocimiento facial.

## Preguntas abiertas

1. ¿Cómo se reserva una clase? En pausa desde el 23/12/2026: Josema lo habla antes con un cliente. Falta definir el cupo, hasta cuándo se puede cancelar y si hay lista de espera.
2. En los planes `fin_de_mes`, ¿el que entra el día 20 paga el mes completo o proporcional?
3. ¿Cuántos días tienen que pasar para volver a contactar a un socio?
4. ¿Cada socio elige en su perfil si ve la figura de hombre o la de mujer?
5. ¿Qué ve en Progreso un socio que todavía no entrenó?
6. ¿El calendario de Progreso marca los días que hizo check-in o solo los que registró un entrenamiento? Hoy marca los entrenamientos.
7. ¿Quién escribe las indicaciones generales de los ejercicios, y hacen falta fotos o videos además de la figura? Para hablarlo con un cliente.
8. Cuando las series son distintas, ¿el instructor ajusta en la sala la carga de la serie que sigue o la de todas las que faltan? Hoy ajusta la de la que sigue.
9. ¿Cómo entra un socio que no tiene correo, o que comparte uno con otro socio?
10. La primera vez, ¿tiene que aceptar los términos y la política de privacidad antes de entrar? Para verlo con el abogado, junto con los datos de salud.
11. En las tiendas, ¿va una sola app para todos los gimnasios o una por gimnasio con marca blanca? De eso depende cómo sabe la app de qué gimnasio es el socio. Para cuando lleguen las apps.
12. ¿Cómo se planifica un ejercicio que va por tiempo, como una plancha? Hoy lo planificado es en repeticiones. Para ver antes de las vistas del instructor.
13. ¿Un socio puede tener dos planes a la vez, por ejemplo musculación y funcional? Hoy el Inicio muestra una sola cuota.
14. Si paga unos días después del vencimiento, ¿la cuota nueva corre desde que pagó o conserva el día de siempre? [OK] Al cargarla, la app propone seguir desde que venció, y se puede cambiar a "desde hoy".
15. ¿Cómo cambia entre el panel y su rutina un admin o un instructor que también entrena en el gimnasio? Hoy entra siempre al panel.
16. Cuando un gimnasio que ya funciona empiece a usar la app, ¿sus socios de siempre tienen que figurar con "Primer día"? Se podría evitar cargando la fecha en que se anotaron. Para ver antes del primer cliente.
