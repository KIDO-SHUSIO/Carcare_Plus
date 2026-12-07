-- ============================================================================
-- CarCare+ Supabase Database Schema, RLS Policies, Triggers & Seed Data
-- Run this entire script inside Supabase Dashboard -> SQL Editor -> New query
-- ============================================================================

create extension if not exists pgcrypto;
create schema if not exists private;

-- 1. Profiles table (linked to auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  phone text not null default '',
  email text not null default '',
  role text not null default 'customer' check (role in ('customer', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Saved customer vehicles
create table if not exists public.vehicles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  license_plate text not null,
  brand_model text not null,w
  color text not null default '',
  car_size text not null check (car_size in ('S', 'M', 'L', 'XL')),
  created_at timestamptz not null default now()
);

create index if not exists idx_vehicles_user_id on public.vehicles(user_id);

-- 3. Car care service packages
create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text not null default '',
  category text not null default 'wash' check (category in ('wash', 'detailing', 'coating', 'interior')),
  duration_minutes integer not null default 45 check (duration_minutes > 0),
  price_s numeric(10,2) not null check (price_s >= 0),
  price_m numeric(10,2) not null check (price_m >= 0),
  price_l numeric(10,2) not null check (price_l >= 0),
  price_xl numeric(10,2) not null check (price_xl >= 0),
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- 4. Shop schedule & slot capacity settings (single row id = 1)
create table if not exists public.shop_settings (
  id integer primary key default 1 check (id = 1),
  shop_name text not null default 'CarCare+ Studio',
  open_time text not null default '09:00',
  close_time text not null default '18:00',
  slot_interval_minutes integer not null default 60 check (slot_interval_minutes in (30, 60, 90, 120)),
  max_bays_per_slot integer not null default 2 check (max_bays_per_slot >= 1 and max_bays_per_slot <= 20),
  closed_weekdays integer[] not null default '{}',
  updated_at timestamptz not null default now()
);

-- 5. Bookings / Queue table
create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  queue_code text not null unique,
  user_id uuid not null references public.profiles(id) on delete cascade,
  service_id uuid not null references public.services(id) on delete restrict,
  customer_name text not null,
  customer_phone text not null,
  license_plate text not null,
  car_model text not null,
  car_size text not null check (car_size in ('S', 'M', 'L', 'XL')),
  booking_date date not null,
  time_slot text not null,
  price numeric(10,2) not null check (price >= 0),
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'in_progress', 'completed', 'cancelled')),
  bay_number integer,
  notes text not null default '',
  admin_note text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_bookings_date_slot on public.bookings(booking_date, time_slot);
create index if not exists idx_bookings_user_id on public.bookings(user_id);
create index if not exists idx_bookings_service_id on public.bookings(service_id);
create index if not exists idx_bookings_status on public.bookings(status);

-- ============================================================================
-- Helper functions & triggers (private schema keeps privileged helpers unexposed)
-- ============================================================================

create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'admin'
  );
$$;

revoke all on schema private from public;
grant usage on schema private to authenticated;
grant execute on function private.is_admin() to authenticated;

create table if not exists private.admin_emails (
  email text primary key
);

insert into private.admin_emails (email)
values (lower('atomiclv777@gmail.com'))
on conflict (email) do nothing;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_bookings_updated_at on public.bookings;
create trigger trg_bookings_updated_at
  before update on public.bookings
  for each row execute function public.set_updated_at();

drop trigger if exists trg_shop_settings_updated_at on public.shop_settings;
create trigger trg_shop_settings_updated_at
  before update on public.shop_settings
  for each row execute function public.set_updated_at();

create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_role text := 'customer';
begin
  if exists (
    select 1 from private.admin_emails
    where lower(email) = lower(coalesce(new.email, ''))
  ) then
    v_role := 'admin';
  end if;

  insert into public.profiles (id, full_name, phone, email, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(coalesce(new.email, ''), '@', 1)),
    coalesce(new.raw_user_meta_data->>'phone', ''),
    coalesce(new.email, ''),
    v_role
  )
  on conflict (id) do update set
    full_name = excluded.full_name,
    phone = excluded.phone,
    email = excluded.email,
    role = case
      when excluded.role = 'admin' then 'admin'
      else public.profiles.role
    end;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

