-- Verified ownership is independent of editable community profiles and roster sync.
create table public.faceit_accounts (
 faceit_id uuid primary key,
 user_id uuid not null unique references public.profiles(id) on delete cascade,
 nickname text not null,
 linked_at timestamptz not null default now()
);
create table public.faceit_auth_flows (
 state_hash text primary key, browser_hash text not null, verifier text not null,
 user_id uuid references public.profiles(id) on delete cascade,
 language text not null check(language in ('ru','en','de','pt','es','fr','it')),
 expires_at timestamptz not null
);
create index faceit_auth_expiry on public.faceit_auth_flows(expires_at);
create table public.player_approved_details (
 faceit_id uuid primary key,
 real_name text, birth_date date, photo_path text,
 updated_at timestamptz not null default now()
);
create table public.player_edit_requests (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references public.profiles(id),
 faceit_id uuid not null references public.faceit_accounts(faceit_id),
 patch jsonb not null,
 previous jsonb not null,
 status text not null default 'pending' check(status in ('pending','approved','rejected')),
 created_at timestamptz not null default now(),
 reviewed_at timestamptz, reviewed_by uuid references public.profiles(id), review_note text
);
create unique index player_one_pending_edit on public.player_edit_requests(faceit_id) where status='pending';
create index player_edit_queue on public.player_edit_requests(status,created_at desc);
alter table public.faceit_accounts enable row level security;
alter table public.faceit_auth_flows enable row level security;
alter table public.player_approved_details enable row level security;
alter table public.player_edit_requests enable row level security;
revoke all on public.faceit_accounts,public.faceit_auth_flows,public.player_approved_details,public.player_edit_requests from public,anon,authenticated;
grant all on public.faceit_accounts,public.faceit_auth_flows,public.player_approved_details,public.player_edit_requests to service_role;

create function public.server_link_faceit(p_user_id uuid,p_faceit_id uuid,p_nickname text) returns void
language plpgsql security definer set search_path='' as $$
begin
 -- Immutable one-to-one binding. Never expose this RPC to browser roles.
 insert into public.faceit_accounts(faceit_id,user_id,nickname) values(p_faceit_id,p_user_id,left(p_nickname,100))
 on conflict(faceit_id) do update set nickname=excluded.nickname where public.faceit_accounts.user_id=excluded.user_id;
 if not found then raise exception 'FACEIT_ALREADY_LINKED'; end if;
exception when unique_violation then raise exception 'FACEIT_ALREADY_LINKED';
end $$;
revoke all on function public.server_link_faceit(uuid,uuid,text) from public,anon,authenticated;
grant execute on function public.server_link_faceit(uuid,uuid,text) to service_role;

-- Expose ownership and approved public fields, not private birth dates or submissions.
create view public.player_identity_cards with (security_barrier=true) as
 select a.faceit_id,a.user_id,a.nickname,a.linked_at,d.real_name,d.photo_path,
 case when d.birth_date is not null then extract(year from age(current_date,d.birth_date))::integer end as age
 from public.faceit_accounts a left join public.player_approved_details d using(faceit_id);
grant select on public.player_identity_cards to anon,authenticated;

create function public.player_account_workspace() returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare a public.faceit_accounts; d public.player_approved_details;
begin
 if auth.uid() is null then raise insufficient_privilege; end if;
 select * into a from public.faceit_accounts where user_id=auth.uid();
 if not found then return jsonb_build_object('account',null,'details',null,'requests','[]'::jsonb); end if;
 select * into d from public.player_approved_details where faceit_id=a.faceit_id;
 return jsonb_build_object('account',to_jsonb(a),'details',to_jsonb(d),
 'requests',coalesce((select jsonb_agg(to_jsonb(r) order by r.created_at desc) from
 (select id,patch,status,created_at,reviewed_at,review_note from public.player_edit_requests where user_id=auth.uid() order by created_at desc limit 10) r),'[]'::jsonb));
end $$;
revoke all on function public.player_account_workspace() from public,anon;
grant execute on function public.player_account_workspace() to authenticated;

