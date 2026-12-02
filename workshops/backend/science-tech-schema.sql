-- Science & Technology catalog Facade (science_tech).
-- Non-destructive: IF NOT EXISTS / ON CONFLICT DO NOTHING / drop+add constraints carefully.
-- Do NOT apply via MCP from agents unless explicitly requested; this file is the migration source.
begin;

-- ---------------------------------------------------------------------------
-- 1. Schema
-- ---------------------------------------------------------------------------
create schema if not exists science_tech;
revoke all on schema science_tech from public, anon, authenticated;
grant usage on schema science_tech to service_role;
-- Authenticated admins reach tables via RLS + explicit grants (no anon table grants).
grant usage on schema science_tech to authenticated;

-- ---------------------------------------------------------------------------
-- 2. Tables
-- ---------------------------------------------------------------------------
create table if not exists science_tech.tracks (
  id text primary key,
  sort_order int,
  title text,
  subtitle text,
  description text,
  image_path text,
  status text not null default 'draft'
);

alter table science_tech.tracks drop constraint if exists tracks_status_check;
alter table science_tech.tracks
  add constraint tracks_status_check check (status in ('draft', 'published', 'archived'));

create table if not exists science_tech.items (
  id text primary key,
  track_id text not null references science_tech.tracks(id),
  item_type text not null,
  parent_id text null references science_tech.items(id),
  source_kind text not null,
  source_id text null,
  display_title text not null,
  display_subtitle text,
  description text,
  age_label text,
  meetings int,
  hours numeric,
  meeting_minutes int,
  core_meetings int,
  supplement_meetings int,
  sort_order int,
  status text not null default 'draft',
  marketing jsonb not null default '{}'::jsonb,
  meta jsonb not null default '{}'::jsonb
);

alter table science_tech.items drop constraint if exists items_item_type_check;
alter table science_tech.items
  add constraint items_item_type_check
  check (item_type in ('course', 'club', 'peak_day', 'escape_room', 'industry_lecture', 'age_section', 'camp'));

alter table science_tech.items drop constraint if exists items_source_kind_check;
alter table science_tech.items
  add constraint items_source_kind_check
  check (source_kind in ('program', 'workshop', 'manual'));

alter table science_tech.items drop constraint if exists items_status_check;
alter table science_tech.items
  add constraint items_status_check
  check (status in ('draft', 'published', 'archived'));

create table if not exists science_tech.item_links (
  item_id text not null references science_tech.items(id) on delete cascade,
  linked_kind text not null,
  linked_id text not null,
  link_role text not null,
  sort_order int,
  sequence_note text,
  primary key (item_id, linked_kind, linked_id, link_role)
);

alter table science_tech.item_links drop constraint if exists item_links_linked_kind_check;
alter table science_tech.item_links
  add constraint item_links_linked_kind_check
  check (linked_kind in ('workshop', 'program', 'item'));

-- RLS: default deny; admin-only policies; no anon table grants.
alter table science_tech.tracks enable row level security;
alter table science_tech.items enable row level security;
alter table science_tech.item_links enable row level security;

revoke all on all tables in schema science_tech from public, anon, authenticated;
grant select, insert, update, delete on all tables in schema science_tech to service_role;
grant select, insert, update, delete on science_tech.tracks, science_tech.items, science_tech.item_links to authenticated;

drop policy if exists science_tech_admin on science_tech.tracks;
create policy science_tech_admin on science_tech.tracks
  for all to authenticated
  using ((select stem_catalog.is_admin()))
  with check ((select stem_catalog.is_admin()));

drop policy if exists science_tech_admin on science_tech.items;
create policy science_tech_admin on science_tech.items
  for all to authenticated
  using ((select stem_catalog.is_admin()))
  with check ((select stem_catalog.is_admin()));

drop policy if exists science_tech_admin on science_tech.item_links;
create policy science_tech_admin on science_tech.item_links
  for all to authenticated
  using ((select stem_catalog.is_admin()))
  with check ((select stem_catalog.is_admin()));

