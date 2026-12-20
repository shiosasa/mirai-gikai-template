-- ============================================================
-- 初期スキーマ（新規データベース向けに統合したマイグレーション）
--
-- 旧マイグレーション（89本）の最終結果を1本にまとめたものです。
-- 新しい Supabase プロジェクトにはこのファイルだけを適用してください。
--   npx supabase db push        （リモート）
--   pnpm db:reset               （ローカル）
--
-- ルール:
--   * すべてのテーブルで RLS を有効化し、ポリシーは定義しません（デフォルト全拒否）。
--     データアクセスは Service Role Key（createAdminClient）経由で行い、
--     認可はアプリケーション層で行います。
--   * 自治体固有のデータは含みません。
-- ============================================================

-- 関数本体の検証は、参照先テーブルの作成後に行われるようスキップする
set check_function_bodies = false;

CREATE TYPE public.article_category_enum AS ENUM (
    'childcare_education',
    'safety_disaster',
    'community_living',
    'governance_election'
);

CREATE TYPE public.bill_publish_status AS ENUM (
    'draft',
    'published',
    'coming_soon'
);

COMMENT ON TYPE public.bill_publish_status IS 'ENUM type for bill publication status';

CREATE TYPE public.bill_status_enum AS ENUM (
    'preparing',
    'submitted',
    'in_committee',
    'plenary_session',
    'approved',
    'rejected',
    'adopted',
    'partially_adopted',
    'reported'
);

CREATE TYPE public.difficulty_level_enum AS ENUM (
    'normal',
    'hard'
);

CREATE TYPE public.interview_config_status_enum AS ENUM (
    'public',
    'closed'
);

CREATE TYPE public.interview_mode_enum AS ENUM (
    'loop',
    'bulk'
);

CREATE TYPE public.interview_report_role_enum AS ENUM (
    'subject_expert',
    'work_related',
    'daily_life_affected',
    'general_citizen'
);

COMMENT ON TYPE public.interview_report_role_enum IS 'インタビュー対象者の役割・属性を表すENUM型';

CREATE TYPE public.interview_role_enum AS ENUM (
    'assistant',
    'user'
);

CREATE TYPE public.stance_type_enum AS ENUM (
    'for',
    'against',
    'neutral',
    'conditional_for',
    'conditional_against',
    'considering',
    'continued_deliberation'
);

CREATE FUNCTION public.change_office_term(p_role text, p_person_id text, p_action text, p_expected_term bigint, p_started_on date, p_ended_on date, p_successor_id text, p_seat_number integer, p_term_number integer, p_source_url text) RETURNS bigint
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
     target_current is distinct from (active.id is not null) then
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
  if not found or target_name is null or target_name = '欠番' or target_current then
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

CREATE FUNCTION public.count_reactions_by_report_ids(report_ids uuid[]) RETURNS TABLE(interview_report_id uuid, reaction_type text, cnt bigint)
    LANGUAGE sql STABLE
    AS $$
  select
    r.interview_report_id,
    r.reaction_type,
    count(*) as cnt
  from report_reactions r
  where r.interview_report_id = any(report_ids)
  group by r.interview_report_id, r.reaction_type;
$$;

CREATE FUNCTION public.create_admin_topic_content(content_input jsonb) RETURNS uuid
    LANGUAGE plpgsql
    SET search_path TO ''
    AS $$
declare
  proposal_id_new bigint;
  article_id_new uuid := gen_random_uuid();
  interview_id_new uuid := gen_random_uuid();
  initial_updated_at timestamptz;
begin
  if coalesce(btrim(content_input->>'title'), '') = '' then
    raise exception 'タイトルを入力してください。';
  end if;
  insert into public.proposals(title)
    values(content_input->>'title') returning id into proposal_id_new;
  insert into public.bills(id, name, source, status, publish_status)
    values(interview_id_new, content_input->>'title', 'topic', 'preparing', 'draft');
  insert into public.bill_articles(
    id, bill_id, proposal_id, interview_bill_id, title, category,
    status_label, status_class, summary_line_1, summary_line_2, summary_line_3,
    details, reason, point_1, point_2, point_3, target_audience,
    positive_voice, cautious_voice, publish_status, first_published_at, updated_at
  ) values (
    article_id_new, proposal_id_new, proposal_id_new, interview_id_new,
    content_input->>'title', (content_input->>'category')::public.article_category_enum,
    '', '', '', '', '', '', '', '', '', '', '', '', '', 'draft', null, clock_timestamp()
  ) returning updated_at into initial_updated_at;
  perform public.save_admin_topic_with_sources(
    article_id_new, initial_updated_at, content_input
  );
  return article_id_new;
end;
$$;

CREATE FUNCTION public.get_admin_users() RETURNS TABLE(id uuid, email text, created_at timestamp with time zone, last_sign_in_at timestamp with time zone)
    LANGUAGE sql SECURITY DEFINER
    SET search_path TO ''
    AS $$
  SELECT u.id, u.email, u.created_at, u.last_sign_in_at
  FROM auth.users u
  WHERE u.raw_app_meta_data->'roles' ? 'admin'
  ORDER BY u.created_at DESC;
$$;

CREATE FUNCTION public.get_interview_message_counts(session_ids uuid[]) RETURNS TABLE(interview_session_id uuid, message_count bigint)
    LANGUAGE plpgsql STABLE
    AS $$
BEGIN
  RETURN QUERY
  SELECT
    im.interview_session_id,
    COUNT(*)::BIGINT AS message_count
  FROM interview_messages im
  WHERE im.interview_session_id = ANY(session_ids)
  GROUP BY im.interview_session_id;
END;
$$;

CREATE FUNCTION public.is_admin() RETURNS boolean
    LANGUAGE plpgsql SECURITY DEFINER
    AS $$
BEGIN
  RETURN (
    EXISTS (
      SELECT 1
      FROM auth.users
      WHERE id = auth.uid()
      AND raw_app_meta_data->>'roles' LIKE '%admin%'
    )
  );
END;
$$;

CREATE FUNCTION public.is_content_public(content_type text, content jsonb) RETURNS boolean
    LANGUAGE sql IMMUTABLE
    SET search_path TO ''
    AS $$
  select coalesce(case content_type
    when 'bill_articles' then content->>'publish_status' = 'published'
    when 'bills' then content->>'publish_status' = 'published'
    when 'committee_meetings' then content->>'publish_status' = 'published'
    when 'general_questions' then content->>'publish_status' = 'published'
    when 'press_conferences' then content->>'status' = 'published'
    when 'politician_speech_highlights' then (content->>'is_published')::boolean
    when 'site_information' then (content->>'is_published')::boolean
    when 'interview_report' then
      (content->>'is_public_by_admin')::boolean and
      (content->>'is_public_by_user')::boolean
    when 'meeting_sessions' then
      nullif(btrim(content->>'content'), '') is not null or
      nullif(btrim(content->>'summary'), '') is not null or
      nullif(btrim(content->>'detailed_summary'), '') is not null
    when 'meetings' then
      nullif(btrim(content->>'mayor_proposal_summary'), '') is not null or
      nullif(btrim(content->>'mayor_proposal_text'), '') is not null
    else false
  end, false);
$$;

CREATE FUNCTION public.preserve_topic_voice_first_publication() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO ''
    AS $$
begin
  if tg_op = 'UPDATE' then
    new.topic_voice_first_featured_at := old.topic_voice_first_featured_at;
  else
    new.topic_voice_first_featured_at := null;
  end if;
  if new.topic_voice_first_featured_at is null
    and new.topic_voice_featured_at is not null
    and new.is_public_by_admin and new.is_public_by_user then
    new.topic_voice_first_featured_at := now();
  end if;
  return new;
end;
$$;

CREATE FUNCTION public.record_content_publication() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO ''
    AS $$
declare
  content jsonb;
  visible boolean;
  publication_time timestamptz;
begin
  if tg_op = 'DELETE' then
    update public.content_publications
      set is_public = false,
        first_published_at = case
          when first_published_at > now() then null
          else first_published_at
        end
      where content_type = tg_table_name and content_id = old.id::text;
    return old;
  end if;

  content := to_jsonb(new);
  visible := public.is_content_public(tg_table_name, content);
  if visible then
    publication_time := case
      when tg_table_name = 'site_information'
        then greatest(now(), (content->>'published_at')::timestamptz)
      else now()
    end;
  end if;

  insert into public.content_publications as history (
    content_type, content_id, first_published_at, is_public
  ) values (tg_table_name, new.id::text, publication_time, visible)
  on conflict (content_type, content_id) do update set
    is_public = excluded.is_public,
    first_published_at = case
      when history.historical_date_unknown then null
      -- A future scheduled announcement has not yet been published.
      when history.first_published_at is null
        or history.first_published_at > now()
        then excluded.first_published_at
      else history.first_published_at
    end;
  return new;
end;
$$;

CREATE FUNCTION public.record_topic_publication() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO ''
    AS $$
begin
  if new.publish_status = 'published' and new.first_published_at is null then
    new.first_published_at := now();
    update public.proposals
    set published_date = (new.first_published_at at time zone 'Asia/Tokyo')::date
    where id = new.bill_id;
    if not found then
      raise exception 'Topic proposal does not exist';
    end if;
  end if;
  return new;
end;
$$;

CREATE FUNCTION public.save_admin_homepage_content(content_input jsonb, expected_revision integer) RETURNS integer
    LANGUAGE plpgsql
    SET search_path TO ''
    AS $$
declare
  saved_revision integer;
begin
  if expected_revision is null or expected_revision < 0
    or jsonb_typeof(content_input) is distinct from 'object' then
    raise exception 'トップページの保存形式が不正です。';
  end if;
  if expected_revision = 0 then
    insert into public.homepage_content (id, content, revision)
    values (true, content_input, 1)
    on conflict (id) do nothing
    returning revision into saved_revision;
  else
    update public.homepage_content
    set content = content_input, revision = revision + 1, updated_at = clock_timestamp()
    where id and revision = expected_revision
    returning revision into saved_revision;
  end if;
  if saved_revision is null then
    raise exception '他の画面で更新されています。再読み込みして変更内容を確認してください。';
  end if;
  return saved_revision;
end;
$$;

CREATE FUNCTION public.save_admin_topic_content(article_id uuid, expected_updated_at timestamp with time zone, content_input jsonb) RETURNS void
    LANGUAGE plpgsql
    SET search_path TO ''
    AS $_$
declare
  link jsonb;
  links jsonb := content_input->'related_links';
