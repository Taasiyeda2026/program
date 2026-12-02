-- Science & Technology catalog v2: peak days (direct view, 3 age groups x 3 days x 4 stations).
-- Reuses the existing mechanism: science_tech.items + science_tech.item_links -> stem_catalog.workshops.
-- No new tables. All new rows are staged as 'draft' (invisible to the public RPC) until
-- peak-days-camps-v2-activate.sql is run after the final compositions are approved.
begin;

-- 1. item_links may point at another catalog item (the escape room is a station inside a peak day).
alter table science_tech.item_links drop constraint if exists item_links_linked_kind_check;
alter table science_tech.item_links
  add constraint item_links_linked_kind_check
  check (linked_kind in ('workshop', 'program', 'item'));

-- 2. Public facade: expose station links, only for published peak days. Everything else is unchanged.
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
      'sort_order', l.sort_order
    ) order by l.item_id, l.sort_order nulls last, l.linked_id)
    from science_tech.item_links l
    join science_tech.items li on li.id = l.item_id
    where li.status = 'published'
      and li.item_type = 'peak_day'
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

-- 3. Staged groups (age_section with meta.peak_group), peak days and stations.
insert into science_tech.items
  (id, track_id, item_type, parent_id, source_kind, source_id, display_title, display_subtitle,
   description, age_label, hours, sort_order, status, meta)
values
  ('peak-grp-a-b', 'peak_days', 'age_section', null, 'manual', null, 'כיתות א׳–ב׳', null, null, 'א׳–ב׳', null, 1, 'draft', '{"peak_group": true, "variant_age": "א׳–ג׳"}'::jsonb),
  ('peak-grp-c-d', 'peak_days', 'age_section', null, 'manual', null, 'כיתות ג׳–ד׳', null, null, 'ג׳–ד׳', null, 2, 'draft', '{"peak_group": true}'::jsonb),
  ('peak-grp-e-f', 'peak_days', 'age_section', null, 'manual', null, 'כיתות ה׳–ו׳', null, null, 'ה׳–ו׳', null, 3, 'draft', '{"peak_group": true, "variant_age": "ד׳–ו׳"}'::jsonb)
on conflict (id) do nothing;

insert into science_tech.items
  (id, track_id, item_type, parent_id, source_kind, source_id, display_title, display_subtitle,
   age_label, hours, sort_order, status, meta)
values
  ('pk-ab-stars', 'peak_days', 'peak_day', 'peak-grp-a-b', 'manual', null, 'מסע בין כוכבים', 'חקר החלל, כוכבי הלכת והשיגורים', 'א׳–ב׳', 4, 1, 'draft', '{"image": "/stem/assets/images/peak/stars.webp", "peak_day": true}'::jsonb),
  ('pk-ab-motion', 'peak_days', 'peak_day', 'peak-grp-a-b', 'manual', null, 'מדע בתנועה', 'כוחות, תנועה ואיזון', 'א׳–ב׳', 4, 2, 'draft', '{"image": "/stem/assets/images/peak/motion.webp", "peak_day": true}'::jsonb),
  ('pk-ab-magic', 'peak_days', 'peak_day', 'peak-grp-a-b', 'manual', null, 'הקסם שבמדע', 'אור, צלילים ואשליות מדעיות', 'א׳–ב׳', 4, 3, 'draft', '{"image": "/stem/assets/images/peak/magic.webp", "peak_day": true}'::jsonb),
  ('pk-cd-light', 'peak_days', 'peak_day', 'peak-grp-c-d', 'manual', null, 'מעבדת האור והאשליות', 'עדשות, מראות ואשליות אופטיות', 'ג׳–ד׳', 4, 1, 'draft', '{"image": "/stem/assets/images/peak/light.webp", "peak_day": true}'::jsonb),
  ('pk-cd-young-engineers', 'peak_days', 'peak_day', 'peak-grp-c-d', 'manual', null, 'מהנדסים צעירים', 'תכנון, בנייה ותנועה', 'ג׳–ד׳', 4, 2, 'draft', '{"image": "/stem/assets/images/peak/air.webp", "peak_day": true}'::jsonb),
  ('pk-cd-explorers', 'peak_days', 'peak_day', 'peak-grp-c-d', 'manual', null, 'חוקרים ומגלים', 'חקר הטבע, איזון ותנועה', 'ג׳–ד׳', 4, 3, 'draft', '{"image": "/stem/assets/images/peak/nature.webp", "peak_day": true}'::jsonb),
  ('pk-ef-spacetech', 'peak_days', 'peak_day', 'peak-grp-e-f', 'manual', null, 'SpaceTech – טכנולוגיות החלל', 'הנדסה וטכנולוגיה בחלל ובירח', 'ה׳–ו׳', 4, 1, 'draft', '{"image": "/stem/assets/images/peak/space.webp", "peak_day": true}'::jsonb),
  ('pk-ef-engineers', 'peak_days', 'peak_day', 'peak-grp-e-f', 'manual', null, 'מהנדסי המחר', 'מבנים, כוחות והנעה', 'ה׳–ו׳', 4, 2, 'draft', '{"image": "/stem/assets/images/peak/engineers.webp", "peak_day": true}'::jsonb),
  ('pk-ef-science-lab', 'peak_days', 'peak_day', 'peak-grp-e-f', 'manual', null, 'מעבדת המדע', 'גוף האדם, מולקולות ואוויר', 'ה׳–ו׳', 4, 3, 'draft', '{"image": "/stem/assets/images/peak/life.webp", "peak_day": true}'::jsonb)
