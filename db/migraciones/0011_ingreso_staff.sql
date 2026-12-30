-- El personal entra igual que los socios: la app completa usuario_id en el gimnasio actual, y nada más.
grant update (usuario_id) on staff to persistencia_app;
create policy enlazar on staff for update to persistencia_app
  using (gimnasio_id = (select gimnasio_actual()))
  with check (gimnasio_id = (select gimnasio_actual()));