begin
  if content_input ? 'related_links' then
    if jsonb_typeof(links) is distinct from 'array' then
      raise exception '関連リンクの形式が不正です。';
    end if;
    for link in select value from jsonb_array_elements(links)
    loop
      if jsonb_typeof(link->'label') is distinct from 'string'
        or jsonb_typeof(link->'url') is distinct from 'string'
        or length(link->>'label') > 200
        or length(link->>'url') > 4000
        or (link->>'url') !~ '^https?://[^/[:space:]@?#]+([/?#][^[:space:]]*)?$' then
        raise exception '関連リンクの表示名とhttp(s)のURLを確認してください。';
      end if;
    end loop;
    -- Keep old readers compatible with the first related link.
    content_input := content_input || jsonb_build_object(
      'link_label', coalesce(links->0->>'label', ''),
      'link_url', coalesce(links->0->>'url', '')
    );
  end if;
  perform public.save_admin_topic_content_legacy(
    article_id, expected_updated_at, content_input
  );
  if content_input ? 'related_links' then
    update public.bill_articles set related_links = links where id = article_id;
  end if;
end;
$_$;

CREATE FUNCTION public.save_admin_topic_content_legacy(article_id uuid, expected_updated_at timestamp with time zone, content_input jsonb) RETURNS void
    LANGUAGE plpgsql
    SET search_path TO ''
    AS $$
declare
  current_article public.bill_articles%rowtype;
  linked_interview uuid;
  matches integer;
  category_label text;
begin
  select * into strict current_article from public.bill_articles
    where id = article_id for update;
  if current_article.updated_at is distinct from expected_updated_at then
    raise exception '別の操作で記事が更新されました。再読み込みして確認してください。';
  end if;
  if coalesce(btrim(content_input->>'title'), '') = '' then
    raise exception 'タイトルを入力してください。';
  end if;

  category_label := case content_input->>'category'
    when 'childcare_education' then '子育て・教育'
    when 'safety_disaster' then '安心・安全・防災'
    when 'community_living' then 'まちづくり・暮らし'
    when 'governance_election' then 'まちの仕組み・選挙'
    else null end;
  if category_label is null then raise exception 'カテゴリが不正です。'; end if;

  -- 名前一致による旧リンクも、タイトルを変える前にIDとして固定する。
  linked_interview := current_article.interview_bill_id;
  if linked_interview is null then
    select count(*), (array_agg(id))[1] into matches, linked_interview
      from public.bills where name = current_article.title and source = 'topic';
    if matches > 1 then
      raise exception '同名のインタビューが複数あります。紐づけを確認してください。';
    end if;
  end if;

  perform 1 from public.proposals where id = current_article.bill_id for update;
  if not found then raise exception '元データが見つかりません。'; end if;
  update public.proposals set
      badge = category_label,
      status = content_input->>'status_label',
      "statusClass" = content_input->>'status_class',
      summary1 = content_input->>'summary_line_1',
      summary2 = content_input->>'summary_line_2',
      summary3 = content_input->>'summary_line_3',
      "gikaiDetail" = content_input->>'details',
      reason = content_input->>'reason',
      point1 = content_input->>'point_1',
      point2 = content_input->>'point_2',
      point3 = content_input->>'point_3',
      impact = content_input->>'target_audience',
      pro = content_input->>'positive_voice',
      con = content_input->>'cautious_voice'
  where id = current_article.bill_id;

  update public.bill_articles set
    title = content_input->>'title',
    category = (content_input->>'category')::public.article_category_enum,
    status_label = content_input->>'status_label',
    status_class = content_input->>'status_class',
    summary_line_1 = content_input->>'summary_line_1',
    summary_line_2 = content_input->>'summary_line_2',
    summary_line_3 = content_input->>'summary_line_3',
    details = content_input->>'details',
    reason = content_input->>'reason',
    point_1 = content_input->>'point_1',
    point_2 = content_input->>'point_2',
    point_3 = content_input->>'point_3',
    target_audience = content_input->>'target_audience',
    positive_voice = content_input->>'positive_voice',
    cautious_voice = content_input->>'cautious_voice',
    link_label = nullif(content_input->>'link_label', ''),
    link_url = nullif(content_input->>'link_url', ''),
    decision_date = nullif(content_input->>'decision_date', '')::date,
    interview_bill_id = linked_interview,
    updated_at = clock_timestamp()
  where id = article_id;
end;
$$;

CREATE FUNCTION public.save_admin_topic_with_sources(article_id uuid, expected_updated_at timestamp with time zone, content_input jsonb) RETURNS void
    LANGUAGE plpgsql
    SET search_path TO ''
    AS $$
declare
  reference jsonb;
  source_session record;
  references_input jsonb := content_input->'source_refs';
  validated_references jsonb := '[]'::jsonb;
begin
  if jsonb_typeof(references_input) is distinct from 'array' then
    raise exception '出典は開催日・議案から選択してください。';
  end if;
  for reference in select value from jsonb_array_elements(references_input)
  loop
    select s.*, m.title as meeting_title, m.meeting_type
      into source_session
      from public.meeting_sessions s
      join public.meetings m on m.id = s.meeting_id
      where s.id = (reference->>'session_id')::bigint
        and s.meeting_id = (reference->>'meeting_id')::bigint;
    if not found then
      raise exception '出典の議事録が見つかりません。出典を選び直してください。';
    end if;
    if nullif(reference->>'bill_name', '') is not null
      or nullif(reference->>'bill_number', '') is not null then
      if not exists (
        select 1 from jsonb_array_elements(coalesce(source_session.bills, '[]'::jsonb)) bill
        where bill->>'name' = reference->>'bill_name'
          and nullif(bill->>'number', '') is not distinct from nullif(reference->>'bill_number', '')
      ) then
        raise exception '出典の議案が変更されています。議案を選び直してください。';
      end if;
    end if;
    if coalesce(reference->>'evidence_quote', '') <> '' and
      position((reference->>'evidence_quote') in coalesce(source_session.content, '')) = 0 then
      raise exception '根拠引用が出典の原文と一致しません。';
    end if;
    validated_references := validated_references || jsonb_build_array(
      reference || jsonb_build_object(
        'meeting_type', source_session.meeting_type,
        'meeting_title', coalesce(source_session.meeting_title, ''),
        'session_label', coalesce(source_session.session_title, ''),
        'date', coalesce(source_session.date::text, ''),
        'bill_name', nullif(reference->>'bill_name', ''),
        'bill_number', nullif(reference->>'bill_number', '')
      )
    );
  end loop;

  perform public.save_admin_topic_content(article_id, expected_updated_at, content_input);
  update public.bill_articles set source_refs = validated_references
    where id = article_id;
end;
$$;

CREATE FUNCTION public.set_active_council_session(target_session_id uuid) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
BEGIN
  UPDATE council_sessions
  SET is_active = (id = target_session_id)
  WHERE id IS NOT NULL;
END;
$$;

CREATE FUNCTION public.sync_current_councillor_term() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO 'public', 'pg_temp'
    AS $$
begin
  update public.office_terms set seat_number = new.number, faction = new.faction,
    standing_committee = new.standing_committee, special_committee = new.special_committee
  where politician_id = new.id and ended_on is null;
  return new;
end;
$$;

CREATE FUNCTION public.update_updated_at_column() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;

CREATE TABLE public.bill_articles (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    bill_id bigint NOT NULL,
    proposal_id bigint,
    title text NOT NULL,
    status_label text NOT NULL,
    status_class text NOT NULL,
    category public.article_category_enum NOT NULL,
    summary_line_1 text NOT NULL,
    summary_line_2 text NOT NULL,
    summary_line_3 text NOT NULL,
    details text NOT NULL,
    reason text NOT NULL,
    point_1 text NOT NULL,
    point_2 text NOT NULL,
    point_3 text NOT NULL,
    target_audience text NOT NULL,
    positive_voice text NOT NULL,
    cautious_voice text NOT NULL,
    link_label text,
    link_url text,
    decision_date date,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    source_refs jsonb,
    publish_status text DEFAULT 'draft'::text NOT NULL,
    first_published_at timestamp with time zone,
    interview_bill_id uuid,
    related_links jsonb,
    CONSTRAINT bill_articles_publish_status_check CHECK ((publish_status = ANY (ARRAY['draft'::text, 'published'::text]))),
    CONSTRAINT bill_articles_related_links_check CHECK (((related_links IS NULL) OR (jsonb_typeof(related_links) = 'array'::text)))
);

COMMENT ON TABLE public.bill_articles IS 'GAS版「みらいぎかいっち」の記事情報を管理するテーブル。bills（議案）と 1:1 で紐付く';

COMMENT ON COLUMN public.bill_articles.title IS '[ステータス] + 【議案・条例名】 + キャッチコピー';

COMMENT ON COLUMN public.bill_articles.category IS '記事分類：子育て・教育 / 安心・安全・防災 / まちづくり・暮らし / まちの仕組み・選挙';

COMMENT ON COLUMN public.bill_articles.details IS '経緯や本質的な内容。情報の深さを削らず正確に言語化';

COMMENT ON COLUMN public.bill_articles.reason IS '行政的な背景や経緯を含める';

COMMENT ON COLUMN public.bill_articles.positive_voice IS '賛成・期待の声（地域の言葉を用いたリアルな期待・肯定意見）';

COMMENT ON COLUMN public.bill_articles.cautious_voice IS '慎重・懸念の声（地域の言葉を用いたリアルな懸念・反対意見）';

COMMENT ON COLUMN public.bill_articles.source_refs IS 'トピックス記事の裏付けとなる会議・議案への参照（session_id/meeting_id/meeting_type/meeting_title/session_label/date/bill_number/bill_name/evidence_quote）';

COMMENT ON COLUMN public.bill_articles.interview_bill_id IS 'このトピックのAIインタビュー受け皿となる bills.id（source = topic の行）';

CREATE TABLE public.bill_contents (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    bill_id uuid NOT NULL,
    difficulty_level public.difficulty_level_enum NOT NULL,
    title text NOT NULL,
    summary text NOT NULL,
    content text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);

COMMENT ON TABLE public.bill_contents IS '議案の難易度別コンテンツを管理するテーブル';

COMMENT ON COLUMN public.bill_contents.difficulty_level IS '難易度レベル（normal:ふつう, hard:難しい）';

COMMENT ON COLUMN public.bill_contents.content IS 'Markdown形式の議案内容';

CREATE TABLE public.bill_discussions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    bill_id uuid NOT NULL,
    session_day integer NOT NULL,
    questioner_name text NOT NULL,
    questioner_number text,
    questioner_party text,
    question_summary text,
    question_raw text,
    answerer_role text,
    answerer_name text,
    answer_summary text,
    answer_raw text,
    exchange_count integer DEFAULT 1 NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    politician_id uuid,
    source_url text
);

