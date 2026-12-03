import { PGlite } from "@electric-sql/pglite";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { beforeAll, describe, expect, it } from "vitest";

/**
 * Runs the REAL migrations + seed in an in-process Postgres and checks RLS / triggers.
 * Supabase-only pieces (auth schema, storage schema, roles) are stubbed below.
 */
const dir = path.resolve(__dirname, "../../supabase");
let db: PGlite;

const ids = {
  alice: "00000000-0000-0000-0000-00000000000a",
  bob: "00000000-0000-0000-0000-00000000000b",
  admin: "00000000-0000-0000-0000-0000000000ad",
  mod: "00000000-0000-0000-0000-0000000000dd",
};

async function as<T = Record<string, unknown>>(uid: string | null, sql: string, params: unknown[] = []) {
  await db.exec(`set role ${uid ? "authenticated" : "anon"}`);
  await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [uid ?? ""]);
  try {
    return (await db.query<T>(sql, params)).rows;
  } finally {
    await db.exec("reset role");
    await db.query(`select set_config('request.jwt.claim.sub', '', false)`);
  }
}
const fails = async (uid: string | null, sql: string, params: unknown[] = []) => {
  let err: Error | null = null;
  try { await as(uid, sql, params); } catch (e) { err = e as Error; }
  return err;
};
const root = <T extends object = Record<string, unknown>>(sql: string, params: unknown[] = []) => db.query<T>(sql, params);

async function newMeme(uid: string, title = "t") {
  const r = await as<{ id: string }>(uid,
    `insert into memes (user_id,title,image_url) values ($1,$2,'https://x/y.png') returning id`, [uid, title]);
  return r[0].id;
}

beforeAll(async () => {
  db = new PGlite();
  await db.exec(`
    create role anon nologin; create role authenticated nologin;
    create schema auth; create schema storage;
    grant usage on schema public, auth, storage to anon, authenticated;
    create table auth.users (id uuid primary key, raw_user_meta_data jsonb default '{}');
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
    create table storage.objects (id uuid default gen_random_uuid(), bucket_id text, name text);
    alter table storage.objects enable row level security;
    create function storage.foldername(name text) returns text[] language sql immutable as
      $$ select string_to_array(name, '/') $$;
    grant all on storage.objects to authenticated, anon;
    alter default privileges in schema public grant all on tables to anon, authenticated;
    alter default privileges in schema public grant all on sequences to anon, authenticated;
  `);
  for (const f of readdirSync(path.join(dir, "migrations")).sort()) {
    await db.exec(readFileSync(path.join(dir, "migrations", f), "utf8"));
  }
  await db.exec(readFileSync(path.join(dir, "seed.sql"), "utf8"));
  // signup users (trigger creates profiles). Alice tries to smuggle role=admin through metadata.
  await root(`insert into auth.users (id, raw_user_meta_data) values
    ($1, '{"username":"Alice_KH","role":"admin"}'), ($2, '{"username":"bob"}'),
    ($3, '{"username":"theadmin"}'), ($4, '{"username":"themod"}')`,
    [ids.alice, ids.bob, ids.admin, ids.mod]);
  await root(`update profiles set role='admin' where id=$1`, [ids.admin]);
  await root(`update profiles set role='moderator' where id=$1`, [ids.mod]);
});

describe("schema & RLS coverage", () => {
  it("enables RLS on every public table", async () => {
    const r = await root<{ relname: string }>(`select c.relname from pg_class c join pg_namespace n on n.oid=c.relnamespace
      where n.nspname='public' and c.relkind='r' and not c.relrowsecurity`);
    expect(r.rows).toEqual([]);
  });
  it("seeds categories and templates", async () => {
    const r = await root<{ n: number }>(`select count(*)::int n from meme_templates`);
    expect(r.rows[0].n).toBeGreaterThanOrEqual(8);
  });
});

