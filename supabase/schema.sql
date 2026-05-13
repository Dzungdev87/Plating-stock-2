-- Supabase schema for inventory management

create table warehouses (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  code text not null unique,
  created_at timestamptz default now()
);

create table models (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  sku text not null unique,
  description text,
  attributes jsonb default '{}'::jsonb,
  created_at timestamptz default now()
);

create table stocks (
  id uuid primary key default gen_random_uuid(),
  warehouse_id uuid references warehouses(id) on delete cascade,
  model_id uuid references models(id) on delete cascade,
  quantity int not null default 0,
  updated_at timestamptz default now(),
  unique (warehouse_id, model_id)
);

create table transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  warehouse_id uuid references warehouses(id) not null,
  model_id uuid references models(id) not null,
  type text not null check (type in ('IN', 'OUT')),
  quantity int not null check (quantity > 0),
  note text,
  created_at timestamptz default now()
);

create table profiles (
  id uuid primary key references auth.users(id),
  full_name text,
  role text not null default 'viewer' check (role in ('admin', 'user', 'viewer')),
  default_warehouse uuid references warehouses(id),
  created_at timestamptz default now()
);