CREATE TABLE public.bill_votes (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    bill_id uuid NOT NULL,
    bill_number text NOT NULL,
    target_title text NOT NULL,
    meeting text NOT NULL,
    decision_date text NOT NULL,
    source_url text NOT NULL,
    source_page integer DEFAULT 1 NOT NULL,
    scope_note text,
    votes jsonb DEFAULT '[]'::jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE TABLE public.bills (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name text NOT NULL,
    status public.bill_status_enum NOT NULL,
    status_note text,
    published_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    thumbnail_url text,
    publish_status public.bill_publish_status DEFAULT 'draft'::public.bill_publish_status NOT NULL,
    is_featured boolean DEFAULT false NOT NULL,
    share_thumbnail_url text,
    council_session_id uuid,
    committee_id uuid,
    publish_status_order integer GENERATED ALWAYS AS (
CASE publish_status
    WHEN 'draft'::public.bill_publish_status THEN 0
    WHEN 'coming_soon'::public.bill_publish_status THEN 1
    WHEN 'published'::public.bill_publish_status THEN 2
    ELSE NULL::integer
END) STORED,
    bill_number text DEFAULT ''::text NOT NULL,
    status_order integer GENERATED ALWAYS AS (
CASE status
    WHEN 'approved'::public.bill_status_enum THEN 0
    WHEN 'adopted'::public.bill_status_enum THEN 0
    WHEN 'reported'::public.bill_status_enum THEN 0
    WHEN 'partially_adopted'::public.bill_status_enum THEN 1
    WHEN 'rejected'::public.bill_status_enum THEN 2
    WHEN 'plenary_session'::public.bill_status_enum THEN 3
    WHEN 'in_committee'::public.bill_status_enum THEN 4
    WHEN 'submitted'::public.bill_status_enum THEN 5
    WHEN 'preparing'::public.bill_status_enum THEN 6
    ELSE NULL::integer
END) STORED,
    source_url text,
    bill_type text DEFAULT 'bill'::text NOT NULL,
    discussion_overview_points text[] DEFAULT '{}'::text[] NOT NULL,
    source text DEFAULT 'meeting'::text NOT NULL,
    CONSTRAINT bills_bill_type_check CHECK ((bill_type = ANY (ARRAY['bill'::text, 'opinion'::text, 'resolution'::text, 'member_bill'::text]))),
    CONSTRAINT bills_source_check CHECK ((source = ANY (ARRAY['meeting'::text, 'topic'::text])))
);

COMMENT ON TABLE public.bills IS '議案の基本情報を格納するテーブル。コンテンツはbill_contentsテーブルで管理。';

COMMENT ON COLUMN public.bills.status IS '議案のステータス';

COMMENT ON COLUMN public.bills.published_at IS 'サービスでの議案公開日時';

COMMENT ON COLUMN public.bills.thumbnail_url IS 'URL to the bill thumbnail image stored in Supabase Storage';

COMMENT ON COLUMN public.bills.publish_status IS 'Publication status: draft (private) or published (public)';

COMMENT ON COLUMN public.bills.is_featured IS 'Flag to indicate if this bill is featured on the homepage';

COMMENT ON COLUMN public.bills.share_thumbnail_url IS 'URL to the share/Twitter OGP image stored in Supabase Storage';

COMMENT ON COLUMN public.bills.council_session_id IS '紐付けられた国会会期ID';

COMMENT ON COLUMN public.bills.bill_number IS '議案番号（例: 「第1号」「報告第1号」など）。空文字は未設定を示す。';

COMMENT ON COLUMN public.bills.source IS '由来。meeting=議事録(meetings)から作成した議案（/committees/bill-pickups に表示）、topic=トピックス(proposals)のAIインタビュー受け皿（議案一覧には出さない）';

CREATE TABLE public.bills_tags (
    bill_id uuid NOT NULL,
    tag_id uuid NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);

COMMENT ON TABLE public.bills_tags IS 'Junction table for bills and tags relationship';

COMMENT ON COLUMN public.bills_tags.bill_id IS 'Bill ID';

COMMENT ON COLUMN public.bills_tags.tag_id IS 'Tag ID';

CREATE TABLE public.budget_initiatives (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    theme_id uuid NOT NULL,
    title text NOT NULL,
    budget_amount bigint,
    badge text,
    description text,
    sort_order integer DEFAULT 0 NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT budget_initiatives_badge_check CHECK ((badge = ANY (ARRAY['new'::text, 'expanded'::text, 'continued'::text, NULL::text])))
);

CREATE TABLE public.budget_overviews (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    council_session_id uuid NOT NULL,
    department_name text NOT NULL,
    department_slug text NOT NULL,
    direction text,
    total_budget bigint,
    prev_budget bigint,
    source_url text,
    publish_status text DEFAULT 'draft'::text NOT NULL,
    sort_order integer DEFAULT 0 NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT budget_overviews_publish_status_check CHECK ((publish_status = ANY (ARRAY['draft'::text, 'published'::text])))
);

CREATE TABLE public.budget_themes (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    overview_id uuid NOT NULL,
    title text NOT NULL,
    budget_amount bigint,
    ai_summary text,
    sort_order integer DEFAULT 0 NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE public.chat_usage_events (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    session_id text,
    prompt_name text,
    model text NOT NULL,
    input_tokens integer DEFAULT 0 NOT NULL,
    output_tokens integer DEFAULT 0 NOT NULL,
    total_tokens integer DEFAULT 0 NOT NULL,
    cost_usd numeric(12,6) DEFAULT 0 NOT NULL,
    metadata jsonb,
    occurred_at timestamp with time zone DEFAULT now() NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE public.committee_meeting_topics (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    meeting_id uuid NOT NULL,
    topic_order integer NOT NULL,
    title text NOT NULL,
    summary text,
    discussion_summary text,
    speakers jsonb DEFAULT '[]'::jsonb NOT NULL,
    start_voice_no integer,
    end_voice_no integer,
    bill_id uuid,
    budget_overview_id uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE public.committee_meetings (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    committee_id uuid,
    committee_name text NOT NULL,
    committee_slug text NOT NULL,
    meeting_date date NOT NULL,
    title text NOT NULL,
    source_document_id integer NOT NULL,
    source_url text NOT NULL,
    summary text,
    speeches jsonb DEFAULT '[]'::jsonb NOT NULL,
    raw_text text NOT NULL,
    publish_status text DEFAULT 'draft'::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT committee_meetings_publish_status_check CHECK ((publish_status = ANY (ARRAY['draft'::text, 'published'::text])))
);

CREATE TABLE public.committees (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name text NOT NULL,
    description text,
    sort_order integer DEFAULT 0 NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    committee_type text DEFAULT 'standing'::text NOT NULL,
    CONSTRAINT committees_committee_type_check CHECK ((committee_type = ANY (ARRAY['standing'::text, 'special'::text, 'budget'::text, 'audit'::text, 'management'::text])))
);

CREATE TABLE public.content_publications (
    content_type text NOT NULL,
    content_id text NOT NULL,
    first_published_at timestamp with time zone,
    is_public boolean NOT NULL,
    historical_date_unknown boolean DEFAULT false NOT NULL,
    CONSTRAINT content_publications_check CHECK (((NOT historical_date_unknown) OR (first_published_at IS NULL))),
    CONSTRAINT content_publications_content_type_check CHECK ((content_type = ANY (ARRAY['bill_articles'::text, 'bills'::text, 'meeting_sessions'::text, 'committee_meetings'::text, 'politician_speech_highlights'::text, 'press_conferences'::text, 'site_information'::text, 'general_questions'::text, 'meetings'::text, 'interview_report'::text])))
);

CREATE TABLE public.council_sessions (
    id uuid DEFAULT gen_random_uuid() CONSTRAINT diet_sessions_id_not_null NOT NULL,
    name text CONSTRAINT diet_sessions_name_not_null NOT NULL,
    start_date date CONSTRAINT diet_sessions_start_date_not_null NOT NULL,
    end_date date,
    created_at timestamp with time zone DEFAULT now() CONSTRAINT diet_sessions_created_at_not_null NOT NULL,
    updated_at timestamp with time zone DEFAULT now() CONSTRAINT diet_sessions_updated_at_not_null NOT NULL,
    slug text,
    council_url text,
    is_active boolean DEFAULT false CONSTRAINT diet_sessions_is_active_not_null NOT NULL,
    CONSTRAINT end_date_after_start_date CHECK ((end_date >= start_date))
);

COMMENT ON COLUMN public.council_sessions.slug IS 'URL用のスラッグ（例: 219-rinji, 218-jokai）';

COMMENT ON COLUMN public.council_sessions.council_url IS '衆議院の国会議案情報ページURL';

COMMENT ON COLUMN public.council_sessions.is_active IS 'Whether this session is the active one displayed on the top page. Only one session can be active at a time.';

CREATE TABLE public.expert_registrations (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name text NOT NULL,
    affiliation text NOT NULL,
    email text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    user_id uuid NOT NULL
);

COMMENT ON TABLE public.expert_registrations IS '有識者リスト登録情報を管理するテーブル';

COMMENT ON COLUMN public.expert_registrations.name IS '有識者の氏名';

COMMENT ON COLUMN public.expert_registrations.affiliation IS '所属・肩書';

COMMENT ON COLUMN public.expert_registrations.email IS 'メールアドレス';

COMMENT ON COLUMN public.expert_registrations.user_id IS '登録したユーザーのID';

CREATE TABLE public.faction_stances (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    bill_id uuid NOT NULL,
    faction_id uuid NOT NULL,
    type public.stance_type_enum NOT NULL,
    comment text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE public.factions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name text NOT NULL,
    display_name text NOT NULL,
    logo_url text,
    sort_order integer DEFAULT 0 NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    alternative_names text[] DEFAULT '{}'::text[] NOT NULL
);

CREATE TABLE public.general_questions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    council_session_id uuid NOT NULL,
    questioner_name text NOT NULL,
    questioner_party text,
    questioner_number integer,
    session_day integer DEFAULT 1 NOT NULL,
    question_order integer DEFAULT 1 NOT NULL,
    summary text,
    topics jsonb DEFAULT '[]'::jsonb NOT NULL,
    raw_text text,
    source_url text,
    publish_status text DEFAULT 'draft'::text NOT NULL,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    answer_raw_text text,
    politician_id uuid,
    CONSTRAINT general_questions_publish_status_check CHECK ((publish_status = ANY (ARRAY['draft'::text, 'published'::text])))
);

CREATE TABLE public.homepage_content (
    id boolean DEFAULT true NOT NULL,
    content jsonb NOT NULL,
    revision integer NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT homepage_content_content_check CHECK ((jsonb_typeof(content) = 'object'::text)),
    CONSTRAINT homepage_content_id_check CHECK (id),
    CONSTRAINT homepage_content_revision_check CHECK ((revision > 0))
);

CREATE TABLE public.interview_configs (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    bill_id uuid NOT NULL,
    status public.interview_config_status_enum DEFAULT 'closed'::public.interview_config_status_enum NOT NULL,
    themes text[],
    knowledge_source text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    name text NOT NULL,
    mode public.interview_mode_enum DEFAULT 'loop'::public.interview_mode_enum NOT NULL,
    chat_model text,
    estimated_duration integer
);

COMMENT ON TABLE public.interview_configs IS '議案ごとのインタビュー設定を管理するテーブル';

COMMENT ON COLUMN public.interview_configs.bill_id IS '対象議案ID（複数設定可、ただしpublicは1つのみ）';

COMMENT ON COLUMN public.interview_configs.status IS '設定ステータス（public: 公開/有効, closed: 非公開/無効）';

COMMENT ON COLUMN public.interview_configs.themes IS 'テーマの配列';

COMMENT ON COLUMN public.interview_configs.knowledge_source IS '議案のコンテキスト情報';

COMMENT ON COLUMN public.interview_configs.name IS '設定名（識別用）';

COMMENT ON COLUMN public.interview_configs.mode IS 'インタビューモード: loop（逐次深掘り）または bulk（一括深掘り）';

CREATE TABLE public.interview_messages (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    interview_session_id uuid NOT NULL,
    role public.interview_role_enum NOT NULL,
    content text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);

COMMENT ON TABLE public.interview_messages IS 'インタビュー内の質問と回答を保存するテーブル';

COMMENT ON COLUMN public.interview_messages.interview_session_id IS 'インタビューセッションID';

COMMENT ON COLUMN public.interview_messages.role IS 'メッセージの役割（assistant: AIからの質問, user: ユーザーからの回答）';

COMMENT ON COLUMN public.interview_messages.content IS 'メッセージ内容';

CREATE TABLE public.interview_questions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    interview_config_id uuid NOT NULL,
    question text NOT NULL,
    follow_up_guide text,
    quick_replies text[],
    question_order integer NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);

COMMENT ON TABLE public.interview_questions IS '事前定義されたインタビュー質問を管理するテーブル';

COMMENT ON COLUMN public.interview_questions.interview_config_id IS 'インタビュー設定ID';

COMMENT ON COLUMN public.interview_questions.question IS '質問文';

COMMENT ON COLUMN public.interview_questions.follow_up_guide IS '回答後のフォローアップ指針（深掘り方法など）';

COMMENT ON COLUMN public.interview_questions.quick_replies IS 'ユーザーが選択できるクイックリプライ';

COMMENT ON COLUMN public.interview_questions.question_order IS '質問の順序';

CREATE TABLE public.interview_report (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    interview_session_id uuid NOT NULL,
    summary text,
    stance public.stance_type_enum,
    role public.interview_report_role_enum,
    role_description text,
    opinions jsonb,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    is_public_by_admin boolean DEFAULT false NOT NULL,
    scores jsonb,
    total_score integer GENERATED ALWAYS AS (
CASE
    WHEN ((scores IS NOT NULL) AND ((scores ->> 'total'::text) IS NOT NULL) AND ((scores ->> 'total'::text) ~ '^\d+$'::text)) THEN ((scores ->> 'total'::text))::integer
    ELSE NULL::integer
END) STORED,
    role_title text,
    is_public_by_user boolean DEFAULT false NOT NULL,
    topic_voice_featured_at timestamp with time zone,
    municipality_connection text,
    topic_voice_first_featured_at timestamp with time zone,
    CONSTRAINT interview_report_municipality_connection_check CHECK (((municipality_connection IS NULL) OR (municipality_connection = ANY (ARRAY['resident'::text, 'connected'::text, 'other'::text]))))
);

COMMENT ON TABLE public.interview_report IS 'インタビュー結果のレポートを保存するテーブル（AIが自動生成）';

COMMENT ON COLUMN public.interview_report.interview_session_id IS 'インタビューセッションID（1セッション1レポート）';

COMMENT ON COLUMN public.interview_report.summary IS 'インタビュー要約';

COMMENT ON COLUMN public.interview_report.stance IS 'AIが分析したユーザーのスタンス';

COMMENT ON COLUMN public.interview_report.role IS 'AIが推論したユーザーの役割・属性（ENUM型）';

COMMENT ON COLUMN public.interview_report.role_description IS '役割の説明';

COMMENT ON COLUMN public.interview_report.opinions IS '意見の配列 [{title: string, content: string}, ...]';

COMMENT ON COLUMN public.interview_report.is_public_by_admin IS '管理者によるレポートの公開状態（true: 公開, false: 非公開）';

COMMENT ON COLUMN public.interview_report.scores IS 'インタビューの評価スコア（total, clarity, specificity, impact, constructiveness, reasoning）';

COMMENT ON COLUMN public.interview_report.total_score IS '総合スコア（0-100）- scoresから自動生成されるGenerated Column';

COMMENT ON COLUMN public.interview_report.role_title IS 'A short title (10 characters or less) summarizing the user role, e.g., "物流業者", "主婦"';

COMMENT ON COLUMN public.interview_report.is_public_by_user IS 'Whether the user has consented to making their interview report public';

COMMENT ON COLUMN public.interview_report.topic_voice_featured_at IS 'トピックス記事の「みんなの生の声」に採用した日時。NULLは未採用。本人の公開同意(is_public_by_user)と管理者公開(is_public_by_admin)が両方trueの場合のみ掲載する';

COMMENT ON COLUMN public.interview_report.municipality_connection IS '回答者と自治体とのつながり: resident, connected, other';

CREATE TABLE public.interview_sessions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    interview_config_id uuid NOT NULL,
    user_id uuid NOT NULL,
    langfuse_session_id text,
    started_at timestamp with time zone DEFAULT now() NOT NULL,
    completed_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    archived_at timestamp with time zone,
    rating smallint,
    nickname text,
    CONSTRAINT interview_sessions_nickname_check CHECK (((nickname IS NULL) OR (char_length(nickname) <= 24))),
    CONSTRAINT interview_sessions_rating_check CHECK (((rating >= 1) AND (rating <= 5)))
);

COMMENT ON TABLE public.interview_sessions IS 'インタビューセッションを管理するテーブル';

COMMENT ON COLUMN public.interview_sessions.interview_config_id IS 'インタビュー設定ID';

COMMENT ON COLUMN public.interview_sessions.user_id IS 'ユーザーID（匿名認証）';

COMMENT ON COLUMN public.interview_sessions.langfuse_session_id IS 'LangfuseセッションID';

COMMENT ON COLUMN public.interview_sessions.started_at IS '開始日時';

COMMENT ON COLUMN public.interview_sessions.completed_at IS '完了日時';

COMMENT ON COLUMN public.interview_sessions.nickname IS '本人を特定しない任意の表示用ニックネーム';

CREATE TABLE public.mayor_profile (
    id bigint NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    name text,
    name_kana text,
    birth_date text,
    image_url text,
    official_url text,
    is_current boolean,
    start_date date,
    end_date date,
    term_number integer,
    bio text,
    homepage text,
    blog_url text,
    sns_links jsonb
);

ALTER TABLE public.mayor_profile ALTER COLUMN id ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME public.mayor_profile_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);

