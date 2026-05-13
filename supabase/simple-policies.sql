-- Temporary policies for demo - allow all operations
-- TODO: Implement proper authentication and role-based access

-- Enable RLS on all tables
alter table warehouses enable row level security;
alter table models enable row level security;
alter table stocks enable row level security;
alter table transactions enable row level security;
alter table profiles enable row level security;

-- Drop existing policies
drop policy if exists "Profiles: allow users to manage own profile" on profiles;
drop policy if exists "Admins can read warehouses" on warehouses;
drop policy if exists "Admins can insert warehouses" on warehouses;
drop policy if exists "Admins can update warehouses" on warehouses;
drop policy if exists "Admins can delete warehouses" on warehouses;
drop policy if exists "Admins can manage models" on models;
drop policy if exists "Viewer and user can read stocks" on stocks;
drop policy if exists "Admin can update stocks" on stocks;
drop policy if exists "Users can insert transactions" on transactions;
drop policy if exists "Admin can read all transactions" on transactions;
drop policy if exists "Users can read transactions" on transactions;

-- Create permissive policies for demo
create policy "Allow all operations on warehouses" on warehouses for all using (true);
create policy "Allow all operations on models" on models for all using (true);
create policy "Allow all operations on stocks" on stocks for all using (true);
create policy "Allow all operations on transactions" on transactions for all using (true);
create policy "Allow all operations on profiles" on profiles for all using (true);