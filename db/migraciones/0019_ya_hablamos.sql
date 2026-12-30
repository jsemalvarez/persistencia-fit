-- "Te necesitan": quién del equipo ya habló con el que vino por primera vez, o con el que vuelve después de faltar.

-- Vacíos: todavía nadie le habló. Valen para ese entrenamiento: si vuelve a faltar, la próxima vez empieza de nuevo.
alter table sesiones
  add column hablado_en timestamptz,
  add column hablado_por uuid,
  add foreign key (hablado_por, gimnasio_id) references staff (id, gimnasio_id),
  add check ((hablado_en is null) = (hablado_por is null));

-- Anota que ya habló con un socio que está entrenando. Si alguien lo anotó antes, queda el primero. Si ya terminó, no hace nada.
create function ya_hablaron(socio uuid) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not public.arma_rutinas() then
    raise insufficient_privilege using message = 'Solo un admin o un instructor del gimnasio puede anotar que ya habló';
  end if;
  update public.sesiones s set hablado_en = now(), hablado_por = public.staff_actual()
  where s.socio_id = socio and s.gimnasio_id = public.gimnasio_actual() and s.fin is null and s.hablado_en is null;
end
$$;

revoke execute on function ya_hablaron(uuid) from public;
grant execute on function ya_hablaron(uuid) to persistencia_app;