CREATE VIEW public.meeting_bills WITH (security_invoker='true') AS
 SELECT id,
    name,
    status,
    status_note,
    published_at,
    created_at,
    updated_at,
    thumbnail_url,
    publish_status,
    is_featured,
    share_thumbnail_url,
    council_session_id,
    committee_id,
    publish_status_order,
    bill_number,
    status_order,
    source_url,
    bill_type,
    discussion_overview_points,
    source
   FROM public.bills
  WHERE (source = 'meeting'::text);

COMMENT ON VIEW public.meeting_bills IS '議案（議事録 meetings 由来）。/committees/bill-pickups の議案カード・議案詳細の元データ';

CREATE TABLE public.meeting_sessions (
    id integer NOT NULL,
    meeting_id integer NOT NULL,
    session_title text NOT NULL,
    date date NOT NULL,
    content text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    attendees jsonb,
    bills jsonb,
    summary text,
    decisions text,
    detailed_summary text,
    pdf_url text,
    show_full_text boolean DEFAULT false NOT NULL
);

COMMENT ON COLUMN public.meeting_sessions.attendees IS '出席者情報（chair/vice_chair/members/absent/officials）';

COMMENT ON COLUMN public.meeting_sessions.bills IS '審議された議案・条例のリスト（number/name/description/result）';

ALTER TABLE public.meeting_sessions ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.meeting_sessions_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);

CREATE TABLE public.meetings (
    id integer NOT NULL,
    title text NOT NULL,
    meeting_type text NOT NULL,
    date date NOT NULL,
    term text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    mayor_proposal_text text,
    mayor_proposal_summary text,
    mayor_proposal_source_url text,
    CONSTRAINT meeting_type_check CHECK ((meeting_type = ANY (ARRAY['本会議'::text, '委員会'::text])))
);

COMMENT ON COLUMN public.meetings.mayor_proposal_text IS '市長が議会（定例会等）で述べる「提案理由説明」の本文';

COMMENT ON COLUMN public.meetings.mayor_proposal_summary IS '市長提案理由説明の要約';

COMMENT ON COLUMN public.meetings.mayor_proposal_source_url IS '市長提案理由説明の公式原文URL';

ALTER TABLE public.meetings ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.meetings_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);

CREATE TABLE public.office_terms (
    id bigint NOT NULL,
    role text NOT NULL,
    politician_id uuid,
    mayor_id bigint,
    started_on date,
    ended_on date,
    term_number integer,
    seat_number integer,
    faction text,
    standing_committee text,
    special_committee text,
    source_url text,
    ended_source_url text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT office_terms_check CHECK ((((role = 'mayor'::text) AND (mayor_id IS NOT NULL) AND (politician_id IS NULL)) OR ((role = 'councillor'::text) AND (politician_id IS NOT NULL) AND (mayor_id IS NULL)))),
    CONSTRAINT office_terms_check1 CHECK (((ended_on IS NULL) OR (started_on IS NULL) OR (ended_on >= started_on))),
    CONSTRAINT office_terms_role_check CHECK ((role = ANY (ARRAY['mayor'::text, 'councillor'::text]))),
    CONSTRAINT office_terms_seat_number_check CHECK ((seat_number > 0)),
    CONSTRAINT office_terms_term_number_check CHECK ((term_number > 0))
);

ALTER TABLE public.office_terms ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.office_terms_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);

CREATE TABLE public.politician_committees (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    politician_id uuid NOT NULL,
    committee_id uuid NOT NULL,
    started_on date,
    ended_on date,
    source_url text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT politician_committees_check CHECK (((ended_on IS NULL) OR (started_on IS NULL) OR (ended_on >= started_on)))
);

CREATE TABLE public.politician_factions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    politician_id uuid NOT NULL,
    faction_id uuid NOT NULL,
    started_on date,
    ended_on date,
    source_url text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT politician_factions_check CHECK (((ended_on IS NULL) OR (started_on IS NULL) OR (ended_on >= started_on)))
);

CREATE TABLE public.politician_speech_highlights (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    politician_id uuid NOT NULL,
    meeting_session_id integer NOT NULL,
    title text NOT NULL,
    quote text NOT NULL,
    context text,
    is_published boolean DEFAULT false NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT politician_speech_highlights_context_check CHECK (((context IS NULL) OR (length(TRIM(BOTH FROM context)) > 0))),
    CONSTRAINT politician_speech_highlights_quote_check CHECK ((length(TRIM(BOTH FROM quote)) > 0)),
    CONSTRAINT politician_speech_highlights_title_check CHECK ((length(TRIM(BOTH FROM title)) > 0))
);

