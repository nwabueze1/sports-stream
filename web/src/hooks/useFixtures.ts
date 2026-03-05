import { useState, useEffect, useCallback } from "react";
import { getFixtures, getLiveFixtures, type Fixture } from "@/lib/api";

interface LeagueGroup {
  league_id: number;
  league_name: string;
  league_logo: string | null;
  fixtures: Fixture[];
}

interface UseFixturesResult {
  leagues: LeagueGroup[];
  liveCount: number;
  loading: boolean;
  error: string | null;
  refresh: () => void;
}

const LIVE_STATUSES = new Set(["1H", "2H", "HT", "ET", "P", "LIVE"]);

function groupByLeague(fixtures: Fixture[]): LeagueGroup[] {
  const map = new Map<number, LeagueGroup>();

  for (const f of fixtures) {
    let group = map.get(f.league_id);
    if (!group) {
      group = { league_id: f.league_id, league_name: f.league_name, league_logo: f.league_logo, fixtures: [] };
      map.set(f.league_id, group);
    }
    group.fixtures.push(f);
  }

  // Sort fixtures within each league: live first, then upcoming (NS), then finished
  for (const group of map.values()) {
    group.fixtures.sort((a, b) => {
      const aLive = LIVE_STATUSES.has(a.status) ? 0 : a.status === "NS" ? 1 : 2;
      const bLive = LIVE_STATUSES.has(b.status) ? 0 : b.status === "NS" ? 1 : 2;
      return aLive - bLive;
    });
  }

  // Sort leagues: those with live matches first
  return Array.from(map.values()).sort((a, b) => {
    const aHasLive = a.fixtures.some((f) => LIVE_STATUSES.has(f.status)) ? 0 : 1;
    const bHasLive = b.fixtures.some((f) => LIVE_STATUSES.has(f.status)) ? 0 : 1;
    if (aHasLive !== bHasLive) return aHasLive - bHasLive;
    return a.league_name.localeCompare(b.league_name);
  });
}

export function useFixtures(date?: string): UseFixturesResult {
  const [fixtures, setFixtures] = useState<Fixture[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setError(null);
      const data = await getFixtures(date);
      setFixtures(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load fixtures");
    } finally {
      setLoading(false);
    }
  }, [date]);

  useEffect(() => {
    setLoading(true);
    load();
  }, [load]);

  // Auto-refresh: 30s if live matches, 5min otherwise
  useEffect(() => {
    const liveCount = fixtures.filter((f) => LIVE_STATUSES.has(f.status)).length;
    const interval = liveCount > 0 ? 30_000 : 5 * 60_000;
    const timer = setInterval(load, interval);
    return () => clearInterval(timer);
  }, [fixtures, load]);

  const liveCount = fixtures.filter((f) => LIVE_STATUSES.has(f.status)).length;
  const leagues = groupByLeague(fixtures);

  return { leagues, liveCount, loading, error, refresh: load };
}