describe("profiles & roles", () => {
  it("ignores client-supplied role at signup and normalises username", async () => {
    const [p] = await as<{ role: string; username: string }>(ids.alice, `select role, username from profiles where id=$1`, [ids.alice]);
    expect(p.role).toBe("user");
    expect(p.username).toBe("alice_kh");
  });
  it("blocks self-promotion and self-unban", async () => {
    expect(await fails(ids.alice, `update profiles set role='admin' where id=$1`, [ids.alice])).toBeTruthy();
    expect(await fails(ids.alice, `update profiles set is_banned=false, role='moderator' where id=$1`, [ids.alice])).toBeTruthy();
  });
  it("lets users edit their own bio but not others'", async () => {
    await as(ids.alice, `update profiles set bio='hi' where id=$1`, [ids.alice]);
    const r = await as(ids.alice, `update profiles set bio='pwned' where id=$1 returning id`, [ids.bob]);
    expect(r).toHaveLength(0);
  });
  it("forbids direct profile inserts", async () => {
    expect(await fails(ids.alice, `insert into profiles (id, username) values (gen_random_uuid(), 'sneaky')`)).toBeTruthy();
  });
  it("lets admins change roles", async () => {
    const r = await as(ids.admin, `update profiles set role='moderator' where id=$1 returning id`, [ids.bob]);
    expect(r).toHaveLength(1);
    await as(ids.admin, `update profiles set role='user' where id=$1`, [ids.bob]);
  });
  it("enforces unique usernames (case-insensitive)", async () => {
    expect(await fails(null, `select 1`)).toBeNull();
    const e = await fails(ids.bob, `update profiles set username='ALICE_kh' where id=$1`, [ids.bob]);
    expect(e).toBeTruthy();
  });
});

