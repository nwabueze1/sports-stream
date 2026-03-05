import { useState, useEffect, useCallback } from "react";
import { useParams, Link } from "react-router-dom";
import { getFixture, getChannel, type Fixture, type Channel } from "@/lib/api";
import { API_BASE, MEDIAMTX_HLS_BASE } from "@/lib/constants";
import { VideoPlayer } from "@/components/player/VideoPlayer";
import { ArrowLeft } from "lucide-react";

const LIVE_STATUSES = new Set(["1H", "2H", "HT", "ET", "P", "LIVE"]);

export function WatchMatch() {
  const { fixtureId } = useParams<{ fixtureId: string }>();
  const [fixture, setFixture] = useState<Fixture | null>(null);
  const [hlsUrl, setHlsUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadFixture = useCallback(async () => {
    if (!fixtureId) return;

    try {
      const f = await getFixture(parseInt(fixtureId, 10));
      setFixture(f);
      return f;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load fixture");
      return null;
    }
  }, [fixtureId]);

  useEffect(() => {
    if (!fixtureId) return;

    let cancelled = false;

    async function load() {
      try {
        setLoading(true);
        setError(null);

        const f = await loadFixture();
        if (cancelled || !f) return;

        // Resolve HLS URL
        if (f.stream_url) {
          let proxyUrl = `${API_BASE}/proxy/hls?url=${encodeURIComponent(f.stream_url)}`;
          if (f.stream_referer) {
            proxyUrl += `&referer=${encodeURIComponent(f.stream_referer)}`;
          }
          setHlsUrl(proxyUrl);
        } else if (f.channel_slug) {
          const channel = await getChannel(f.channel_slug);
          if (cancelled) return;

          if ((channel.source_type === "iptv" || channel.source_type === "url") && channel.source_url) {
            setHlsUrl(`${API_BASE}/proxy/hls?url=${encodeURIComponent(channel.source_url)}`);
          } else if (channel.is_live) {
            setHlsUrl(`${MEDIAMTX_HLS_BASE}/${channel.stream_key}/index.m3u8`);
          }
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => { cancelled = true; };
  }, [fixtureId, loadFixture]);

  // Auto-refresh score for live matches
  useEffect(() => {
    if (!fixture || !LIVE_STATUSES.has(fixture.status)) return;

    const timer = setInterval(loadFixture, 30_000);
    return () => clearInterval(timer);
  }, [fixture, loadFixture]);

  if (loading) {
    return <div className="text-center py-12 text-text-muted">Loading...</div>;
  }

  if (error || !fixture) {
    return (
      <div className="text-center py-12">
        <p className="text-text-muted mb-4">{error || "Fixture not found"}</p>
        <Link to="/matches" className="text-accent hover:underline">Back to matches</Link>
      </div>
    );
  }

  const isLive = LIVE_STATUSES.has(fixture.status);
  const started = fixture.status !== "NS";

  return (
    <div className="space-y-4">
      <Link to="/matches" className="inline-flex items-center gap-1.5 text-sm text-text-muted hover:text-text">
        <ArrowLeft className="w-4 h-4" />
        Back to Matches
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Player */}
        <div className="lg:col-span-2">
          {hlsUrl ? (
            <VideoPlayer src={hlsUrl} />
          ) : (
            <div className="aspect-video bg-surface-2 rounded-lg flex items-center justify-center border border-border">
              <p className="text-text-muted">No stream available for this match</p>
            </div>
          )}
        </div>

        {/* Match info sidebar */}
        <div className="space-y-4">
          <div className="bg-surface-2 rounded-lg border border-border p-4 space-y-4">
            {/* Status */}
            <div className="text-center">
              {isLive && (
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-live/20 text-live text-xs font-semibold">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-live opacity-75" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-live" />
                  </span>
                  LIVE {fixture.elapsed ? `${fixture.elapsed}'` : ""}
                </span>
              )}
              {!isLive && (
                <span className="text-xs text-text-muted font-semibold">{fixture.status}</span>
              )}
            </div>

            {/* Teams + Score */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {fixture.home_logo && (
                    <img src={fixture.home_logo} alt="" className="w-8 h-8 object-contain" />
                  )}
                  <span className="font-medium">{fixture.home_team}</span>
                </div>
                {started && <span className="text-2xl font-bold tabular-nums">{fixture.home_score ?? "-"}</span>}
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {fixture.away_logo && (
                    <img src={fixture.away_logo} alt="" className="w-8 h-8 object-contain" />
                  )}
                  <span className="font-medium">{fixture.away_team}</span>
                </div>
                {started && <span className="text-2xl font-bold tabular-nums">{fixture.away_score ?? "-"}</span>}
              </div>
            </div>

            {/* Details */}
            <div className="border-t border-border pt-3 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-text-muted">League</span>
                <span>{fixture.league_name}</span>
              </div>
              {fixture.venue && (
                <div className="flex justify-between">
                  <span className="text-text-muted">Venue</span>
                  <span className="text-right">{fixture.venue}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-text-muted">Date</span>
                <span>{new Date(fixture.match_date + "T12:00:00").toLocaleDateString()}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
