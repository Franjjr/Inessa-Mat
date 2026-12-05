# Numeria · Supabase backend

Migrations run in order, each on top of the previous one. Each is idempotent:

1. `migrations/0001_init.sql`: the schema, RLS, the last-writer-wins guard and the progress version.
2. `migrations/0002_erasure_tombstones_rewards.sql`: GDPR erasure tombstones (`erased_children`) and monotonic reward claims.
3. `migrations/0003_ungraded_retries.sql`: `child_stats` leaves out retry rows that do not grade (`context.graded = false`).
4. `migrations/0004_caligrafia_stats.sql`: `child_stats` leaves out handwriting attempts (`calig:…`) from the maths aggregates.
5. `migrations/0005_ingles_stats.sql`: `child_stats` leaves out English attempts (`eng:…`) and English sessions from the
   maths aggregates.
6. `migrations/0006_actividad_todas_asignaturas.sql`: «que se apunte todo en todas las asignaturas».
   - `child_stats` (same signature and columns, still the maths aggregates): «No lo sé» (`dont-know`) is no longer a
     top error, and Caligrafía sessions (`summary.subject = 'handwriting'`) are not maths minutes.
   - New `child_activity(p_child_ids, p_since)`: graded attempts and minutes per subject (`math`, `language`,
     `english`, `handwriting`). The class screen uses it for «no ha practicado esta semana» and the minutes per subject.
   - New `assignment_progress(p_assignment_id)`: per pupil of the mission's class, the graded attempts and right answers
     on the mission's skills between its start and its due date (or played from the mission). The class screen shows
     «hecha por X de Y». Nothing new is stored: it reads the attempts already synced.

7. `migrations/0007_ciencias.sql`: Ciencias (`cie:…`, session mark `science`) as a fifth subject. `child_stats` and the
   general mission of `assignment_progress` leave it out of the maths numbers; `child_activity` returns it as
   `science`. Same signatures, grants and `SECURITY INVOKER`; no table, policy or data change. Apply it before the
   app version with Ciencias.

Migrations 0004 and 0005 only replace the body of `child_stats` (same signature, grants and search path); 0006 changes it
and adds two functions; 0007 replaces the body of those three functions (`child_stats`, `child_activity`,
`assignment_progress`). None of them changes a table, column or policy.

**Order with the app: first 0006, then the app.** Apply 0006 *before* publishing the app version that uses it. The app
does not break without it (an older app never calls the new functions, and the new app falls back to the maths numbers
and says «matemáticas» in its sentences), but the new app now logs Caligrafía visits as sessions marked `handwriting`,
and the `child_stats` of 0005 (and the `subjectOfSession` of older apps on other devices) counts those minutes as
maths minutes. With 0006 applied first, that never happens on the server.

**Then 0007, before the app version with Ciencias.** Without it the app does not break, but the server counts Ciencias
(`cie:…` attempts, sessions marked `science`) as maths: in the maths numbers of `child_stats`, in the `math` row of
`child_activity` and in a general mission of `assignment_progress`. With 0007 applied first, Ciencias has its own
`science` row and stays out of maths.

## Apply it to a project

1. Supabase dashboard → **SQL Editor** → **New query**.
2. Paste the whole content of each migration not yet applied, in order, and press **Run** → *Success. No rows returned*.
3. The scripts are idempotent: running them again on the same project is safe.

The app needs only the public URL and anon (publishable) key at build time:
`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`. Without them the app runs fully local-only.
Never put the `service_role` key in the app.

## Data model

| Table | What | Who can read | Who can write |
|---|---|---|---|
| `profiles` | adult profile, 1:1 with `auth.users` (trigger) | self + co-members | self |
| `organizations` | `family` or `school` | members | owner/admin (create via `create_organization`) |
| `memberships` | adult ↔ org, role `owner/admin/teacher/guardian` | members | owner/admin (guarded: one owner minimum, only owners grant ownership, roles fit the org kind) |
| `org_invites` | e-mail invites with token, 14-day expiry | owner/admin | via `create_invite` |
| `children` | nickname, gender, grade, companion, settings; soft delete | org members; class staff (enrolled) | org members (delete: owner/admin) |
| `classes` | school class with unique 6-char `join_code` | school members; families of enrolled children | owner/admin, or the teacher for their own class |
| `class_enrollments` | child ↔ class | class staff; the child's family | families via `join_class(code)`; school staff for school-owned children |
| `progress` | `ProgressState` JSON + `version` | org + class staff | org members |
| `skill_mastery` | Leitner box per skill | org + class staff | org members |
| `attempts` | every answer (append-only) | org + class staff | org members (insert only) |
| `sessions` | play sessions (monotonic: minutes only grow) | org + class staff | org members |
| `rewards` | the family's real-world prize | org members only | org members |
| `assignments` | teacher missions for a class | class staff; families of enrolled children | class staff |

