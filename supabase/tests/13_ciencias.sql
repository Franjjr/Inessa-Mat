-- Suite for 0007_ciencias.sql: Ciencias ('cie:…' attempts, summary subject 'science') counts as its own subject in
-- child_activity and stays out of the maths numbers of child_stats and of a general mission (assignment_progress).
-- Run with: supabase/tests/run.sh
--
-- Cast:  pia owner of school S   teo teacher in S (class 3ºS)   fa owner of family A
-- Children (family A, both enrolled in 3ºS): s1 maths and Ciencias   s2 Ciencias only

-- =====================================================================================================================
-- 1. fixtures
-- =====================================================================================================================
begin;
select tests.create_user('pia');
select tests.create_user('teo');
select tests.create_user('fa');
commit;

begin;
select tests.login('pia');
select tests.set('schoolS', (public.create_organization('school', 'CEIP Pia')).id::text);
select tests.set('tok_teo', public.create_invite(tests.id('schoolS'), 'teo@test.numeria', 'teacher'));
commit;

begin;
select tests.login('teo');
select public.accept_invite(tests.get('tok_teo'));
insert into public.classes (org_id, name, grade) values (tests.id('schoolS'), '3ºS', 3);
select tests.set('classS', (select id::text from public.classes where name = '3ºS'));
select tests.set('codeS', (select join_code from public.classes where name = '3ºS'));
commit;

begin;
select tests.login('fa');
select tests.set('famA', (public.create_organization('family', 'Familia Fa')).id::text);
select tests.set('s1', gen_random_uuid()::text);
select tests.set('s2', gen_random_uuid()::text);
insert into public.children (id, org_id, nickname, gender, grade) values
  (tests.id('s1'), tests.id('famA'), 'Eva', 'f', 3),
  (tests.id('s2'), tests.id('famA'), 'Leo', 'm', 3);
-- s1: two maths answers (one right, one fact mistake), three Ciencias answers (one of them wrong, with an error type)
-- and a 10-minute maths session plus a 5-minute Ciencias session.
insert into public.attempts (id, child_id, skill, kind, correct, given, expected, ms, input_mode, error_type, context, created_at) values
  (gen_random_uuid(), tests.id('s1'), 'mul:7x8', 'fact-mul', true, '56', '56', 2000, 'keypad', null, '{}', now()),
  (gen_random_uuid(), tests.id('s1'), 'mul:6x7', 'fact-mul', false, '48', '42', 2000, 'keypad', 'fact', '{}', now()),
  (gen_random_uuid(), tests.id('s1'), 'cie:agua:orden', 'sci-order', true, 'a', 'a', 2000, 'tap', null, '{}', now()),
  (gen_random_uuid(), tests.id('s1'), 'cie:agua:orden', 'sci-order', true, 'a', 'a', 2000, 'tap', null, '{}', now()),
  (gen_random_uuid(), tests.id('s1'), 'cie:atm:capas', 'sci-choice', false, 'b', 'a', 2000, 'tap', 'sci-mixup', '{}', now()),
  -- an ungraded retry of Ciencias is not an answer
  (gen_random_uuid(), tests.id('s1'), 'cie:agua:orden', 'sci-order', true, 'a', 'a', 2000, 'tap', null, '{"graded": false, "retries": 1}', now());
insert into public.sessions (id, child_id, started_at, ended_at, minutes, summary, updated_at) values
  (gen_random_uuid(), tests.id('s1'), now(), now(), 10, null, now()),
  (gen_random_uuid(), tests.id('s1'), now(), now(), 5, '{"subject": "science"}', now());
-- s2: Ciencias only.
insert into public.attempts (id, child_id, skill, kind, correct, given, expected, ms, input_mode, error_type, context, created_at) values
  (gen_random_uuid(), tests.id('s2'), 'cie:agua:orden', 'sci-order', true, 'a', 'a', 2000, 'tap', null, '{}', now());
insert into public.sessions (id, child_id, started_at, ended_at, minutes, summary, updated_at) values
  (gen_random_uuid(), tests.id('s2'), now(), now(), 7, '{"subject": "science"}', now());