CREATE TABLE public.politicians (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    number integer NOT NULL,
    name text NOT NULL,
    name_kana text,
    slug text,
    faction text,
    standing_committee text,
    special_committee text,
    election_count integer,
    birth_date date,
    address text,
    contact text,
    homepage text,
    image_url text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    seat_number integer,
    is_current boolean DEFAULT false NOT NULL,
    blog_url text,
    sns_links jsonb
);

COMMENT ON COLUMN public.politicians.seat_number IS '議席番号（欠番は NULL / レコード無し）';

ALTER TABLE public.politicians ALTER COLUMN number ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME public.politicians_number_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);

CREATE TABLE public.press_conference_items (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    press_conference_id uuid NOT NULL,
    item_type text NOT NULL,
    order_index integer NOT NULL,
    title text NOT NULL,
    summary text,
    created_at timestamp with time zone DEFAULT now(),
    material_url text,
    detail text,
    CONSTRAINT press_conference_items_item_type_check CHECK ((item_type = ANY (ARRAY['announcement'::text, 'qa'::text])))
);

COMMENT ON COLUMN public.press_conference_items.material_url IS '配付資料（PDF等）へのURL。主に announcement で使用。無い場合は null';

COMMENT ON COLUMN public.press_conference_items.detail IS '発表項目の詳しい全文。「詳しく見る」で展開表示。無い場合は null（概要のみ表示）';

CREATE TABLE public.press_conference_turns (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    press_conference_item_id uuid NOT NULL,
    speaker text NOT NULL,
    speaker_name text,
    content text NOT NULL,
    order_index integer NOT NULL,
    created_at timestamp with time zone DEFAULT now(),
    CONSTRAINT press_conference_turns_speaker_check CHECK ((speaker = ANY (ARRAY['governor'::text, 'reporter'::text, 'secretariat'::text])))
);

CREATE TABLE public.press_conferences (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    slug text NOT NULL,
    title text NOT NULL,
    held_at date NOT NULL,
    youtube_url text,
    status text DEFAULT 'draft'::text NOT NULL,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    CONSTRAINT press_conferences_status_check CHECK ((status = ANY (ARRAY['draft'::text, 'structuring'::text, 'review'::text, 'published'::text, 'error'::text])))
);

CREATE TABLE public.preview_tokens (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    bill_id uuid NOT NULL,
    token text NOT NULL,
    expires_at timestamp with time zone NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    created_by text
);

COMMENT ON TABLE public.preview_tokens IS 'Preview tokens for bill access management';

COMMENT ON COLUMN public.preview_tokens.token IS 'Unique preview access token';

COMMENT ON COLUMN public.preview_tokens.expires_at IS 'Token expiration date (30 days)';

CREATE TABLE public.proposals (
    id bigint NOT NULL,
    title text,
    badge text,
    status text,
    "statusClass" text,
    summary1 text,
    summary2 text,
    summary3 text,
    "gikaiDetail" text,
    reason text,
    point1 text,
    point2 text,
    point3 text,
    impact text,
    pro text,
    con text,
    link_label text,
    link_url text,
    giketu_date date,
    published_date date,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);

ALTER TABLE public.proposals ALTER COLUMN id ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME public.proposals_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);

CREATE TABLE public.report_reactions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    interview_report_id uuid NOT NULL,
    user_id uuid NOT NULL,
    reaction_type text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT report_reactions_reaction_type_check CHECK ((reaction_type = ANY (ARRAY['helpful'::text, 'hmm'::text])))
);

CREATE TABLE public.site_information (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    title text NOT NULL,
    body text DEFAULT ''::text NOT NULL,
    published_at timestamp with time zone DEFAULT now() NOT NULL,
    is_published boolean DEFAULT false NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT site_information_title_check CHECK ((length(TRIM(BOTH FROM title)) > 0))
);

CREATE TABLE public.tags (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    label text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    featured_priority integer,
    description text
);

COMMENT ON TABLE public.tags IS 'Master table for tags';

COMMENT ON COLUMN public.tags.label IS 'Tag label (display name)';

COMMENT ON COLUMN public.tags.featured_priority IS 'Featured表示の優先度（数値が小さいほど優先度が高い）。NULLの場合は非表示';

COMMENT ON COLUMN public.tags.description IS 'Tag description text';

CREATE TABLE public.topic_analysis_classifications (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    version_id uuid NOT NULL,
    interview_report_id uuid NOT NULL,
    topic_id uuid NOT NULL,
    opinion_index integer NOT NULL
);

COMMENT ON TABLE public.topic_analysis_classifications IS '意見とトピックの分類（多対多）';

COMMENT ON COLUMN public.topic_analysis_classifications.version_id IS '所属バージョンID';

COMMENT ON COLUMN public.topic_analysis_classifications.interview_report_id IS 'インタビューレポートID';

COMMENT ON COLUMN public.topic_analysis_classifications.topic_id IS 'トピックID';

COMMENT ON COLUMN public.topic_analysis_classifications.opinion_index IS 'レポート内の意見インデックス';

CREATE TABLE public.topic_analysis_topics (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    version_id uuid NOT NULL,
    name text NOT NULL,
    description_md text NOT NULL,
    representative_opinions jsonb DEFAULT '[]'::jsonb NOT NULL,
    sort_order integer DEFAULT 0 NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);

COMMENT ON TABLE public.topic_analysis_topics IS 'トピック解析で抽出されたトピック';

COMMENT ON COLUMN public.topic_analysis_topics.version_id IS '所属バージョンID';

COMMENT ON COLUMN public.topic_analysis_topics.name IS 'トピック名';

COMMENT ON COLUMN public.topic_analysis_topics.description_md IS 'トピックの説明文（markdown形式）';

COMMENT ON COLUMN public.topic_analysis_topics.representative_opinions IS '代表的な意見（JSON配列、最大5件）';

COMMENT ON COLUMN public.topic_analysis_topics.sort_order IS '表示順';

CREATE TABLE public.topic_analysis_versions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    bill_id uuid NOT NULL,
    version integer NOT NULL,
    status text DEFAULT 'pending'::text NOT NULL,
    summary_md text,
    intermediate_results jsonb,
    error_message text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    current_step text,
    started_at timestamp with time zone,
    completed_at timestamp with time zone,
    phase_data jsonb,
    CONSTRAINT topic_analysis_versions_status_check CHECK ((status = ANY (ARRAY['pending'::text, 'running'::text, 'completed'::text, 'failed'::text])))
);

COMMENT ON TABLE public.topic_analysis_versions IS 'トピック解析のバージョン管理';

COMMENT ON COLUMN public.topic_analysis_versions.bill_id IS '対象議案ID';

COMMENT ON COLUMN public.topic_analysis_versions.version IS 'バージョン番号（議案ごとにインクリメント）';

COMMENT ON COLUMN public.topic_analysis_versions.status IS '解析ステータス: pending, running, completed, failed';

COMMENT ON COLUMN public.topic_analysis_versions.summary_md IS '全体サマリ（markdown形式）';

COMMENT ON COLUMN public.topic_analysis_versions.intermediate_results IS '中間結果（デバッグ・参照用）';

COMMENT ON COLUMN public.topic_analysis_versions.error_message IS 'エラー時のメッセージ';

CREATE VIEW public.topic_interview_bills WITH (security_invoker='true') AS
 SELECT id,
    name,
    status,
    status_note,
    published_at,
    created_at,
    updated_at,
    thumbnail_url,
    publish_status,
    is_featured,
    share_thumbnail_url,
    council_session_id,
    committee_id,
    publish_status_order,
    bill_number,
    status_order,
    source_url,
    bill_type,
    discussion_overview_points,
    source
   FROM public.bills
  WHERE (source = 'topic'::text);

COMMENT ON VIEW public.topic_interview_bills IS 'トピックス（proposals / bill_articles）のAIインタビュー受け皿。議案ではない';

ALTER TABLE ONLY public.bill_articles
    ADD CONSTRAINT bill_articles_bill_id_key UNIQUE (bill_id);

ALTER TABLE ONLY public.bill_articles
    ADD CONSTRAINT bill_articles_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.bill_contents
    ADD CONSTRAINT bill_contents_bill_id_difficulty_level_key UNIQUE (bill_id, difficulty_level);

ALTER TABLE ONLY public.bill_contents
    ADD CONSTRAINT bill_contents_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.bill_discussions
    ADD CONSTRAINT bill_discussions_bill_id_questioner_name_key UNIQUE (bill_id, questioner_name);

ALTER TABLE ONLY public.bill_discussions
    ADD CONSTRAINT bill_discussions_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.bill_votes
    ADD CONSTRAINT bill_votes_bill_id_key UNIQUE (bill_id);

ALTER TABLE ONLY public.bill_votes
    ADD CONSTRAINT bill_votes_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.bills
    ADD CONSTRAINT bills_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.bills_tags
    ADD CONSTRAINT bills_tags_pkey PRIMARY KEY (bill_id, tag_id);

ALTER TABLE ONLY public.budget_initiatives
    ADD CONSTRAINT budget_initiatives_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.budget_overviews
    ADD CONSTRAINT budget_overviews_council_session_id_department_slug_key UNIQUE (council_session_id, department_slug);

ALTER TABLE ONLY public.budget_overviews
    ADD CONSTRAINT budget_overviews_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.budget_themes
    ADD CONSTRAINT budget_themes_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.chat_usage_events
    ADD CONSTRAINT chat_usage_events_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.committee_meeting_topics
    ADD CONSTRAINT committee_meeting_topics_meeting_id_topic_order_key UNIQUE (meeting_id, topic_order);

ALTER TABLE ONLY public.committee_meeting_topics
    ADD CONSTRAINT committee_meeting_topics_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.committee_meetings
    ADD CONSTRAINT committee_meetings_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.committee_meetings
    ADD CONSTRAINT committee_meetings_source_document_id_key UNIQUE (source_document_id);

ALTER TABLE ONLY public.committees
    ADD CONSTRAINT committees_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.content_publications
    ADD CONSTRAINT content_publications_pkey PRIMARY KEY (content_type, content_id);

ALTER TABLE ONLY public.council_sessions
    ADD CONSTRAINT diet_sessions_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.council_sessions
    ADD CONSTRAINT diet_sessions_slug_key UNIQUE (slug);

ALTER TABLE ONLY public.expert_registrations
    ADD CONSTRAINT expert_registrations_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.faction_stances
    ADD CONSTRAINT faction_stances_bill_id_faction_id_key UNIQUE (bill_id, faction_id);

ALTER TABLE ONLY public.faction_stances
    ADD CONSTRAINT faction_stances_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.factions
    ADD CONSTRAINT factions_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.general_questions
    ADD CONSTRAINT general_questions_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.homepage_content
    ADD CONSTRAINT homepage_content_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.interview_configs
    ADD CONSTRAINT interview_configs_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.interview_messages
    ADD CONSTRAINT interview_messages_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.interview_questions
    ADD CONSTRAINT interview_questions_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.interview_report
    ADD CONSTRAINT interview_report_interview_session_id_key UNIQUE (interview_session_id);