describe("memes, reactions, comments, saved", () => {
  let memeId: string;
  beforeAll(async () => { memeId = await newMeme(ids.alice, "Khmer joke"); });

  it("anonymous users cannot write anything", async () => {
    expect(await fails(null, `insert into memes (user_id,title,image_url) values ($1,'x','y')`, [ids.alice])).toBeTruthy();
    expect(await fails(null, `insert into comments (user_id,meme_id,content) values ($1,$2,'hi')`, [ids.alice, memeId])).toBeTruthy();
  });
  it("users cannot publish as someone else", async () => {
    expect(await fails(ids.bob, `insert into memes (user_id,title,image_url) values ($1,'x','y')`, [ids.alice])).toBeTruthy();
  });
  it("publishes and lists published memes publicly", async () => {
    const rows = await as<{ title: string }>(null, `select title from list_memes()`);
    expect(rows.map((r) => r.title)).toContain("Khmer joke");
  });
  it("prevents duplicate reactions, allows a different kind", async () => {
    await as(ids.bob, `insert into reactions (user_id,meme_id,reaction_type) values ($1,$2,'like')`, [ids.bob, memeId]);
    expect(await fails(ids.bob, `insert into reactions (user_id,meme_id,reaction_type) values ($1,$2,'like')`, [ids.bob, memeId])).toBeTruthy();
    await as(ids.bob, `insert into reactions (user_id,meme_id,reaction_type) values ($1,$2,'laugh')`, [ids.bob, memeId]);
  });
  it("cannot react as another user", async () => {
    expect(await fails(ids.bob, `insert into reactions (user_id,meme_id,reaction_type) values ($1,$2,'like')`, [ids.alice, memeId])).toBeTruthy();
  });
  it("keeps individual reactions private but exposes counts", async () => {
    expect(await as(ids.alice, `select * from reactions`)).toHaveLength(0);
    const [m] = await as<{ like_count: string; laugh_count: string }>(null, `select like_count, laugh_count from list_memes(p_ids => array[$1]::uuid[])`, [memeId]);
    expect(Number(m.like_count)).toBe(1);
    expect(Number(m.laugh_count)).toBe(1);
  });
  it("validates comments and blocks editing others'", async () => {
    expect(await fails(ids.bob, `insert into comments (user_id,meme_id,content) values ($1,$2,'   ')`, [ids.bob, memeId])).toBeTruthy();
    const [c] = await as<{ id: string }>(ids.bob, `insert into comments (user_id,meme_id,content) values ($1,$2,'សើចខ្លាំងណាស់') returning id`, [ids.bob, memeId]);
    expect(await as(ids.alice, `delete from comments where id=$1 returning id`, [c.id])).toHaveLength(0);
    expect(await as(ids.mod, `delete from comments where id=$1 returning id`, [c.id])).toHaveLength(1);
  });
  it("keeps saved memes private", async () => {
    await as(ids.bob, `insert into saved_memes (user_id,meme_id) values ($1,$2)`, [ids.bob, memeId]);
    expect(await as(ids.alice, `select * from saved_memes`)).toHaveLength(0);
    expect(await fails(ids.bob, `insert into saved_memes (user_id,meme_id) values ($1,$2)`, [ids.bob, memeId])).toBeTruthy();
  });
  it("hides removed memes and lets only staff moderate", async () => {
    const id = await newMeme(ids.alice, "to-remove");
    expect(await as(ids.bob, `update memes set status='removed' where id=$1 returning id`, [id])).toHaveLength(0);
    expect(await fails(ids.alice, `update memes set status='removed' where id=$1`, [id])).toBeTruthy();
    await as(ids.mod, `update memes set status='removed' where id=$1`, [id]);
    expect(await as(null, `select id from memes where id=$1`, [id])).toHaveLength(0);
    expect((await as<{ title: string }>(null, `select title from list_memes()`)).map((r) => r.title)).not.toContain("to-remove");
    expect(await as(ids.alice, `select id from memes where id=$1`, [id])).toHaveLength(1); // owner still sees own
    expect(await fails(ids.bob, `insert into comments (user_id,meme_id,content) values ($1,$2,'x')`, [ids.bob, id])).toBeTruthy();
  });
  it("prevents owners from tampering with views/image", async () => {
    expect(await fails(ids.alice, `update memes set views=999999 where id=$1`, [memeId])).toBeTruthy();
    expect(await fails(ids.alice, `update memes set image_url='https://evil/x.png' where id=$1`, [memeId])).toBeTruthy();
  });
  it("counts views through the definer RPC only", async () => {
    await as(null, `select increment_meme_views($1)`, [memeId]);
    const [m] = await as<{ views: number }>(null, `select views from list_memes(p_ids => array[$1]::uuid[])`, [memeId]);
    expect(m.views).toBe(1);
  });
  it("rate-limits meme publishing (10/hour)", async () => {
    const carol = "00000000-0000-0000-0000-00000000000c";
    await root(`insert into auth.users (id, raw_user_meta_data) values ($1,'{"username":"carol"}')`, [carol]);
    for (let i = 0; i < 10; i++) await newMeme(carol, `c${i}`);
    const e = await fails(carol, `insert into memes (user_id,title,image_url) values ($1,'x','https://x/y.png')`, [carol]);
    expect(e?.message).toMatch(/rate_limit/);
  });
  it("banned users cannot write", async () => {
    const dan = "00000000-0000-0000-0000-00000000000d";
    await root(`insert into auth.users (id, raw_user_meta_data) values ($1,'{"username":"dan"}')`, [dan]);
    await as(ids.admin, `update profiles set is_banned=true where id=$1`, [dan]);
    expect(await fails(dan, `insert into memes (user_id,title,image_url) values ($1,'x','y')`, [dan])).toBeTruthy();
  });
});

describe("trending", () => {
  it("ranks a meme with more engagement above an equally old one", async () => {
    const quiet = await newMeme(ids.bob, "quiet");
    const hot = await newMeme(ids.bob, "hot");
    await root(`update memes set created_at = now() - interval '3 hours' where id in ($1,$2)`, [quiet, hot]);
    await as(ids.alice, `insert into reactions (user_id,meme_id,reaction_type) values ($1,$2,'like')`, [ids.alice, hot]);
    await as(ids.admin, `insert into comments (user_id,meme_id,content) values ($1,$2,'lol')`, [ids.admin, hot]);
    const rows = await as<{ title: string; score: number }>(null, `select title, score from list_memes('trending', 24)`);
    const idxHot = rows.findIndex((r) => r.title === "hot");
    const idxQuiet = rows.findIndex((r) => r.title === "quiet");
    expect(idxHot).toBeLessThan(idxQuiet);
  });
  it("filters by category and escapes LIKE wildcards in search", async () => {
    expect(await as(null, `select * from list_memes(p_query => '%')`)).toHaveLength(0);
    expect((await as(null, `select * from list_memes(p_query => 'KHMER')`)).length).toBeGreaterThan(0);
  });
});

