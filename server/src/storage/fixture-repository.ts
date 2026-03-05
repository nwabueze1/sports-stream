import { getDb } from "./database.js";
import type { Fixture } from "../types/fixture.js";

export function upsertFixture(fixture: Omit<Fixture, "updated_at">): void {
  const db = getDb();
  db.prepare(`
    INSERT INTO fixtures (id, league_id, league_name, league_logo, home_team, home_logo, home_score,
      away_team, away_logo, away_score, status, elapsed, match_date, venue, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
    ON CONFLICT(id) DO UPDATE SET
      league_name = excluded.league_name,
      league_logo = excluded.league_logo,
      home_score = excluded.home_score,
      away_score = excluded.away_score,
      status = excluded.status,
      elapsed = excluded.elapsed,
      venue = excluded.venue,
      updated_at = datetime('now')
  `).run(
    fixture.id, fixture.league_id, fixture.league_name, fixture.league_logo,
    fixture.home_team, fixture.home_logo, fixture.home_score,
    fixture.away_team, fixture.away_logo, fixture.away_score,
    fixture.status, fixture.elapsed, fixture.match_date, fixture.venue
  );
}

export function upsertFixtures(fixtures: Omit<Fixture, "updated_at">[]): void {
  const db = getDb();
  const transaction = db.transaction(() => {
    for (const fixture of fixtures) {
      upsertFixture(fixture);
    }
  });
  transaction();
}

export function getFixturesByDate(date: string): Fixture[] {
  const db = getDb();
  return db.prepare(
    "SELECT * FROM fixtures WHERE match_date = ? ORDER BY status != 'NS', match_date"
  ).all(date) as Fixture[];
}

export function getLiveFixtures(): Fixture[] {
  const db = getDb();
  return db.prepare(
    "SELECT * FROM fixtures WHERE status IN ('1H', '2H', 'HT', 'ET', 'P', 'LIVE') ORDER BY league_name, match_date"
  ).all() as Fixture[];
}

export function getFixtureById(id: number): Fixture | undefined {
  const db = getDb();
  return db.prepare("SELECT * FROM fixtures WHERE id = ?").get(id) as Fixture | undefined;
}

export function setStreamUrl(id: number, streamUrl: string, streamReferer?: string): void {
  const db = getDb();
  db.prepare("UPDATE fixtures SET stream_url = ?, stream_referer = ?, updated_at = datetime('now') WHERE id = ?").run(streamUrl, streamReferer ?? null, id);
}

export function setChannelSlug(id: number, channelSlug: string): void {
  const db = getDb();
  db.prepare("UPDATE fixtures SET channel_slug = ?, updated_at = datetime('now') WHERE id = ?").run(channelSlug, id);
}

export function clearStream(id: number): void {
  const db = getDb();
  db.prepare("UPDATE fixtures SET stream_url = NULL, stream_referer = NULL, channel_slug = NULL, updated_at = datetime('now') WHERE id = ?").run(id);
}