create function public.submit_player_edit(p_patch jsonb) returns uuid
language plpgsql security definer set search_path='' as $$
declare a public.faceit_accounts; d public.player_approved_details; request_id uuid; birthday date; photo text;
begin
 if auth.uid() is null then raise insufficient_privilege; end if;
 select * into a from public.faceit_accounts where user_id=auth.uid() for update;
 if not found then raise exception 'FACEIT_LOGIN_REQUIRED'; end if;
 if jsonb_typeof(p_patch)<>'object' or p_patch='{}'::jsonb or
 exists(select 1 from jsonb_object_keys(p_patch) k where k not in ('real_name','birth_date','photo_path')) then raise exception 'PLAYER_EDIT_INVALID'; end if;
 if exists(select 1 from jsonb_each(p_patch) e where jsonb_typeof(e.value) not in ('string','null')) then raise exception 'PLAYER_EDIT_INVALID'; end if;
 if p_patch ? 'real_name' and (length(trim(p_patch->>'real_name')) not between 2 and 100) then raise exception 'PLAYER_NAME_INVALID'; end if;
 if p_patch->>'birth_date' is not null then
  if (p_patch->>'birth_date') !~ '^\d{4}-\d{2}-\d{2}$' then raise exception 'PLAYER_BIRTHDAY_INVALID'; end if;
  birthday:=(p_patch->>'birth_date')::date;
  if birthday>current_date or birthday<date '1900-01-01' then raise exception 'PLAYER_BIRTHDAY_INVALID'; end if;
 end if;
 if p_patch->>'photo_path' is not null then
  photo:=p_patch->>'photo_path';
  -- Only immutable uploads belonging to this user can be proposed as photos.
  if length(photo)>200 or photo !~ ('^'||auth.uid()::text||'/[a-f0-9-]+[.](jpg|jpeg|png|webp)$') then raise exception 'PLAYER_PHOTO_INVALID'; end if;
  if not exists(select 1 from storage.objects where bucket_id='player-submissions' and name=photo and (storage.foldername(name))[1]=auth.uid()::text) then raise exception 'PLAYER_PHOTO_INVALID'; end if;
 end if;
 if exists(select 1 from public.player_edit_requests where user_id=auth.uid() and created_at>now()-interval '1 minute') then raise exception 'PLAYER_EDIT_RATE_LIMIT'; end if;
 if exists(select 1 from public.player_edit_requests where faceit_id=a.faceit_id and status='pending') then raise exception 'PLAYER_EDIT_PENDING'; end if;
 select * into d from public.player_approved_details where faceit_id=a.faceit_id;
 insert into public.player_edit_requests(user_id,faceit_id,patch,previous) values(auth.uid(),a.faceit_id,p_patch,
 jsonb_build_object('real_name',d.real_name,'birth_date',d.birth_date,'photo_path',d.photo_path)) returning id into request_id;
 return request_id;
end $$;
revoke all on function public.submit_player_edit(jsonb) from public,anon;
grant execute on function public.submit_player_edit(jsonb) to authenticated;

create function public.admin_player_edits(p_status text default 'pending',p_offset integer default 0) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
 if not exists(select 1 from public.profiles where id=auth.uid() and is_admin) then raise insufficient_privilege; end if;
 if p_status not in ('pending','approved','rejected') or p_offset<0 then raise exception 'PLAYER_EDIT_INVALID'; end if;
 return jsonb_build_object('count',(select count(*) from public.player_edit_requests where status=p_status),'rows',
 coalesce((select jsonb_agg(to_jsonb(r)) from (select r.*,a.nickname,p.username from public.player_edit_requests r join public.faceit_accounts a using(faceit_id) join public.profiles p on p.id=r.user_id where r.status=p_status order by r.created_at desc limit 25 offset p_offset) r),'[]'::jsonb));
end $$;
revoke all on function public.admin_player_edits(text,integer) from public,anon;
grant execute on function public.admin_player_edits(text,integer) to authenticated;

create function public.review_player_edit(p_id uuid,p_approve boolean,p_note text default '') returns void
language plpgsql security definer set search_path='' as $$
declare r public.player_edit_requests; d public.player_approved_details; merged jsonb;
begin
 if not exists(select 1 from public.profiles where id=auth.uid() and is_admin) then raise insufficient_privilege; end if;
 if p_approve is null or length(p_note)>500 then raise exception 'PLAYER_EDIT_INVALID'; end if;
 select * into r from public.player_edit_requests where id=p_id for update;
 if not found or r.status<>'pending' then raise exception 'PLAYER_EDIT_NOT_PENDING'; end if;
 if p_approve then
  insert into public.player_approved_details(faceit_id) values(r.faceit_id) on conflict do nothing;
  select * into d from public.player_approved_details where faceit_id=r.faceit_id for update;
  if exists(select 1 from jsonb_object_keys(r.patch) k where (to_jsonb(d)->k) is distinct from (r.previous->k)) then raise exception 'PLAYER_EDIT_CONFLICT'; end if;
  merged:=to_jsonb(d)||r.patch;
  update public.player_approved_details set real_name=merged->>'real_name',birth_date=(merged->>'birth_date')::date,photo_path=merged->>'photo_path',updated_at=now() where faceit_id=r.faceit_id;
 end if;
 update public.player_edit_requests set status=case when p_approve then 'approved' else 'rejected' end,reviewed_at=now(),reviewed_by=auth.uid(),review_note=nullif(trim(p_note),'') where id=p_id;
end $$;
revoke all on function public.review_player_edit(uuid,boolean,text) from public,anon;
grant execute on function public.review_player_edit(uuid,boolean,text) to authenticated;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
 values('player-submissions','player-submissions',true,5242880,array['image/jpeg','image/png','image/webp']);
create policy player_photo_insert on storage.objects for insert to authenticated
 with check(bucket_id='player-submissions' and (storage.foldername(name))[1]=auth.uid()::text
 and exists(select 1 from public.player_identity_cards where user_id=auth.uid())
 and lower(storage.extension(name)) in ('jpg','jpeg','png','webp'));
-- No browser UPDATE/DELETE policies: approved and pending images are immutable.
