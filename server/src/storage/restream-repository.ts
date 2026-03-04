import { getDb } from "./database.js";
import type { Restream } from "../types/restream.js";

export function createRestream(channelId: number, sourceUrl: string): Restream {
  const db = getDb();
  const result = db.prepare(`
    INSERT INTO restreams (channel_id, source_url, status)
    VALUES (?, ?, 'stopped')
  `).run(channelId, sourceUrl);

  return getRestreamById(result.lastInsertRowid as number)!;
}

export function getRestreamById(id: number): Restream | undefined {
  const db = getDb();
  return db.prepare("SELECT * FROM restreams WHERE id = ?").get(id) as Restream | undefined;
}

export function getActiveRestreams(): Restream[] {
  const db = getDb();
  return db.prepare("SELECT * FROM restreams WHERE status = 'running'").all() as Restream[];
}

export function getByChannelId(channelId: number): Restream[] {
  const db = getDb();
  return db.prepare("SELECT * FROM restreams WHERE channel_id = ?").all(channelId) as Restream[];
}

export function getAllRestreams(): Restream[] {
  const db = getDb();
  return db.prepare(`
    SELECT r.*, c.name as channel_name, c.slug as channel_slug
    FROM restreams r
    JOIN channels c ON r.channel_id = c.id
    ORDER BY r.id DESC
  `).all() as Restream[];
}

export function updateStatus(
  id: number,
  status: Restream["status"],
  pid?: number | null,
  errorMessage?: string | null
): void {
  const db = getDb();
  if (status === "running") {
    db.prepare(`
      UPDATE restreams SET status = ?, pid = ?, started_at = datetime('now'), error_message = NULL
      WHERE id = ?
    `).run(status, pid || null, id);
  } else if (status === "error") {
    db.prepare(`
      UPDATE restreams SET status = ?, pid = NULL, error_message = ?
      WHERE id = ?
    `).run(status, errorMessage || "Unknown error", id);
  } else {
    db.prepare(`
      UPDATE restreams SET status = ?, pid = NULL, error_message = NULL
      WHERE id = ?
    `).run(status, id);
  }
}

export function deleteRestream(id: number): boolean {
  const db = getDb();
  const result = db.prepare("DELETE FROM restreams WHERE id = ?").run(id);
  return result.changes > 0;
}
