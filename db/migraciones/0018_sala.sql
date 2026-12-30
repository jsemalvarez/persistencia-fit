-- La sala del instructor: quiénes están entrenando ahora en todo el gimnasio.

-- Si un entrenamiento abierto sigue en pie. No sigue si pasaron más de cuatro horas desde lo último que hizo,
-- ni si ese día ya no está en la rutina que usa: no tendría cómo seguirlo.
-- La sala solo mira, así que a esos no los cierra: los deja afuera.
create function sigue_en_pie(cual sesiones) returns boolean
language sql stable set search_path = ''
return exists (
  select from public.rutina_dias d join public.rutinas r on r.id = d.rutina_id
  where d.id = cual.rutina_dia_id and d.orden is not null and r.activa
) and now() - interval '4 hours' < greatest(
  cual.inicio,
  (select max(h.registrada_en) from public.series h where h.sesion_id = cual.id)
);

-- La misma de antes, con la regla aparte para que en la sala sea la misma.
create or replace function sesion_abierta() returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  abierta public.sesiones;
begin
  select s.* into abierta from public.sesiones s
  where s.socio_id = public.socio_actual() and s.gimnasio_id = public.gimnasio_actual() and s.fin is null
  for no key update;
  if not found then
    return null;
  end if;
  if public.sigue_en_pie(abierta) then
    return abierta.id;
  end if;
  perform public.cerrar_sesion(abierta.id);
  return null;
end
$$;

revoke execute on function sigue_en_pie(sesiones) from public;
grant execute on function sigue_en_pie(sesiones) to persistencia_app;
