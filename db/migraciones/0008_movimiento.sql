-- Qué dibujo en movimiento le corresponde al ejercicio: su nombre en src/ui/movimiento/movimientos.ts.
-- Vacío: no tiene, y se muestra la figura de frente y de espalda.
alter table ejercicios add column movimiento text check (movimiento <> '');
