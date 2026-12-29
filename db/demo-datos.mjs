// El gimnasio, los socios y todo lo de ellos: ficticios. Salen del prototipo.

// example.com está reservado para ejemplos: nunca le llega un correo a nadie.
// vence: cuántos días le quedan a su cuota al cargar la demo. A Lucía ya se le venció.
const socios = [
  { nombre: 'Martín', apellido: 'Ferreyra', email: 'martin@example.com', fechaAlta: '2026-04-14', color: 'azul', vence: 17 },
  // Lucía queda sin rutina a propósito, para ver qué muestra la app en ese caso.
  { nombre: 'Lucía', apellido: 'Paz', email: 'lucia@example.com', fechaAlta: '2026-09-01', color: 'violeta', vence: -5 },
];

// nombre: [músculo principal, ...secundarios]
const ejercicios = {
  'Jalón al pecho': ['espalda', 'biceps'],
  'Remo con barra': ['espalda', 'lumbares', 'trapecio'],
  'Remo en polea': ['espalda', 'trapecio'],
  'Curl con barra': ['biceps', 'antebrazos'],
  'Elevaciones laterales': ['hombros'],
  'Press de banca': ['pecho', 'triceps', 'hombros'],
  'Press inclinado': ['pecho', 'hombros'],
  'Press militar': ['hombros', 'triceps'],
  'Tríceps en polea': ['triceps'],
  'Crunch en polea': ['abdominales'],
  'Sentadilla con barra': ['cuadriceps', 'gluteos'],
  'Prensa a 45°': ['cuadriceps', 'gluteos'],
  'Peso muerto rumano': ['isquiotibiales', 'gluteos'],
  'Curl femoral': ['isquiotibiales'],
  'Gemelos de pie': ['gemelos'],
};

// Los que tienen dibujo en movimiento. Los demás muestran la figura de frente y de espalda.
const movimientos = {
  'Sentadilla con barra': 'sentadilla',
  'Prensa a 45°': 'prensa',
  'Peso muerto rumano': 'peso-muerto-rumano',
  'Curl femoral': 'curl-femoral',
  'Gemelos de pie': 'gemelos-de-pie',
};

const rutinaDeMartin = {
  diasPorSemana: 3,
  desde: '2026-10-05',
  hasta: '2027-01-31',
  dias: {
    'Espalda y bíceps': [
      { ejercicio: 'Jalón al pecho', series: 4, reps: [8, 10], kg: 55, descanso: 90, notas: 'Llevá la barra al pecho con los codos hacia abajo, sin tirarte para atrás.' },
      { ejercicio: 'Remo con barra', series: 3, reps: [8, 10], kg: 45, descanso: 90, notas: 'La espalda recta y la barra cerca del cuerpo. Tirá con los codos.' },
      { ejercicio: 'Remo en polea', series: 3, reps: [10, 12], kg: 50, descanso: 75, notas: 'Sacá pecho, llevá los codos hacia atrás y volvé despacio.' },
      { ejercicio: 'Curl con barra', series: 3, reps: [10, 12], kg: 25, descanso: 60, notas: 'Los codos quietos al costado del cuerpo, sin ayudarte con la espalda.' },
      { ejercicio: 'Elevaciones laterales', series: 3, reps: [12, 15], kg: 8, descanso: 45, notas: 'Subí los brazos hasta la altura de los hombros y bajá despacio.' },
    ],
    'Pecho y tríceps': [
      { ejercicio: 'Press de banca', series: 4, reps: [8, 10], kg: 50, descanso: 90, notas: 'Los pies firmes en el piso. Bajá la barra al pecho sin rebotar.' },
      { ejercicio: 'Press inclinado', series: 3, reps: [8, 10], kg: 18, descanso: 90, notas: 'Bajá con control hasta que las manos queden a la altura del pecho.' },
      { ejercicio: 'Press militar', series: 3, reps: [8, 10], kg: 30, descanso: 90, notas: 'Apretá el abdomen y no arquees la espalda al subir.' },
      { ejercicio: 'Tríceps en polea', series: 3, reps: [10, 12], kg: 25, descanso: 60, notas: 'Los codos pegados al cuerpo: se mueve solo el antebrazo.' },
      { ejercicio: 'Crunch en polea', series: 2, reps: [12, 15], kg: 30, descanso: 45, notas: 'Enrollá la espalda despacio, sin tirar con los brazos.' },
    ],
    Piernas: [
      { ejercicio: 'Sentadilla con barra', series: 4, reps: [8, 10], kg: 60, descanso: 90, notas: 'Bajá hasta donde puedas sin levantar los talones. La espalda firme y la mirada al frente.' },
      // Una pirámide: cada serie con su peso y sus repeticiones.
      { ejercicio: 'Prensa a 45°', porSerie: [[110, 12], [120, 10], [130, 8]], descanso: 90, notas: 'No despegues la cadera del respaldo ni trabes las rodillas al estirar.' },
      { ejercicio: 'Peso muerto rumano', series: 3, reps: [8, 10], kg: 50, descanso: 90, notas: 'Llevá la cadera hacia atrás, con la barra pegada a las piernas y la espalda recta.' },
      { ejercicio: 'Curl femoral', series: 3, reps: [12, 15], kg: 30, descanso: 60, notas: 'Subí y bajá sin envión, con la cadera siempre apoyada.' },
      { ejercicio: 'Gemelos de pie', series: 4, reps: [15, 20], kg: 40, descanso: 45, notas: 'Subí bien alto, frená un segundo y bajá despacio.' },
    ],
  },
};

