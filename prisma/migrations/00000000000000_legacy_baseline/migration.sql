-- Isolated application schema; never modifies existing public tables.
create schema if not exists porcigestion;
create table if not exists porcigestion.farms (
 id uuid primary key default gen_random_uuid(), name text not null check(length(name) between 2 and 120),
 owner_id uuid not null references auth.users(id), gestation_days integer not null default 114 check(gestation_days between 100 and 130), created_at timestamptz not null default now()
);
create table if not exists porcigestion.members (
 id uuid primary key default gen_random_uuid(), farm_id uuid not null references porcigestion.farms(id), user_id uuid not null references auth.users(id),
 email text not null, role text not null check(role in ('Administrador','Operario','Veterinario','Bodega','Financiero','Consulta')), unique(farm_id,user_id)
);
create table if not exists porcigestion.corrals (
 id uuid primary key default gen_random_uuid(), farm_id uuid not null references porcigestion.farms(id), code text not null, stage text not null,
 capacity integer not null check(capacity > 0), unique(farm_id,code), unique(farm_id,id)
);
create table if not exists porcigestion.animals (
 id uuid primary key default gen_random_uuid(), farm_id uuid not null references porcigestion.farms(id), tag text not null,
 sex text not null check(sex in ('Hembra','Macho')), breed text not null default '', category text not null, status text not null default 'Activo',
 corral_id uuid, born_on date, parity integer not null default 0 check(parity >= 0), unique(farm_id,tag), unique(farm_id,id),
 foreign key(farm_id,corral_id) references porcigestion.corrals(farm_id,id)
);
create table if not exists porcigestion.lots (
 id uuid primary key default gen_random_uuid(), farm_id uuid not null references porcigestion.farms(id), code text not null,
 stage text not null check(stage in ('Lactancia','Precebo','Levante','Ceba')), corral_id uuid, mother_id uuid,
 initial_count integer not null check(initial_count > 0), current_count integer not null check(current_count >= 0),
 start_date date not null, initial_weight numeric(14,3) not null check(initial_weight > 0), current_weight numeric(14,3) not null check(current_weight >= 0),
 feed_cost numeric(16,2) not null default 0, other_cost numeric(16,2) not null default 0, revenue numeric(16,2) not null default 0,
 unique(farm_id,code), unique(farm_id,id), foreign key(farm_id,corral_id) references porcigestion.corrals(farm_id,id), foreign key(farm_id,mother_id) references porcigestion.animals(farm_id,id)
);
create table if not exists porcigestion.products (
 id uuid primary key default gen_random_uuid(), farm_id uuid not null references porcigestion.farms(id), name text not null, category text not null,
 unit text not null, stock numeric(14,3) not null default 0 check(stock >= 0), minimum numeric(14,3) not null default 0 check(minimum >= 0),
 unit_cost numeric(16,4) not null default 0 check(unit_cost >= 0), expires_on date, unique(farm_id,name), unique(farm_id,id)
);
create table if not exists porcigestion.contacts (
 id uuid primary key default gen_random_uuid(), farm_id uuid not null references porcigestion.farms(id), name text not null, kind text not null check(kind in ('Cliente','Proveedor')), phone text not null default '', document text not null default '', unique(farm_id,id)
);
create table if not exists porcigestion.events (
 id uuid primary key default gen_random_uuid(), farm_id uuid not null references porcigestion.farms(id), kind text not null, date date not null,
 animal_id uuid, lot_id uuid, product_id uuid, quantity numeric(14,3) not null default 0, weight numeric(14,3) not null default 0,
 amount numeric(16,2) not null default 0, notes text not null default '', details jsonb not null default '{}',
 actor_id uuid not null references auth.users(id), request_id uuid not null, created_at timestamptz not null default now(),
 unique(farm_id,request_id), unique(farm_id,id), foreign key(farm_id,animal_id) references porcigestion.animals(farm_id,id),
 foreign key(farm_id,lot_id) references porcigestion.lots(farm_id,id), foreign key(farm_id,product_id) references porcigestion.products(farm_id,id)
);
create table if not exists porcigestion.tasks (
 id uuid primary key default gen_random_uuid(), farm_id uuid not null references porcigestion.farms(id), title text not null, kind text not null,
 due_date date not null, status text not null default 'Pendiente' check(status in ('Pendiente','Completada')), animal_id uuid, lot_id uuid,
 foreign key(farm_id,animal_id) references porcigestion.animals(farm_id,id), foreign key(farm_id,lot_id) references porcigestion.lots(farm_id,id)
);
create table if not exists porcigestion.stock_movements (
 id uuid primary key default gen_random_uuid(), farm_id uuid not null references porcigestion.farms(id), product_id uuid not null, event_id uuid not null,
 quantity numeric(14,3) not null, balance numeric(14,3) not null check(balance >= 0), unit_cost numeric(16,4) not null, created_at timestamptz not null default now(),
 foreign key(farm_id,product_id) references porcigestion.products(farm_id,id), foreign key(farm_id,event_id) references porcigestion.events(farm_id,id)
);
create table if not exists porcigestion.ledger (
 id uuid primary key default gen_random_uuid(), farm_id uuid not null references porcigestion.farms(id), event_id uuid not null, date date not null,
 direction text not null check(direction in ('Ingreso','Egreso')), category text not null, amount numeric(16,2) not null check(amount > 0),
 paid numeric(16,2) not null default 0 check(paid >= 0 and paid <= amount), contact_id uuid, due_date date,
 foreign key(farm_id,contact_id) references porcigestion.contacts(farm_id,id), foreign key(farm_id,event_id) references porcigestion.events(farm_id,id)
);
create table if not exists porcigestion.audits (
 id uuid primary key default gen_random_uuid(), farm_id uuid not null references porcigestion.farms(id), actor_id uuid not null references auth.users(id),
 action text not null, entity_id uuid, details jsonb not null default '{}', created_at timestamptz not null default now()
);
create index if not exists events_farm_date_idx on porcigestion.events(farm_id,date desc);
create index if not exists tasks_farm_date_idx on porcigestion.tasks(farm_id,due_date);
create index if not exists members_user_idx on porcigestion.members(user_id);
create or replace function porcigestion.is_member(f uuid) returns boolean language sql stable security definer set search_path = '' as $$
 select exists(select 1 from porcigestion.members where farm_id=f and user_id=auth.uid())
$$;
revoke all on function porcigestion.is_member(uuid) from public;
grant execute on function porcigestion.is_member(uuid) to authenticated;
grant usage on schema porcigestion to authenticated;
-- No direct client writes. The server validates identity, role and every business operation.
do $$ declare t text; begin
 foreach t in array array['farms','members','corrals','animals','lots','products','contacts','events','tasks','stock_movements','ledger','audits'] loop
   execute format('alter table porcigestion.%I enable row level security',t);
   execute format('revoke all on porcigestion.%I from anon, authenticated',t);
   execute format('grant select on porcigestion.%I to authenticated',t);
   if not exists(select 1 from pg_policies where schemaname='porcigestion' and tablename=t and policyname='farm_read') then
     execute format('create policy farm_read on porcigestion.%I for select to authenticated using (porcigestion.is_member(%I))',t,case when t='farms' then 'id' else 'farm_id' end);
   end if;
 end loop;
end $$;
