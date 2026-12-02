-- Activation of the peak-days v2 catalog. DO NOT RUN before:
--   1. the final peak-day compositions are approved, and
--   2. the matching front-end (stem/assets/science.js) is merged, so both go live together.
-- Rows added by peak-days-camps-v2.sql are published; no existing row is changed or deleted.
-- Legacy peak-day rows (age-peak-*, AI Day, Innovation Day, ...) are left untouched: the new UI only
-- renders age sections flagged meta.peak_group, so they stay in the database but are not listed.
begin;

update science_tech.items
set status = 'published'
where (id like 'peak-grp-%' or id like 'pk-%')
  and track_id = 'peak_days'
  and status = 'draft';

commit;

-- Rollback (hides the new structure again without deleting anything):
-- update science_tech.items set status = 'draft' where id like 'peak-grp-%' or id like 'pk-%';
