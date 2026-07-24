-- ============================================================
-- MiniFacebook — Supabase Schema  (safe to re-run)
-- Run in: Supabase Dashboard → SQL Editor → New query → Run
-- ============================================================

-- ─── PROFILES ────────────────────────────────────────────────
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

-- ─── STORIES ─────────────────────────────────────────────────
-- Stories expire after 24 hours (handled in the app via expires_at)
create table if not exists public.stories (
  id          uuid primary key default gen_random_uuid(),
  author_id   uuid references public.profiles(id) on delete cascade not null,
  image_url   text,
  text        text,
  expires_at  timestamptz not null default (now() + interval '24 hours'),
  created_at  timestamptz default now()
);

-- Friendships
drop policy if exists "friendships are viewable by involved users" on public.friendships;
drop policy if exists "users can send friend requests"             on public.friendships;
drop policy if exists "users can update their friendship status"   on public.friendships;
drop policy if exists "users can delete their own friendships"     on public.friendships;
create policy "friendships are viewable by involved users" on public.friendships for select using (auth.uid() = requester_id or auth.uid() = receiver_id);
create policy "users can send friend requests"             on public.friendships for insert with check (auth.uid() = requester_id);
create policy "users can update their friendship status"   on public.friendships for update using (auth.uid() = requester_id or auth.uid() = receiver_id);
-- Needed for: declining a request, cancelling a request you sent, and unfriending.
-- Without this policy, RLS silently blocks all deletes on this table.
create policy "users can delete their own friendships"     on public.friendships for delete using (auth.uid() = requester_id or auth.uid() = receiver_id);

-- ============================================================
-- TRIGGER: auto-create profile on sign-up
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
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================
alter table public.profiles   enable row level security;
alter table public.posts       enable row level security;
alter table public.likes       enable row level security;
alter table public.comments    enable row level security;
alter table public.stories     enable row level security;
alter table public.friendships enable row level security;

-- Profiles
drop policy if exists "profiles are viewable by everyone"  on public.profiles;
drop policy if exists "users can update own profile"       on public.profiles;
create policy "profiles are viewable by everyone" on public.profiles for select using (true);
create policy "users can update own profile"      on public.profiles for update using (auth.uid() = id);

-- Posts
drop policy if exists "posts are viewable by everyone"       on public.posts;
drop policy if exists "authenticated users can insert posts" on public.posts;
drop policy if exists "users can update own posts"           on public.posts;
drop policy if exists "users can delete own posts"           on public.posts;
create policy "posts are viewable by everyone"       on public.posts for select using (true);
create policy "authenticated users can insert posts" on public.posts for insert with check (auth.uid() = author_id);
create policy "users can update own posts"           on public.posts for update using (auth.uid() = author_id);
create policy "users can delete own posts"           on public.posts for delete using (auth.uid() = author_id);

-- Likes
drop policy if exists "likes are viewable by everyone"  on public.likes;
drop policy if exists "authenticated users can like"    on public.likes;
drop policy if exists "users can unlike"                on public.likes;
create policy "likes are viewable by everyone"  on public.likes for select using (true);
create policy "authenticated users can like"    on public.likes for insert with check (auth.uid() = user_id);
create policy "users can unlike"                on public.likes for delete using (auth.uid() = user_id);

-- Comments
drop policy if exists "comments are viewable by everyone"   on public.comments;
drop policy if exists "authenticated users can comment"     on public.comments;
drop policy if exists "users can delete own comments"       on public.comments;
create policy "comments are viewable by everyone"   on public.comments for select using (true);
create policy "authenticated users can comment"     on public.comments for insert with check (auth.uid() = author_id);
create policy "users can delete own comments"       on public.comments for delete using (auth.uid() = author_id);

-- Stories
drop policy if exists "stories are viewable by everyone"       on public.stories;
drop policy if exists "authenticated users can post stories"   on public.stories;
drop policy if exists "users can delete own stories"           on public.stories;
create policy "stories are viewable by everyone"     on public.stories for select using (true);
create policy "authenticated users can post stories" on public.stories for insert with check (auth.uid() = author_id);
create policy "users can delete own stories"         on public.stories for delete using (auth.uid() = author_id);

-- Friendships
drop policy if exists "friendships are viewable by involved users" on public.friendships;
drop policy if exists "users can send friend requests"             on public.friendships;
drop policy if exists "users can update their friendship status"   on public.friendships;
create policy "friendships are viewable by involved users" on public.friendships for select using (auth.uid() = requester_id or auth.uid() = receiver_id);
create policy "users can send friend requests"             on public.friendships for insert with check (auth.uid() = requester_id);
create policy "users can update their friendship status"   on public.friendships for update using (auth.uid() = requester_id or auth.uid() = receiver_id);

-- ============================================================
-- STORAGE BUCKETS
-- ============================================================
insert into storage.buckets (id, name, public) values ('avatars', 'avatars', true) on conflict (id) do nothing;
insert into storage.buckets (id, name, public) values ('post-images', 'post-images', true) on conflict (id) do nothing;
insert into storage.buckets (id, name, public) values ('story-images', 'story-images', true) on conflict (id) do nothing;

-- Drop old storage policies before recreating (safe re-run)
drop policy if exists "avatar images are publicly accessible"       on storage.objects;
drop policy if exists "authenticated users can upload avatars"      on storage.objects;
drop policy if exists "users can update own avatar"                 on storage.objects;
drop policy if exists "post images are publicly accessible"         on storage.objects;
drop policy if exists "authenticated users can upload post images"  on storage.objects;
drop policy if exists "story images are publicly accessible"        on storage.objects;
drop policy if exists "authenticated users can upload story images" on storage.objects;

create policy "avatar images are publicly accessible"       on storage.objects for select using (bucket_id = 'avatars');
create policy "authenticated users can upload avatars"      on storage.objects for insert with check (bucket_id = 'avatars' and auth.role() = 'authenticated');
create policy "users can update own avatar"                 on storage.objects for update using (bucket_id = 'avatars' and auth.uid()::text = (storage.foldername(name))[1]);
create policy "post images are publicly accessible"         on storage.objects for select using (bucket_id = 'post-images');
create policy "authenticated users can upload post images"  on storage.objects for insert with check (bucket_id = 'post-images' and auth.role() = 'authenticated');
create policy "story images are publicly accessible"        on storage.objects for select using (bucket_id = 'story-images');
create policy "authenticated users can upload story images" on storage.objects for insert with check (bucket_id = 'story-images' and auth.role() = 'authenticated');
