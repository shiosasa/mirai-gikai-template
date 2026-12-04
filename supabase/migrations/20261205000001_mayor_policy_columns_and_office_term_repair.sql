-- 1. 首長の基本方針・施策項目の直接入力用カラムを追加する
ALTER TABLE public.mayor_profile
  ADD COLUMN IF NOT EXISTS policy_motto text,
  ADD COLUMN IF NOT EXISTS policy_heading text,
  ADD COLUMN IF NOT EXISTS policy_pillars text[];

-- 2. 現職(is_current = true)だが有効な任期レコード(office_terms)が未登録の人物でも
--    begin（就任・再就任）で初期任期を修復登録できるようにする
CREATE OR REPLACE FUNCTION public.change_office_term(
  p_role text,
  p_person_id text,
  p_action text,
  p_expected_term bigint,
  p_started_on date,
  p_ended_on date,
  p_successor_id text,
  p_seat_number integer,
  p_term_number integer,
  p_source_url text
) RETURNS bigint
    LANGUAGE plpgsql
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare
  active public.office_terms;
  new_term bigint;
  target_id text;
  target_name text;
  target_current boolean;
  snapshot record;
begin
  if p_role not in ('mayor', 'councillor') or
     p_action not in ('begin', 'retire', 'renew', 'replace', 'confirm-start') then
    raise exception 'Unsupported office operation';
  end if;
  -- Serialize switches and seat assignments, including first appointments.
  perform pg_advisory_xact_lock(611060900);
  if p_source_url is null or p_source_url !~ '^https?://' or length(p_source_url) > 2000 then
    raise exception 'Official source URL required';
  end if;
  if p_role = 'mayor' then
    select name, coalesce(is_current, false) into target_name, target_current
    from public.mayor_profile where id = p_person_id::bigint for update;
  else
    select name, is_current into target_name, target_current
    from public.politicians where id = p_person_id::uuid for update;
  end if;
  if not found or target_name is null or target_name = '欠番' then
    raise exception 'Person not found';
  end if;
  select * into active from public.office_terms
  where role = p_role and ended_on is null and
    (case when p_role = 'mayor' then mayor_id::text else politician_id::text end) = p_person_id
  for update;
  if active.id is distinct from p_expected_term or
     ((p_action <> 'begin' or active.id is not null) and
      target_current is distinct from (active.id is not null)) then
    raise exception 'Office state changed; reload before saving';
  end if;
  if p_action = 'begin' and active.id is not null then
    raise exception 'Person already holds office';
  elsif p_action <> 'begin' and active.id is null then
    raise exception 'No current term to close';
  end if;
  if p_action = 'confirm-start' then
    if active.started_on is not null or p_started_on is null or
      p_started_on > (now() at time zone 'Asia/Tokyo')::date then
      raise exception 'Only an unconfirmed appointment date can be confirmed';
    end if;
    if exists(select 1 from public.office_terms t where t.id <> active.id
      and (case when p_role = 'mayor' then t.role = 'mayor'
        else t.politician_id::text = p_person_id end)
      and (t.ended_on is null or t.ended_on >= p_started_on)) then
      raise exception 'Appointment overlaps a recorded term';
    end if;
    update public.office_terms set started_on = p_started_on, source_url = p_source_url
    where id = active.id;
    if p_role = 'mayor' then
      update public.mayor_profile set start_date = p_started_on where id = p_person_id::bigint;
    end if;
    return active.id;
  end if;
  if p_action <> 'begin' then
    if p_ended_on is null or p_ended_on > (now() at time zone 'Asia/Tokyo')::date
      or (active.started_on is not null and p_ended_on < active.started_on) then
      raise exception 'Invalid retirement date';
    end if;
    if p_role = 'councillor' then
      select * into snapshot from public.politicians where id = p_person_id::uuid;
      update public.office_terms set ended_on = p_ended_on, ended_source_url = p_source_url,
        seat_number = snapshot.number, faction = snapshot.faction,
        standing_committee = snapshot.standing_committee,
        special_committee = snapshot.special_committee
      where id = active.id;
      update public.politicians set is_current = false where id = p_person_id::uuid;
    else
      update public.office_terms set ended_on = p_ended_on, ended_source_url = p_source_url where id = active.id;
      update public.mayor_profile set is_current = false, end_date = p_ended_on
      where id = p_person_id::bigint;
    end if;
  end if;
  if p_action = 'retire' then
    return active.id;
  end if;
  if p_started_on is null or p_started_on > (now() at time zone 'Asia/Tokyo')::date
    or (p_action <> 'begin' and p_started_on <= p_ended_on)
    or p_term_number is null or p_term_number < 1 then
    raise exception 'Invalid appointment date or term number';
  end if;
  target_id := case when p_action = 'replace' then p_successor_id else p_person_id end;
  if target_id is null or (p_action = 'replace' and target_id = p_person_id) then
    raise exception 'Select a different successor';
  end if;
  if p_role = 'mayor' then
    select name, coalesce(is_current, false) into target_name, target_current
    from public.mayor_profile where id = target_id::bigint for update;
  else
    select name, is_current into target_name, target_current
    from public.politicians where id = target_id::uuid for update;
  end if;
  if not found or target_name is null or target_name = '欠番' or
     (p_action <> 'begin' and target_current) then
    raise exception 'Successor not found or already current';
  end if;
  if exists (
    select 1 from public.office_terms t where
      (case when p_role = 'mayor' then t.role = 'mayor'
       else t.politician_id::text = target_id end)
      and (t.ended_on is null or t.ended_on >= p_started_on)
  ) then
    raise exception 'Appointment overlaps a recorded term';
  end if;
  if exists(select 1 from public.office_terms t where t.role = p_role
    and (case when p_role = 'mayor' then t.mayor_id::text else t.politician_id::text end) = target_id
    and t.term_number >= p_term_number) then
    raise exception 'Term number must be greater than previous recorded terms';
  end if;
  if p_role = 'mayor' then
    insert into public.office_terms(role, mayor_id, started_on, term_number, source_url)
    values ('mayor', target_id::bigint, p_started_on, p_term_number, p_source_url)
    returning id into new_term;
    update public.mayor_profile set is_current = true, start_date = p_started_on,
      end_date = null, term_number = p_term_number where id = target_id::bigint;
  else
    if p_seat_number is null or p_seat_number < 1 then
      raise exception 'Seat number required';
    end if;
    if exists(select 1 from public.office_terms t where t.role = 'councillor'
      and t.seat_number = p_seat_number and
      (t.ended_on is null or t.ended_on >= p_started_on)) then
      raise exception 'Seat overlaps a recorded term';
    end if;
    select * into snapshot from public.politicians where id = target_id::uuid;
    insert into public.office_terms(role, politician_id, started_on, term_number,
      seat_number, faction, standing_committee, special_committee, source_url)
    values ('councillor', target_id::uuid, p_started_on, p_term_number,
      p_seat_number, snapshot.faction, snapshot.standing_committee,
      snapshot.special_committee, p_source_url)
    returning id into new_term;
    update public.politicians set is_current = true, number = p_seat_number
    where id = target_id::uuid;
  end if;
  return new_term;
end;
$$;