ALTER TABLE ONLY public.interview_report
    ADD CONSTRAINT interview_report_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.interview_sessions
    ADD CONSTRAINT interview_sessions_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.mayor_profile
    ADD CONSTRAINT mayor_profile_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.meeting_sessions
    ADD CONSTRAINT meeting_sessions_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.meetings
    ADD CONSTRAINT meetings_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.office_terms
    ADD CONSTRAINT office_terms_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.politician_committees
    ADD CONSTRAINT politician_committees_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.politician_committees
    ADD CONSTRAINT politician_committees_politician_id_committee_id_started_on_key UNIQUE (politician_id, committee_id, started_on);

ALTER TABLE ONLY public.politician_factions
    ADD CONSTRAINT politician_factions_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.politician_speech_highlights
    ADD CONSTRAINT politician_speech_highlights_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.politicians
    ADD CONSTRAINT politicians_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.press_conference_items
    ADD CONSTRAINT press_conference_items_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.press_conference_turns
    ADD CONSTRAINT press_conference_turns_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.press_conferences
    ADD CONSTRAINT press_conferences_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.press_conferences
    ADD CONSTRAINT press_conferences_slug_key UNIQUE (slug);

ALTER TABLE ONLY public.preview_tokens
    ADD CONSTRAINT preview_tokens_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.preview_tokens
    ADD CONSTRAINT preview_tokens_token_key UNIQUE (token);

ALTER TABLE ONLY public.proposals
    ADD CONSTRAINT proposals_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.report_reactions
    ADD CONSTRAINT report_reactions_interview_report_id_user_id_key UNIQUE (interview_report_id, user_id);

ALTER TABLE ONLY public.report_reactions
    ADD CONSTRAINT report_reactions_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.site_information
    ADD CONSTRAINT site_information_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.tags
    ADD CONSTRAINT tags_label_key UNIQUE (label);

ALTER TABLE ONLY public.tags
    ADD CONSTRAINT tags_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.topic_analysis_classifications
    ADD CONSTRAINT topic_analysis_classification_version_id_interview_report_i_key UNIQUE (version_id, interview_report_id, topic_id, opinion_index);

ALTER TABLE ONLY public.topic_analysis_classifications
    ADD CONSTRAINT topic_analysis_classifications_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.topic_analysis_topics
    ADD CONSTRAINT topic_analysis_topics_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.topic_analysis_versions
    ADD CONSTRAINT topic_analysis_versions_bill_id_version_key UNIQUE (bill_id, version);

ALTER TABLE ONLY public.topic_analysis_versions
    ADD CONSTRAINT topic_analysis_versions_pkey PRIMARY KEY (id);

CREATE INDEX bill_discussions_bill_id_idx ON public.bill_discussions USING btree (bill_id);

CREATE INDEX bill_discussions_politician_id_idx ON public.bill_discussions USING btree (politician_id);

CREATE UNIQUE INDEX bills_session_number_type_unique ON public.bills USING btree (council_session_id, bill_number, bill_type) WHERE (bill_number <> ''::text);

CREATE INDEX chat_usage_events_user_id_occurred_at_idx ON public.chat_usage_events USING btree (user_id, occurred_at);

CREATE INDEX committee_meeting_topics_bill_id_idx ON public.committee_meeting_topics USING btree (bill_id);

CREATE INDEX committee_meeting_topics_budget_overview_id_idx ON public.committee_meeting_topics USING btree (budget_overview_id);

CREATE INDEX committee_meeting_topics_meeting_id_idx ON public.committee_meeting_topics USING btree (meeting_id);

CREATE INDEX committee_meetings_committee_id_idx ON public.committee_meetings USING btree (committee_id);

CREATE INDEX committee_meetings_slug_date_idx ON public.committee_meetings USING btree (committee_slug, meeting_date DESC);

CREATE INDEX content_publications_recent ON public.content_publications USING btree (first_published_at) WHERE (is_public AND (first_published_at IS NOT NULL));

CREATE INDEX general_questions_council_session_id_session_day_question_o_idx ON public.general_questions USING btree (council_session_id, session_day, question_order);

CREATE INDEX general_questions_politician_id_idx ON public.general_questions USING btree (politician_id);

CREATE INDEX general_questions_publish_status_idx ON public.general_questions USING btree (publish_status);

CREATE INDEX idx_bill_articles_bill_id ON public.bill_articles USING btree (bill_id);

CREATE INDEX idx_bill_articles_category ON public.bill_articles USING btree (category);

CREATE INDEX idx_bill_articles_created_at ON public.bill_articles USING btree (created_at DESC);

CREATE INDEX idx_bill_articles_interview_bill_id ON public.bill_articles USING btree (interview_bill_id);

CREATE INDEX idx_bill_contents_bill_id ON public.bill_contents USING btree (bill_id);

CREATE INDEX idx_bill_contents_difficulty ON public.bill_contents USING btree (difficulty_level);

CREATE INDEX idx_bill_votes_bill_id ON public.bill_votes USING btree (bill_id);

CREATE INDEX idx_bills_committee_id ON public.bills USING btree (committee_id);

CREATE INDEX idx_bills_council_session_id ON public.bills USING btree (council_session_id);

CREATE INDEX idx_bills_is_featured ON public.bills USING btree (is_featured) WHERE (is_featured = true);

CREATE INDEX idx_bills_publish_status ON public.bills USING btree (publish_status);

CREATE INDEX idx_bills_publish_status_order ON public.bills USING btree (publish_status_order);

CREATE INDEX idx_bills_published_at ON public.bills USING btree (published_at DESC);

CREATE INDEX idx_bills_status ON public.bills USING btree (status);

CREATE INDEX idx_bills_status_order ON public.bills USING btree (status_order);

CREATE INDEX idx_council_sessions_date_range ON public.council_sessions USING btree (start_date, end_date);

CREATE INDEX idx_diet_sessions_slug ON public.council_sessions USING btree (slug);

CREATE UNIQUE INDEX idx_expert_registrations_email ON public.expert_registrations USING btree (email);

CREATE UNIQUE INDEX idx_expert_registrations_user_id ON public.expert_registrations USING btree (user_id);

CREATE INDEX idx_faction_stances_bill_id ON public.faction_stances USING btree (bill_id);

CREATE INDEX idx_faction_stances_faction_id ON public.faction_stances USING btree (faction_id);

CREATE INDEX idx_interview_configs_bill_id ON public.interview_configs USING btree (bill_id);

CREATE UNIQUE INDEX idx_interview_configs_bill_public ON public.interview_configs USING btree (bill_id) WHERE (status = 'public'::public.interview_config_status_enum);

CREATE INDEX idx_interview_configs_status ON public.interview_configs USING btree (status);

CREATE INDEX idx_interview_messages_session_created ON public.interview_messages USING btree (interview_session_id, created_at);

CREATE INDEX idx_interview_messages_session_id ON public.interview_messages USING btree (interview_session_id);

CREATE INDEX idx_interview_questions_config_id ON public.interview_questions USING btree (interview_config_id);

CREATE INDEX idx_interview_questions_config_order ON public.interview_questions USING btree (interview_config_id, question_order);

CREATE INDEX idx_interview_report_is_public_by_admin ON public.interview_report USING btree (is_public_by_admin);

CREATE INDEX idx_interview_report_topic_voice_featured_at ON public.interview_report USING btree (topic_voice_featured_at) WHERE (topic_voice_featured_at IS NOT NULL);

CREATE INDEX idx_interview_report_total_score ON public.interview_report USING btree (total_score DESC NULLS LAST);

CREATE INDEX idx_interview_sessions_config_id ON public.interview_sessions USING btree (interview_config_id);

CREATE INDEX idx_interview_sessions_config_user ON public.interview_sessions USING btree (interview_config_id, user_id);

CREATE INDEX idx_interview_sessions_started_at ON public.interview_sessions USING btree (started_at);

CREATE INDEX idx_interview_sessions_user_id ON public.interview_sessions USING btree (user_id);

CREATE INDEX idx_meeting_sessions_date ON public.meeting_sessions USING btree (date DESC);

CREATE INDEX idx_meeting_sessions_meeting_id ON public.meeting_sessions USING btree (meeting_id);

CREATE INDEX idx_meetings_date ON public.meetings USING btree (date DESC);

CREATE INDEX idx_meetings_meeting_type ON public.meetings USING btree (meeting_type);

CREATE INDEX idx_preview_tokens_bill_id ON public.preview_tokens USING btree (bill_id);

CREATE INDEX idx_preview_tokens_expires_at ON public.preview_tokens USING btree (expires_at);

CREATE INDEX idx_preview_tokens_token ON public.preview_tokens USING btree (token);

CREATE INDEX idx_report_reactions_report_id ON public.report_reactions USING btree (interview_report_id);

CREATE INDEX idx_report_reactions_user_id ON public.report_reactions USING btree (user_id);

CREATE INDEX idx_tags_featured_priority ON public.tags USING btree (featured_priority) WHERE (featured_priority IS NOT NULL);

CREATE INDEX idx_topic_analysis_classifications_topic_id ON public.topic_analysis_classifications USING btree (topic_id);

CREATE INDEX idx_topic_analysis_classifications_version_id ON public.topic_analysis_classifications USING btree (version_id);

CREATE INDEX idx_topic_analysis_topics_version_id ON public.topic_analysis_topics USING btree (version_id);

CREATE INDEX idx_topic_analysis_versions_bill_id ON public.topic_analysis_versions USING btree (bill_id);

CREATE UNIQUE INDEX mayor_profile_one_current_key ON public.mayor_profile USING btree (is_current) WHERE is_current;

CREATE UNIQUE INDEX office_terms_current_councillor ON public.office_terms USING btree (politician_id) WHERE ((role = 'councillor'::text) AND (ended_on IS NULL));

CREATE UNIQUE INDEX office_terms_current_mayor ON public.office_terms USING btree (role) WHERE ((role = 'mayor'::text) AND (ended_on IS NULL));

CREATE INDEX office_terms_mayor_id ON public.office_terms USING btree (mayor_id);

CREATE INDEX office_terms_politician_id ON public.office_terms USING btree (politician_id);

CREATE INDEX politician_committees_committee_id_idx ON public.politician_committees USING btree (committee_id);

CREATE INDEX politician_factions_faction_id_idx ON public.politician_factions USING btree (faction_id);

CREATE UNIQUE INDEX politician_factions_one_current ON public.politician_factions USING btree (politician_id) WHERE (ended_on IS NULL);

CREATE INDEX politician_speech_highlights_published_idx ON public.politician_speech_highlights USING btree (politician_id, created_at DESC) WHERE is_published;

CREATE INDEX politician_speech_highlights_session_idx ON public.politician_speech_highlights USING btree (meeting_session_id);

CREATE UNIQUE INDEX politicians_current_number_key ON public.politicians USING btree (number) WHERE is_current;

CREATE INDEX politicians_seat_number_idx ON public.politicians USING btree (seat_number);

CREATE INDEX press_conference_items_press_conference_id_order_index_idx ON public.press_conference_items USING btree (press_conference_id, order_index);

