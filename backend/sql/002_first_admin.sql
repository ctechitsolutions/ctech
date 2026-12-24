-- Makes one existing login an admin. Create the user first in
-- Supabase > Authentication > Users, then put their email below and run this.
-- Everyone after that can be added from the admin panel's Staff page.
update auth.users
set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'::jsonb
where email = 'REPLACE_WITH_EMAIL';
