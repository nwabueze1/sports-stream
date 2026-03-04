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

export interface CreateChannelInput {
  name: string;
  slug?: string;
  description?: string;
  source_type?: "obs" | "iptv" | "url";
  source_url?: string;
  category?: string;
}