describe("reports", () => {
  it("allows one report per user per meme and hides them from others", async () => {
    const id = await newMeme(ids.alice, "report-me");
    await as(ids.bob, `insert into reports (reporter_id,meme_id,reason) values ($1,$2,'spam')`, [ids.bob, id]);
    expect(await fails(ids.bob, `insert into reports (reporter_id,meme_id,reason) values ($1,$2,'spam again')`, [ids.bob, id])).toBeTruthy();
    expect(await as(ids.alice, `select * from reports`)).toHaveLength(0);
    expect((await as(ids.mod, `select * from reports`)).length).toBeGreaterThan(0);
    expect(await as(ids.bob, `update reports set status='dismissed' returning id`)).toHaveLength(0);
  });
});

describe("meme battles", () => {
  let battle: string; let aMeme: string; let bMeme: string;
  beforeAll(async () => {
    battle = (await root<{ id: string }>(`insert into meme_battles (title,start_at,end_at,status)
      values ('Battle', now() - interval '1 hour', now() + interval '1 day', 'active') returning id`)).rows[0].id;
    aMeme = await newMeme(ids.alice, "a-entry");
    bMeme = await newMeme(ids.bob, "b-entry");
  });
  it("only admins create battles", async () => {
    expect(await fails(ids.alice, `insert into meme_battles (title,start_at,end_at) values ('x', now(), now()+interval '1 day')`)).toBeTruthy();
    expect(await as(ids.admin, `insert into meme_battles (title,start_at,end_at) values ('x', now(), now()+interval '1 day') returning id`)).toHaveLength(1);
  });
  it("lets users submit only their own memes, once per battle", async () => {
    expect(await fails(ids.alice, `insert into battle_entries (battle_id,meme_id,user_id) values ($1,$2,$3)`, [battle, bMeme, ids.alice])).toBeTruthy();
    await as(ids.alice, `insert into battle_entries (battle_id,meme_id,user_id) values ($1,$2,$3)`, [battle, aMeme, ids.alice]);
    await as(ids.bob, `insert into battle_entries (battle_id,meme_id,user_id) values ($1,$2,$3)`, [battle, bMeme, ids.bob]);
    const second = await newMeme(ids.alice, "a2");
    expect(await fails(ids.alice, `insert into battle_entries (battle_id,meme_id,user_id) values ($1,$2,$3)`, [battle, second, ids.alice])).toBeTruthy();
  });
  it("blocks voting for your own entry", async () => {
    expect((await fails(ids.alice, `insert into meme_votes (battle_id,meme_id,user_id) values ($1,$2,$3)`, [battle, aMeme, ids.alice]))?.message).toMatch(/cannot_vote_own/);
  });
  it("allows exactly one vote per user per battle, with no change or retraction", async () => {
    await as(ids.mod, `insert into meme_votes (battle_id,meme_id,user_id) values ($1,$2,$3)`, [battle, aMeme, ids.mod]);
    expect(await fails(ids.mod, `insert into meme_votes (battle_id,meme_id,user_id) values ($1,$2,$3)`, [battle, bMeme, ids.mod])).toBeTruthy();
    expect(await as(ids.mod, `update meme_votes set meme_id=$1 where user_id=$2 returning id`, [bMeme, ids.mod])).toHaveLength(0);
    expect(await as(ids.mod, `delete from meme_votes where user_id=$1 returning id`, [ids.mod])).toHaveLength(0);
  });
  it("cannot vote as someone else or for non-entries", async () => {
    expect(await fails(ids.admin, `insert into meme_votes (battle_id,meme_id,user_id) values ($1,$2,$3)`, [battle, aMeme, ids.bob])).toBeTruthy();
    const stray = await newMeme(ids.admin, "stray");
    expect((await fails(ids.admin, `insert into meme_votes (battle_id,meme_id,user_id) values ($1,$2,$3)`, [battle, stray, ids.admin]))?.message).toMatch(/meme_not_in_battle/);
  });
  it("shows a live leaderboard without exposing voters", async () => {
    const lb = await as<{ title: string; votes: string }>(null, `select title, votes from battle_leaderboard($1)`, [battle]);
    expect(lb[0].title).toBe("a-entry");
    expect(Number(lb[0].votes)).toBe(1);
    expect(await as(ids.bob, `select * from meme_votes`)).toHaveLength(0);
  });
  it("rejects votes after the battle ends", async () => {
    await root(`update meme_battles set end_at = now() - interval '1 minute', start_at = now() - interval '2 days' where id=$1`, [battle]);
    expect((await fails(ids.admin, `insert into meme_votes (battle_id,meme_id,user_id) values ($1,$2,$3)`, [battle, bMeme, ids.admin]))?.message).toMatch(/battle_not_open/);
  });
  it("hides draft battles from the public", async () => {
    await as(ids.admin, `insert into meme_battles (title,start_at,end_at,status) values ('Secret', now(), now()+interval '1 day','draft')`);
    expect((await as<{ title: string }>(null, `select title from meme_battles`)).map((b) => b.title)).not.toContain("Secret");
  });
});

