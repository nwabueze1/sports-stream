import { API_BASE } from "./constants";

function getAuthHeaders(): Record<string, string> {
  const token = localStorage.getItem("auth_token");
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeaders(),
      ...options?.headers,
    },
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(body.error || `Request failed: ${res.status}`);
  }

  if (res.status === 204) return undefined as T;
  return res.json();
}

// Auth
export function login(password: string) {
  return request<{ token: string }>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ password }),
  });
}

export function verifyToken() {
  return request<{ valid: boolean }>("/auth/verify");
}

// Channels
export interface Channel {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  stream_key: string;
  source_type: "obs" | "iptv" | "url";
  source_url: string | null;
  is_live: number;
  category: string;
  created_at: string;
}

export function getChannels() {
  return request<Channel[]>("/channels");
}

export function getLiveChannels() {
  return request<Channel[]>("/channels/live");
}

export function getChannel(slug: string) {
  return request<Channel>(`/channels/${slug}`);
}

export function createChannel(data: { name: string; description?: string; source_type?: string; source_url?: string; category?: string }) {
  return request<Channel>("/channels", { method: "POST", body: JSON.stringify(data) });
}

export function deleteChannel(slug: string) {
  return request<void>(`/channels/${slug}`, { method: "DELETE" });
}

// Streams
export function getStreamWatch(key: string) {
  return request<{ streamKey: string; hlsUrl: string; qualities: Record<string, string> }>(`/streams/${key}/watch`);
}

// Restreams
export interface Restream {
  id: number;
  channel_id: number;
  source_url: string;
  status: "running" | "stopped" | "error";
  pid: number | null;
  started_at: string | null;
  error_message: string | null;
  channel_name?: string;
  channel_slug?: string;
}

export function getRestreams() {
  return request<Restream[]>("/restream");
}

export function startRestream(data: { source_url: string; channel_slug?: string; channel_name?: string; category?: string }) {
  return request<{ restream: Restream; channel: Channel }>("/restream", { method: "POST", body: JSON.stringify(data) });
}

export function stopRestream(id: number) {
  return request<{ ok: boolean }>(`/restream/${id}`, { method: "DELETE" });
}

export function restartRestream(id: number) {
  return request<{ ok: boolean; restream: Restream }>(`/restream/${id}/restart`, { method: "POST" });
}

export function parseM3U(data: { url?: string; content?: string }) {
  return request<{ name: string; url: string }[]>("/restream/parse-m3u", { method: "POST", body: JSON.stringify(data) });
}
