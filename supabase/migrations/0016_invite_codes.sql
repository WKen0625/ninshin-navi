-- 招待制（2026-12-16 運営者の指示）。「今週やること」の3件目から先を開ける招待コード。
-- 企業が契約したときのコード（company。社員みんなで同じコード）と、個別の招待（invite）。
-- コードそのものは持たない（ハッシュだけ）。だれが使ったかも持たない（回数だけ）。
-- 作る・見る・止めるのは pnpm invite（scripts/invite.ts）。確かめるのは /api/access。
create table invite_codes (
  code_hash   text primary key,                -- sha256（lib/access-server.ts）
  kind        text not null check (kind in ('company', 'invite')),
  label       text not null,                   -- 運営者のメモ（会社の名前など）。画面には出さない
  max_uses    int,                             -- 使える端末の数の上限（null = 上限なし）
  uses        int  not null default 0,         -- 使い始めた端末の数（人数ではない。同じ人が2台で使えば2）
  expires_on  date,                            -- この日まで使える（null = 期限なし）。日本時間
  disabled    boolean not null default false,
  created_at  timestamptz not null default now()
);
alter table invite_codes enable row level security;

-- 有効なら種類と期限を返す（無効なら0行）。p_count = true は、その端末で初めて使うとき（回数を1つ増やす）
create function invite_redeem(p_hash text, p_count boolean) returns table (kind text, expires_on date)
language plpgsql security definer set search_path = public as $$
declare
  r invite_codes%rowtype;
begin
  select c.* into r from invite_codes c where c.code_hash = p_hash for update;
  if not found or r.disabled then return; end if;
  if r.expires_on is not null and r.expires_on < (now() at time zone 'Asia/Tokyo')::date then return; end if;
  if p_count then
    if r.max_uses is not null and r.uses >= r.max_uses then return; end if;
    update invite_codes c set uses = c.uses + 1 where c.code_hash = p_hash;
  end if;
  kind := r.kind;
  expires_on := r.expires_on;
  return next;
end $$;
revoke all on function invite_redeem(text, boolean) from public, anon, authenticated;