CREATE INDEX press_conference_turns_press_conference_item_id_order_index_idx ON public.press_conference_turns USING btree (press_conference_item_id, order_index);

CREATE INDEX press_conferences_held_at_idx ON public.press_conferences USING btree (held_at DESC);

CREATE INDEX press_conferences_slug_idx ON public.press_conferences USING btree (slug);

CREATE INDEX press_conferences_status_idx ON public.press_conferences USING btree (status);

CREATE TRIGGER politicians_sync_current_term AFTER UPDATE OF number, faction, standing_committee, special_committee ON public.politicians FOR EACH ROW WHEN (new.is_current) EXECUTE FUNCTION public.sync_current_councillor_term();

CREATE TRIGGER preserve_topic_voice_first_publication BEFORE INSERT OR UPDATE ON public.interview_report FOR EACH ROW EXECUTE FUNCTION public.preserve_topic_voice_first_publication();

CREATE TRIGGER record_content_publication AFTER INSERT OR DELETE OR UPDATE ON public.bill_articles FOR EACH ROW EXECUTE FUNCTION public.record_content_publication();

CREATE TRIGGER record_content_publication AFTER INSERT OR DELETE OR UPDATE ON public.bills FOR EACH ROW EXECUTE FUNCTION public.record_content_publication();

CREATE TRIGGER record_content_publication AFTER INSERT OR DELETE OR UPDATE ON public.committee_meetings FOR EACH ROW EXECUTE FUNCTION public.record_content_publication();

CREATE TRIGGER record_content_publication AFTER INSERT OR DELETE OR UPDATE ON public.general_questions FOR EACH ROW EXECUTE FUNCTION public.record_content_publication();

CREATE TRIGGER record_content_publication AFTER INSERT OR DELETE OR UPDATE ON public.interview_report FOR EACH ROW EXECUTE FUNCTION public.record_content_publication();

CREATE TRIGGER record_content_publication AFTER INSERT OR DELETE OR UPDATE ON public.meeting_sessions FOR EACH ROW EXECUTE FUNCTION public.record_content_publication();

CREATE TRIGGER record_content_publication AFTER INSERT OR DELETE OR UPDATE ON public.meetings FOR EACH ROW EXECUTE FUNCTION public.record_content_publication();

CREATE TRIGGER record_content_publication AFTER INSERT OR DELETE OR UPDATE ON public.politician_speech_highlights FOR EACH ROW EXECUTE FUNCTION public.record_content_publication();

CREATE TRIGGER record_content_publication AFTER INSERT OR DELETE OR UPDATE ON public.press_conferences FOR EACH ROW EXECUTE FUNCTION public.record_content_publication();

CREATE TRIGGER record_content_publication AFTER INSERT OR DELETE OR UPDATE ON public.site_information FOR EACH ROW EXECUTE FUNCTION public.record_content_publication();

CREATE TRIGGER record_topic_publication BEFORE INSERT OR UPDATE OF publish_status ON public.bill_articles FOR EACH ROW EXECUTE FUNCTION public.record_topic_publication();

CREATE TRIGGER set_committees_updated_at BEFORE UPDATE ON public.committees FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER set_faction_stances_updated_at BEFORE UPDATE ON public.faction_stances FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER set_factions_updated_at BEFORE UPDATE ON public.factions FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER set_meeting_sessions_updated_at BEFORE UPDATE ON public.meeting_sessions FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER set_meetings_updated_at BEFORE UPDATE ON public.meetings FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER set_topic_analysis_versions_updated_at BEFORE UPDATE ON public.topic_analysis_versions FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER set_updated_at BEFORE UPDATE ON public.council_sessions FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_bill_articles_updated_at BEFORE UPDATE ON public.bill_articles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_bill_contents_updated_at BEFORE UPDATE ON public.bill_contents FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_bills_updated_at BEFORE UPDATE ON public.bills FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_committee_meeting_topics_updated_at BEFORE UPDATE ON public.committee_meeting_topics FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_committee_meetings_updated_at BEFORE UPDATE ON public.committee_meetings FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_expert_registrations_updated_at BEFORE UPDATE ON public.expert_registrations FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_general_questions_updated_at BEFORE UPDATE ON public.general_questions FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_interview_configs_updated_at BEFORE UPDATE ON public.interview_configs FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_interview_questions_updated_at BEFORE UPDATE ON public.interview_questions FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_interview_report_updated_at BEFORE UPDATE ON public.interview_report FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_interview_sessions_updated_at BEFORE UPDATE ON public.interview_sessions FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_tags_updated_at BEFORE UPDATE ON public.tags FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE ONLY public.bill_articles
    ADD CONSTRAINT bill_articles_bill_id_fkey FOREIGN KEY (bill_id) REFERENCES public.proposals(id) ON DELETE CASCADE;

ALTER TABLE ONLY public.bill_articles
    ADD CONSTRAINT bill_articles_interview_bill_id_fkey FOREIGN KEY (interview_bill_id) REFERENCES public.bills(id) ON DELETE SET NULL;

ALTER TABLE ONLY public.bill_contents
    ADD CONSTRAINT bill_contents_bill_id_fkey FOREIGN KEY (bill_id) REFERENCES public.bills(id) ON DELETE CASCADE;

ALTER TABLE ONLY public.bill_discussions
    ADD CONSTRAINT bill_discussions_bill_id_fkey FOREIGN KEY (bill_id) REFERENCES public.bills(id) ON DELETE CASCADE;

ALTER TABLE ONLY public.bill_discussions
    ADD CONSTRAINT bill_discussions_politician_id_fkey FOREIGN KEY (politician_id) REFERENCES public.politicians(id) ON DELETE SET NULL;

ALTER TABLE ONLY public.bill_votes
    ADD CONSTRAINT bill_votes_bill_id_fkey FOREIGN KEY (bill_id) REFERENCES public.bills(id) ON DELETE CASCADE;

ALTER TABLE ONLY public.bills
    ADD CONSTRAINT bills_committee_id_fkey FOREIGN KEY (committee_id) REFERENCES public.committees(id);

ALTER TABLE ONLY public.bills
    ADD CONSTRAINT bills_diet_session_id_fkey FOREIGN KEY (council_session_id) REFERENCES public.council_sessions(id) ON DELETE SET NULL;

ALTER TABLE ONLY public.bills_tags
    ADD CONSTRAINT bills_tags_bill_id_fkey FOREIGN KEY (bill_id) REFERENCES public.bills(id) ON DELETE CASCADE;

ALTER TABLE ONLY public.bills_tags
    ADD CONSTRAINT bills_tags_tag_id_fkey FOREIGN KEY (tag_id) REFERENCES public.tags(id) ON DELETE CASCADE;

ALTER TABLE ONLY public.budget_initiatives
    ADD CONSTRAINT budget_initiatives_theme_id_fkey FOREIGN KEY (theme_id) REFERENCES public.budget_themes(id) ON DELETE CASCADE;

ALTER TABLE ONLY public.budget_overviews
    ADD CONSTRAINT budget_overviews_council_session_id_fkey FOREIGN KEY (council_session_id) REFERENCES public.council_sessions(id);

ALTER TABLE ONLY public.budget_themes
    ADD CONSTRAINT budget_themes_overview_id_fkey FOREIGN KEY (overview_id) REFERENCES public.budget_overviews(id) ON DELETE CASCADE;

ALTER TABLE ONLY public.committee_meeting_topics
    ADD CONSTRAINT committee_meeting_topics_bill_id_fkey FOREIGN KEY (bill_id) REFERENCES public.bills(id) ON DELETE SET NULL;

ALTER TABLE ONLY public.committee_meeting_topics
    ADD CONSTRAINT committee_meeting_topics_budget_overview_id_fkey FOREIGN KEY (budget_overview_id) REFERENCES public.budget_overviews(id) ON DELETE SET NULL;

ALTER TABLE ONLY public.committee_meeting_topics
    ADD CONSTRAINT committee_meeting_topics_meeting_id_fkey FOREIGN KEY (meeting_id) REFERENCES public.committee_meetings(id) ON DELETE CASCADE;

ALTER TABLE ONLY public.committee_meetings
    ADD CONSTRAINT committee_meetings_committee_id_fkey FOREIGN KEY (committee_id) REFERENCES public.committees(id);

ALTER TABLE ONLY public.expert_registrations
    ADD CONSTRAINT expert_registrations_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

ALTER TABLE ONLY public.faction_stances
    ADD CONSTRAINT faction_stances_bill_id_fkey FOREIGN KEY (bill_id) REFERENCES public.bills(id) ON DELETE CASCADE;

ALTER TABLE ONLY public.faction_stances
    ADD CONSTRAINT faction_stances_faction_id_fkey FOREIGN KEY (faction_id) REFERENCES public.factions(id) ON DELETE CASCADE;

ALTER TABLE ONLY public.general_questions
    ADD CONSTRAINT general_questions_council_session_id_fkey FOREIGN KEY (council_session_id) REFERENCES public.council_sessions(id) ON DELETE CASCADE;

ALTER TABLE ONLY public.general_questions
    ADD CONSTRAINT general_questions_politician_id_fkey FOREIGN KEY (politician_id) REFERENCES public.politicians(id) ON DELETE SET NULL;

ALTER TABLE ONLY public.interview_configs
    ADD CONSTRAINT interview_configs_bill_id_fkey FOREIGN KEY (bill_id) REFERENCES public.bills(id) ON DELETE CASCADE;

ALTER TABLE ONLY public.interview_messages
    ADD CONSTRAINT interview_messages_interview_session_id_fkey FOREIGN KEY (interview_session_id) REFERENCES public.interview_sessions(id) ON DELETE CASCADE;

ALTER TABLE ONLY public.interview_questions
    ADD CONSTRAINT interview_questions_interview_config_id_fkey FOREIGN KEY (interview_config_id) REFERENCES public.interview_configs(id) ON DELETE CASCADE;

ALTER TABLE ONLY public.interview_report
    ADD CONSTRAINT interview_report_interview_session_id_fkey FOREIGN KEY (interview_session_id) REFERENCES public.interview_sessions(id) ON DELETE CASCADE;

ALTER TABLE ONLY public.interview_sessions
    ADD CONSTRAINT interview_sessions_interview_config_id_fkey FOREIGN KEY (interview_config_id) REFERENCES public.interview_configs(id) ON DELETE CASCADE;

ALTER TABLE ONLY public.meeting_sessions
    ADD CONSTRAINT meeting_sessions_meeting_id_fkey FOREIGN KEY (meeting_id) REFERENCES public.meetings(id) ON DELETE CASCADE;

ALTER TABLE ONLY public.office_terms
    ADD CONSTRAINT office_terms_mayor_id_fkey FOREIGN KEY (mayor_id) REFERENCES public.mayor_profile(id);

ALTER TABLE ONLY public.office_terms
    ADD CONSTRAINT office_terms_politician_id_fkey FOREIGN KEY (politician_id) REFERENCES public.politicians(id);

