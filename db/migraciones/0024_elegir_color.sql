-- "Tu color": cada socio elige el de su app, en su perfil. Solo el suyo. Los que valen los dice la tabla.
create function elegir_color(color text) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  update public.socios s set color = elegir_color.color
  where s.id = public.socio_actual() and s.gimnasio_id = public.gimnasio_actual();
  if not found then
    raise insufficient_privilege using message = 'Cada socio elige solo su color';
  end if;
end
$$;

revoke execute on function elegir_color(text) from public;
grant execute on function elegir_color(text) to persistencia_app;
