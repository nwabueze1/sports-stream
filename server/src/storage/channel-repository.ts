import { nanoid } from "nanoid";
import { getDb } from "./database.js";
import type { Channel, CreateChannelInput } from "../types/channel.js";

function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function createChannel(input: CreateChannelInput): Channel {
  const db = getDb();
  const slug = input.slug || slugify(input.name);
  const streamKey = nanoid(12);

  const stmt = db.prepare(`
    INSERT INTO channels (name, slug, description, stream_key, source_type, source_url, category)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  const result = stmt.run(
    input.name,
    slug,
    input.description || null,
    streamKey,
    input.source_type || "obs",
    input.source_url || null,
    input.category || "football"
  );

  return getChannelById(result.lastInsertRowid as number)!;
}

export function getChannelById(id: number): Channel | undefined {
  const db = getDb();
  return db.prepare("SELECT * FROM channels WHERE id = ?").get(id) as Channel | undefined;
}

export function getBySlug(slug: string): Channel | undefined {
  const db = getDb();
  return db.prepare("SELECT * FROM channels WHERE slug = ?").get(slug) as Channel | undefined;
}

export function getByStreamKey(streamKey: string): Channel | undefined {
  const db = getDb();
  return db.prepare("SELECT * FROM channels WHERE stream_key = ?").get(streamKey) as Channel | undefined;
}

export function getAllChannels(): Channel[] {
  const db = getDb();
  return db.prepare("SELECT * FROM channels ORDER BY created_at DESC").all() as Channel[];
}

export function getLiveChannels(): Channel[] {
  const db = getDb();
  return db.prepare("SELECT * FROM channels WHERE is_live = 1 ORDER BY name").all() as Channel[];
}

export function setChannelLive(streamKey: string, isLive: boolean): void {
  const db = getDb();
  db.prepare("UPDATE channels SET is_live = ? WHERE stream_key = ?").run(isLive ? 1 : 0, streamKey);
}

export function setChannelLiveBySlug(slug: string, isLive: boolean): void {
  const db = getDb();
  db.prepare("UPDATE channels SET is_live = ? WHERE slug = ?").run(isLive ? 1 : 0, slug);
}

export function updateChannel(slug: string, updates: Partial<CreateChannelInput>): Channel | undefined {
  const db = getDb();
  const channel = getBySlug(slug);
  if (!channel) return undefined;

  const fields: string[] = [];
  const values: unknown[] = [];

  if (updates.name !== undefined) { fields.push("name = ?"); values.push(updates.name); }
  if (updates.description !== undefined) { fields.push("description = ?"); values.push(updates.description); }
  if (updates.source_type !== undefined) { fields.push("source_type = ?"); values.push(updates.source_type); }
  if (updates.source_url !== undefined) { fields.push("source_url = ?"); values.push(updates.source_url); }
  if (updates.category !== undefined) { fields.push("category = ?"); values.push(updates.category); }

  if (fields.length === 0) return channel;

  values.push(slug);
  db.prepare(`UPDATE channels SET ${fields.join(", ")} WHERE slug = ?`).run(...values);

  return getBySlug(slug);
}

export function deleteChannel(slug: string): boolean {
  const db = getDb();
  const result = db.prepare("DELETE FROM channels WHERE slug = ?").run(slug);
  return result.changes > 0;
}