-- ---------------------------------------------------------------------------
-- 3. Seed tracks
-- ---------------------------------------------------------------------------
insert into science_tech.tracks (id, sort_order, title, subtitle, description, image_path, status)
values
  (
    'courses', 1,
    'מסלול א׳ – קורסים ותהליכי למידה מתמשכים',
    'קורסים וחוגי העשרה',
    'תהליכי למידה מתמשכים ליסודי ולחטיבה: קורסים מאושרים וחוגי העשרה שנתיים.',
    null, 'published'
  ),
  (
    'workshops', 2,
    'מסלול ב׳ – סדנאות מייקרים',
    'סדנאות STEM ליסודי',
    'ארבעים סדנאות מייקרים חווייתיות לכיתות א׳–ו׳, מתוך קטלוג הסדנאות הקיים.',
    null, 'published'
  ),
  (
    'peak_days', 3,
    'מסלול ג׳ – ימי שיא',
    'ימי שיא וחדר בריחה',
    'ימי שיא לפי שכבות גיל, וחדר בריחה חינוכי בעולם הביומימיקרי.',
    null, 'published'
  ),
  (
    'industry', 4,
    'מסלול ד׳ – חיבור לעולם התעשייה',
    'הרצאת תעשיין',
    'חיבור לשכבות הגיל הבוגרות לעולם התעשייה באמצעות הרצאת תעשיין.',
    null, 'published'
  ),
  (
    'camps', 5,
    'מסלול ה׳ – קייטנות מדע וטכנולוגיה',
    'טכנו-כיף ועל חלל',
    'חוויות של חקר, גילוי ויצירה במהלך חופשות שנת הלימודים והקיץ בקייטנות טכנו-כיף ועל חלל.',
    '/stem/assets/images/track-camps.webp', 'published'
  )
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- 4. Seed age_section items
-- ---------------------------------------------------------------------------
insert into science_tech.items (
  id, track_id, item_type, parent_id, source_kind, source_id,
  display_title, display_subtitle, description, age_label, sort_order, status
) values
  (
    'age-courses-primary', 'courses', 'age_section', null, 'manual', null,
    'בתי הספר היסודיים', 'כיתות א׳–ו׳',
    'קורסים וחוגי העשרה לשכבות היסודי, בהתאם ליעדי הגיל המאושרים לכל תוכנית.',
    'יסודי', 1, 'published'
  ),
  (
    'age-courses-middle', 'courses', 'age_section', null, 'manual', null,
    'חטיבות הביניים ולכיתה י׳', 'חט״ב–י׳',
    'קורסים מתקדמים לחטיבות הביניים ולכיתה י׳.',
    'חטיבות הביניים ולכיתה י׳', 2, 'published'
  ),
  (
    'age-peak-a-c', 'peak_days', 'age_section', null, 'manual', null,
    'כיתות א׳–ג׳', null,
    'ימי שיא לשכבות הצעירות ביסודי.',
    'א׳–ג׳', 1, 'published'
  ),
  (
    'age-peak-d-f', 'peak_days', 'age_section', null, 'manual', null,
    'כיתות ד׳–ו׳', null,
    'ימי שיא לשכבות הבוגרות ביסודי.',
    'ד׳–ו׳', 2, 'published'
  ),
  (
    'age-peak-middle', 'peak_days', 'age_section', null, 'manual', null,
    'חטיבות הביניים ולכיתה י׳', 'חט״ב',
    'ימי שיא לשכבות החטיבה.',
    'חט״ב', 3, 'published'
  )
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- 5. Seed published courses (linked to catalog_program_details.activity_no)
-- ---------------------------------------------------------------------------
insert into science_tech.items (
  id, track_id, item_type, parent_id, source_kind, source_id,
  display_title, display_subtitle, description, age_label,
  meetings, hours, meeting_minutes, core_meetings, supplement_meetings,
  sort_order, status, marketing, meta
) values
  (
    'course-6089', 'courses', 'course', 'age-courses-primary', 'program', '6089',
    'ביומימיקרי – המצאות בהשראת הטבע', 'המצאות בהשראה מן הטבע',
    'חקר הטבע ופיתוח פתרונות טכנולוגיים בהשראה ביומימטית.',
    'ד׳–ו׳', 12, 24, 120, 11, 1, 1, 'published', '{}'::jsonb, '{}'::jsonb
  ),
  (
    'course-57651', 'courses', 'course', 'age-courses-primary', 'program', '57651',
    'טכנולוגיות החלל', 'חדשנות טכנולוגית בהשראת החלל',
    'חשיבה טכנולוגית-יזמית דרך חקר החלל והעברה טכנולוגית.',
    'ד׳–ו׳', 12, 24, 120, 10, 2, 2, 'published', '{}'::jsonb, '{}'::jsonb
  ),
  (
    'course-27342', 'courses', 'course', 'age-courses-primary', 'program', '27342',
    'משחקי קופסה', 'פיתוח ופיצוח משחקי לוח',
    'עיצוב, בנייה והצגה של משחק קופסה מקורי.',
    'ד׳–ו׳', 12, 24, 120, null, null, 3, 'published', '{}'::jsonb, '{}'::jsonb
  ),
  (
    'course-67867', 'courses', 'course', 'age-courses-primary', 'program', '67867',
    'מנהיגות ירוקה', 'אחריות סביבתית ויזמות ירוקה',
    'מנהיגות סביבתית וחשיבה יזמית דרך מיזמים ירוקים.',
    'ד׳–ו׳', 12, 24, 120, null, null, 4, 'published', '{}'::jsonb, '{}'::jsonb
  ),
  (
    'course-53828', 'courses', 'course', 'age-courses-middle', 'program', '53828',
    'ביומימיקרי – חדשנות סביבתית וטכנולוגית', 'חדשנות סביבתית-טכנולוגית בהשראה מן הטבע',
    'חשיבה ביומימטית סביבתית-טכנולוגית לחטיבה.',
    'ז׳–י׳', 12, 24, 120, null, null, 1, 'published', '{}'::jsonb, '{}'::jsonb
  ),
  (
    'course-53819', 'courses', 'course', 'age-courses-middle', 'program', '53819',
    'יסודות ויישומי הבינה המלאכותית', 'יישומי AI בתעשייה',
    'הבנה מעמיקה של יישומי בינה מלאכותית וחשיבה ביקורתית.',
    'ז׳–י׳', 12, 24, 120, null, null, 2, 'published', '{}'::jsonb,
    jsonb_build_object('source_catalog_title', 'יישומי הבינה המלאכותית')
  ),
  (
    'course-46091', 'courses', 'course', 'age-courses-middle', 'program', '46091',
    'רוקחים עולם', 'יזמות לעולם הפרמצבטיקה',
    'חשיפה לפרמצבטיקה וכימיה דרך פיתוח פתרון יזמי.',
    'ז׳–י׳', 14, 28, 120, null, null, 3, 'published', '{}'::jsonb, '{}'::jsonb
  ),
  (
    'course-3604', 'courses', 'course', 'age-courses-middle', 'program', '3604',
    'פורצות דרך', 'תוכנית יזמות טכנולוגית מעצימה',
    'יזמות טכנולוגית והובלה נשית עם פיתוח מיזם מקורי.',
    'ז׳–י׳', 14, 28, 120, null, null, 4, 'published', '{}'::jsonb, '{}'::jsonb
  ),
  (
    'course-premium', 'courses', 'course', 'age-courses-middle', 'program', '52279',
    'יזמות פרימיום', 'מיומנויות העתיד',
    'חוויה יזמית מלאה מרעיון ועד מיזם, ללא הצגת כותרת «אופק» בקטלוג זה.',
    'ז׳–י׳', 14, 28, 120, null, null, 5, 'published', '{}'::jsonb,
    jsonb_build_object(
      'original_catalog_title', 'אופק יזמות פרימיום לתעשייה',
      'display_title_override', true,
      'note', 'כותרת המקור «אופק יזמות פרימיום לתעשייה» מוחרגת מהתצוגה; מוצג «יזמות פרימיום» בלבד.'
    )
  )
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- 6. Seed draft clubs (primary)
-- ---------------------------------------------------------------------------
insert into science_tech.items (
  id, track_id, item_type, parent_id, source_kind, source_id,
  display_title, display_subtitle, description, age_label,
  meetings, hours, meeting_minutes, sort_order, status, meta
) values
  (
    'club-makers', 'courses', 'club', 'age-courses-primary', 'manual', null,
    'מייקרים – יוצרים. חוקרים. מגלים.', null,
    'חוג העשרה שנתי בעולמות המייקרים.',
    'ד׳–ו׳', 30, 30, 60, 10, 'draft',
    jsonb_build_object(
      'target_grades', 'ד׳–ו׳',
      'format', '30 מפגשים × 60 דקות',
      'awaiting', 'syllabus_approval',
      'note', 'טיוטה – ממתין לאישור סילבוס'
    )
  ),
  (
    'club-young-hitech', 'courses', 'club', 'age-courses-primary', 'manual', null,
    'צעירים להייטק', null,
    'חוג העשרה שנתי לחיבור לעולמות ההייטק.',
    'ד׳–ו׳', 30, 30, 60, 11, 'draft',
    jsonb_build_object(
      'target_grades', 'ד׳–ו׳',
      'format', '30 מפגשים × 60 דקות',
      'awaiting', 'syllabus_approval',
      'note', 'טיוטה – ממתין לאישור סילבוס'
    )
  ),
  (
    'club-science-fest', 'courses', 'club', 'age-courses-primary', 'manual', null,
    'חגיגה מדעית של חדשנות וקיימות', null,
    'חוג העשרה שנתי סביב חדשנות וקיימות.',
    'ד׳–ו׳', 30, 30, 60, 12, 'draft',
    jsonb_build_object(
      'target_grades', 'ד׳–ו׳',
      'format', '30 מפגשים × 60 דקות',
      'awaiting', 'syllabus_approval',
      'note', 'טיוטה – ממתין לאישור סילבוס'
    )
  )
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- 7. Seed draft peak days, escape room, industry lecture
-- ---------------------------------------------------------------------------
insert into science_tech.items (
  id, track_id, item_type, parent_id, source_kind, source_id,
  display_title, display_subtitle, description, age_label, sort_order, status, meta
) values
  -- א׳–ג׳
  ('peak-stars', 'peak_days', 'peak_day', 'age-peak-a-c', 'manual', null,
   'מסע בין כוכבים', null, 'יום שיא בהשראת החלל לשכבות א׳–ג׳.', 'א׳–ג׳', 1, 'draft',
   jsonb_build_object('awaiting', 'composition_approval', 'note', 'הרכב סופי ינוהל בשיוך לתכנים קיימים לאחר אישור.')),
  ('peak-air-science', 'peak_days', 'peak_day', 'age-peak-a-c', 'manual', null,
   'מדע באוויר', null, 'יום שיא סביב תופעות באוויר.', 'א׳–ג׳', 2, 'draft',
   jsonb_build_object('awaiting', 'composition_approval')),
  ('peak-magic-science', 'peak_days', 'peak_day', 'age-peak-a-c', 'manual', null,
   'הקסם שבמדע', null, 'יום שיא של גילוי וקסם מדעי.', 'א׳–ג׳', 3, 'draft',
   jsonb_build_object('awaiting', 'composition_approval')),
  ('peak-science-motion', 'peak_days', 'peak_day', 'age-peak-a-c', 'manual', null,
   'מדע בתנועה', null, 'יום שיא סביב תנועה ומדע.', 'א׳–ג׳', 4, 'draft',
   jsonb_build_object('awaiting', 'composition_approval')),
  -- ד׳–ו׳
  ('peak-spacetech', 'peak_days', 'peak_day', 'age-peak-d-f', 'manual', null,
   'SpaceTech – טכנולוגיות החלל', null, 'יום שיא בטכנולוגיות חלל.', 'ד׳–ו׳', 1, 'draft',
   jsonb_build_object('awaiting', 'composition_approval')),
  ('peak-engineers', 'peak_days', 'peak_day', 'age-peak-d-f', 'manual', null,
   'מהנדסי המחר', null, 'יום שיא בהנדסה ויצירה.', 'ד׳–ו׳', 2, 'draft',
   jsonb_build_object('awaiting', 'composition_approval')),
  ('peak-physics-magic', 'peak_days', 'peak_day', 'age-peak-d-f', 'manual', null,
   'הפיזיקה שמאחורי הקסם', null, 'יום שיא בפיזיקה חווייתית.', 'ד׳–ו׳', 3, 'draft',
   jsonb_build_object('awaiting', 'composition_approval')),
  ('peak-light-lab', 'peak_days', 'peak_day', 'age-peak-d-f', 'manual', null,
   'מעבדת האור והאשליות', null, 'יום שיא סביב אור ואשליות.', 'ד׳–ו׳', 4, 'draft',
   jsonb_build_object('awaiting', 'composition_approval')),
  ('peak-nature-invented', 'peak_days', 'peak_day', 'age-peak-d-f', 'manual', null,
   'הטבע כבר המציא', null, 'יום שיא ביומימטי.', 'ד׳–ו׳', 5, 'draft',
   jsonb_build_object('awaiting', 'composition_approval')),
  ('peak-life-science', 'peak_days', 'peak_day', 'age-peak-d-f', 'manual', null,
   'מדע החיים', null, 'יום שיא במדעי החיים.', 'ד׳–ו׳', 6, 'draft',
   jsonb_build_object('awaiting', 'composition_approval')),
  -- חט״ב
  ('peak-ai-day', 'peak_days', 'peak_day', 'age-peak-middle', 'manual', null,
   'AI Day', null, 'יום שיא בנושא בינה מלאכותית לחטיבה.', 'חט״ב', 1, 'draft',
   jsonb_build_object('awaiting', 'composition_approval')),
  ('peak-innovation-day', 'peak_days', 'peak_day', 'age-peak-middle', 'manual', null,
   'Innovation Day', null, 'יום שיא בחדשנות לחטיבה.', 'חט״ב', 2, 'draft',
   jsonb_build_object('awaiting', 'composition_approval')),
  -- חדר בריחה
  ('escape-biomimicry', 'peak_days', 'escape_room', null, 'manual', null,
   'עולם הביומימיקרי הקסום', null,
   'חדר בריחה חינוכי בעולם הביומימיקרי.',
   null, 90, 'draft',
   jsonb_build_object(
     'requires_prep', true,
     'note', 'נדרשת פעילות הכנה ורכישת ידע מקדים לפני הפעילות.'
   )),
  -- הרצאת תעשיין (ללא נושאים מומצאים)
  ('industry-lecture', 'industry', 'industry_lecture', null, 'manual', null,
   'הרצאת תעשיין', 'לשכבות הגיל הבוגרות',
   'מפגש עם תעשיין לשכבות הגיל הבוגרות. נושאים ומרצים ייקבעו בתיאום ולא מוצגים כאן כהתחייבות.',
   'חטיבות הביניים ולכיתה י׳', 1, 'draft',
   jsonb_build_object(
     'no_invented_topics', true,
     'note', 'אין רשימת נושאים, שמות תעשיינים או התחייבויות שטרם הוגדרו.'
   ))
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- 7b. Seed camps track items (מסלול ה׳)
-- ---------------------------------------------------------------------------
insert into science_tech.items (
  id, track_id, item_type, parent_id, source_kind, source_id,
  display_title, display_subtitle, description, age_label, sort_order, status
) values
  (
    'camp-techno-kef', 'camps', 'camp', null, 'manual', null,
    'טכנו-כיף', 'קייטנת מדע וטכנולוגיה',
    'חוויית חקר, גילוי ויצירה בקייטנת טכנו-כיף במהלך חופשות שנת הלימודים והקיץ.',
    null, 1, 'published'
  ),
  (
    'camp-space', 'camps', 'camp', null, 'manual', null,
    'על חלל', 'קייטנת חלל',
    'חוויית חקר וגילוי בעולמות החלל בקייטנת על חלל במהלך חופשות שנת הלימודים והקיץ.',
    null, 2, 'published'
  )
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- 8. Seed item_links (supplement workshops)
-- ---------------------------------------------------------------------------
insert into science_tech.item_links (item_id, linked_kind, linked_id, link_role, sort_order, sequence_note)
values
  (
    'course-6089', 'workshop', 'STM-016', 'supplement', 1,
    'מפגש השלמה: פרפרטוס – אנרגיה בתנועה; כולל כ־30 דקות לחקר ולחיבור לעקרונות הביומימיקרי.'
  ),
  (
    'course-6089', 'workshop', 'STM-018', 'supplement', 2,
    'מפגש השלמה: נשכן מפרקים – סודות התנועה; כולל כ־30 דקות לחקר ולחיבור לעקרונות הביומימיקרי.'
  ),
  (
    'course-57651', 'workshop', 'STM-033', 'supplement_meeting_1', 1,
    'מפגש השלמה ראשון: רובר – רכב חקר החלל, בחיבור לתוכני הקורס.'
  ),
  (
    'course-57651', 'workshop', 'STM-022', 'supplement_meeting_1', 2,
    'מפגש השלמה ראשון: חללית בראשית – מסע אל הירח, בחיבור לתוכני הקורס.'
  ),
  (
    'course-57651', 'workshop', 'STM-040', 'supplement_meeting_2', 1,
    'מפגש השלמה שני: לוויין – טכנולוגיה בחלל, בחיבור לתוכני הקורס.'
  ),
  (
    'course-57651', 'workshop', 'STM-038', 'supplement_meeting_2', 2,
    'מפגש השלמה שני: צלחת לוויין – תקשורת מהחלל, בחיבור לתוכני הקורס.'
  )
