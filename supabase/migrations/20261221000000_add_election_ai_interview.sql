-- 選挙特設ページ向け 匿名AIインタビュー対応（interview_configs拡張＋初期設定）
alter table public.interview_configs
  alter column bill_id drop not null,
  add column if not exists election_id uuid references public.election_settings(id) on delete cascade;

create unique index if not exists idx_interview_configs_election_id_unique
  on public.interview_configs (election_id)
  where election_id is not null;

alter table public.interview_configs
  drop constraint if exists interview_configs_target_check;

alter table public.interview_configs
  add constraint interview_configs_target_check
  check (bill_id is not null or election_id is not null);

-- 既存の election_settings がある場合は、初期非公開・bulkモード・4問の質問を自動登録
do $$
declare
  v_election record;
  v_config_id uuid;
  v_knowledge text := $k$
【選挙匿名AIインタビュー 中立性・聴き取りルール】
1. 特定の候補者・政党・政治団体を推奨・支持・批判することは禁止します。
2. 回答者が有権者（投票権のある住民）でない場合や、他地域の方・若年層であっても、意見・声として歓迎し丁寧に聴き取ります。
3. 投票に行かない予定・迷っている理由についても、否定や説教をせずフラットに背景を聴き取ります。
4. 1問ごとの深掘りは最小限に留め、4〜5往復で簡潔にインタビューを完了してください。
$k$;
begin
  for v_election in
    select id, title from public.election_settings
  loop
    if not exists (
      select 1 from public.interview_configs where election_id = v_election.id
    ) then
      insert into public.interview_configs (
        bill_id,
        election_id,
        name,
        mode,
        status,
        estimated_duration,
        knowledge_source
      )
      values (
        null,
        v_election.id,
        v_election.title || ' 匿名AIインタビュー',
        'bulk',
        'closed',
        5,
        v_knowledge
      )
      returning id into v_config_id;

      insert into public.interview_questions (
        interview_config_id,
        question_order,
        question,
        follow_up_guide,
        quick_replies
      )
      values
        (
          v_config_id,
          1,
          'あなたは今回の選挙の有権者（投票対象地域の住民）ですか？',
          null,
          '["有権者です", "地域の住民ではないが関心がある", "まだ選挙権がない"]'::jsonb
        ),
        (
          v_config_id,
          2,
          '今回の選挙で投票に行く予定はありますか？よろしければその理由（行く・迷っている・行かない理由）も教えてください。',
          null,
          '["期日前投票に行く予定", "当日に投票する予定", "迷っている", "行かない予定"]'::jsonb
        ),
        (
          v_config_id,
          3,
          'これからこのまち・自治体がどんな地域になってほしいですか？暮らしの中で感じている課題や願いを教えてください。',
          null,
          null
        ),
        (
          v_config_id,
          4,
          '投票先を選ぶうえで重視する視点や、候補者・議会・地域への自由なメッセージがあればお聞かせください。',
          null,
          null
        );
    end if;
  end loop;
end $$;