/** Carga todo. Si ya estaba, lo actualiza; la rutina no. Las cuotas, los ingresos, las sesiones y los avisos vuelven a empezar, con fechas de estos días. */
export async function cargarDemo(db) {
  const insertar = async (sql, valores) => (await db.query(`${sql} returning id`, valores)).rows[0].id;

  const gimnasio = await insertar(
    `insert into gimnasios (nombre, slug) values ('Gimnasio Vértice', 'vertice')
     on conflict (slug) do update set nombre = excluded.nombre`,
  );

  const idDeSocio = {};
  for (const { nombre, apellido, email, fechaAlta, color } of socios) {
    idDeSocio[email] = await insertar(
      `insert into socios (gimnasio_id, nombre, apellido, email, fecha_alta, color) values ($1, $2, $3, $4, $5, $6)
       on conflict (gimnasio_id, email) do update
       set nombre = excluded.nombre, apellido = excluded.apellido, fecha_alta = excluded.fecha_alta, color = excluded.color`,
      [gimnasio, nombre, apellido, email, fechaAlta, color],
    );
  }

  const plan = await insertar(
    `insert into planes (gimnasio_id, nombre, precio, vencimiento) values ($1, 'Mensual', 40000, 'mes_desde_alta')
     on conflict (gimnasio_id, nombre) do update set precio = excluded.precio, vencimiento = excluded.vencimiento`,
    [gimnasio],
  );
  for (const { email, vence } of socios) {
    await db.query('delete from suscripciones where socio_id = $1', [idDeSocio[email]]);
    await db.query(
      `insert into suscripciones (gimnasio_id, socio_id, plan_id, desde, hasta, precio)
       select g.id, $2, p.id, h.hasta - interval '1 month', h.hasta, p.precio
       from planes p
       join gimnasios g on g.id = p.gimnasio_id
       cross join lateral (select (now() at time zone g.zona_horaria)::date + $3::int as hasta) h
       where p.id = $1`,
      [plan, idDeSocio[email], vence],
    );
  }

  const idDeEjercicio = {};
  for (const [nombre, [principal, ...secundarios]] of Object.entries(ejercicios)) {
    idDeEjercicio[nombre] = await insertar(
      `insert into ejercicios (nombre, musculo_principal, musculos_secundarios, movimiento) values ($1, $2, $3, $4)
       on conflict (gimnasio_id, nombre) do update
       set musculo_principal = excluded.musculo_principal, musculos_secundarios = excluded.musculos_secundarios,
         movimiento = excluded.movimiento`,
      [nombre, principal, secundarios, movimientos[nombre]],
    );
  }

  const martin = idDeSocio['martin@example.com'];
  if ((await db.query('select 1 from rutinas where socio_id = $1 and activa', [martin])).rowCount === 0) {
    await cargarRutina(db, insertar, gimnasio, martin, idDeEjercicio);
  }

  await db.query('delete from sesiones where socio_id = $1', [martin]);
  await db.query('delete from ingresos where socio_id = any($1)', [Object.values(idDeSocio)]);
  // Martín ya hizo los dos primeros días de la rutina, hace tres días y ayer: hoy le tocan las piernas.
  for (const [orden, diasAtras] of [[1, 3], [2, 1]]) {
    await db.query(
      `insert into sesiones (gimnasio_id, socio_id, rutina_dia_id, inicio, fin)
       select r.gimnasio_id, r.socio_id, d.id, ${momento('18:15')}, ${momento('19:07')}
       from rutinas r
       join gimnasios g on g.id = r.gimnasio_id
       join rutina_dias d on d.rutina_id = r.id and d.orden = $3
       where r.socio_id = $1 and r.activa`,
      [martin, diasAtras, orden],
    );
  }
  for (const [email, diasAtras] of [['martin@example.com', 3], ['martin@example.com', 1], ['lucia@example.com', 1]]) {
    await db.query(
      `insert into ingresos (gimnasio_id, socio_id, entro_en)
       select g.id, $1, ${momento('18:05')} from gimnasios g where g.id = $3`,
      [idDeSocio[email], diasAtras, gimnasio],
    );
  }

  const { rows: [{ cierre }] } = await db.query(
    'select ((now() at time zone zona_horaria)::date + 2)::text as cierre from gimnasios where id = $1',
    [gimnasio],
  );
  const pasadoManiana = new Intl.DateTimeFormat('es-AR', { weekday: 'long', day: 'numeric', timeZone: 'UTC' }).format(new Date(cierre));
  await db.query('delete from avisos where gimnasio_id = $1', [gimnasio]);
  await db.query(
    `insert into avisos (gimnasio_id, texto, desde, hasta)
     values ($1, 'Funcional suma un horario: los martes a las 19', $2::date - 12, null), ($1, $3, $2::date - 3, $2::date)`,
    [gimnasio, cierre, `El ${pasadoManiana.replace(',', '')} cerramos a las 14`],
  );
}

