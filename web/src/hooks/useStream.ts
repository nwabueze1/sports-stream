import { useState, useEffect } from "react";
import { getChannel, getStreamWatch, type Channel } from "@/lib/api";
import { API_BASE, MEDIAMTX_HLS_BASE } from "@/lib/constants";

interface StreamInfo {
  channel: Channel | null;
  hlsUrl: string | null;
  qualities: Record<string, string>;
  loading: boolean;
  error: string | null;
}

export function useStream(slug: string | undefined): StreamInfo {
  const [channel, setChannel] = useState<Channel | null>(null);
  const [hlsUrl, setHlsUrl] = useState<string | null>(null);
  const [qualities, setQualities] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!slug) return;

    let cancelled = false;

    async function load() {
      try {
        setLoading(true);
        setError(null);

        const ch = await getChannel(slug!);
        if (cancelled) return;
        setChannel(ch);

        // IPTV/URL channels: proxy through backend to avoid CORS
        if ((ch.source_type === "iptv" || ch.source_type === "url") && ch.source_url) {
          setHlsUrl(`${API_BASE}/proxy/hls?url=${encodeURIComponent(ch.source_url)}`);
        } else if (ch.is_live) {
          // OBS channels: play via MediaMTX
          setHlsUrl(`${MEDIAMTX_HLS_BASE}/${ch.stream_key}/index.m3u8`);

          try {
            const watchInfo = await getStreamWatch(ch.stream_key);
            if (!cancelled) {
              setQualities(watchInfo.qualities);
            }
          } catch {
            // Quality info not critical
          }
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load stream");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => { cancelled = true; };
  }, [slug]);

  return { channel, hlsUrl, qualities, loading, error };
}
