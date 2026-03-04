import { Link } from "react-router-dom";
import { type Channel } from "@/lib/api";
import { LiveIndicator } from "./LiveIndicator";

export function ChannelCard({ channel }: { channel: Channel }) {
  const isLive = channel.is_live === 1;
  const hasSource = (channel.source_type === "iptv" || channel.source_type === "url") && channel.source_url;
  const isPlayable = isLive || hasSource;

  return (
    <Link
      to={`/watch/${channel.slug}`}
      className="block rounded-lg border border-border bg-surface-2 overflow-hidden hover:border-accent/50 transition-colors group"
    >
      {/* Thumbnail area */}
      <div className="aspect-video bg-surface-3 flex items-center justify-center relative">
        {isPlayable ? (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-12 h-12 rounded-full bg-accent/20 flex items-center justify-center group-hover:bg-accent/30 transition-colors">
              <div className="w-0 h-0 border-l-[16px] border-l-accent border-t-[10px] border-t-transparent border-b-[10px] border-b-transparent ml-1" />
            </div>
          </div>
        ) : (
          <span className="text-text-muted text-sm">Offline</span>
        )}
        {isPlayable && (
          <div className="absolute top-2 left-2">
            <LiveIndicator />
          </div>
        )}
        <div className="absolute top-2 right-2">
          <span className="text-xs px-2 py-0.5 rounded bg-surface/80 text-text-muted capitalize">
            {channel.category}
          </span>
        </div>
      </div>

      {/* Info */}
      <div className="p-3">
        <h3 className="font-medium text-sm truncate">{channel.name}</h3>
        {channel.description && (
          <p className="text-xs text-text-muted mt-0.5 truncate">{channel.description}</p>
        )}
        <div className="flex items-center gap-2 mt-1.5">
          <span className="text-xs text-text-muted capitalize">{channel.source_type}</span>
        </div>
      </div>
    </Link>
  );
}