on conflict (item_id, linked_kind, linked_id, link_role) do nothing;

-- ---------------------------------------------------------------------------
-- 9. Public RPCs
-- ---------------------------------------------------------------------------
create or replace function public.science_tech_is_admin()
returns boolean
language sql
stable
security invoker
set search_path to pg_catalog
as $$
  select stem_catalog.is_admin();
$$;
revoke all on function public.science_tech_is_admin() from public, anon;
grant execute on function public.science_tech_is_admin() to authenticated;

-- Published facade payload for the Science & Technology catalog.
-- SECURITY DEFINER: science_tech tables have no anon grants; function returns published rows only.
create or replace function public.science_tech_public()
returns jsonb
language sql
stable
security definer
set search_path to pg_catalog
as $$
select jsonb_build_object(
  'tracks', coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', t.id,
      'sort_order', t.sort_order,
      'title', t.title,
      'subtitle', t.subtitle,
      'description', t.description,
      'image_path', t.image_path,
      'status', t.status
    ) order by t.sort_order nulls last, t.id)
    from science_tech.tracks t
    where t.status = 'published'
  ), '[]'::jsonb),
  'items', coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', i.id,
      'track_id', i.track_id,
      'item_type', i.item_type,
      'parent_id', i.parent_id,
      'source_kind', i.source_kind,
      'source_id', i.source_id,
      'display_title', i.display_title,
      'display_subtitle', i.display_subtitle,
      'description', i.description,
      'age_label', i.age_label,
      'meetings', i.meetings,
      'hours', i.hours,
      'meeting_minutes', i.meeting_minutes,
      'sort_order', i.sort_order,
      'status', i.status,
      'marketing', i.marketing,
      'meta', (
        coalesce(i.meta, '{}'::jsonb)
        - 'green_ai_meetings'
        - 'core_meetings_source'
        - 'syllabus_merge_note'
        - 'no_elementary_workshops'
        - 'awaiting_syllabus'
        - 'completion_needed'
        - 'syllabus_source'
        - 'replaces_programs'
        - 'summer_ref'
      ),
      'program', case
        when i.source_kind = 'program' and i.source_id is not null then (
          select jsonb_build_object(
            'activity_no', p.activity_no,
            'catalog_title', i.display_title,
            'catalog_subtitle', p.catalog_subtitle,
            'target_grades', p.target_grades,
            'short_description', p.short_description,
            'core_idea', p.core_idea,
            'goals', p.goals,
            'opening_line', p.opening_line,
            'program_flow', p.program_flow,
            'student_develops', p.student_develops,
            'final_outcome', p.final_outcome,
            'participants_receive', p.participants_receive,
            'session_duration', p.session_duration,
            'syllabus', coalesce((
              select jsonb_agg(jsonb_build_object(
                'meeting_label', s.meeting_label,
                'meeting_order', s.meeting_order,
                'title', s.title,
                'description', s.description
              ) order by s.meeting_order nulls last, s.meeting_label)
              from public.catalog_program_syllabus s
              where s.program_number = p.activity_no
                and s.is_active
                and (
                  nullif(btrim(coalesce(s.title, '')), '') is not null
                  or nullif(btrim(coalesce(s.description, '')), '') is not null
                )
            ), '[]'::jsonb)
          )
          from public.catalog_program_details p
          where p.activity_no = i.source_id
            and coalesce(p.is_active_for_catalog, true)
          limit 1
        )
        else null
      end
    ) order by i.track_id, i.sort_order nulls last, i.id)
    from science_tech.items i
    where i.status = 'published'
  ), '[]'::jsonb),
  -- Supplement workshop links remain available via science_tech_admin_data / item_links.
  'links', coalesce((
    select jsonb_agg(jsonb_build_object(
      'item_id', l.item_id,
      'linked_kind', l.linked_kind,
      'linked_id', l.linked_id,
      'link_role', l.link_role,
      'sequence_note', l.sequence_note,
      'sort_order', l.sort_order
    ) order by l.item_id, l.sort_order nulls last, l.linked_id)
    from science_tech.item_links l
    join science_tech.items li on li.id = l.item_id
    where li.status = 'published'
      and li.item_type in ('peak_day', 'camp')
      and l.link_role = 'station'
  ), '[]'::jsonb),
  'workshops_snapshot', coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', w.id,
      'title', w.title,
      'summary', w.summary,
      'category', c.name,
      'ages', coalesce((
        select jsonb_agg(v.age_group order by v.age_group)
        from stem_catalog.workshop_variants v
        where v.workshop_id = w.id and v.status = 'published'
      ), '[]'::jsonb),
      'cover', coalesce(
        (
          select i.storage_path
          from stem_catalog.product_images i
          where i.workshop_id = w.id
            and i.product_id is null
            and i.approved
            and i.storage_path is not null
          order by i.is_primary desc, i.sort_order
          limit 1
        ),
        (
          select i.storage_path
          from stem_catalog.product_images i
          where i.workshop_id = w.id
            and i.approved
            and i.storage_path is not null
          order by i.is_primary desc,
                   case when i.stage = 'finished' then 0 else 1 end,
                   i.sort_order
          limit 1
        )
      )
    ) order by w.sort_order nulls last, w.id)
    from stem_catalog.workshops w
    join stem_catalog.categories c on c.id = w.category_id
    join stem_catalog.catalog_workshops cw
      on cw.workshop_id = w.id and cw.catalog_id = 'stem' and cw.approved
    where w.status = 'published'
  ), '[]'::jsonb)
);
$$;
revoke all on function public.science_tech_public() from public;
grant execute on function public.science_tech_public() to anon, authenticated;

