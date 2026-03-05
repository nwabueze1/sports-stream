import { useState, useEffect } from "react";
import { useFixtures } from "@/hooks/useFixtures";
import { LeagueGroup } from "@/components/match/LeagueGroup";
import { AddStreamModal } from "@/components/match/AddStreamModal";
import { verifyToken, syncFixtures, removeFixtureStream, type Fixture } from "@/lib/api";
import { Trophy, RefreshCw, ChevronLeft, ChevronRight } from "lucide-react";

function formatDate(date: Date): string {
  return date.toISOString().split("T")[0];
}

function displayDate(dateStr: string): string {
  const today = formatDate(new Date());
  const yesterday = formatDate(new Date(Date.now() - 86400000));
  const tomorrow = formatDate(new Date(Date.now() + 86400000));

  if (dateStr === today) return "Today";
  if (dateStr === yesterday) return "Yesterday";
  if (dateStr === tomorrow) return "Tomorrow";

  return new Date(dateStr + "T12:00:00").toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

export function Matches() {
  const [date, setDate] = useState(formatDate(new Date()));
  const { leagues, liveCount, loading, error, refresh } = useFixtures(date);
  const [isAdmin, setIsAdmin] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [editingFixture, setEditingFixture] = useState<Fixture | null>(null);

  useEffect(() => {
    const token = localStorage.getItem("auth_token");
    if (token) {
      verifyToken().then(() => setIsAdmin(true)).catch(() => {});
    }
  }, []);

  function shiftDate(days: number) {
    const d = new Date(date + "T12:00:00");
    d.setDate(d.getDate() + days);
    setDate(formatDate(d));
  }

  async function handleSync() {
    setSyncing(true);
    try {
      await syncFixtures();
      refresh();
    } catch (err) {
      console.error("Sync failed:", err);
    } finally {
      setSyncing(false);
    }
  }

  async function handleRemoveStream(fixture: Fixture) {
    try {
      await removeFixtureStream(fixture.id);
      refresh();
    } catch (err) {
      console.error("Failed to remove stream:", err);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Trophy className="w-5 h-5 text-accent" />
          <h1 className="text-xl font-bold">Matches</h1>
          {liveCount > 0 && (
            <span className="text-xs px-2 py-0.5 rounded-full bg-live/20 text-live font-semibold">
              {liveCount} LIVE
            </span>
          )}
        </div>

        {isAdmin && (
          <button
            onClick={handleSync}
            disabled={syncing}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-surface-2 border border-border text-sm text-text-muted hover:text-text transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncing ? "animate-spin" : ""}`} />
            Sync
          </button>
        )}
      </div>

      {/* Date picker */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => shiftDate(-1)}
          className="p-1.5 rounded-md bg-surface-2 border border-border text-text-muted hover:text-text transition-colors"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <div className="flex items-center gap-2">
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="bg-surface-2 border border-border rounded-md px-3 py-1.5 text-sm focus:outline-none focus:border-accent"
          />
          <span className="text-sm font-medium text-text-muted">{displayDate(date)}</span>
        </div>
        <button
          onClick={() => shiftDate(1)}
          className="p-1.5 rounded-md bg-surface-2 border border-border text-text-muted hover:text-text transition-colors"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
        {date !== formatDate(new Date()) && (
          <button
            onClick={() => setDate(formatDate(new Date()))}
            className="text-xs text-accent hover:text-accent-hover transition-colors"
          >
            Today
          </button>
        )}
      </div>

      {/* Add Stream Form */}
      {editingFixture && (
        <AddStreamModal
          fixture={editingFixture}
          onClose={() => setEditingFixture(null)}
          onSaved={() => {
            setEditingFixture(null);
            refresh();
          }}
        />
      )}

      {/* Loading */}
      {loading && (
        <div className="text-center py-12 text-text-muted">Loading fixtures...</div>
      )}

      {/* Error */}
      {error && (
        <div className="text-center py-8 text-live border border-live/30 rounded-lg bg-live/5">
          {error}
        </div>
      )}

      {/* Fixtures */}
      {!loading && !error && leagues.length === 0 && (
        <div className="text-center py-12 text-text-muted border border-border rounded-lg bg-surface-2">
          No fixtures for {displayDate(date)}
        </div>
      )}

      <div className="space-y-6">
        {leagues.map((league) => (
          <LeagueGroup
            key={league.league_id}
            league_name={league.league_name}
            league_logo={league.league_logo}
            fixtures={league.fixtures}
            isAdmin={isAdmin}
            onAddStream={setEditingFixture}
            onRemoveStream={handleRemoveStream}
          />
        ))}
      </div>
    </div>
  );
}