on conflict (id) do nothing;

insert into science_tech.item_links (item_id, linked_kind, linked_id, link_role, sort_order)
values
  ('pk-ab-stars', 'workshop', 'STM-010', 'station', 1),
  ('pk-ab-stars', 'workshop', 'STM-006', 'station', 2),
  ('pk-ab-stars', 'workshop', 'STM-008', 'station', 3),
  ('pk-ab-stars', 'workshop', 'STM-007', 'station', 4),
  ('pk-ab-motion', 'workshop', 'STM-014', 'station', 1),
  ('pk-ab-motion', 'workshop', 'STM-016', 'station', 2),
  ('pk-ab-motion', 'workshop', 'STM-013', 'station', 3),
  ('pk-ab-motion', 'workshop', 'STM-015', 'station', 4),
  ('pk-ab-magic', 'workshop', 'STM-001', 'station', 1),
  ('pk-ab-magic', 'workshop', 'STM-002', 'station', 2),
  ('pk-ab-magic', 'workshop', 'STM-012', 'station', 3),
  ('pk-ab-magic', 'workshop', 'STM-005', 'station', 4),
  ('pk-cd-light', 'workshop', 'STM-019', 'station', 1),
  ('pk-cd-light', 'workshop', 'STM-020', 'station', 2),
  ('pk-cd-light', 'workshop', 'STM-021', 'station', 3),
  ('pk-cd-light', 'workshop', 'STM-002', 'station', 4),
  ('pk-cd-young-engineers', 'workshop', 'STM-034', 'station', 1),
  ('pk-cd-young-engineers', 'workshop', 'STM-005', 'station', 2),
  ('pk-cd-young-engineers', 'workshop', 'STM-013', 'station', 3),
  ('pk-cd-young-engineers', 'workshop', 'STM-018', 'station', 4),
  ('pk-cd-explorers', 'item', 'escape-biomimicry', 'station', 1),
  ('pk-cd-explorers', 'workshop', 'STM-015', 'station', 2),
  ('pk-cd-explorers', 'workshop', 'STM-016', 'station', 3),
  ('pk-cd-explorers', 'workshop', 'STM-012', 'station', 4),
  ('pk-ef-spacetech', 'workshop', 'STM-022', 'station', 1),
  ('pk-ef-spacetech', 'workshop', 'STM-033', 'station', 2),
  ('pk-ef-spacetech', 'workshop', 'STM-023', 'station', 3),
  ('pk-ef-spacetech', 'workshop', 'STM-010', 'station', 4),
  ('pk-ef-engineers', 'workshop', 'STM-029', 'station', 1),
  ('pk-ef-engineers', 'workshop', 'STM-030', 'station', 2),
  ('pk-ef-engineers', 'workshop', 'STM-025', 'station', 3),
  ('pk-ef-engineers', 'workshop', 'STM-026', 'station', 4),
  ('pk-ef-science-lab', 'workshop', 'STM-031', 'station', 1),
  ('pk-ef-science-lab', 'workshop', 'STM-032', 'station', 2),
  ('pk-ef-science-lab', 'workshop', 'STM-024', 'station', 3),
  ('pk-ef-science-lab', 'workshop', 'STM-028', 'station', 4)
on conflict (item_id, linked_kind, linked_id, link_role) do nothing;

commit;
