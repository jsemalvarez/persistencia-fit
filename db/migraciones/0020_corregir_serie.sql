-- "Corregir una serie": alguien del equipo arregla lo que quedó mal anotado, y queda quién fue.

-- Vacíos: está como la marcó el socio. Si la corrigen más de una vez, queda la última.
alter table series
  add column corregida_en timestamptz,
  add column corregida_por uuid,
  add foreign key (corregida_por, gimnasio_id) references staff (id, gimnasio_id),
  add check ((corregida_en is null) = (corregida_por is null));

-- Cambia las repeticiones y el peso de una serie ya hecha, aunque mientras tanto el socio haya terminado.
-- Va por su id: si el socio la deshizo y marcó otra en su lugar, esa no se toca.
-- No cambia la hora en que la hizo, así que el descanso sigue igual. Si los números son los mismos, no queda como corregida.
-- Devuelve falso si esa serie ya no está, o es de otro gimnasio.
create function corregir_serie(serie uuid, reps integer, peso numeric) returns boolean
language plpgsql security definer set search_path = ''
as $$
begin
  if not public.arma_rutinas() then
    raise insufficient_privilege using message = 'Solo un admin o un instructor del gimnasio puede corregir una serie';
  end if;
  update public.series h
  set reps = corregir_serie.reps, peso_kg = peso, corregida_en = now(), corregida_por = public.staff_actual()
  where h.id = serie and h.gimnasio_id = public.gimnasio_actual() and (h.reps, h.peso_kg) is distinct from (corregir_serie.reps, peso);
  return found or exists (select from public.series h where h.id = serie and h.gimnasio_id = public.gimnasio_actual());
end
$$;

revoke execute on function corregir_serie(uuid, integer, numeric) from public;
grant execute on function corregir_serie(uuid, integer, numeric) to persistencia_app;
