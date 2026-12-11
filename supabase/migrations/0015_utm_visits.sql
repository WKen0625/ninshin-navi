-- 宣伝のリンクに付けた印（utm）ごとに、開かれた回数を数える（2026-12-11 運営者の指示）。
-- Cloudflare のアクセス解析は utm を記録しないため。数えるのは cloudflare/utm.mjs。見るのは pnpm utm:report。
-- 残すのは日付・印・開いたページ・回数だけ。IPアドレスなど、だれが開いたかがわかる情報は持たない。
create table utm_visits (
  day       date not null,              -- 日本時間
  source    text not null,              -- utm_source   例: instagram
  medium    text not null default '',   -- utm_medium   例: social
  campaign  text not null default '',   -- utm_campaign 例: intro
  content   text not null default '',   -- utm_content  例: story1
  path      text not null,              -- 開いたページ 例: /en
  count     int  not null default 0,
  primary key (day, source, medium, campaign, content, path)
);
alter table utm_visits enable row level security;

create function utm_hit(p_source text, p_medium text, p_campaign text, p_content text, p_path text) returns void
language plpgsql security definer set search_path = public as $$
declare
  d date := (now() at time zone 'Asia/Tokyo')::date;
begin
  update utm_visits set count = count + 1
    where day = d and source = p_source and medium = p_medium and campaign = p_campaign and content = p_content and path = p_path;
  if found then return; end if;
  -- いたずらで、でたらめな印が大量に来ても、行が増えすぎないようにする（1日500種類まで。あとは other にまとめる）
  if (select count(*) from utm_visits where day = d) >= 500 then
    p_source := 'other'; p_medium := ''; p_campaign := ''; p_content := ''; p_path := '/';
  end if;
  insert into utm_visits (day, source, medium, campaign, content, path, count)
    values (d, p_source, p_medium, p_campaign, p_content, p_path, 1)
    on conflict (day, source, medium, campaign, content, path) do update set count = utm_visits.count + 1;
end $$;
revoke all on function utm_hit(text, text, text, text, text) from public, anon, authenticated;
