-- Volver a dar de alta a un socio dado de baja. Todo lo suyo seguía guardado, así que vuelve como estaba.
-- Devuelve si en este gimnasio está ese socio. Si ya estaba de alta, no cambia nada.
create function dar_de_alta(socio uuid) returns boolean
language plpgsql security definer set search_path = ''
as $$
begin
  if not public.es_admin() then
    raise insufficient_privilege using message = 'Solo el admin del gimnasio puede dar de alta a un socio';
  end if;
  update public.socios s set baja_en = null, baja_por = null
  where s.id = socio and s.gimnasio_id = public.gimnasio_actual();
  return found;
end
$$;

revoke execute on function dar_de_alta(uuid) from public;
grant execute on function dar_de_alta(uuid) to persistencia_app;
