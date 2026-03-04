import { useParams, Link } from "react-router-dom";
import { useStream } from "@/hooks/useStream";
import { VideoPlayer } from "@/components/player/VideoPlayer";
import { LiveIndicator } from "@/components/stream/LiveIndicator";
import { ArrowLeft, Copy, Check } from "lucide-react";
import { useState } from "react";

export function Watch() {
  const { slug } = useParams<{ slug: string }>();
  const { channel, hlsUrl, qualities, loading, error } = useStream(slug);
  const [copied, setCopied] = useState(false);

  if (loading) {
    return <div className="text-center py-12 text-text-muted">Loading...</div>;
  }

  if (error || !channel) {
    return (
      <div className="text-center py-12">
        <p className="text-text-muted mb-4">{error || "Channel not found"}</p>
        <Link to="/" className="text-accent hover:underline">Back to home</Link>
      </div>
    );
  }

  function copyStreamKey() {
    if (!channel) return;
    navigator.clipboard.writeText(channel.stream_key);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="space-y-4">
      <Link to="/" className="inline-flex items-center gap-1.5 text-sm text-text-muted hover:text-text">
        <ArrowLeft className="w-4 h-4" />
        Back
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Player */}
        <div className="lg:col-span-2">
          {hlsUrl ? (
            <VideoPlayer src={hlsUrl} qualities={qualities} />
          ) : (
            <div className="aspect-video bg-surface-2 rounded-lg flex items-center justify-center border border-border">
              <p className="text-text-muted">Stream is offline</p>
            </div>
          )}
        </div>

        {/* Info sidebar */}
        <div className="space-y-4">
          <div className="bg-surface-2 rounded-lg border border-border p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h1 className="text-lg font-bold">{channel.name}</h1>
              {channel.is_live === 1 && <LiveIndicator />}
            </div>

            {channel.description && (
              <p className="text-sm text-text-muted">{channel.description}</p>
            )}

            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-text-muted">Category</span>
                <span className="capitalize">{channel.category}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-muted">Source</span>
                <span className="uppercase">{channel.source_type}</span>
              </div>
            </div>

            {/* Stream key for OBS setup */}
            <div className="pt-2 border-t border-border">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs text-text-muted">Stream Key</span>
                <button onClick={copyStreamKey} className="text-xs text-accent hover:text-accent-hover flex items-center gap-1">
                  {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                  {copied ? "Copied" : "Copy"}
                </button>
              </div>
              <code className="text-xs bg-surface-3 px-2 py-1 rounded block truncate">
                {channel.stream_key}
              </code>
            </div>

            {/* OBS instructions */}
            <div className="pt-2 border-t border-border text-xs text-text-muted space-y-1">
              <p className="font-medium text-text">OBS Setup</p>
              <p>Server: <code className="bg-surface-3 px-1 rounded">rtmp://localhost:1935</code></p>
              <p>Stream Key: use the key above</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
