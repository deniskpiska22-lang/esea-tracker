-- Run after 20261218190000 migration in a development database. Rolls back all fixtures.
begin;
select set_config('player_test.a',gen_random_uuid()::text,true),set_config('player_test.b',gen_random_uuid()::text,true),set_config('player_test.faceit',gen_random_uuid()::text,true);
insert into auth.users(id,email,raw_user_meta_data)
select current_setting('player_test.a')::uuid,'player-a-'||current_setting('player_test.a')||'@example.invalid',jsonb_build_object('username','qa_'||substr(replace(current_setting('player_test.a'),'-',''),1,16));
insert into auth.users(id,email,raw_user_meta_data)
select current_setting('player_test.b')::uuid,'player-b-'||current_setting('player_test.b')||'@example.invalid',jsonb_build_object('username','qa_'||substr(replace(current_setting('player_test.b'),'-',''),1,16));
select public.server_link_faceit(current_setting('player_test.a')::uuid,current_setting('player_test.faceit')::uuid,'QA Player');
set local role authenticated;
select set_config('request.jwt.claim.sub',current_setting('player_test.b'),true);
do $$ begin
 begin perform public.server_link_faceit(auth.uid(),current_setting('player_test.faceit')::uuid,'Attacker');raise exception 'FAIL: browser rebound account';exception when insufficient_privilege then null;end;
 begin perform public.submit_player_edit('{"real_name":"Attacker"}');raise exception 'FAIL: unlinked edit accepted';exception when raise_exception then if sqlerrm<>'FACEIT_LOGIN_REQUIRED' then raise;end if;end;
 begin perform public.admin_player_edits();raise exception 'FAIL: non-admin read queue';exception when insufficient_privilege then null;end;
end $$;
select set_config('request.jwt.claim.sub',current_setting('player_test.a'),true);
do $$ declare request_id uuid; begin
 begin perform public.submit_player_edit('{"rating":999}');raise exception 'FAIL: stats accepted';exception when raise_exception then if sqlerrm<>'PLAYER_EDIT_INVALID' then raise;end if;end;
 request_id:=public.submit_player_edit('{"real_name":"QA Player Name","birth_date":"2000-01-02"}');
 perform set_config('player_test.request',request_id::text,true);
 if exists(select 1 from public.player_identity_cards where faceit_id=current_setting('player_test.faceit')::uuid and real_name is not null) then raise exception 'FAIL: pending edit published';end if;
 begin perform public.review_player_edit(request_id,true);raise exception 'FAIL: self approval';exception when insufficient_privilege then null;end;
 begin insert into public.player_approved_details(faceit_id,real_name) values(current_setting('player_test.faceit')::uuid,'Bypass');raise exception 'FAIL: direct edit';exception when insufficient_privilege then null;end;
end $$;
reset role;
update public.profiles set is_admin=true where id=current_setting('player_test.b')::uuid;
set local role authenticated;
select set_config('request.jwt.claim.sub',current_setting('player_test.b'),true);
select public.review_player_edit(current_setting('player_test.request')::uuid,true,'QA approval');
do $$ begin
 if not exists(select 1 from public.player_identity_cards where faceit_id=current_setting('player_test.faceit')::uuid and real_name='QA Player Name' and age is not null) then raise exception 'FAIL: approval not visible';end if;
 begin perform public.review_player_edit(current_setting('player_test.request')::uuid,true);raise exception 'FAIL: reviewed twice';exception when raise_exception then if sqlerrm<>'PLAYER_EDIT_NOT_PENDING' then raise;end if;end;
end $$;
set local role anon;
do $$ begin
 perform 1 from public.player_identity_cards limit 1;
 begin perform 1 from public.player_approved_details limit 1;raise exception 'FAIL: private birthdays leaked';exception when insufficient_privilege then null;end;
 begin perform public.player_account_workspace();raise exception 'FAIL: guest read workspace';exception when insufficient_privilege then null;end;
end $$;
rollback;
