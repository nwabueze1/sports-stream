export interface Restream {
  id: number;
  channel_id: number;
  source_url: string;
  status: "running" | "stopped" | "error";
  pid: number | null;
  started_at: string | null;
  error_message: string | null;
}

export interface CreateRestreamInput {
  channel_id?: number;
  channel_slug?: string;
  source_url: string;
  channel_name?: string;
  category?: string;
}
