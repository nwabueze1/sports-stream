import { config } from "../config.js";
import type { Fixture } from "../types/fixture.js";

interface ApiFixture {
  fixture: {
    id: number;
    date: string;
    status: { short: string; elapsed: number | null };
    venue: { name: string | null } | null;
  };
  league: {
    id: number;
    name: string;
    logo: string | null;
  };
  teams: {
    home: { name: string; logo: string | null };
    away: { name: string; logo: string | null };
  };
  goals: {
    home: number | null;
    away: number | null;
  };
}

interface ApiResponse {
  response: ApiFixture[];
  errors: Record<string, string>;
}

async function apiRequest(endpoint: string): Promise<ApiFixture[]> {
  const { apiKey, apiHost } = config.football;
  if (!apiKey) return [];

  const url = `https://${apiHost}${endpoint}`;
  const response = await fetch(url, {
    headers: {
      "x-apisports-key": apiKey,
    },
    signal: AbortSignal.timeout(10000),
  });

  const remaining = response.headers.get("x-ratelimit-requests-remaining");
  if (remaining) {
    console.log(`Football API: ${remaining} requests remaining today`);
  }

  if (!response.ok) {
    console.error(`Football API error: ${response.status} ${response.statusText}`);
    return [];
  }

  const data = (await response.json()) as ApiResponse;

  if (Object.keys(data.errors).length > 0) {
    console.error("Football API errors:", data.errors);
    return [];
  }

  return data.response;
}

function mapFixture(item: ApiFixture): Omit<Fixture, "updated_at" | "stream_url" | "channel_slug"> {
  const matchDate = item.fixture.date.split("T")[0];
  return {
    id: item.fixture.id,
    league_id: item.league.id,
    league_name: item.league.name,
    league_logo: item.league.logo,
    home_team: item.teams.home.name,
    home_logo: item.teams.home.logo,
    home_score: item.goals.home,
    away_team: item.teams.away.name,
    away_logo: item.teams.away.logo,
    away_score: item.goals.away,
    status: item.fixture.status.short,
    elapsed: item.fixture.status.elapsed,
    match_date: matchDate,
    venue: item.fixture.venue?.name ?? null,
  };
}

export async function fetchFixturesByDate(date: string): Promise<Omit<Fixture, "updated_at" | "stream_url" | "channel_slug">[]> {
  try {
    const items = await apiRequest(`/fixtures?date=${date}`);
    return items.map(mapFixture);
  } catch (err) {
    console.error("Failed to fetch fixtures by date:", err);
    return [];
  }
}

export async function fetchLiveFixtures(): Promise<Omit<Fixture, "updated_at" | "stream_url" | "channel_slug">[]> {
  try {
    const items = await apiRequest("/fixtures?live=all");
    return items.map(mapFixture);
  } catch (err) {
    console.error("Failed to fetch live fixtures:", err);
    return [];
  }
}
