-- 議事録セッションに公式PDFリンクと本文全文表示フラグを追加
alter table public.meeting_sessions
  add column if not exists pdf_url text,
  add column if not exists show_full_text boolean not null default false;