create or replace function public.science_tech_admin_data()
returns jsonb
language plpgsql
stable
security invoker
set search_path to pg_catalog
as $$
declare result jsonb := '{}'::jsonb;
begin
  if not stem_catalog.is_admin() then
    raise exception 'Forbidden' using errcode = '42501';
  end if;
  result := result || jsonb_build_object(
    'tracks', coalesce((select jsonb_agg(to_jsonb(t) order by t.sort_order nulls last, t.id) from science_tech.tracks t), '[]'::jsonb),
    'items', coalesce((select jsonb_agg(to_jsonb(i) order by i.track_id, i.sort_order nulls last, i.id) from science_tech.items i), '[]'::jsonb),
    'item_links', coalesce((select jsonb_agg(to_jsonb(l) order by l.item_id, l.link_role, l.sort_order nulls last) from science_tech.item_links l), '[]'::jsonb)
  );
  return result;
end;
$$;
revoke all on function public.science_tech_admin_data() from public, anon;
grant execute on function public.science_tech_admin_data() to authenticated;

create or replace function public.science_tech_save(entity text, record jsonb)
returns jsonb
language plpgsql
security invoker
set search_path to pg_catalog
as $$
declare keys text; updates text; tablecols text;
begin
  if not stem_catalog.is_admin() then
    raise exception 'Forbidden' using errcode = '42501';
  end if;
  case entity
    when 'tracks' then keys := 'id';
    when 'items' then keys := 'id';
    when 'item_links' then keys := 'item_id,linked_kind,linked_id,link_role';
    else raise exception 'Unsupported entity';
  end case;
  select
    string_agg(quote_ident(column_name), ',' order by ordinal_position),
    string_agg(format('%I=excluded.%I', column_name, column_name), ',' order by ordinal_position)
      filter (where not (column_name = any (string_to_array(keys, ','))))
  into tablecols, updates
  from information_schema.columns
  where table_schema = 'science_tech' and table_name = entity;
  if tablecols is null or updates is null then
    raise exception 'Unknown columns';
  end if;
  execute format(
    'insert into science_tech.%I (%s) select %s from jsonb_populate_record(null::science_tech.%I, $1) on conflict (%s) do update set %s',
    entity, tablecols, tablecols, entity, keys, updates
  ) using record;
  return jsonb_build_object('saved', true);