describe("site settings, categories, templates", () => {
  it("is admin-write only", async () => {
    expect(await fails(ids.alice, `update site_settings set value='false'::jsonb where key='publishing_open'`)).toBeNull(); // 0 rows, no error
    expect(await as(ids.alice, `update site_settings set value='false'::jsonb where key='publishing_open' returning id`)).toHaveLength(0);
    expect(await as(ids.admin, `update site_settings set value='true'::jsonb where key='publishing_open' returning id`)).toHaveLength(1);
    expect(await fails(ids.alice, `insert into categories (name,slug) values ('x','xx')`)).toBeTruthy();
    expect(await fails(ids.alice, `insert into meme_templates (title,image_url) values ('x','y')`)).toBeTruthy();
  });
  it("hides inactive templates from the public", async () => {
    await as(ids.admin, `update meme_templates set is_active=false where title='Blank Lime'`);
    expect((await as<{ title: string }>(null, `select title from meme_templates`)).map((t) => t.title)).not.toContain("Blank Lime");
    await as(ids.admin, `update meme_templates set is_active=true where title='Blank Lime'`);
  });
});

describe("hardening", () => {
  it("does not expose internal trigger functions to API roles", async () => {
    for (const fn of ["handle_new_user", "enforce_rate_limit", "validate_vote", "protect_profile_columns"]) {
      expect(await fails(ids.alice, `select public.${fn}()`)).toBeTruthy();
      expect(await fails(null, `select public.${fn}()`)).toBeTruthy();
    }
  });
  it("filters list_memes by language", async () => {
    const id = await newMeme(ids.alice, "english-only");
    await root(`update memes set language='en' where id=$1`, [id]);
    const en = await as<{ title: string }>(null, `select title from list_memes(p_language => 'en')`);
    expect(en.map((m) => m.title)).toContain("english-only");
    const km = await as<{ title: string }>(null, `select title from list_memes(p_language => 'km')`);
    expect(km.map((m) => m.title)).not.toContain("english-only");
  });
  it("never lets anon write to any public table", async () => {
    for (const t of ["memes", "comments", "reactions", "reports", "saved_memes", "meme_votes", "battle_entries", "site_settings", "categories"]) {
      expect(await fails(null, `delete from public.${t}`)).toBeTruthy();
    }
  });
});

