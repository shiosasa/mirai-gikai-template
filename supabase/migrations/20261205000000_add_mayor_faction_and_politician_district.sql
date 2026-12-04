-- 首長の所属会派と議員の選挙区を追加する
ALTER TABLE public.mayor_profile
  ADD COLUMN IF NOT EXISTS faction text;

ALTER TABLE public.politicians
  ADD COLUMN IF NOT EXISTS electoral_district text;
