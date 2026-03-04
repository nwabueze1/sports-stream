import { useState, useEffect } from "react";
import { getChannels, type Channel } from "@/lib/api";
import { ChannelGrid } from "@/components/stream/ChannelGrid";
import { Radio } from "lucide-react";

function isPlayable(ch: Channel): boolean {
  return ch.is_live === 1 || ((ch.source_type === "iptv" || ch.source_type === "url") && !!ch.source_url);
}

const CATEGORY_LABELS: Record<string, string> = {
  all: "All",
  football: "Football",
  mma: "MMA",
  news: "News",
  entertainment: "Entertainment",
  movies: "Movies",
  kids: "Kids",
  music: "Music",
  documentary: "Documentary",
};

export function Home() {
  const [channels, setChannels] = useState<Channel[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState("all");

  async function load() {
    try {
      const all = await getChannels();
      setChannels(all);
    } catch (err) {
      console.error("Failed to load channels:", err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    const interval = setInterval(load, 5000);
    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return <div className="text-center py-12 text-text-muted">Loading...</div>;
  }

  // Get unique categories from actual data
  const availableCategories = ["all", ...Array.from(new Set(channels.map((ch) => ch.category))).sort()];

  const filtered = channels.filter((ch) => {
    if (category !== "all" && ch.category !== category) return false;
    return true;
  });

  const liveChannels = filtered.filter(isPlayable);
  const offlineChannels = filtered.filter((ch) => !isPlayable(ch));

  return (
    <div className="space-y-6">
      {/* Category filter */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {availableCategories.map((cat) => {
          const count = channels.filter((ch) => cat === "all" || ch.category === cat).length;
          return (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`px-3 py-1.5 rounded-full text-sm whitespace-nowrap transition-colors ${
                category === cat
                  ? "bg-accent text-white"
                  : "bg-surface-2 text-text-muted hover:text-text hover:bg-surface-3"
              }`}
            >
              {CATEGORY_LABELS[cat] || cat} ({count})
            </button>
          );
        })}
      </div>

      {/* Live Now */}
      <section>
        <div className="flex items-center gap-2 mb-4">
          <Radio className="w-5 h-5 text-live" />
          <h2 className="text-xl font-bold">Live Now</h2>
          {liveChannels.length > 0 && (
            <span className="text-sm text-text-muted">({liveChannels.length})</span>
          )}
        </div>
        {liveChannels.length > 0 ? (
          <ChannelGrid channels={liveChannels} />
        ) : (
          <div className="text-center py-8 text-text-muted border border-border rounded-lg bg-surface-2">
            No streams are live right now
          </div>
        )}
      </section>

      {/* Offline Channels */}
      {offlineChannels.length > 0 && (
        <section>
          <h2 className="text-xl font-bold mb-4">Offline</h2>
          <ChannelGrid channels={offlineChannels} />
        </section>
      )}
    </div>
  );
}