describe("follows", () => {
  it("lets a user follow others, once, never themselves, never on someone else's behalf", async () => {
    await as(ids.bob, `insert into follows (follower_id, followee_id) values ($1,$2)`, [ids.bob, ids.alice]);
    expect(await fails(ids.bob, `insert into follows (follower_id, followee_id) values ($1,$2)`, [ids.bob, ids.alice])).toBeTruthy();
    expect(await fails(ids.bob, `insert into follows (follower_id, followee_id) values ($1,$1)`, [ids.bob])).toBeTruthy();
    expect(await fails(ids.bob, `insert into follows (follower_id, followee_id) values ($1,$2)`, [ids.alice, ids.mod])).toBeTruthy();
    expect(await fails(null, `insert into follows (follower_id, followee_id) values ($1,$2)`, [ids.bob, ids.mod])).toBeTruthy();
  });
  it("is publicly readable, and only the follower can unfollow", async () => {
    expect((await as(null, `select * from follows where followee_id=$1`, [ids.alice])).length).toBe(1);
    expect(await as(ids.alice, `delete from follows where follower_id=$1 returning id`, [ids.bob])).toHaveLength(0);
    expect(await as(ids.bob, `delete from follows where follower_id=$1 returning id`, [ids.bob])).toHaveLength(1);
  });
  it("is rate limited (60/min) and blocks suspended users", async () => {
    const f = "00000000-0000-0000-0000-0000000000f0";
    await root(`insert into auth.users (id, raw_user_meta_data) values ($1,'{"username":"fanboy"}')`, [f]);
    for (let i = 0; i < 60; i++) {
      const t = `00000000-0000-0000-0000-${String(1000 + i).padStart(12, "0")}`;
      await root(`insert into auth.users (id, raw_user_meta_data) values ($1,$2)`, [t, JSON.stringify({ username: `t${i}x` })]);
      await as(f, `insert into follows (follower_id, followee_id) values ($1,$2)`, [f, t]);
    }
    expect((await fails(f, `insert into follows (follower_id, followee_id) values ($1,$2)`, [f, ids.alice]))?.message).toMatch(/rate_limit/);
    await as(ids.admin, `update profiles set is_banned=true where id=$1`, [ids.bob]);
    expect(await fails(ids.bob, `insert into follows (follower_id, followee_id) values ($1,$2)`, [ids.bob, ids.mod])).toBeTruthy();
    await as(ids.admin, `update profiles set is_banned=false where id=$1`, [ids.bob]);
  });
  it("is removed with the account (cascade)", async () => {
    const g = "00000000-0000-0000-0000-0000000000f1";
    await root(`insert into auth.users (id, raw_user_meta_data) values ($1,'{"username":"gone"}')`, [g]);
    await as(g, `insert into follows (follower_id, followee_id) values ($1,$2)`, [g, ids.alice]);
    await as(g, `select delete_my_account()`);
    expect((await root(`select 1 from follows where follower_id=$1`, [g])).rows).toHaveLength(0);
  });
});

describe("notifications", () => {
  const owner = "00000000-0000-0000-0000-0000000000a1", fan = "00000000-0000-0000-0000-0000000000a2";
  let meme: string;
  beforeAll(async () => {
    await root(`insert into auth.users (id, raw_user_meta_data) values ($1,'{"username":"notif_owner"}'), ($2,'{"username":"notif_fan"}')`, [owner, fan]);
    meme = await newMeme(owner, "notify-me");
  });
  it("is created by triggers for follow, comment and reaction (and never for yourself)", async () => {
    await as(fan, `insert into follows (follower_id, followee_id) values ($1,$2)`, [fan, owner]);
    await as(fan, `insert into comments (user_id, meme_id, content) values ($1,$2,'so funny')`, [fan, meme]);
    await as(fan, `insert into reactions (user_id, meme_id, reaction_type) values ($1,$2,'laugh')`, [fan, meme]);
    await as(owner, `insert into comments (user_id, meme_id, content) values ($1,$2,'thanks')`, [owner, meme]); // self → none
    const rows = await as<{ type: string; detail: string | null }>(owner, `select type, detail from notifications order by type`);
    expect(rows.map((r) => r.type).sort()).toEqual(["comment", "follow", "reaction"]);
    expect(rows.find((r) => r.type === "reaction")?.detail).toBe("laugh");
  });
  it("de-duplicates repeated reaction toggles", async () => {
    await as(fan, `delete from reactions where user_id=$1`, [fan]);
    await as(fan, `insert into reactions (user_id, meme_id, reaction_type) values ($1,$2,'laugh')`, [fan, meme]);
    expect(await as(owner, `select 1 from notifications where type='reaction'`)).toHaveLength(1);
  });
  it("is private, cannot be forged, and only read_at can change", async () => {
    expect(await as(fan, `select * from notifications`)).toHaveLength(0);
    expect(await fails(fan, `insert into notifications (user_id, actor_id, type) values ($1,$2,'follow')`, [owner, fan])).toBeTruthy();
    expect(await fails(owner, `update notifications set type='follow', actor_id=$1`, [ids.bob])).toBeTruthy();
    expect(await as(owner, `update notifications set read_at = now() where read_at is null returning id`)).toHaveLength(3);
    expect(await as(fan, `update notifications set read_at = null returning id`)).toHaveLength(0);
    expect(await as(fan, `delete from notifications returning id`)).toHaveLength(0);
    expect(await as(owner, `delete from notifications returning id`)).toHaveLength(3);
  });
  it("disappears with the meme / account", async () => {
    await as(fan, `insert into comments (user_id, meme_id, content) values ($1,$2,'again')`, [fan, meme]);
    await as(fan, `select delete_my_account()`);
    expect((await root(`select 1 from notifications where actor_id=$1`, [fan])).rows).toHaveLength(0);
  });
});

