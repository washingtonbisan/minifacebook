-- ============================================================
-- MiniFacebook — Supabase Schema
-- Run this entire file in your Supabase SQL Editor
-- Project: Settings → SQL Editor → New query → paste → Run
-- ============================================================

-- ─── PROFILES ────────────────────────────────────────────────
-- One row per user, linked to auth.users via id.
-- We create this automatically on sign-up via a trigger.
create table if not exists public.profiles (
  id          uuid references auth.users(id) on delete cascade primary key,
  name        text not null,
  email       text,
  avatar_url  text,
  cover_url   text,
  bio         text default '',
  location    text default '',
  website     text default '',
  created_at  timestamptz default now()
);

-- ─── POSTS ───────────────────────────────────────────────────
create table if not exists public.posts (
  id          uuid primary key default gen_random_uuid(),
  author_id   uuid references public.profiles(id) on delete cascade not null,
  content     text not null default '',
  image_url   text,
  feeling     text,
  created_at  timestamptz default now(),
  updated_at  timestamptz default now()
);

-- ─── LIKES ───────────────────────────────────────────────────
-- Composite PK prevents duplicate likes from same user on same post
create table if not exists public.likes (
  post_id     uuid references public.posts(id) on delete cascade not null,
  user_id     uuid references public.profiles(id) on delete cascade not null,
  created_at  timestamptz default now(),
  primary key (post_id, user_id)
);

-- ─── COMMENTS ────────────────────────────────────────────────
create table if not exists public.comments (
  id          uuid primary key default gen_random_uuid(),
  post_id     uuid references public.posts(id) on delete cascade not null,
  author_id   uuid references public.profiles(id) on delete cascade not null,
  text        text not null,
  created_at  timestamptz default now()
);

-- ─── FRIENDSHIPS ─────────────────────────────────────────────
-- status: 'pending' | 'accepted'
create table if not exists public.friendships (
  id          uuid primary key default gen_random_uuid(),
  requester_id uuid references public.profiles(id) on delete cascade not null,
  receiver_id  uuid references public.profiles(id) on delete cascade not null,
  status      text not null default 'pending',
  created_at  timestamptz default now(),
  unique (requester_id, receiver_id)
);

-- ============================================================
-- TRIGGER: auto-create a profile row when a new user signs up
-- ============================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, name, email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)),
    new.email
  );
  return new;
end;
$$;

-- Drop and recreate so re-running this is safe
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ============================================================
-- ROW LEVEL SECURITY
-- Everyone can read posts/profiles/comments/likes.
-- Only owners can write their own data.
-- ============================================================

alter table public.profiles  enable row level security;
alter table public.posts      enable row level security;
alter table public.likes      enable row level security;
alter table public.comments   enable row level security;
alter table public.friendships enable row level security;

-- Profiles
create policy "profiles are viewable by everyone"
  on public.profiles for select using (true);

create policy "users can update own profile"
  on public.profiles for update using (auth.uid() = id);

-- Posts
create policy "posts are viewable by everyone"
  on public.posts for select using (true);

create policy "authenticated users can insert posts"
  on public.posts for insert with check (auth.uid() = author_id);

create policy "users can update own posts"
  on public.posts for update using (auth.uid() = author_id);

create policy "users can delete own posts"
  on public.posts for delete using (auth.uid() = author_id);

-- Likes
create policy "likes are viewable by everyone"
  on public.likes for select using (true);

create policy "authenticated users can like"
  on public.likes for insert with check (auth.uid() = user_id);

create policy "users can unlike"
  on public.likes for delete using (auth.uid() = user_id);

-- Comments
create policy "comments are viewable by everyone"
  on public.comments for select using (true);

create policy "authenticated users can comment"
  on public.comments for insert with check (auth.uid() = author_id);

create policy "users can delete own comments"
  on public.comments for delete using (auth.uid() = author_id);

-- Friendships
create policy "friendships are viewable by involved users"
  on public.friendships for select using (
    auth.uid() = requester_id or auth.uid() = receiver_id
  );

create policy "users can send friend requests"
  on public.friendships for insert with check (auth.uid() = requester_id);

create policy "users can update their friendship status"
  on public.friendships for update using (
    auth.uid() = requester_id or auth.uid() = receiver_id
  );

-- ============================================================
-- STORAGE BUCKETS
-- Run this too — creates the two public buckets we need
-- ============================================================
insert into storage.buckets (id, name, public)
  values ('avatars', 'avatars', true)
  on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
  values ('post-images', 'post-images', true)
  on conflict (id) do nothing;

-- Storage policies: anyone can view, authenticated users can upload
create policy "avatar images are publicly accessible"
  on storage.objects for select using (bucket_id = 'avatars');

create policy "authenticated users can upload avatars"
  on storage.objects for insert with check (
    bucket_id = 'avatars' and auth.role() = 'authenticated'
  );

create policy "users can update own avatar"
  on storage.objects for update using (
    bucket_id = 'avatars' and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "post images are publicly accessible"
  on storage.objects for select using (bucket_id = 'post-images');

create policy "authenticated users can upload post images"
  on storage.objects for insert with check (
    bucket_id = 'post-images' and auth.role() = 'authenticated'
  );
