import { MatchCard } from "./MatchCard";
import type { Fixture } from "@/lib/api";

interface LeagueGroupProps {
  league_name: string;
  league_logo: string | null;
  fixtures: Fixture[];
  isAdmin?: boolean;
  onAddStream?: (fixture: Fixture) => void;
  onRemoveStream?: (fixture: Fixture) => void;
}

export function LeagueGroup({ league_name, league_logo, fixtures, isAdmin, onAddStream, onRemoveStream }: LeagueGroupProps) {
  return (
    <section className="space-y-2">
      <div className="flex items-center gap-2 px-1">
        {league_logo ? (
          <img src={league_logo} alt={league_name} className="w-5 h-5 object-contain" onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }} />
        ) : (
          <div className="w-5 h-5 rounded bg-surface-3" />
        )}
        <h3 className="text-sm font-semibold text-text-muted">{league_name}</h3>
        <span className="text-xs text-text-muted">({fixtures.length})</span>
      </div>
      <div className="space-y-1.5">
        {fixtures.map((f) => (
          <MatchCard key={f.id} fixture={f} isAdmin={isAdmin} onAddStream={onAddStream} onRemoveStream={onRemoveStream} />
        ))}
      </div>
    </section>
  );
}