end;
$$;
revoke all on function public.science_tech_save(text, jsonb) from public, anon;
grant execute on function public.science_tech_save(text, jsonb) to authenticated;

create or replace function public.science_tech_set_status(p_id text, p_status text)
returns jsonb
language plpgsql
security invoker
set search_path to pg_catalog
as $$
begin
  if not stem_catalog.is_admin() then
    raise exception 'Forbidden' using errcode = '42501';
  end if;
  if p_status is null or p_status not in ('draft', 'published', 'archived') then
    raise exception 'Invalid status';
  end if;
  update science_tech.items
  set status = p_status
  where id = p_id;
  if not found then
    raise exception 'Item not found';
  end if;
  return jsonb_build_object('id', p_id, 'status', p_status);
end;
$$;
revoke all on function public.science_tech_set_status(text, text) from public, anon;
grant execute on function public.science_tech_set_status(text, text) to authenticated;

create or replace function public.science_tech_delete_link(
  p_item_id text,
  p_linked_kind text,
  p_linked_id text,
  p_link_role text
)
returns jsonb
language plpgsql
security invoker
set search_path to pg_catalog
as $$
begin
  if not stem_catalog.is_admin() then
    raise exception 'Forbidden' using errcode = '42501';
  end if;
  if p_item_id is null or p_linked_kind is null or p_linked_id is null or p_link_role is null then
    raise exception 'Invalid link key';
  end if;
  delete from science_tech.item_links
  where item_id = p_item_id
    and linked_kind = p_linked_kind
    and linked_id = p_linked_id
    and link_role = p_link_role;
  if not found then
    raise exception 'Link not found';
  end if;
  return jsonb_build_object('deleted', true);