/** A esa hora, hace $2 días, por el reloj del gimnasio g. */
const momento = (hora) => `((now() at time zone g.zona_horaria)::date - $2::int + time '${hora}') at time zone g.zona_horaria`;

async function cargarRutina(db, insertar, gimnasio, socio, idDeEjercicio) {
  const { diasPorSemana, desde, hasta, dias } = rutinaDeMartin;
  const rutina = await insertar(
    'insert into rutinas (gimnasio_id, socio_id, dias_por_semana, desde, hasta) values ($1, $2, $3, $4, $5)',
    [gimnasio, socio, diasPorSemana, desde, hasta],
  );
  for (const [d, [nombre, planificados]] of Object.entries(dias).entries()) {
    const dia = await insertar(
      'insert into rutina_dias (gimnasio_id, rutina_id, orden, nombre) values ($1, $2, $3, $4)',
      [gimnasio, rutina, d + 1, nombre],
    );
    for (const [e, plan] of planificados.entries()) {
      const { ejercicio, porSerie = [], kg = null, descanso, notas } = plan;
      const reps = plan.reps ?? porSerie.map(([, repeticiones]) => repeticiones);
      const planificado = await insertar(
        `insert into rutina_ejercicios (gimnasio_id, rutina_dia_id, ejercicio_id, orden, series_objetivo,
           reps_min, reps_max, peso_sugerido_kg, descanso_sugerido_seg, notas)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
        [gimnasio, dia, idDeEjercicio[ejercicio], e + 1, plan.series ?? porSerie.length,
          Math.min(...reps), Math.max(...reps), kg, descanso, notas],
      );
      for (const [s, [peso, repeticiones]] of porSerie.entries()) {
        await db.query(
          `insert into rutina_series (gimnasio_id, rutina_ejercicio_id, numero, reps_min, reps_max, peso_sugerido_kg)
           values ($1, $2, $3, $4, $4, $5)`,
          [gimnasio, planificado, s + 1, repeticiones, peso],
        );
      }
    }
  }
}
