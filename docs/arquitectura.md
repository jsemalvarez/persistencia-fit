# Persistencia Fit: modelo de datos

Actualizado el 24/12/2026. En el código ya están el ingreso del socio y su Inicio, con lo que le toca, su semana, su cuota y el último aviso. El resto es diseño.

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
| Figura como selector | En la sesión libre, al armar la rutina y para marcar una lesión | [Falta OK] |
| Costos | En 0 hasta que el proyecto traccione | [OK] |
| Stack | Next.js + Postgres, con el proveedor detrás de una capa propia. Mientras se desarrolla, Postgres corre en Docker; para stage y para publicar, Supabase. Ver "Proveedor y costos" | [OK] |
| Rutina del día | Por rotación; el instructor puede cambiarla | [Falta OK] |
| Descanso | Cronómetro automático al registrar la serie; si no tocan "listo", se estima con la serie siguiente | [Falta OK] |
| Otros objetivos | Peso corporal y carga en un ejercicio | [Falta OK] |
| Secciones de la landing | Portada, actividades, horarios, planes y precios, instructores, ubicación y contacto, galería | [Falta OK] |
| Plan base y marca blanca | Base: subdominio y logo, con sus colores en la landing. Marca blanca: dominio, nombre e ícono propios | [Falta OK] |
| Demo | Con el logo y los colores del gimnasio al que se la mostrás | [Falta OK] |

## Tablas

Todas llevan `id` y `gimnasio_id`, salvo `gimnasios` y las de `usuarios`: una misma persona puede ser socia de más de un gimnasio. En `ejercicios`, `gimnasio_id` vacío significa catálogo común.

### Gimnasio y marca
- `gimnasios`: nombre, `slug`, zona horaria, más la configuración de los ajustes 2 y 3.
- `gimnasio_marca`: logo, ícono de la app, colores (para la landing), nombre de la app.
- `gimnasio_dominios`: dominio, verificado, principal.
- `gimnasio_modulos`: módulo, contratado desde.
- `landing_secciones`: tipo, orden, visible, contenido.

### Personas y dispositivos
- `staff`: usuario, rol (`admin` | `instructor` | `recepcion`), foto y bio pública.
- `socios`: nombre, apellido, email, teléfono en formato internacional, fecha de nacimiento, fecha de alta, estado, `codigo_kiosco` (cifrado), `usuario_id` (opcional), acepta contacto por WhatsApp, `color` (`azul` | `verde` | `amarillo` | `naranja` | `rojo` | `violeta`; arranca en azul).
- `dispositivos`: tipo (`entrada` | `kiosco` | `instructor`), nombre.
- `usuarios`, `usuario_sesiones`, `usuario_cuentas`, `usuario_codigos`: quién puede entrar, sus sesiones abiertas y los códigos de 6 números. Son de Better Auth.
- `intentos`: cuándo se pidió cada código, para poner un límite. Guarda un resumen cifrado, no el correo, y se borra al día siguiente. No lleva `gimnasio_id`.

### Rutinas
- `ejercicios`: nombre, músculo principal, músculos secundarios, equipamiento, `movimiento` (qué dibujo en movimiento usa; vacío si no tiene). Los músculos salen de una lista fija (ver "Figura muscular").
- `rutinas`: socio (vacío si es plantilla), creador, vigencia, activa, `dias_por_semana`.
- `rutina_dias`: orden, nombre.
- `rutina_ejercicios`: orden, `series_objetivo`, **`reps_min`**, **`reps_max`**, `peso_sugerido_kg`, `descanso_sugerido_seg`, notas.
- **`rutina_series`**: ejercicio de la rutina, número, `reps_min`, `reps_max`, `peso_sugerido_kg`. Tiene filas solo si las series son distintas entre sí.