end;
$$;
revoke all on function public.science_tech_delete_link(text, text, text, text) from public, anon;
grant execute on function public.science_tech_delete_link(text, text, text, text) to authenticated;

-- ---------------------------------------------------------------------------
-- 10. Extend short share + inquiries for catalog 'science'
-- ---------------------------------------------------------------------------
create or replace function public.stem_catalog_create_short_share(
  p_catalog text,
  p_ids text[],
  p_age text,
  p_category text,
  p_marketing uuid
)
returns text
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_code text;
  v_payload jsonb;
begin
  if auth.uid() is null or not stem_catalog.is_admin() then
    raise exception 'Forbidden' using errcode = '42501';
  end if;
  if p_catalog is null
     or p_catalog not in ('stem', 'space', 'science')
     or coalesce(p_age, '') not in ('', 'א׳–ג׳', 'ד׳–ו׳')
     or coalesce(cardinality(p_ids), 0) > 100 then
    raise exception 'Invalid share';
  end if;
  if coalesce(p_category, '') <> ''
     and not exists (select 1 from stem_catalog.categories where id = p_category) then
    raise exception 'Invalid category';
  end if;
  if p_marketing is not null
     and not exists (
       select 1 from stem_catalog.marketing_profiles
       where token = p_marketing and active
     ) then
    raise exception 'Invalid marketing profile';
  end if;
  if p_ids is not null then
    if cardinality(p_ids) = 0 then
      raise exception 'Invalid workshops';
    end if;
    if p_catalog in ('stem', 'space') then
      if exists (
        select 1
        from unnest(p_ids) x
        where x is null
           or not exists (
             select 1
             from stem_catalog.catalog_workshops c
             join stem_catalog.workshops w on w.id = c.workshop_id
             where c.catalog_id = p_catalog
               and c.workshop_id = x
               and c.approved
               and w.status = 'published'
           )
      ) then
        raise exception 'Invalid workshops';
      end if;
    elsif p_catalog = 'science' then
      -- Science facade may share published science_tech items and/or stem workshops.
      if exists (
        select 1
        from unnest(p_ids) x
        where x is null
           or (
             not exists (
               select 1 from science_tech.items i
               where i.id = x and i.status = 'published'
             )
             and not exists (
               select 1
               from stem_catalog.catalog_workshops c
               join stem_catalog.workshops w on w.id = c.workshop_id
               where c.catalog_id = 'stem'
                 and c.workshop_id = x
                 and c.approved
                 and w.status = 'published'
             )
           )
      ) then
        raise exception 'Invalid workshops';
      end if;
    end if;
  end if;
  v_payload := jsonb_build_object(
    'catalog', p_catalog,
    'ids', p_ids,
    'age', coalesce(p_age, ''),
    'category', coalesce(p_category, ''),
    'marketing', p_marketing
  );
  select code into v_code
  from stem_catalog.short_shares
  where payload = v_payload and created_by = auth.uid()
  limit 1;
  if v_code is null then
    insert into stem_catalog.short_shares(payload) values (v_payload)
    returning code into v_code;
  end if;
  return v_code;
