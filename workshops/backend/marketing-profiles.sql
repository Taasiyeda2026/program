begin;

-- Keep the existing marketing administrator scope and legacy public route bindings.
create or replace function public.stem_catalog_marketing_admin()
returns jsonb
language plpgsql
stable
security definer
set search_path to ''
as $$
begin
  if not exists (
    select 1 from public.users u
    where u.auth_user_id = auth.uid() and u.user_id = '8000'
      and u.role = 'admin' and u.is_active is true
  ) then
    return jsonb_build_object('can_manage', false, 'profiles', '[]'::jsonb);
  end if;

  return jsonb_build_object('can_manage', true, 'profiles', coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', p.id, 'name', p.name, 'token', p.token, 'phone', p.phone,
      'email', p.email, 'active', p.active,
      'route', case p.token
        when 'fd61052d-d929-47f6-9916-edce79436c5e'::uuid then 'yael'
        when 'f767f237-5a4c-449c-920d-4b89ac4a7d9e'::uuid then 'esraa'
      end
    ) order by p.active desc, p.name, p.id)
    from stem_catalog.marketing_profiles p
  ), '[]'::jsonb));
end;
$$;

create or replace function public.stem_catalog_save_marketing_profile(
  p_id uuid, p_name text, p_phone text, p_email text, p_active boolean
)
returns uuid
language plpgsql
security definer
set search_path to ''
as $$
declare
  v_id uuid;
begin
  if not exists (
    select 1 from public.users u
    where u.auth_user_id = auth.uid() and u.user_id = '8000'
      and u.role = 'admin' and u.is_active is true
  ) then
    raise exception 'Forbidden' using errcode = '42501';
  end if;

  p_name := btrim(p_name);
  p_phone := btrim(p_phone);
  p_email := btrim(p_email);
  if p_name is null or length(p_name) not between 1 and 120
     or p_phone is null or length(p_phone) > 40
     or p_phone !~ '^[+0-9() -]+$'
     or length(regexp_replace(p_phone, '[^0-9]', '', 'g')) not between 7 and 15
     or p_email is null or length(p_email) > 254
     or p_email !~ '^[^[:space:]@?&#,;]+@[^[:space:]@?&#,;]+\.[^[:space:]@?&#,;]+$'
     or p_active is null then
    raise exception 'Invalid marketing profile' using errcode = '22023';
  end if;

  if p_id is null then
    insert into stem_catalog.marketing_profiles(name, phone, email, active)
    values (p_name, p_phone, p_email, p_active)
    returning id into v_id;
  else
    update stem_catalog.marketing_profiles
    set name = p_name, phone = p_phone, email = p_email, active = p_active
    where id = p_id
    returning id into v_id;
    if not found then
      raise exception 'Marketing profile not found' using errcode = 'P0002';
    end if;
  end if;
  return v_id;
end;
$$;

revoke all on function public.stem_catalog_marketing_admin() from public, anon;
grant execute on function public.stem_catalog_marketing_admin() to authenticated;
revoke all on function public.stem_catalog_save_marketing_profile(uuid,text,text,text,boolean)
  from public, anon;
grant execute on function public.stem_catalog_save_marketing_profile(uuid,text,text,text,boolean)
  to authenticated;

commit;
