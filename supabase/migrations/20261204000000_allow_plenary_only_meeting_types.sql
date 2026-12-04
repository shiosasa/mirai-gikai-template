-- 本会議のみ掲載する自治体向けに「定例会」「臨時会」を meetings.meeting_type で利用できるようにする
ALTER TABLE public.meetings DROP CONSTRAINT IF EXISTS meeting_type_check;
ALTER TABLE public.meetings
  ADD CONSTRAINT meeting_type_check
  CHECK (
    meeting_type = ANY (
      ARRAY['本会議'::text, '委員会'::text, '定例会'::text, '臨時会'::text]
    )
  );
