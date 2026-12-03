-- ===== Extensions & enums =====
create extension if not exists "pgcrypto";

create type damage_type as enum ('dent','scratch','crack','glass shatter','lamp broken','tire flat');
create type severity_level as enum ('minor','moderate','severe');
create type submission_status as enum ('pending','processing','completed','failed');
create type chat_role as enum ('user','model');

-- ===== Helpers =====
create or replace function set_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

-- ===== Businesses (one per owner) =====
create table businesses (
  id               uuid primary key default gen_random_uuid(),
  owner_id         uuid not null unique references auth.users(id) on delete cascade,
  slug             text not null unique check (slug ~ '^[a-z0-9-]{3,40}$'),
  name             text not null,
  tagline          text,
  about            text,
  phone            text,
  email            text,
  address          text,
  opening_hours    text,
  logo_url         text,
  hero_image_url   text,
  brand_color      text default '#2563eb',
  currency         text not null default 'USD',
  tax_rate         numeric(5,2) not null default 0,       -- percent
  labor_fee        numeric(10,2) not null default 0,      -- flat fee added to each quote
  minor_max_pct    numeric(5,2) not null default 2,       -- box area % of image
  moderate_max_pct numeric(5,2) not null default 8,
  published        boolean not null default false,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create trigger trg_businesses_updated before update on businesses
  for each row execute function set_updated_at();

-- Owner-only chatbot config (kept apart so it's never exposed publicly)
create table chatbot_settings (
  business_id   uuid primary key references businesses(id) on delete cascade,
  system_prompt text not null default
    'You are a friendly assistant for an auto body repair shop. Answer questions about our services. When a customer wants a repair estimate, ask them to fill in the quote form on this page (link: #quote-form) with their name, email, address, car make/model and a clear photo of the damage.',
  greeting      text not null default 'Hi! Need a repair quote? Ask me anything.',
  updated_at    timestamptz not null default now()
);
create trigger trg_chatbot_updated before update on chatbot_settings
  for each row execute function set_updated_at();

create table services (
  id          uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses(id) on delete cascade,
  title       text not null,
  description text,
  sort_order  int not null default 0
);

create table pricing_rules (
  id           uuid primary key default gen_random_uuid(),
  business_id  uuid not null references businesses(id) on delete cascade,
  damage_type  damage_type not null,
  severity     severity_level not null,
  repair_label text not null,                 -- e.g. 'Windshield replacement + glass glue'
  price        numeric(10,2) not null check (price >= 0),
  unique (business_id, damage_type, severity)
);

-- ===== Customers & interactions =====
create table clients (
  id          uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses(id) on delete cascade,
  name        text not null,
  email       text not null,
  phone       text,
  address     text,
  created_at  timestamptz not null default now(),
  unique (business_id, email)
);

create table chat_sessions (
  id          uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses(id) on delete cascade,
  client_id   uuid references clients(id) on delete set null,   -- linked once the form is submitted
  created_at  timestamptz not null default now(),
  last_message_at timestamptz not null default now()
);

create table chat_messages (
  id          bigint generated always as identity primary key,
  session_id  uuid not null references chat_sessions(id) on delete cascade,
  role        chat_role not null,
  content     text not null,
  created_at  timestamptz not null default now()
);

create table submissions (
  id                    uuid primary key default gen_random_uuid(),
  business_id           uuid not null references businesses(id) on delete cascade,
  client_id             uuid not null references clients(id) on delete cascade,
  chat_session_id       uuid references chat_sessions(id) on delete set null,
  car_make              text not null,
  car_model             text not null,
  car_year              int,
  image_path            text not null,        -- storage path in car-photos
  annotated_image_path  text,
  status                submission_status not null default 'pending',
  error                 text,
  created_at            timestamptz not null default now(),
  completed_at          timestamptz
);

create table detections (
  id            uuid primary key default gen_random_uuid(),
  submission_id uuid not null references submissions(id) on delete cascade,
  damage_type   damage_type not null,
  confidence    numeric(5,4) not null,
  bbox          jsonb not null,               -- {x1,y1,x2,y2} in px
  area_pct      numeric(6,3) not null,
  severity      severity_level not null
);

create table quotes (
  id            uuid primary key default gen_random_uuid(),
  submission_id uuid not null unique references submissions(id) on delete cascade,
  line_items    jsonb not null,               -- [{damage_type,severity,repair_label,price}]
  subtotal      numeric(10,2) not null,
  labor_fee     numeric(10,2) not null default 0,
  tax           numeric(10,2) not null,
  total         numeric(10,2) not null,
  currency      text not null,
  ai_summary    text,                         -- Gemini detailed damage description
  email_sent_at timestamptz,
  resend_id     text,
  created_at    timestamptz not null default now()
);

-- ===== Indexes =====
create index on services (business_id);
create index on clients (business_id, created_at desc);
create index on chat_sessions (business_id, last_message_at desc);
create index on chat_messages (session_id, created_at);
create index on submissions (business_id, created_at desc);
create index on detections (submission_id);

-- ===== Ownership helper =====
create or replace function is_owner(bid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from businesses where id = bid and owner_id = auth.uid());
$$;

-- ===== Seed defaults when a business is created =====
create or replace function seed_business_defaults() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into chatbot_settings (business_id) values (new.id);
  insert into pricing_rules (business_id, damage_type, severity, repair_label, price)
  select new.id, d.t::damage_type, s.sv::severity_level, d.label || ' (' || s.sv || ')', d.base * s.mult
  from (values
      ('dent','Dent repair / PDR',150),
      ('scratch','Scratch polish / respray',80),
      ('crack','Panel crack repair',200),
      ('glass shatter','Glass replacement + glue',300),
      ('lamp broken','Lamp unit replacement',180),
      ('tire flat','Tire repair / replacement',60)
  ) as d(t,label,base)
  cross join (values ('minor',1.0),('moderate',1.8),('severe',3.0)) as s(sv,mult);
  return new;
end $$;
create trigger trg_seed_business after insert on businesses
  for each row execute function seed_business_defaults();

-- ===== Row Level Security =====
alter table businesses       enable row level security;
alter table chatbot_settings enable row level security;
alter table services         enable row level security;
alter table pricing_rules    enable row level security;
alter table clients          enable row level security;
alter table chat_sessions    enable row level security;
alter table chat_messages    enable row level security;
alter table submissions      enable row level security;
alter table detections       enable row level security;
alter table quotes           enable row level security;

-- businesses: public can read published; owner full control
create policy "public read published" on businesses for select using (published = true);
create policy "owner select" on businesses for select using (owner_id = auth.uid());
create policy "owner insert" on businesses for insert with check (owner_id = auth.uid());
create policy "owner update" on businesses for update using (owner_id = auth.uid());
create policy "owner delete" on businesses for delete using (owner_id = auth.uid());

-- services: public read if business published; owner manages
create policy "public read services" on services for select
  using (exists (select 1 from businesses b where b.id = business_id and b.published));
create policy "owner manage services" on services for all
  using (is_owner(business_id)) with check (is_owner(business_id));

-- owner-only tables (public writes go through server with service role, which bypasses RLS)
create policy "owner manage chatbot" on chatbot_settings for all
  using (is_owner(business_id)) with check (is_owner(business_id));
create policy "owner manage pricing" on pricing_rules for all
  using (is_owner(business_id)) with check (is_owner(business_id));
create policy "owner read clients" on clients for select using (is_owner(business_id));
create policy "owner delete clients" on clients for delete using (is_owner(business_id));
create policy "owner read sessions" on chat_sessions for select using (is_owner(business_id));
create policy "owner read messages" on chat_messages for select
  using (exists (select 1 from chat_sessions s where s.id = session_id and is_owner(s.business_id)));
create policy "owner read submissions" on submissions for select using (is_owner(business_id));
create policy "owner delete submissions" on submissions for delete using (is_owner(business_id));
create policy "owner read detections" on detections for select
  using (exists (select 1 from submissions s where s.id = submission_id and is_owner(s.business_id)));
create policy "owner read quotes" on quotes for select
  using (exists (select 1 from submissions s where s.id = submission_id and is_owner(s.business_id)));

-- ===== Storage =====
insert into storage.buckets (id, name, public) values
  ('car-photos', 'car-photos', false),        -- customer photos: private, signed URLs only
  ('business-assets', 'business-assets', true) -- logos/hero images: public
on conflict (id) do nothing;

-- car-photos/{business_id}/...  → owner can read
create policy "owner read car photos" on storage.objects for select
  using (bucket_id = 'car-photos' and is_owner(((storage.foldername(name))[1])::uuid));

-- business-assets/{auth.uid()}/...  → owner uploads into own folder
create policy "owner upload assets" on storage.objects for insert
  with check (bucket_id = 'business-assets' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "owner update assets" on storage.objects for update
  using (bucket_id = 'business-assets' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "owner delete assets" on storage.objects for delete
  using (bucket_id = 'business-assets' and (storage.foldername(name))[1] = auth.uid()::text);

-- ===== API grants (RLS above still decides which rows each role sees) =====
grant usage on schema public to anon, authenticated, service_role;
grant select on all tables in schema public to anon;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant all on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to authenticated, service_role;
grant execute on function is_owner(uuid) to anon, authenticated, service_role;