"Class staff" = the class teacher (while still a member of the school) or an owner/admin of the school, and only
while the class is not archived. Teachers can **read** learning data of enrolled children but never modify it.
Nobody sees other organizations. `anon` has no access to anything.

### RPCs (all `SECURITY DEFINER` with explicit checks unless noted)

- `create_organization(p_kind, p_name)` → org; the caller becomes owner (atomic).
- `create_invite(p_org_id, p_email, p_role)` → token. `accept_invite(p_token)` (e-mail must match and be confirmed).
  `claim_invites()` accepts every pending invite for the signed-in e-mail (called by the app at sign-in).
- `join_class(p_code, p_child_id)` → class or `null` for an unknown code (20 failures/hour rate limit). This is the
  parent's consent step.
- `regenerate_join_code(p_class_id)`, `erase_child(p_child_id)` (GDPR hard delete, owner/admin).
- `child_stats(p_child_ids, p_since, p_errors_since)` — dashboard aggregates (maths); `SECURITY INVOKER`, so RLS
  decides which children are returned. Accuracy ignores `recognition` errors; top errors ignore `dont-know` (0006).
- `child_activity(p_child_ids, p_since)` — one row per child and subject with activity: `subject`, `attempts` (graded),
  `minutes`; `SECURITY INVOKER` (0006).
- `assignment_progress(p_assignment_id)` — one row per pupil of the mission's class the caller may see: `attempts`,
  `correct`; `SECURITY INVOKER` (0006). A `recognition` answer (a misread digit) counts as an answer given, so a full
  round is a done mission for the teacher too.

### Sync conventions (see `src/data/sync.ts`)

- Ids of child-scoped rows are generated on the device (offline creation).
- `updated_at` is the client edit time: last-writer-wins guard in `tg_sync_lww` (stale writes are skipped; future
  clocks are clamped to now + 10 min). `synced_at` is the server change time (`clock_timestamp()`) used as the pull
  cursor.
- `progress` is merged monotonically on the client and written with compare-and-swap on `version`.
- `skill_mastery` is a whole-row write, last-writer-wins. Note: a row written with an `updated_at` older than the stored
  one is skipped without an error. The client therefore merges a pending local change with the newer server copy
  (`mergeMastery`, which keeps the later `updated_at`) before pushing it.
- `attempts` are inserted with `on conflict do nothing` (idempotent re-sends).

## Verify it locally (automated RLS suite)

No Docker or Supabase account needed: the suite boots a throw-away Postgres 16 (Python package `pgserver`),
creates a minimal stand-in of Supabase's `auth` schema and API roles (`tests/00_supabase_stub.sql`, including
Supabase's permissive default privileges), applies the migration **twice** (idempotency), runs the scenarios and
re-applies the migration once more on the populated database.

```bash
supabase/tests/run.sh          # first run creates supabase/.venv (needs Python 3.9–3.12)
supabase/tests/run.sh --keep   # keep the database running afterwards and print its URI
```

`tests/10_rls.sql` (158 checks) covers: profile trigger; org creation and isolation between two families;
invites (wrong e-mail, unconfirmed e-mail, expired, single use, role/kind rules); children CRUD, CHECK constraints,
id hijacking through upsert, last-writer-wins and clock clamping; learning data isolation; append-only attempts;
monotonic sessions; progress versions; a school with two teachers (each sees only their class's enrolled children,
cannot edit them, cannot assign work to a colleague's class); join codes (case-insensitive, idempotent, archived
classes, unknown codes); teacher access ends when the class is archived, the parent withdraws consent or the teacher
leaves the school; membership management (last owner, admins vs owners); GDPR erasure cascades; anonymous access.

`tests/11_erasure_and_rewards.sql` covers 0002 (tombstones, reward claims). `tests/12_actividad_y_misiones.sql` covers
0006: «No lo sé» out of the top errors, Caligrafía out of the maths minutes, the activity of every subject, mission
progress (period, skills, retries, the mission id, a general mission), RLS for strangers and the family, and the
SECURITY INVOKER / search path / grants of the three functions. `tests/13_ciencias.sql` covers 0007: Ciencias out of
the maths numbers, its own row in `child_activity`, and the general mission.

Each scenario impersonates a user like PostgREST does (`request.jwt.claims` + `set role authenticated`), see
`tests/01_test_helpers.sql`. To add a check, append a `begin; select tests.login('…'); … commit;` block.
