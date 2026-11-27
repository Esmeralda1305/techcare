\set ON_ERROR_STOP on
insert into auth.users values ('00000000-0000-0000-0000-00000000000a'), ('00000000-0000-0000-0000-00000000000b');
create function public.expect(ok boolean, name text) returns void language plpgsql as
$$ begin if ok is not true then raise exception 'FALLA: %', name; end if; raise notice 'OK: %', name; end $$;
grant execute on function public.expect to anon, authenticated;

set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
insert into diagnoses (id, device_type, brand, model, problem_id, answers, causes, created_at, updated_at)
values ('11111111-1111-1111-1111-111111111111','celular','Samsung','A15','bateria','{}','[]', now(), now());
select expect(count(*) = 1, 'el usuario A inserta y lee su registro') from diagnoses;

-- Un upsert antiguo no pisa uno nuevo
insert into diagnoses (id, device_type, brand, model, problem_id, answers, causes, created_at, updated_at)
values ('11111111-1111-1111-1111-111111111111','celular','Samsung','VIEJO','bateria','{}','[]', now(), now() - interval '1 day')
on conflict (user_id, id) do update set model = excluded.model, updated_at = excluded.updated_at;
select expect(model = 'A15', 'una versión antigua no sobrescribe') from diagnoses;

select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000b', false);
select expect(count(*) = 0, 'el usuario B no ve datos de A') from diagnoses;
update diagnoses set model = 'hack', updated_at = now() + interval '1 day';
delete from diagnoses;

do $$ begin
  insert into diagnoses (user_id, id, device_type, brand, model, problem_id, answers, causes, created_at, updated_at)
  values ('00000000-0000-0000-0000-00000000000a', gen_random_uuid(),'celular','x','y','bateria','{}','[]', now(), now());
  raise exception 'FALLA: B pudo escribir como A';
exception when insufficient_privilege then raise notice 'OK: B no puede escribir como A';
end $$;

do $$ begin
  insert into diagnoses (id, device_type, brand, model, problem_id, answers, causes, created_at, updated_at)
  values (gen_random_uuid(),'refrigerador','x','y','bateria','{}','[]', now(), now());
  raise exception 'FALLA: aceptó un dispositivo inválido';
exception when check_violation then raise notice 'OK: rechaza datos inválidos';
end $$;

select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
select expect(count(*) = 1 and min(model) = 'A15', 'B no pudo editar ni borrar datos de A') from diagnoses;
delete from diagnoses;
select expect(count(*) = 0, 'A borra su registro') from diagnoses;

reset role;
set role anon;
do $$ begin
  perform 1 from public.diagnoses;
  raise exception 'FALLA: anon pudo leer';
exception when insufficient_privilege then raise notice 'OK: sin sesión no hay acceso';
end $$;
