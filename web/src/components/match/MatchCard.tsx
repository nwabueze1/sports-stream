import { Link } from "react-router-dom";
import { Play, Plus, X } from "lucide-react";
import type { Fixture } from "@/lib/api";

const LIVE_STATUSES = new Set(["1H", "2H", "HT", "ET", "P", "LIVE"]);

function StatusBadge({ fixture }: { fixture: Fixture }) {
  const isLive = LIVE_STATUSES.has(fixture.status);

  if (isLive) {
    return (
      <span className="inline-flex items-center gap-1.5">
        <span className="relative flex h-2 w-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-live opacity-75" />
          <span className="relative inline-flex rounded-full h-2 w-2 bg-live" />
        </span>
        <span className="text-xs font-semibold text-live">
          {fixture.elapsed ? `${fixture.elapsed}'` : fixture.status}
        </span>
      </span>
    );
  }

  if (fixture.status === "HT") {
    return <span className="text-xs font-semibold text-yellow-500">HT</span>;
  }

  if (fixture.status === "FT") {
    return <span className="text-xs font-semibold text-text-muted">FT</span>;
  }

  if (fixture.status === "NS") {
    // Show kick-off time
    const time = new Date(fixture.match_date + "T00:00:00").toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    return <span className="text-xs text-text-muted">{time}</span>;
  }

  return <span className="text-xs text-text-muted">{fixture.status}</span>;
}

function TeamLogo({ src, name }: { src: string | null; name: string }) {
  if (!src) {
    return <div className="w-6 h-6 rounded-full bg-surface-3 flex items-center justify-center text-[10px] font-bold text-text-muted">{name[0]}</div>;
  }
  return <img src={src} alt={name} className="w-6 h-6 object-contain" onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }} />;
}

interface MatchCardProps {
  fixture: Fixture;
  isAdmin?: boolean;
  onAddStream?: (fixture: Fixture) => void;
  onRemoveStream?: (fixture: Fixture) => void;
}

export function MatchCard({ fixture, isAdmin, onAddStream, onRemoveStream }: MatchCardProps) {
  const isLive = LIVE_STATUSES.has(fixture.status);
  const hasStream = !!fixture.stream_url || !!fixture.channel_slug;
  const started = fixture.status !== "NS";

  return (
    <div className={`flex items-center gap-3 px-4 py-3 rounded-lg border transition-colors ${
      isLive ? "border-live/30 bg-live/5" : "border-border bg-surface-2"
    }`}>
      {/* Teams + Score */}
      <div className="flex-1 min-w-0 space-y-1.5">
        <div className="flex items-center gap-2">
          <TeamLogo src={fixture.home_logo} name={fixture.home_team} />
          <span className="text-sm font-medium truncate">{fixture.home_team}</span>
          {started && <span className="ml-auto text-sm font-bold tabular-nums">{fixture.home_score ?? "-"}</span>}
        </div>
        <div className="flex items-center gap-2">
          <TeamLogo src={fixture.away_logo} name={fixture.away_team} />
          <span className="text-sm font-medium truncate">{fixture.away_team}</span>
          {started && <span className="ml-auto text-sm font-bold tabular-nums">{fixture.away_score ?? "-"}</span>}
        </div>
      </div>

      {/* Status */}
      <div className="flex flex-col items-center gap-1 min-w-[50px]">
        <StatusBadge fixture={fixture} />
        {!started && (
          <span className="text-[10px] text-text-muted">
            {fixture.venue ? fixture.venue.slice(0, 15) : ""}
          </span>
        )}
      </div>

      {/* Actions */}
      <div className="flex items-center gap-1 ml-2">
        {hasStream ? (
          <div className="flex items-center gap-1">
            <Link
              to={`/watch/match/${fixture.id}`}
              className="flex items-center gap-1 px-3 py-1.5 rounded-md bg-accent hover:bg-accent-hover text-white text-xs font-medium transition-colors"
            >
              <Play className="w-3 h-3" />
              Watch
            </Link>
            {isAdmin && (
              <button
                onClick={() => onRemoveStream?.(fixture)}
                className="p-1.5 rounded-md text-text-muted hover:text-live transition-colors"
                title="Remove stream"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        ) : isAdmin ? (
          <button
            onClick={() => onAddStream?.(fixture)}
            className="flex items-center gap-1 px-3 py-1.5 rounded-md bg-surface-3 hover:bg-border text-text-muted hover:text-text text-xs transition-colors"
          >
            <Plus className="w-3 h-3" />
            Stream
          </button>
        ) : null}
      </div>
    </div>
  );
}
