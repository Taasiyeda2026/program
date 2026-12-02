-- Camps (track 4) content: dedicated images, descriptions, audience/format, topics, five-day sample program
-- (in items.meta) and workshops linked from the central repository (item_links, role 'station', sequence_note = day).
-- Enrichment activities and games exist only as text in the sample program; no new workshop records are created.
-- Satellite / satellite-dish workshops (STM-038, STM-040) are intentionally not linked.
begin;

do $$
declare d text;
begin
  d := pg_get_functiondef('public.science_tech_public()'::regprocedure);
  d := replace(d, 'and li.item_type = ''peak_day''', 'and li.item_type in (''peak_day'', ''camp'')');
  d := replace(d, '''link_role'', l.link_role,', '''link_role'', l.link_role, ''sequence_note'', l.sequence_note,');
  execute d;
end $$;

update science_tech.items set display_subtitle = 'קייטנת מייקרים STEM',
  description = 'קייטנת מדע וטכנולוגיה המזמינה את המשתתפים ללמוד דרך עשייה, חקר והתנסות. במהלך הקייטנה המשתתפים בונים, מרכיבים, יוצרים ומתנסים בתחומי מדע וטכנולוגיה מגוונים תוך גילוי עצמי ופתרון אתגרים.

הקייטנה מבוססת על גישת המייקרים ומשלבת למידה חווייתית, חשיבה יצירתית, עבודת צוות ופיתוח תחושת מסוגלות. בכל יום נחשפים המשתתפים לעולם תוכן אחר ובונים תוצרים אישיים הממחישים עקרונות מדעיים וטכנולוגיים.',
  meta = coalesce(meta, '{}'::jsonb) || '{"image": "/stem/assets/images/camp-techno-kef.png", "audience": "כיתות א׳–ו׳, בהתאמה לשכבות הגיל", "format": "5 ימי פעילות · 5 שעות ביום", "topics": ["אופטיקה", "פיזיקה", "כימיה", "ביולוגיה", "אסטרונומיה", "תעופה", "הנדסה"], "program": [{"day": 1, "title": "אור וצבע", "text": "צמידי שמש, קליידוסקופ, אופטיקה ואשליות"}, {"day": 2, "title": "תנועה והשראה", "text": "קטפולטה, מכונית תנע, כדורי ברנולי"}, {"day": 3, "title": "גוף האדם וכימיה", "text": "נשכן מפרקים, ג׳וני השלד, כדור מולקולה, חקר טביעות אצבע"}, {"day": 4, "title": "מגנטים וכיוונים", "text": "פרוגי המקפצת, ספינר, מצפן, מכונית מגנטית"}, {"day": 5, "title": "מבט לעתיד", "text": "משקפת, טלסקופ, המצאות ישראליות ומשחק סיכום"}]}'::jsonb
where id = 'camp-techno-kef';

insert into science_tech.item_links (item_id, linked_kind, linked_id, link_role, sort_order, sequence_note) values
  ('camp-techno-kef', 'workshop', 'STM-001', 'station', 1, 'יום 1'),
  ('camp-techno-kef', 'workshop', 'STM-003', 'station', 2, 'יום 1'),
  ('camp-techno-kef', 'workshop', 'STM-030', 'station', 3, 'יום 2'),
  ('camp-techno-kef', 'workshop', 'STM-024', 'station', 4, 'יום 2'),
  ('camp-techno-kef', 'workshop', 'STM-018', 'station', 5, 'יום 3'),
  ('camp-techno-kef', 'workshop', 'STM-031', 'station', 6, 'יום 3'),
  ('camp-techno-kef', 'workshop', 'STM-032', 'station', 7, 'יום 3'),
  ('camp-techno-kef', 'workshop', 'STM-014', 'station', 8, 'יום 4'),
  ('camp-techno-kef', 'workshop', 'STM-028', 'station', 9, 'יום 4'),
  ('camp-techno-kef', 'workshop', 'STM-027', 'station', 10, 'יום 4'),
  ('camp-techno-kef', 'workshop', 'STM-013', 'station', 11, 'יום 4'),
  ('camp-techno-kef', 'workshop', 'STM-020', 'station', 12, 'יום 5'),
  ('camp-techno-kef', 'workshop', 'STM-019', 'station', 13, 'יום 5')
on conflict (item_id, linked_kind, linked_id, link_role) do update set sort_order = excluded.sort_order, sequence_note = excluded.sequence_note;

update science_tech.items set display_subtitle = 'קייטנת חלל ואסטרונומיה',
  description = 'קייטנה חווייתית המזמינה את המשתתפים לצאת למסע מרתק בעולמות החלל, האסטרונומיה והטכנולוגיה.

במהלך הקייטנה המשתתפים חוקרים את מערכת השמש, מכירים את תנאי החיים בחלל, מתוודעים למשימות חלל ולטכנולוגיות ישראליות ומתנסים בבניית דגמים אישיים.

הפעילות משלבת סדנאות מייקרים, משחקי ידע, משימות קבוצתיות, העשרה מדעית ואתגרים טכנולוגיים המפתחים סקרנות, יצירתיות וחשיבה מדעית.',
  meta = coalesce(meta, '{}'::jsonb) || '{"image": "/stem/assets/images/camp-space.png", "audience": "כיתות א׳–ו׳, בהתאמה לשכבות הגיל", "format": "5 ימי פעילות · 5 שעות ביום", "topics": ["מערכת השמש", "אסטרונומיה", "טכנולוגיות החלל", "אסטרונאוטים", "חקר הירח", "שיגור והנעה"], "program": [{"day": 1, "title": "יוצאים למסע במערכת השמש", "text": "היכרות עם כוכבי הלכת, בניית מערכת השמש ובינגו חלל"}, {"day": 2, "title": "התנאים בחלל", "text": "החלל בישראל, חליפת האסטרונאוט, טריוויה ומשימת צוות"}, {"day": 3, "title": "SpaceIL וחללית בראשית", "text": "המסע לירח, בניית חללית בראשית ושיגור טילים"}, {"day": 4, "title": "אסטרונאוטים בחלל", "text": "אסטרונאוט מרחף, החיים בתחנת החלל ומופעי הירח"}, {"day": 5, "title": "סיום המסע ונחיתה בכדור הארץ", "text": "מעבורת חלל, פעילות Spin-Off, טיל בלון קבוצתי וסיכום המסע"}]}'::jsonb
where id = 'camp-space';

insert into science_tech.item_links (item_id, linked_kind, linked_id, link_role, sort_order, sequence_note) values
  ('camp-space', 'workshop', 'STM-010', 'station', 1, 'יום 1'),
  ('camp-space', 'workshop', 'STM-022', 'station', 2, 'יום 3'),
  ('camp-space', 'workshop', 'STM-008', 'station', 3, 'יום 3'),
  ('camp-space', 'workshop', 'STM-006', 'station', 4, 'יום 4'),
  ('camp-space', 'workshop', 'STM-023', 'station', 5, 'יום 4'),
  ('camp-space', 'workshop', 'STM-009', 'station', 6, 'יום 5')
on conflict (item_id, linked_kind, linked_id, link_role) do update set sort_order = excluded.sort_order, sequence_note = excluded.sequence_note;

commit;
