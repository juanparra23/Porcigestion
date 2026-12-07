-- Team permissions only. Independent of the pending lot/corral ORM migration.
alter table porcigestion.members add column if not exists permissions text[];
do $$ begin
 if exists(select 1 from porcigestion.members m join porcigestion.farms f on f.id=m.farm_id
   where m.user_id<>f.owner_id and m.role in ('Administrador','Administrador de granja') group by m.farm_id having count(*)>1) then
   raise exception 'Hay más de un administrador adicional en una granja. Selecciona uno antes de aplicar esta migración.';
 end if;
end $$;
alter table porcigestion.members drop constraint if exists members_role_check;
alter table porcigestion.members add constraint members_role_check check(role in ('Administrador','Administrador de granja','Operario','Veterinario','Bodega','Financiero','Consulta'));
update porcigestion.members m set role='Administrador de granja' from porcigestion.farms f where f.id=m.farm_id and m.user_id<>f.owner_id and m.role='Administrador';
update porcigestion.members set permissions=
 array['animals.read','lots.read','reproduction.read','maternity.read','feeding.read','health.read','inventory.read','purchases.read','sales.read','finance.read','calendar.read','reports.read']::text[] ||
 case role
  when 'Operario' then array['animals.write','lots.write','reproduction.write','maternity.write','feeding.write','calendar.write']
  when 'Veterinario' then array['animals.write','lots.write','reproduction.write','maternity.write','health.write','calendar.write']
  when 'Bodega' then array['inventory.write','purchases.write','feeding.write']
  when 'Financiero' then array['purchases.write','sales.write','finance.write']
  else array[]::text[] end
 where permissions is null;
alter table porcigestion.members alter column permissions set default '{}';
alter table porcigestion.members alter column permissions set not null;
create unique index if not exists members_one_farm_manager on porcigestion.members(farm_id) where role='Administrador de granja';

create or replace function porcigestion.valid_permissions(p text[]) returns boolean language sql immutable set search_path='' as $$
 select p <@ array['animals.read','animals.write','lots.read','lots.write','reproduction.read','reproduction.write','maternity.read','maternity.write','feeding.read','feeding.write','health.read','health.write','inventory.read','inventory.write','purchases.read','purchases.write','sales.read','sales.write','finance.read','finance.write','calendar.read','calendar.write','reports.read']::text[]
$$;
do $$ begin
 if not exists(select 1 from pg_constraint where conrelid='porcigestion.members'::regclass and conname='members_permissions_check') then
 alter table porcigestion.members add constraint members_permissions_check check(porcigestion.valid_permissions(permissions));
 end if;
end $$;
create or replace function porcigestion.validate_member_role() returns trigger language plpgsql set search_path='' as $$
declare owner_uid uuid;
begin
 select owner_id into owner_uid from porcigestion.farms where id=NEW.farm_id;
 if (NEW.user_id=owner_uid and NEW.role<>'Administrador') or (NEW.user_id<>owner_uid and NEW.role='Administrador') then
  raise exception 'El rol del dueño está protegido. Usa Administrador de granja para el segundo administrador.' using errcode='23514';
 end if;
 return NEW;
end $$;
drop trigger if exists members_protect_owner on porcigestion.members;
create trigger members_protect_owner before insert or update on porcigestion.members for each row execute function porcigestion.validate_member_role();

create or replace function porcigestion.is_admin(f uuid) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from porcigestion.members m join porcigestion.farms g on g.id=m.farm_id where m.farm_id=f and m.user_id=auth.uid() and (m.user_id=g.owner_id or m.role='Administrador de granja'))
$$;
create or replace function porcigestion.has_permission(f uuid,p text) returns boolean language sql stable security definer set search_path='' as $$
 select porcigestion.is_admin(f) or exists(select 1 from porcigestion.members m where m.farm_id=f and m.user_id=auth.uid() and (p=any(m.permissions) or (p like '%.read' and 'reports.read'=any(m.permissions))))
