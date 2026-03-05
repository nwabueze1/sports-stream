import { useState, useEffect } from "react";
import { setFixtureStream, getChannels, type Fixture, type Channel } from "@/lib/api";
import { X, Link as LinkIcon, Globe } from "lucide-react";

interface AddStreamModalProps {
  fixture: Fixture;
  onClose: () => void;
  onSaved: () => void;
}

export function AddStreamModal({ fixture, onClose, onSaved }: AddStreamModalProps) {
  const [streamUrl, setStreamUrl] = useState("");
  const [streamReferer, setStreamReferer] = useState("");
  const [channelSlug, setChannelSlug] = useState("");
  const [channels, setChannels] = useState<Channel[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    getChannels().then(setChannels).catch(() => {});
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!streamUrl && !channelSlug) return;

    setSaving(true);
    setError("");
    try {
      await setFixtureStream(fixture.id, {
        stream_url: streamUrl || undefined,
        stream_referer: streamReferer || undefined,
        channel_slug: channelSlug || undefined,
      });
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to set stream");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60" onClick={onClose}>
      <div className="bg-surface-2 border border-border rounded-lg p-4 space-y-3 w-full max-w-md mx-4" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-medium">
            Add Stream: {fixture.home_team} vs {fixture.away_team}
          </h3>
          <button onClick={onClose} className="text-text-muted hover:text-text p-1">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="text-xs text-text-muted block mb-1">Stream URL (.m3u8)</label>
            <div className="relative">
              <LinkIcon className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-text-muted" />
              <input
                type="text"
                value={streamUrl}
                onChange={(e) => setStreamUrl(e.target.value)}
                placeholder="https://cdn.example.com/.../stream.m3u8"
                className="w-full bg-surface-3 border border-border rounded px-3 py-1.5 pl-8 text-sm focus:outline-none focus:border-accent"
                autoFocus
              />
            </div>
          </div>

          <div>
            <label className="text-xs text-text-muted block mb-1">Referer URL (from DevTools request headers)</label>
            <div className="relative">
              <Globe className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-text-muted" />
              <input
                type="text"
                value={streamReferer}
                onChange={(e) => setStreamReferer(e.target.value)}
                placeholder="https://site-the-stream-came-from.com/page"
                className="w-full bg-surface-3 border border-border rounded px-3 py-1.5 pl-8 text-sm focus:outline-none focus:border-accent"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs text-text-muted">
            <div className="flex-1 h-px bg-border" />
            or link existing channel
            <div className="flex-1 h-px bg-border" />
          </div>

          <select
            value={channelSlug}
            onChange={(e) => setChannelSlug(e.target.value)}
            className="w-full bg-surface-3 border border-border rounded px-3 py-1.5 text-sm focus:outline-none focus:border-accent"
          >
            <option value="">Select a channel...</option>
            {channels.map((ch) => (
              <option key={ch.slug} value={ch.slug}>{ch.name}</option>
            ))}
          </select>

          {error && <p className="text-xs text-live">{error}</p>}

          <button
            type="submit"
            disabled={saving || (!streamUrl && !channelSlug)}
            className="w-full bg-accent hover:bg-accent-hover disabled:opacity-50 text-white rounded px-4 py-1.5 text-sm font-medium transition-colors"
          >
            {saving ? "Saving..." : "Set Stream"}
          </button>
        </form>
      </div>
    </div>
  );
}