create or replace function private.before_insert_booking()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_max_bays integer;
  v_booked_count integer;
  v_daily_seq integer;
  v_date_str text;
begin
  perform pg_advisory_xact_lock(hashtext(new.booking_date::text || '|' || new.time_slot));

  select max_bays_per_slot into v_max_bays
  from public.shop_settings
  where id = 1;

  v_max_bays := coalesce(v_max_bays, 2);

  select count(*) into v_booked_count
  from public.bookings
  where booking_date = new.booking_date
    and time_slot = new.time_slot
    and status <> 'cancelled';

  if v_booked_count >= v_max_bays then
    raise exception 'ช่วงเวลา % ในวันที่ % เต็มแล้ว กรุณาเลือกเวลาอื่น', new.time_slot, new.booking_date;
  end if;

  if new.queue_code is null or trim(new.queue_code) = '' then
    v_date_str := to_char(new.booking_date, 'YYMMDD');
    select count(*) + 1 into v_daily_seq
    from public.bookings
    where booking_date = new.booking_date;

    new.queue_code := 'CC-' || v_date_str || '-' || lpad(v_daily_seq::text, 3, '0');
  end if;

  return new;
end;
$$;

drop trigger if exists trg_before_insert_booking on public.bookings;
create trigger trg_before_insert_booking
  before insert on public.bookings
  for each row execute function private.before_insert_booking();

-- Public-safe RPC to inspect booked counts per time slot for a date (no PII exposed)
create or replace function public.get_slot_availability(p_date date)
returns table (
  time_slot text,
  booked_count bigint
)
language sql
stable
security definer
set search_path = public
as $$
  select b.time_slot, count(*)::bigint as booked_count
  from public.bookings b
  where b.booking_date = p_date
    and b.status <> 'cancelled'
  group by b.time_slot;
$$;

grant execute on function public.get_slot_availability(date) to anon, authenticated;

-- ============================================================================
-- Row Level Security (RLS)
-- ============================================================================

alter table public.profiles enable row level security;
alter table public.vehicles enable row level security;
alter table public.services enable row level security;
alter table public.shop_settings enable row level security;
alter table public.bookings enable row level security;

drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile"
  on public.profiles for select
  to authenticated
  using ((select auth.uid()) = id or (select private.is_admin()));

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id or (select private.is_admin()))
  with check (
    ((select auth.uid()) = id and role = (select p.role from public.profiles p where p.id = (select auth.uid())))
    or (select private.is_admin())
  );

drop policy if exists "Users manage own vehicles" on public.vehicles;
create policy "Users manage own vehicles"
  on public.vehicles for all
  to authenticated
  using ((select auth.uid()) = user_id or (select private.is_admin()))
  with check ((select auth.uid()) = user_id or (select private.is_admin()));

drop policy if exists "Anyone can view active services" on public.services;
create policy "Anyone can view active services"
  on public.services for select
  to anon, authenticated
  using (is_active = true or (select private.is_admin()));

drop policy if exists "Admins manage services" on public.services;
create policy "Admins manage services"
  on public.services for insert
  to authenticated
  with check ((select private.is_admin()));

drop policy if exists "Admins update services" on public.services;
create policy "Admins update services"
  on public.services for update
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

drop policy if exists "Admins delete services" on public.services;
create policy "Admins delete services"
  on public.services for delete
  to authenticated
  using ((select private.is_admin()));

drop policy if exists "Anyone can read shop settings" on public.shop_settings;
create policy "Anyone can read shop settings"
  on public.shop_settings for select
  to anon, authenticated
  using (true);

drop policy if exists "Admins update shop settings" on public.shop_settings;
create policy "Admins update shop settings"
  on public.shop_settings for update
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