Ya están creadas. Faltan quién creó la rutina, las plantillas y el equipamiento: se suman con las vistas del instructor. Hasta entonces la app solo las lee.
- [Supuesto] Un socio tiene una sola rutina activa. Las anteriores quedan guardadas.
- [Supuesto] La vigencia es hasta cuándo la pensó el instructor. Si se pasa, el socio la sigue viendo hasta que le carguen otra.
- El catálogo común tiene, por ahora, los 15 ejercicios de la demo.

### Asistencia y avisos
- `ingresos`: socio, fecha y hora, medio (`qr` | `codigo` | `recepcion`), dispositivo o persona que lo registró.
- `avisos`: texto, desde, hasta (el último día que se ve; puede faltar), quién lo cargó.
- Clases y reservas: se definen al diseñar cómo se reserva.

`ingresos` ya está creada, con el socio y la hora. El medio y quién lo registró se suman con el QR; hasta entonces la app solo la lee. `avisos` también, sin quién lo cargó: se suma con recepción.

### Entrenamiento
- `sesiones`: socio, `rutina_dia_id` (vacío si es sesión libre), origen (`celular` | `kiosco` | `instructor`), inicio, fin, estado, **`esfuerzo`** (1 a 10, opcional).
- `series`: sesión, ejercicio, **`rutina_ejercicio_id`** (vacío si no estaba planificada), número, `peso_kg`, `reps`, `duracion_seg`, `registrada_en`, `descanso_seg`, quién la cargó.

Una sesión abierta que queda varias horas sin actividad se cierra sola, con la hora de la última serie como fin.

`sesiones` ya está creada, con el día de la rutina, el inicio y el fin. Lo demás se suma con "Empezar"; hasta entonces la app solo la lee.
- Una rutina con la que ya se entrenó no se puede borrar: queda guardada.

### Seguimiento del socio
- `ausencias`: desde, hasta, motivo, nota, quién la cargó.
- `observaciones_socio`: texto, tipo, desde, hasta, quién la creó.
- `mediciones_corporales`: fecha, peso, % de grasa, masa grasa, masa muscular, método.
- `objetivos`: período, tipo, valor, ejercicio (opcional).
- `contactos_retencion`: socio, fecha, quién contactó, canal, resultado, nota, **`nivel`** y **`dias_sin_venir`** al momento del contacto.

### Cuotas
- `planes`: nombre, precio, activo, **`vencimiento`** (`mes_desde_alta` | `fin_de_mes`).
- `suscripciones`: socio, plan, **`desde`**, **`hasta`**, **`precio`**, **`cancelada_en`**.
- **`suscripcion_pausas`**: suscripción, desde, hasta (el último día en pausa; vacío mientras sigue pausada), quién la cargó.
- `pagos`: suscripción, fecha, monto, medio.

Ya están creadas, menos `pagos` y quién cargó cada pausa: se suman con recepción. Hasta entonces la app solo las lee.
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
- [Supuesto] Puede pedir otro código después de un minuto. Vale solo el último, por 5 minutos, y se anula al tercer error.
- [Supuesto] El gimnasio se reconoce por la dirección de la app (su subdominio), así el socio no lo elige.
- Una app de tienda no tiene subdominio: hay que ver de qué otra forma sabe el gimnasio. Ver la pregunta 11.
- Avisar que un correo no está cargado deja averiguar quién es socio, por eso hay límites. [Supuesto] Por hora: 5 códigos por socio y 50 correos desconocidos por conexión. El segundo es alto porque en el gimnasio todos salen por el mismo wifi.
- [Supuesto] Si el gimnasio le pasa un correo a otro socio, entra el nuevo y el anterior deja de poder.
- [Supuesto] En un mismo gimnasio, un correo es de un solo socio: con el correo solo no se sabría quién entra. Ver la pregunta 9.
- Para producción hace falta un servicio de envío de correos. Mientras tanto, el código aparece en la consola.
- Al publicar hay que revisar dos cosas: que el servidor informe bien la dirección de quien se conecta (de eso depende el límite por conexión) y que el plan gratis permita un subdominio por gimnasio.
- Falta "Cerrar sesión" en el Perfil.
- Falta probar en un iPhone si, al entrar en Safari y después instalar la app, pide ingresar de nuevo.

