-- Policies for role-based access control

-- profiles
create policy "Profiles: allow users to manage own profile" on profiles
  for all
  using (auth.uid() = id);

-- warehouses
create policy "Admins can read warehouses" on warehouses
  for select
  using (exists (select 1 from profiles where id = auth.uid() and role = 'admin'));

create policy "Admins can insert warehouses" on warehouses
  for insert
  with check (exists (select 1 from profiles where id = auth.uid() and role = 'admin'));

create policy "Admins can update warehouses" on warehouses
  for update
  using (exists (select 1 from profiles where id = auth.uid() and role = 'admin'));

create policy "Admins can delete warehouses" on warehouses
  for delete
  using (exists (select 1 from profiles where id = auth.uid() and role = 'admin'));

-- models
create policy "Admins can manage models" on models
  for all
  using (exists (select 1 from profiles where id = auth.uid() and role = 'admin'));

-- stocks
create policy "Viewer and user can read stocks" on stocks
  for select
  using (true);

create policy "Admin can update stocks" on stocks
  for update
  using (exists (select 1 from profiles where id = auth.uid() and role = 'admin'));

-- transactions
create policy "Users can insert transactions" on transactions
  for insert
  with check (exists (select 1 from profiles where id = auth.uid() and role in ('admin', 'user')));

create policy "Admin can read all transactions" on transactions
  for select
  using (exists (select 1 from profiles where id = auth.uid() and role = 'admin'));

create policy "Users can read transactions" on transactions
  for select
  using (exists (select 1 from profiles where id = auth.uid() and role in ('admin', 'user')));
