create table public.admins (user_id uuid primary key references auth.users on delete cascade);
create table public.news (
  id bigint generated always as identity primary key,
  title text not null, body text default '', image text default '',
  status text not null default 'draft' check (status in ('draft','published','hidden')),
  created_at timestamptz not null default now());
create table public.channels (
  id bigint generated always as identity primary key,
  name text not null, url text not null, active boolean not null default false);

create function public.is_admin() returns boolean language sql security definer set search_path = '' as
$$ select exists(select 1 from public.admins where user_id = auth.uid()) $$;

alter table public.admins enable row level security;
alter table public.news enable row level security;
alter table public.channels enable row level security;
create policy "read published" on public.news for select using (status = 'published');
create policy "admin news" on public.news for all using (public.is_admin()) with check (public.is_admin());
create policy "read channels" on public.channels for select using (true);
create policy "admin channels" on public.channels for all using (public.is_admin()) with check (public.is_admin());

insert into storage.buckets (id, name, public) values ('news','news',true);
create policy "admin upload" on storage.objects for insert with check (bucket_id = 'news' and public.is_admin());

-- หลังสร้างผู้ใช้ใน Authentication > Users แล้ว ให้รันบรรทัดนี้ (เปลี่ยนอีเมล)
-- insert into public.admins select id from auth.users where email = 'you@example.com';
