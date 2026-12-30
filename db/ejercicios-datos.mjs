// El catálogo común: los ejercicios que ven todos los gimnasios.
// Los nombres y los músculos los tiene que revisar un instructor antes de usarlos con socios.

// músculo principal: { nombre: [los otros músculos que trabaja] }
const catalogo = {
  pecho: {
    'Press de banca': ['triceps', 'hombros'],
    'Press de banca con mancuernas': ['triceps', 'hombros'],
    'Press inclinado': ['hombros', 'triceps'],
    'Press inclinado con mancuernas': ['hombros', 'triceps'],
    'Press declinado': ['triceps', 'hombros'],
    'Press de pecho en máquina': ['triceps', 'hombros'],
    'Aperturas con mancuernas': ['hombros'],
    'Aperturas inclinadas': ['hombros'],
    'Mariposa': ['hombros'],
    'Cruce de poleas': ['hombros'],
    'Flexiones de brazos': ['triceps', 'hombros'],
    'Fondos en paralelas': ['triceps', 'hombros'],
  },
  espalda: {
    'Jalón al pecho': ['biceps'],
    'Jalón con agarre cerrado': ['biceps'],
    'Dominadas': ['biceps', 'antebrazos'],
    'Dominadas asistidas': ['biceps', 'antebrazos'],
    'Remo con barra': ['lumbares', 'trapecio', 'biceps'],
    'Remo con mancuerna': ['trapecio', 'biceps'],
    'Remo en polea': ['trapecio', 'biceps'],
    'Remo en máquina': ['trapecio', 'biceps'],
    'Remo en barra T': ['lumbares', 'trapecio', 'biceps'],
    'Pullover en polea': ['triceps'],
  },
  lumbares: {
    'Extensiones lumbares': ['gluteos', 'isquiotibiales'],
    'Espinales en el piso': ['gluteos'],
  },
  trapecio: {
    'Encogimientos con barra': ['antebrazos'],
    'Encogimientos con mancuernas': ['antebrazos'],
  },
  hombros: {
    'Press militar': ['triceps'],
    'Press de hombros con mancuernas': ['triceps'],
    'Press de hombros en máquina': ['triceps'],
    'Press Arnold': ['triceps'],
    'Elevaciones laterales': [],
    'Elevaciones laterales en polea': [],
    'Elevaciones frontales': ['pecho'],
    'Elevaciones posteriores': ['trapecio'],
    'Elevaciones posteriores en máquina': ['trapecio'],
    'Face pull': ['trapecio'],
    'Remo al mentón': ['trapecio', 'biceps'],
    'Rotación externa en polea': [],
  },
  biceps: {
    'Curl con barra': ['antebrazos'],
    'Curl con barra W': ['antebrazos'],
    'Curl con mancuernas': ['antebrazos'],
    'Curl martillo': ['antebrazos'],
    'Curl inclinado con mancuernas': ['antebrazos'],
    'Curl en banco Scott': ['antebrazos'],
    'Curl concentrado': [],
    'Curl en polea': ['antebrazos'],
  },
  triceps: {
    'Tríceps en polea': [],
    'Tríceps en polea con soga': [],
    'Tríceps sobre la cabeza en polea': [],
    'Tríceps sobre la cabeza con mancuerna': [],
    'Press francés': [],
    'Patada de tríceps': [],
    'Press cerrado': ['pecho', 'hombros'],
    'Fondos entre bancos': ['pecho', 'hombros'],
  },
  antebrazos: {
    'Curl de muñecas': [],
    'Caminata del granjero': ['trapecio', 'abdominales'],
  },
  abdominales: {
    'Crunch': [],
    'Crunch en polea': [],
    'Crunch inverso': [],
    'Elevaciones de piernas colgado': ['oblicuos'],
    'Elevaciones de piernas acostado': [],
    'Plancha': ['oblicuos', 'lumbares'],
    'Rueda abdominal': ['oblicuos', 'espalda'],
    'Escaladores': ['oblicuos', 'hombros'],
  },
  oblicuos: {
    'Plancha lateral': ['abdominales', 'gluteos'],
    'Abdominales bicicleta': ['abdominales'],
    'Giros rusos': ['abdominales'],
    'Press Pallof': ['abdominales'],
  },
  cuadriceps: {
    'Sentadilla con barra': ['gluteos'],
    'Sentadilla frontal': ['gluteos', 'abdominales'],
    'Sentadilla en Smith': ['gluteos'],
    'Sentadilla hack': ['gluteos'],
    'Sentadilla goblet': ['gluteos'],
    'Sentadilla sumo con mancuerna': ['gluteos', 'aductores'],
    'Sentadilla sin peso': ['gluteos'],
    'Sentadilla búlgara': ['gluteos', 'isquiotibiales'],
    'Prensa a 45°': ['gluteos'],
    'Prensa horizontal': ['gluteos'],
    'Extensión de cuádriceps': [],
    'Estocadas': ['gluteos', 'isquiotibiales'],
    'Estocadas caminando': ['gluteos', 'isquiotibiales'],
    'Subida al cajón': ['gluteos', 'isquiotibiales'],
  },
  isquiotibiales: {
    'Peso muerto rumano': ['gluteos'],
    'Peso muerto rumano con mancuernas': ['gluteos'],
    'Curl femoral': [],
    'Curl femoral sentado': [],
    'Buenos días': ['gluteos', 'lumbares'],
  },
  gluteos: {
    'Peso muerto': ['isquiotibiales', 'lumbares', 'trapecio'],
    'Peso muerto sumo': ['aductores', 'isquiotibiales', 'lumbares'],
    'Hip thrust': ['isquiotibiales'],
    'Puente de glúteos': ['isquiotibiales'],
    'Patada de glúteos en polea': ['isquiotibiales'],
    'Abductores en máquina': [],
    'Swing con pesa rusa': ['isquiotibiales', 'lumbares'],
  },
  aductores: {
    'Aductores en máquina': [],
    'Aductores en polea': [],
  },
  gemelos: {
    'Gemelos de pie': [],
    'Gemelos sentado': [],
    'Gemelos en prensa': [],
  },
  tibiales: {
    'Elevaciones de punta de pie': [],
  },
};

// Los que tienen dibujo en movimiento. Los demás muestran la figura de frente y de espalda.
const movimientos = {
  'Sentadilla con barra': 'sentadilla',
  'Prensa a 45°': 'prensa',
  'Peso muerto rumano': 'peso-muerto-rumano',
  'Curl femoral': 'curl-femoral',
  'Gemelos de pie': 'gemelos-de-pie',
};

/** Agrega los que falten y pone al día los que ya estaban, que se reconocen por el nombre. No borra ninguno. Devuelve el id de cada uno. */
export async function cargarEjercicios(db) {
  const ejercicios = Object.entries(catalogo).flatMap(([principal, nombres]) =>
    Object.entries(nombres).map(([nombre, secundarios]) => ({ nombre, principal, secundarios, movimiento: movimientos[nombre] })),
  );
  const { rows } = await db.query(
    `insert into ejercicios (nombre, musculo_principal, musculos_secundarios, movimiento)
     select nombre, principal, secundarios, movimiento
     from jsonb_to_recordset($1::jsonb) as e (nombre text, principal text, secundarios text[], movimiento text)
     on conflict (gimnasio_id, nombre) do update
     set musculo_principal = excluded.musculo_principal, musculos_secundarios = excluded.musculos_secundarios,
       movimiento = excluded.movimiento
     returning nombre, id`,
    [JSON.stringify(ejercicios)],
  );
  return Object.fromEntries(rows.map(({ nombre, id }) => [nombre, id]));
}