$$;
create or replace function porcigestion.can_read_event(f uuid,k text) returns boolean language sql stable security definer set search_path='' as $$
 select porcigestion.is_admin(f)
 or (k in ('animal') and porcigestion.has_permission(f,'animals.read'))
 or (k in ('lot','weight','mortality','transfer') and porcigestion.has_permission(f,'lots.read'))
 or (k in ('heat','service','diagnosis','failure') and porcigestion.has_permission(f,'reproduction.read'))
 or (k in ('farrowing','birth','temperature','adoption','weaning') and porcigestion.has_permission(f,'maternity.read'))
 or (k in ('treatment','temperature') and porcigestion.has_permission(f,'health.read'))
 or (k='feed' and porcigestion.has_permission(f,'feeding.read'))
 or (k='purchase' and porcigestion.has_permission(f,'purchases.read'))
 or (k='sale' and porcigestion.has_permission(f,'sales.read'))
 or (k in ('expense','payment') and porcigestion.has_permission(f,'finance.read'))
$$;
revoke all on function porcigestion.is_admin(uuid),porcigestion.has_permission(uuid,text),porcigestion.can_read_event(uuid,text) from public;
grant execute on function porcigestion.is_admin(uuid),porcigestion.has_permission(uuid,text),porcigestion.can_read_event(uuid,text) to authenticated;

drop policy if exists farm_read on porcigestion.members;
create policy farm_read on porcigestion.members for select to authenticated using(user_id=auth.uid() or porcigestion.is_admin(farm_id));
drop policy if exists farm_read on porcigestion.audits;
create policy farm_read on porcigestion.audits for select to authenticated using(porcigestion.is_admin(farm_id));
drop policy if exists farm_read on porcigestion.animals;
create policy farm_read on porcigestion.animals for select to authenticated using(porcigestion.has_permission(farm_id,'animals.read'));
drop policy if exists farm_read on porcigestion.lots;
create policy farm_read on porcigestion.lots for select to authenticated using(porcigestion.has_permission(farm_id,'lots.read'));
drop policy if exists farm_read on porcigestion.corrals;
create policy farm_read on porcigestion.corrals for select to authenticated using(porcigestion.has_permission(farm_id,'lots.read'));
drop policy if exists farm_read on porcigestion.products;
create policy farm_read on porcigestion.products for select to authenticated using(porcigestion.has_permission(farm_id,'inventory.read'));
drop policy if exists farm_read on porcigestion.contacts;
create policy farm_read on porcigestion.contacts for select to authenticated using(porcigestion.has_permission(farm_id,'purchases.read') or porcigestion.has_permission(farm_id,'sales.read') or porcigestion.has_permission(farm_id,'finance.read'));
drop policy if exists farm_read on porcigestion.events;
create policy farm_read on porcigestion.events for select to authenticated using(porcigestion.can_read_event(farm_id,kind));
drop policy if exists farm_read on porcigestion.tasks;
create policy farm_read on porcigestion.tasks for select to authenticated using(porcigestion.has_permission(farm_id,'calendar.read'));
drop policy if exists farm_read on porcigestion.stock_movements;
create policy farm_read on porcigestion.stock_movements for select to authenticated using(porcigestion.has_permission(farm_id,'inventory.read'));
drop policy if exists farm_read on porcigestion.ledger;
create policy farm_read on porcigestion.ledger for select to authenticated using(porcigestion.has_permission(farm_id,'finance.read') or exists(select 1 from porcigestion.events e where e.id=event_id and e.farm_id=ledger.farm_id and ((e.kind='purchase' and porcigestion.has_permission(ledger.farm_id,'purchases.read')) or (e.kind='sale' and porcigestion.has_permission(ledger.farm_id,'sales.read')))));
-- Also secure the optional lot/corral ORM tables when that migration is present.
do $$ declare t text; p text; begin
 foreach t in array array['areas','livestock_movements','lot_weighings','mortality_details','sales','sale_lines'] loop
  if to_regclass('porcigestion.'||t) is not null then
   p := case when t in ('sales','sale_lines') then 'sales.read' else 'lots.read' end;
   execute format('drop policy if exists farm_read on porcigestion.%I',t);
   execute format('create policy farm_read on porcigestion.%I for select to authenticated using(porcigestion.has_permission(farm_id,%L))',t,p);
  end if;
 end loop;
end $$;
