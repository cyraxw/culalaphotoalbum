# Culala Christmas & New Year Album

A responsive community photo album with email-link sign-in, image uploads, captions, a shared gallery, animated snowfall, festive motion effects, and an original browser-synthesized bell melody.

## 1. Create the backend (Supabase)

1. Create a project at https://supabase.com/.
2. In **Project Settings → API**, copy the Project URL and anon/public key.
3. Open `app.js` and replace `YOUR_SUPABASE_PROJECT_URL` and `YOUR_SUPABASE_ANON_KEY`.
4. In Supabase **SQL Editor**, run the SQL below.
5. In **Authentication → URL Configuration**, add your deployed website URL to **Site URL** and **Redirect URLs**. For local testing, add `http://localhost:5500`.

```sql
create table public.photos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  user_email text,
  caption text default '',
  storage_path text not null,
  created_at timestamptz not null default now()
);

alter table public.photos enable row level security;

create policy "Anyone signed in can view album"
on public.photos for select to authenticated using (true);

create policy "Users can add their own photos"
on public.photos for insert to authenticated
with check (auth.uid() = user_id);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('culala-photos', 'culala-photos', true, 8388608,
        array['image/jpeg','image/png','image/webp','image/gif'])
on conflict (id) do update set public = true, file_size_limit = 8388608;

create policy "Album photos are publicly viewable"
on storage.objects for select to public
using (bucket_id = 'culala-photos');

create policy "Signed-in users upload to their own folder"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'culala-photos'
  and (storage.foldername(name))[1] = auth.uid()::text
);

create policy "Users can delete their own uploaded photos"
on storage.objects for delete to authenticated
using (
  bucket_id = 'culala-photos'
  and (storage.foldername(name))[1] = auth.uid()::text
);
```

## 2. Run locally

Open a terminal in this folder and run:

```bash
python -m http.server 5500
```

Visit http://localhost:5500. Sign in with an email address; Supabase emails a one-time sign-in link. Open it on the same browser, then upload a photo.

## 3. Publish it online

The folder is a static website. Upload it to a static host such as Netlify, Vercel, or GitHub Pages. Add the deployed URL to Supabase Authentication's Site URL and Redirect URLs.

## Notes

- The shared album and accounts work across devices once Supabase is configured and the site is deployed.
- The photo bucket is public so gallery images can be displayed without exposing user login tokens. Only authenticated users can upload, and uploads are restricted to each user's own folder.
- This starter has no moderation queue or photo deletion UI. For a public community site, appoint an album moderator and add a report/review process before sharing the link widely.
- Never put a Supabase `service_role` key in browser code. Use only the anon/public key.

## Festive effects

The page includes animated falling snow, twinkling accents, a soft glowing ornament, and subtle hover/reveal motion. Use the **Play music** control to start or pause an original bell-like melody synthesized locally by the browser. No external music file or copyrighted recording is used. The browser requires a user tap before audio can play. Reduced-motion preferences are respected for the animated effects.