## Check-in

1. El socio toca el QR, al lado de la campana en el inicio, y muestra su pase. La pantalla lleva el código y una frase que cambia cada día.
2. Lo lee un equipo del gimnasio en la entrada, y se crea la fila en `ingresos`.
3. La app le confirma la hora. Si vuelve después de faltar, ahí le pregunta qué pasó.

La asistencia y la racha se cuentan con el check-in, no con "Empezar". Si alguien se olvida, recepción puede cargarlo.

Detalles:
- [Supuesto] El QR cambia solo cada 30 segundos, para que no se pueda pasar por captura. No se muestra la cuenta.
- [Supuesto] La frase es la misma para todos en el día y sale de una lista nuestra. Habla de venir, nunca de cargas ni del cuerpo.
- [Supuesto] Si toca "Empezar" sin check-in, la app le avisa que ese día no cuenta en su semana, pero lo deja seguir.
- "Prefiero no decirlo" es una respuesta más y también conserva la racha.
- [Supuesto] Si no elige ninguna opción, la racha se corta.
- [Supuesto] La pregunta aparece a partir de `retencion_bajo_desde` días sin venir.
- [Supuesto] Si marca enfermedad o lesión, le sugerimos hablar con su instructor antes de empezar.

## Pantalla de inicio del socio

| Momento | Qué cambia |
|---|---|
| Todavía no entró | El QR está encendido y "Ver mi rutina" queda en segundo plano |
| Ya entró | Dice a qué hora entró y destaca "Ir a mi rutina" |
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
- Todavía faltan en el código la próxima clase, el QR con la hora de entrada, la campana y el botón para ver lo que hizo hoy: llegan con las pantallas que abren.
- [OK] Por la misma razón, el menú de abajo arranca con Inicio y Rutina, y suma cada sección cuando existe su pantalla. [Supuesto] Mientras sean dos van a la par; con las cinco, Rutina pasa al centro.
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
- **Mirar otro día:** al tocarlo se ven sus ejercicios y, si ya lo hizo, cuándo. "Hacer este día hoy" lo arranca, y el que tocaba queda para la próxima.
- **Con el entrenamiento abierto:** el botón dice "Seguir con…", aunque esté mirando otro día.
- **Después de entrenar:** abre en el que le toca la próxima, y "Ver lo de hoy" muestra el resumen.

"Empezar" crea la sesión y abre la primera serie.

Detalles:
- [OK] Un socio sin rutina ve "Tu instructor todavía no cargó tu rutina", y en el Inicio no le aparece "Ver mi rutina".
- [OK] Mientras no exista la etapa de entrenar, la pantalla es solo para mirar: no aparece "Empezar".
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

1. **Empezar** abre la primera serie. Con la flecha vuelve a la lista de ejercicios.
2. **Cómo se hace** se abre al tocar el nombre del ejercicio: las series y repeticiones, qué músculos trabaja y la nota del instructor. Desde la lista también se puede ver antes de empezar.
3. **Lo hago después** deja el ejercicio pendiente y pasa al siguiente. Las series ya hechas se conservan, y al terminar el otro la app lo vuelve a ofrecer.
4. **Retomar:** si sale o cierra la app, Inicio y Rutina ofrecen "Seguir" donde estaba. El descanso sigue corriendo.
5. **El cierre** muestra los minutos, las series, cómo va la semana y el resumen del día. En el resumen están solo los ejercicios que hizo, con series, repeticiones y kilos: `4s x 8r x 60kg`. Sale de lo registrado, no de lo planificado. [Supuesto] Si varió entre series, va de menor a mayor (`3s x 8-12r x 110-130kg`), y sin peso van solo series y repeticiones. Si algún ejercicio de ese día no tiene figura, la lista va sin figuras.

Detalles:
- Mientras entrena no se muestra ningún reloj, salvo el del descanso.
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