end;
$function$;
revoke all on function public.stem_catalog_create_short_share(text, text[], text, text, uuid) from public, anon;
grant execute on function public.stem_catalog_create_short_share(text, text[], text, text, uuid) to authenticated;

-- resolve already returns payload; recreate grants for clarity (body unchanged).
create or replace function public.stem_catalog_resolve_short_share(p_code text)
returns jsonb
language sql
stable
security definer
set search_path to ''
as $function$
  select payload
  from stem_catalog.short_shares
  where code = p_code and p_code ~ '^[a-f0-9]{16}$'
$function$;
revoke all on function public.stem_catalog_resolve_short_share(text) from public;
grant execute on function public.stem_catalog_resolve_short_share(text) to anon, authenticated;

alter table stem_catalog.inquiries drop constraint if exists inquiries_catalog_check;
alter table stem_catalog.inquiries
  add constraint inquiries_catalog_check
  check (catalog = any (array['stem'::text, 'space'::text, 'science'::text]));

create or replace function public.stem_catalog_create_inquiry(
  p_id uuid,
  p_catalog text,
  p_name text,
  p_org text,
  p_email text,
  p_phone text,
  p_notes text,
  p_items jsonb,
  p_rate_key text
)
returns jsonb
language plpgsql
security invoker
set search_path to pg_catalog
as $function$
declare
  picked jsonb;
  existing stem_catalog.inquiries%rowtype;
  workshop_catalog text;
