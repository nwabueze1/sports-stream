export interface Fixture {
  id: number;
  league_id: number;
  league_name: string;
  league_logo: string | null;
  home_team: string;
  home_logo: string | null;
  home_score: number | null;
  away_team: string;
  away_logo: string | null;
  away_score: number | null;
  status: string;
  elapsed: number | null;
  match_date: string;
  venue: string | null;
  stream_url: string | null;
  stream_referer: string | null;
  channel_slug: string | null;
  updated_at: string;
}
