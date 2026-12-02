-- Public catalog = four tracks. The industry track and all of its rows are kept (archived, not deleted);
-- the front end only renders courses / workshops / peak_days / camps.
begin;

update science_tech.tracks set sort_order = 1, title = 'קורסים ותוכניות העשרה', description = 'למידה מתמשכת בתחומי המדע והטכנולוגיה.' where id = 'courses';
update science_tech.tracks set sort_order = 2, title = 'סדנאות מייקרים STEM', description = 'התנסות מעשית ויצירת תוצרים אישיים.' where id = 'workshops';
update science_tech.tracks set sort_order = 3, title = 'ימי שיא במדע וטכנולוגיה', description = 'חוויות מדעיות המשלבות חקר, גילוי והתנסות.' where id = 'peak_days';
update science_tech.tracks set sort_order = 4, title = 'קייטנות מדע וטכנולוגיה', description = 'חוויות חקר ויצירה בחופשות הלימודים ובקיץ.' where id = 'camps';
update science_tech.tracks set sort_order = 5, status = 'archived' where id = 'industry';

commit;

-- Rollback:
-- update science_tech.tracks set status = 'published', sort_order = 4 where id = 'industry';
-- update science_tech.tracks set sort_order = 5 where id = 'camps';