describe("onboarding columns", () => {
  it("lets users set their own interests / onboarded_at, but only their own and at most 8 topics", async () => {
    await as(ids.alice, `update profiles set interests = array['food','gaming'], onboarded_at = now() where id=$1`, [ids.alice]);
    expect((await as<{ interests: string[] }>(null, `select interests from profiles where id=$1`, [ids.alice]))[0].interests).toEqual(["food", "gaming"]);
    expect(await as(ids.alice, `update profiles set interests = array['x'] where id=$1 returning id`, [ids.bob])).toHaveLength(0);
    expect(await fails(ids.alice, `update profiles set interests = array['a','b','c','d','e','f','g','h','i'] where id=$1`, [ids.alice])).toBeTruthy();
  });
  it("new profiles start un-onboarded with no interests", async () => {
    const z = "00000000-0000-0000-0000-0000000000b1";
    await root(`insert into auth.users (id, raw_user_meta_data) values ($1,'{"username":"newbie"}')`, [z]);
    const [p] = (await root<{ interests: string[]; onboarded_at: string | null }>(`select interests, onboarded_at from profiles where id=$1`, [z])).rows;
    expect(p.interests).toEqual([]);
    expect(p.onboarded_at).toBeNull();
  });
});

describe("account deletion", () => {
  it("deletes only the caller, cascading their content", async () => {
    const eve = "00000000-0000-0000-0000-00000000000e";
    await root(`insert into auth.users (id, raw_user_meta_data) values ($1,'{"username":"eve"}')`, [eve]);
    const m = await newMeme(eve, "eve-meme");
    await as(ids.bob, `insert into comments (user_id,meme_id,content) values ($1,$2,'hi')`, [ids.bob, m]);
    await as(eve, `select delete_my_account()`);
    expect((await root(`select 1 from auth.users where id=$1`, [eve])).rows).toHaveLength(0);
    expect((await root(`select 1 from profiles where id=$1`, [eve])).rows).toHaveLength(0);
    expect((await root(`select 1 from memes where id=$1`, [m])).rows).toHaveLength(0);
    expect((await root(`select 1 from comments where meme_id=$1`, [m])).rows).toHaveLength(0);
    expect((await root(`select 1 from auth.users where id=$1`, [ids.bob])).rows).toHaveLength(1);
  });
  it("is unavailable to anon and protects the last admin", async () => {
    expect(await fails(null, `select delete_my_account()`)).toBeTruthy();
    const e = await fails(ids.admin, `select delete_my_account()`);
    expect(e?.message).toMatch(/last_admin/);
  });
});

describe("storage policies", () => {
  it("restricts uploads to the user's own folder", async () => {
    await as(ids.alice, `insert into storage.objects (bucket_id,name) values ('memes', $1)`, [`${ids.alice}/a.png`]);
    expect(await fails(ids.alice, `insert into storage.objects (bucket_id,name) values ('memes', $1)`, [`${ids.bob}/a.png`])).toBeTruthy();
    expect(await fails(ids.alice, `insert into storage.objects (bucket_id,name) values ('templates', $1)`, [`${ids.alice}/a.png`])).toBeTruthy();
    await as(ids.admin, `insert into storage.objects (bucket_id,name) values ('templates', 'x/a.png')`);
  });
});