## La sala del instructor

| Parte | Qué ve |
|---|---|
| Te necesitan | Solo si hay alguien: una observación activa, su primer día o que vuelve después de faltar |
| Entrenando ahora | Cada persona con su disco, el ejercicio y en qué está |
| Sin nadie entrenando | Las rutinas por armar: socios nuevos y rutinas que vencen esta semana |

El color dice en qué está cada uno, siempre con la palabra al lado: blanco "En serie", azul "Descansa" y naranja "Se pasó". No se usa el color que eligió cada socio. El verde quedó descartado porque con un tipo de daltonismo se confunde con el azul.

Pasarse del descanso no pone a nadie en "Te necesitan": la app informa y el instructor decide.

Detalles:
- [Supuesto] Cada persona aparece una sola vez. Con "Ya hablamos" pasa a "Entrenando ahora", y la alerta sigue a la vista en su ficha.
- [Supuesto] La lista mantiene el orden, para que nadie cambie de lugar justo cuando el instructor va a tocar.
- [Supuesto] Al cambiar el ejercicio o la carga, elige si vale solo por hoy o si queda en la rutina del socio.
- [Supuesto] La carga nueva vale para las series que faltan. Las hechas no se tocan. Con series distintas no alcanza una sola carga: ver pregunta 8.
- [Supuesto] Al cambiar un ejercicio, la app ofrece otros con el mismo músculo principal. No recomienda según una lesión: eso lo decide el instructor.
- [Supuesto] Una serie corregida guarda quién la corrigió.
- Falta en las tablas: dónde guardar un cambio que vale solo por hoy. Se resuelve al armar las migraciones.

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
| Supabase (Postgres) | 2 proyectos activos; los pausados no cuentan | Al 28/12/2026 queda lugar para uno, y stage y producción son dos. Se pausa con poca actividad en 7 días |

Las 26 tablas están relacionadas entre sí, así que pasar de Firestore o DynamoDB a Postgres obliga a rehacer datos, consultas y permisos, aunque el código esté en capas. De Postgres a Postgres se copia la base.

Cómo seguimos:
- [OK] Postgres en Docker mientras se desarrolla.
- [OK] Para stage y para publicar: Supabase.
- [Supuesto] De Supabase se usa solo la base. Su API pública se apaga: a los datos se entra únicamente por nuestra capa.
- Probado con la versión de Postgres que usa Supabase: las tablas, los datos de la demo y los recorridos de la app andan sin cambios.
- [OK] Las pantallas no conocen al proveedor: hablan con una capa propia, y una sola carpeta sabe qué base hay detrás.
- [OK] Esa capa se expone como una API, para que la PWA y después las apps de Android y iOS usen la misma.
- [OK] El ingreso con código, con Better Auth: guarda los usuarios en nuestra base, así se mudan con ella.
- [Falta OK] Los correos, con Resend (3.000 por mes y 100 por día gratis).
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
8. Cuando las series son distintas, ¿el instructor ajusta en la sala la carga de la serie que sigue o la de todas las que faltan?
9. ¿Cómo entra un socio que no tiene correo, o que comparte uno con otro socio?
10. La primera vez, ¿tiene que aceptar los términos y la política de privacidad antes de entrar? Para verlo con el abogado, junto con los datos de salud.
11. En las tiendas, ¿va una sola app para todos los gimnasios o una por gimnasio con marca blanca? De eso depende cómo sabe la app de qué gimnasio es el socio. Para cuando lleguen las apps.
12. ¿Cómo se planifica un ejercicio que va por tiempo, como una plancha? Hoy lo planificado es en repeticiones. Para ver antes de las vistas del instructor.
13. ¿Un socio puede tener dos planes a la vez, por ejemplo musculación y funcional? Hoy el Inicio muestra una sola cuota.
14. Si paga unos días después del vencimiento, ¿la cuota nueva corre desde que pagó o conserva el día de siempre? Para ver antes de que recepción cargue cuotas.