select public.join_class(tests.get('codeS'), tests.id('s1'));
select public.join_class(tests.get('codeS'), tests.id('s2'));
commit;

begin;
select tests.login('teo');
select tests.set('missionS', gen_random_uuid()::text);
insert into public.assignments (id, class_id, title, selector, starts_at) values
  (tests.id('missionS'), tests.id('classS'), 'Práctica general', '{}', now() - interval '1 day');
commit;

-- =====================================================================================================================
-- 2. child_stats: Ciencias is not maths (answers, errors, minutes)
-- =====================================================================================================================
begin;
select tests.login('teo');
select tests.eq((select attempts || '/' || correct || '/' || minutes::int from public.child_stats(array[tests.id('s1')], now() - interval '1 day')),
  '2/1/10', 'child_stats counts only the maths answers and minutes (no Ciencias)');
select tests.eq((select top_errors::text from public.child_stats(array[tests.id('s1')], now() - interval '1 day')),
  '[{"count": 1, "errorType": "fact"}]', 'a Ciencias mistake is not a maths top error');
select tests.eq((select attempts || '/' || minutes::int from public.child_stats(array[tests.id('s2')], now() - interval '1 day')),
  '0/0', 'a Ciencias-only week gives no maths numbers');
select tests.ok((select last_played_at is not null from public.child_stats(array[tests.id('s2')], now() - interval '1 day')),
  'last_played_at still counts Ciencias');
commit;

-- =====================================================================================================================
-- 3. child_activity: Ciencias is its own subject
-- =====================================================================================================================
begin;
select tests.login('teo');
select tests.eq(
  (select string_agg(subject || ':' || attempts || '/' || minutes::int, ' ' order by subject)
   from public.child_activity(array[tests.id('s1')], now() - interval '1 day')),
  'math:2/10 science:3/5', 'cie:… answers (graded only) and the science session are the science row, not maths');
select tests.eq(
  (select string_agg(subject || ':' || attempts || '/' || minutes::int, ' ' order by subject)
   from public.child_activity(array[tests.id('s2')], now() - interval '1 day')),
  'science:1/7', 'a Ciencias-only pupil shows Ciencias activity and no maths row');
commit;

-- =====================================================================================================================
-- 4. assignment_progress: a general mission is maths only
-- =====================================================================================================================
begin;
select tests.login('teo');
select tests.eq((select attempts || '/' || correct from public.assignment_progress(tests.id('missionS')) where child_id = tests.id('s1')),
  '2/1', 'a mission with no skills counts the maths answers, not the Ciencias ones');
select tests.eq((select attempts from public.assignment_progress(tests.id('missionS')) where child_id = tests.id('s2')), 0::bigint,
  'a Ciencias-only pupil has nothing on a general mission');
commit;

-- =====================================================================================================================
-- 5. the functions keep the rigour of 0006 (SECURITY INVOKER, empty search_path, signed-in users only)
-- =====================================================================================================================
begin;
select tests.eq(
  (select string_agg(p.proname || ':' || p.prosecdef || ':' || coalesce(array_to_string(p.proconfig, ','), ''), ' ' order by p.proname)
   from pg_proc p join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public' and p.proname in ('child_stats', 'child_activity', 'assignment_progress')),
  'assignment_progress:false:search_path="" child_activity:false:search_path="" child_stats:false:search_path=""',
  '0007 keeps SECURITY INVOKER and the empty search_path (one version each)');
select tests.ok(has_function_privilege('authenticated', 'public.child_activity(uuid[], timestamptz)', 'execute')
  and has_function_privilege('authenticated', 'public.assignment_progress(uuid)', 'execute')
  and has_function_privilege('authenticated', 'public.child_stats(uuid[], timestamptz, timestamptz)', 'execute'),
  'signed-in users can still call them');
select tests.ok(not has_function_privilege('anon', 'public.child_activity(uuid[], timestamptz)', 'execute')
  and not has_function_privilege('anon', 'public.assignment_progress(uuid)', 'execute')
  and not has_function_privilege('anon', 'public.child_stats(uuid[], timestamptz, timestamptz)', 'execute'),
  'anon still cannot call them');
commit;