drop policy if exists "Customers read own bookings and admins read all" on public.bookings;
create policy "Customers read own bookings and admins read all"
  on public.bookings for select
  to authenticated
  using ((select auth.uid()) = user_id or (select private.is_admin()));

drop policy if exists "Customers create own bookings" on public.bookings;
create policy "Customers create own bookings"
  on public.bookings for insert
  to authenticated
  with check (
    ((select auth.uid()) = user_id and status = 'pending')
    or (select private.is_admin())
  );

drop policy if exists "Customers can cancel own bookings and admins manage all" on public.bookings;
create policy "Customers can cancel own bookings and admins manage all"
  on public.bookings for update
  to authenticated
  using (
    ((select auth.uid()) = user_id and status in ('pending', 'confirmed'))
    or (select private.is_admin())
  )
  with check (
    ((select auth.uid()) = user_id and status = 'cancelled')
    or (select private.is_admin())
  );

drop policy if exists "Admins can delete bookings" on public.bookings;
create policy "Admins can delete bookings"
  on public.bookings for delete
  to authenticated
  using ((select private.is_admin()));

-- ============================================================================
-- Enable Realtime
-- ============================================================================
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'bookings'
  ) then
    alter publication supabase_realtime add table public.bookings;
  end if;
end $$;

-- ============================================================================
-- Seed initial settings & car care service packages
-- ============================================================================
insert into public.shop_settings (id, shop_name, open_time, close_time, slot_interval_minutes, max_bays_per_slot)
values (1, 'CarCare+ Studio', '09:00', '18:00', 60, 2)
on conflict (id) do nothing;

insert into public.services (name, description, category, duration_minutes, price_s, price_m, price_l, price_xl, sort_order)
select * from (
  values
    ('ล้างสี + ดูดฝุ่นมาตรฐาน', 'ล้างทำความสะอาดตัวถังด้วยโฟม pH Neutral เช็ดแห้งด้วยผ้าไมโครไฟเบอร์ ดูดฝุ่นภายใน และเช็ดคอนโซล + เคลือบเงายาง', 'wash', 45, 200.00, 250.00, 300.00, 380.00, 1),
    ('ล้างสี + เคลือบเงา Quick Wax', 'ล้างสีดูดฝุ่นมาตรฐาน พร้อมลงแวกซ์เคลือบเงาเพิ่มความฉ่ำวาวและกันน้ำเกาะตัวถัง', 'wash', 60, 350.00, 420.00, 500.00, 600.00, 2),
    ('สปาภายใน + อบโอโซนฆ่าเชื้อ', 'ทำความสะอาดเบาะ พรม แผงประตู คอนโซลอย่างล้ำลึก พร้อมอบโอโซนขจัดกลิ่นอับและแบคทีเรีย', 'interior', 90, 650.00, 750.00, 900.00, 1100.00, 3),
    ('ขัดเคลือบสี Full Detailing', 'ลบรอยขนแมวและคราบไคลสะสม พร้อมขัดชักเงา 2 ขั้นตอน คืนความใสเหมือนรถใหม่', 'detailing', 150, 1500.00, 1800.00, 2200.00, 2600.00, 4),
    ('ล้างห้องเครื่อง + เคลือบพลาสติก', 'ขจัดคราบน้ำมันและฝุ่นในห้องเครื่องอย่างปลอดภัย พร้อมเคลือบฟื้นฟูชิ้นส่วนพลาสติกและท่อยาง', 'detailing', 60, 450.00, 500.00, 600.00, 700.00, 5),
    ('เคลือบเซรามิก Ceramic Shield', 'ปกป้องสีรถระยะยาวด้วยน้ำยาเซรามิกความแข็ง 9H ป้องกัน UV คราบน้ำ และมูลนก', 'coating', 240, 4900.00, 5900.00, 6900.00, 7900.00, 6)
) as v(name, description, category, duration_minutes, price_s, price_m, price_l, price_xl, sort_order)
where not exists (select 1 from public.services);