ALTER TABLE ONLY public.politician_committees
    ADD CONSTRAINT politician_committees_committee_id_fkey FOREIGN KEY (committee_id) REFERENCES public.committees(id) ON DELETE RESTRICT;

ALTER TABLE ONLY public.politician_committees
    ADD CONSTRAINT politician_committees_politician_id_fkey FOREIGN KEY (politician_id) REFERENCES public.politicians(id) ON DELETE CASCADE;

ALTER TABLE ONLY public.politician_factions
    ADD CONSTRAINT politician_factions_faction_id_fkey FOREIGN KEY (faction_id) REFERENCES public.factions(id) ON DELETE RESTRICT;

ALTER TABLE ONLY public.politician_factions
    ADD CONSTRAINT politician_factions_politician_id_fkey FOREIGN KEY (politician_id) REFERENCES public.politicians(id) ON DELETE CASCADE;

ALTER TABLE ONLY public.politician_speech_highlights
    ADD CONSTRAINT politician_speech_highlights_meeting_session_id_fkey FOREIGN KEY (meeting_session_id) REFERENCES public.meeting_sessions(id) ON DELETE RESTRICT;

ALTER TABLE ONLY public.politician_speech_highlights
    ADD CONSTRAINT politician_speech_highlights_politician_id_fkey FOREIGN KEY (politician_id) REFERENCES public.politicians(id) ON DELETE RESTRICT;

ALTER TABLE ONLY public.press_conference_items
    ADD CONSTRAINT press_conference_items_press_conference_id_fkey FOREIGN KEY (press_conference_id) REFERENCES public.press_conferences(id) ON DELETE CASCADE;

ALTER TABLE ONLY public.press_conference_turns
    ADD CONSTRAINT press_conference_turns_press_conference_item_id_fkey FOREIGN KEY (press_conference_item_id) REFERENCES public.press_conference_items(id) ON DELETE CASCADE;

ALTER TABLE ONLY public.preview_tokens
    ADD CONSTRAINT preview_tokens_bill_id_fkey FOREIGN KEY (bill_id) REFERENCES public.bills(id) ON DELETE CASCADE;

ALTER TABLE ONLY public.report_reactions
    ADD CONSTRAINT report_reactions_interview_report_id_fkey FOREIGN KEY (interview_report_id) REFERENCES public.interview_report(id) ON DELETE CASCADE;

ALTER TABLE ONLY public.topic_analysis_classifications
    ADD CONSTRAINT topic_analysis_classifications_interview_report_id_fkey FOREIGN KEY (interview_report_id) REFERENCES public.interview_report(id) ON DELETE CASCADE;

ALTER TABLE ONLY public.topic_analysis_classifications
    ADD CONSTRAINT topic_analysis_classifications_topic_id_fkey FOREIGN KEY (topic_id) REFERENCES public.topic_analysis_topics(id) ON DELETE CASCADE;

ALTER TABLE ONLY public.topic_analysis_classifications
    ADD CONSTRAINT topic_analysis_classifications_version_id_fkey FOREIGN KEY (version_id) REFERENCES public.topic_analysis_versions(id) ON DELETE CASCADE;

ALTER TABLE ONLY public.topic_analysis_topics
    ADD CONSTRAINT topic_analysis_topics_version_id_fkey FOREIGN KEY (version_id) REFERENCES public.topic_analysis_versions(id) ON DELETE CASCADE;

ALTER TABLE ONLY public.topic_analysis_versions
    ADD CONSTRAINT topic_analysis_versions_bill_id_fkey FOREIGN KEY (bill_id) REFERENCES public.bills(id) ON DELETE CASCADE;

ALTER TABLE public.bill_articles ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.bill_contents ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.bill_discussions ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.bill_votes ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.bills ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.bills_tags ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.budget_initiatives ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.budget_overviews ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.budget_themes ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.chat_usage_events ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.committee_meeting_topics ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.committee_meetings ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.committees ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.content_publications ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.council_sessions ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.expert_registrations ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.faction_stances ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.factions ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.general_questions ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.homepage_content ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.interview_configs ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.interview_messages ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.interview_questions ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.interview_report ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.interview_sessions ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.mayor_profile ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.meeting_sessions ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.meetings ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.office_terms ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.politician_committees ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.politician_factions ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.politician_speech_highlights ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.politicians ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.press_conference_items ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.press_conference_turns ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.press_conferences ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.preview_tokens ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.proposals ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.report_reactions ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.site_information ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.tags ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.topic_analysis_classifications ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.topic_analysis_topics ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.topic_analysis_versions ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON FUNCTION public.change_office_term(p_role text, p_person_id text, p_action text, p_expected_term bigint, p_started_on date, p_ended_on date, p_successor_id text, p_seat_number integer, p_term_number integer, p_source_url text) FROM PUBLIC;
GRANT ALL ON FUNCTION public.change_office_term(p_role text, p_person_id text, p_action text, p_expected_term bigint, p_started_on date, p_ended_on date, p_successor_id text, p_seat_number integer, p_term_number integer, p_source_url text) TO service_role;

REVOKE ALL ON FUNCTION public.create_admin_topic_content(content_input jsonb) FROM PUBLIC;
GRANT ALL ON FUNCTION public.create_admin_topic_content(content_input jsonb) TO service_role;

REVOKE ALL ON FUNCTION public.get_admin_users() FROM PUBLIC;
GRANT ALL ON FUNCTION public.get_admin_users() TO service_role;

REVOKE ALL ON FUNCTION public.save_admin_homepage_content(content_input jsonb, expected_revision integer) FROM PUBLIC;
GRANT ALL ON FUNCTION public.save_admin_homepage_content(content_input jsonb, expected_revision integer) TO service_role;

REVOKE ALL ON FUNCTION public.save_admin_topic_content(article_id uuid, expected_updated_at timestamp with time zone, content_input jsonb) FROM PUBLIC;
GRANT ALL ON FUNCTION public.save_admin_topic_content(article_id uuid, expected_updated_at timestamp with time zone, content_input jsonb) TO service_role;

REVOKE ALL ON FUNCTION public.save_admin_topic_content_legacy(article_id uuid, expected_updated_at timestamp with time zone, content_input jsonb) FROM PUBLIC;
GRANT ALL ON FUNCTION public.save_admin_topic_content_legacy(article_id uuid, expected_updated_at timestamp with time zone, content_input jsonb) TO service_role;

REVOKE ALL ON FUNCTION public.save_admin_topic_with_sources(article_id uuid, expected_updated_at timestamp with time zone, content_input jsonb) FROM PUBLIC;
GRANT ALL ON FUNCTION public.save_admin_topic_with_sources(article_id uuid, expected_updated_at timestamp with time zone, content_input jsonb) TO service_role;

REVOKE ALL ON FUNCTION public.sync_current_councillor_term() FROM PUBLIC;

GRANT SELECT,INSERT,UPDATE ON TABLE public.content_publications TO service_role;

GRANT SELECT,INSERT,UPDATE ON TABLE public.homepage_content TO service_role;

--
-- PostgreSQL database dump complete
--

-- ============================================================
-- テーブル・シーケンス・関数の権限
--
-- 新しい Supabase プロジェクトでは、public スキーマのオブジェクトに API 用ロールの権限が
-- 自動では付与されません。本アプリはデータアクセスをすべて Service Role Key
-- （service_role）経由で行うため、service_role にのみ付与します。
-- anon / authenticated には付与しません（RLS 有効・ポリシーなしの方針と整合。ただし is_admin() を除く）。
-- ============================================================

grant usage on schema public to service_role;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;

revoke all on all functions in schema public from public, anon, authenticated;
grant execute on all functions in schema public to service_role;

-- is_admin() は「呼び出したユーザーが管理者か」を返すだけの関数で、Storage のポリシーや
-- クライアントからの確認に使われるため、anon / authenticated にも実行を許可する
grant execute on function public.is_admin() to anon, authenticated;

-- 今後このスキーマに追加されるオブジェクトにも同様に付与する
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant all on sequences to service_role;
alter default privileges in schema public grant execute on functions to service_role;

-- ============================================================
-- Storage: 画像用バケット
-- ============================================================

-- 議案サムネイル
insert into storage.buckets (id, name, public)
values ('bill-thumbnails', 'bill-thumbnails', true)
on conflict (id) do nothing;

-- ホームページ編集（管理画面）で使う画像
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('homepage-images', 'homepage-images', true, 5242880,
  array['image/png', 'image/jpeg', 'image/gif', 'image/webp'])
on conflict (id) do nothing;

-- 議案サムネイル: 誰でも閲覧可能
create policy "Public Access"
on storage.objects
for select
using (bucket_id = 'bill-thumbnails');

-- 議案サムネイル: アップロード・更新・削除は admin ロールのユーザーのみ
create policy "Admin users can upload bill thumbnails"
on storage.objects
for insert
with check (bucket_id = 'bill-thumbnails' and public.is_admin());

create policy "Admin users can update bill thumbnails"
on storage.objects
for update
using (bucket_id = 'bill-thumbnails' and public.is_admin());

create policy "Admin users can delete bill thumbnails"
on storage.objects
for delete
using (bucket_id = 'bill-thumbnails' and public.is_admin());

-- ============================================================
-- 選挙特設ページ（election_settings / election_candidates）
-- ============================================================
create table if not exists public.election_settings (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  is_published boolean not null default false,
  show_on_top boolean not null default false,
  notice_date date,
  early_voting_start date,
  early_voting_end date,
  voting_date date,
  policy_note text not null default '',
  issue_fields jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.election_candidates (
  id uuid primary key default gen_random_uuid(),
  election_id uuid not null references public.election_settings(id) on delete cascade,
  election_slug text not null references public.election_settings(slug) on update cascade,
  district text,
  name text not null,
  kana text not null default '',
  age integer,
  status text not null default '新人',
  party_support text not null default '',
  profile_summary text not null default '',
  policy_tags text[] not null default '{}',
  avatar_url text,
  social_links jsonb not null default '[]'::jsonb,
  source_category text not null default 'press' check (source_category in ('press', 'gazette', 'hybrid')),
  gazette_url text,
  gazette_published_at date,
  press_summary text not null default '',
  press_sources jsonb not null default '[]'::jsonb,
  is_ai_summarized boolean not null default false,
  issue_answers jsonb not null default '{}'::jsonb,
  contact_status text not null default '未依頼',
  direct_headline text not null default '',
  direct_answers jsonb not null default '{}'::jsonb,
  answered_at date,
  official_url text,
  sns_url text,
  source_note text,
  election_result text not null default 'none' check (election_result in ('none', 'projected', 'elected', 'uncontested')),
  vote_count integer check (vote_count is null or vote_count >= 0),
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_election_candidates_election_id on public.election_candidates (election_id);
create index if not exists idx_election_candidates_election_slug on public.election_candidates (election_slug);
create index if not exists idx_election_candidates_published on public.election_candidates (is_published, kana);

alter table public.election_settings enable row level security;
alter table public.election_candidates enable row level security;

grant all on table public.election_settings to service_role;
grant all on table public.election_candidates to service_role;