begin
  if p_catalog not in ('stem', 'space', 'science')
     or jsonb_typeof(p_items) <> 'array'
     or jsonb_array_length(p_items) not between 1 and 41
     or length(p_rate_key) <> 64 then
    raise exception 'invalid request';
  end if;
  -- Science workshops track reuses the stem catalog workshop membership.
  workshop_catalog := case when p_catalog = 'science' then 'stem' else p_catalog end;
  perform pg_advisory_xact_lock(73519021);
  select * into existing from stem_catalog.inquiries where id = p_id;
  if found then
    if existing.rate_key <> p_rate_key or lower(existing.email) <> lower(p_email) then
      raise exception 'invalid request';
    end if;
    return jsonb_build_object('id', existing.id, 'status', existing.email_status, 'new', false);
  end if;
  if (select count(*) from stem_catalog.inquiries where rate_key = p_rate_key and created_at > now() - interval '1 hour') >= 5
     or (select count(*) from stem_catalog.inquiries where lower(email) = lower(p_email) and created_at > now() - interval '1 hour') >= 3
     or (select count(*) from stem_catalog.inquiries where created_at > now() - interval '1 hour') >= 60 then
    raise exception 'rate limit';
  end if;
  select jsonb_agg(
    jsonb_build_object(
      'id', w.id,
      'title', w.title,
      'age', v.age_group,
      'model', p.model_name,
      'model_id', p.id
    )
    order by x.ord
  ) into picked
  from jsonb_array_elements(p_items) with ordinality x(item, ord)
  join stem_catalog.workshops w on w.id = x.item->>'id' and w.status = 'published'
  join stem_catalog.catalog_workshops cw
    on cw.workshop_id = w.id and cw.catalog_id = workshop_catalog and cw.approved
  join stem_catalog.catalogs c on c.id = cw.catalog_id and c.status = 'published'
  join stem_catalog.workshop_variants v
    on v.workshop_id = w.id and v.age_group = x.item->>'age' and v.status = 'published'
  join stem_catalog.variant_products l on l.variant_id = v.id and l.approved
  join stem_catalog.products p
    on p.id = l.product_id
   and p.id = x.item->>'model'
   and p.status = 'published'
   and p.availability = 'available';
  if picked is null
     or jsonb_array_length(picked) <> jsonb_array_length(p_items)
     or (select count(distinct i->>'id') from jsonb_array_elements(picked) i) <> jsonb_array_length(p_items) then
    raise exception 'invalid selection';
  end if;
  insert into stem_catalog.inquiries (
    id, catalog, contact_name, organization, email, phone, notes, selections, rate_key
  ) values (
    p_id, p_catalog, p_name, p_org, lower(p_email), p_phone, coalesce(p_notes, ''), picked, p_rate_key
  );
  return jsonb_build_object('id', p_id, 'status', 'sending', 'new', true, 'selections', picked);
end;
$function$;
revoke all on function public.stem_catalog_create_inquiry(uuid, text, text, text, text, text, text, jsonb, text)
  from public, anon, authenticated;
grant execute on function public.stem_catalog_create_inquiry(uuid, text, text, text, text, text, text, jsonb, text)
  to service_role;

create or replace function public.stem_catalog_create_routed_inquiry(
  p_id uuid,
  p_catalog text,
  p_name text,
  p_org text,
  p_email text,
  p_phone text,
  p_notes text,
  p_items jsonb,
  p_rate_key text,
  p_marketing uuid default null
)
returns jsonb
language plpgsql
security invoker
set search_path to pg_catalog
as $function$
declare
  r jsonb;
  profile stem_catalog.marketing_profiles%rowtype;
begin
  if p_catalog not in ('stem', 'space', 'science') then
    raise exception 'invalid request';
  end if;
  r := public.stem_catalog_create_inquiry(
    p_id, p_catalog, p_name, p_org, p_email, p_phone, p_notes, p_items, p_rate_key
  );
  if (r->>'new')::boolean and p_marketing is not null then
    select * into profile
    from stem_catalog.marketing_profiles
    where token = p_marketing
      and active
      and lower(email) ~ '^[a-z0-9._%+-]+@think[.]org[.]il$';
    if found then
      update stem_catalog.inquiries
      set marketing_profile_id = profile.id,
          marketing_name = profile.name,
          marketing_email = profile.email
      where id = p_id;
      r := r || jsonb_build_object(
        'marketing_name', profile.name,
        'marketing_email', profile.email
      );
    end if;
  end if;
  return r;
end;
$function$;
revoke all on function public.stem_catalog_create_routed_inquiry(uuid, text, text, text, text, text, text, jsonb, text, uuid)
  from public, anon, authenticated;
grant execute on function public.stem_catalog_create_routed_inquiry(uuid, text, text, text, text, text, text, jsonb, text, uuid)
  to service_role;


-- Publish approved catalog titles for peak days / escape / industry (names only; no invented compositions).
update science_tech.items
set status='published'
where item_type in ('peak_day','escape_room','industry_lecture')
  and status='draft';


commit;
