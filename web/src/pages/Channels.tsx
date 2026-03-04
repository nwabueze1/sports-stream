import { useState, useEffect } from "react";
import { getChannels, type Channel } from "@/lib/api";
import { ChannelGrid } from "@/components/stream/ChannelGrid";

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

export function Channels() {
  const [channels, setChannels] = useState<Channel[]>([]);
  const [status, setStatus] = useState<"all" | "live" | "offline">("all");
  const [category, setCategory] = useState("all");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const data = await getChannels();
        setChannels(data);
      } catch (err) {
        console.error("Failed to load channels:", err);
      } finally {
        setLoading(false);
      }
    }
    load();
    const interval = setInterval(load, 5000);
    return () => clearInterval(interval);
  }, []);

  const availableCategories = ["all", ...Array.from(new Set(channels.map((ch) => ch.category))).sort()];

  const filtered = channels.filter((ch) => {
    if (category !== "all" && ch.category !== category) return false;
    if (status === "live") return isPlayable(ch);
    if (status === "offline") return !isPlayable(ch);
    return true;
  });

  if (loading) {
    return <div className="text-center py-12 text-text-muted">Loading...</div>;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">Channels</h1>
        <div className="flex gap-1">
          {(["all", "live", "offline"] as const).map((f) => (
            <button
              key={f}
              onClick={() => setStatus(f)}
              className={`px-3 py-1 rounded text-sm capitalize ${
                status === f
                  ? "bg-accent text-white"
                  : "bg-surface-2 text-text-muted hover:text-text"
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* Category filter */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {availableCategories.map((cat) => (
          <button
            key={cat}
            onClick={() => setCategory(cat)}
            className={`px-3 py-1.5 rounded-full text-sm whitespace-nowrap transition-colors ${
              category === cat
                ? "bg-accent text-white"
                : "bg-surface-2 text-text-muted hover:text-text hover:bg-surface-3"
            }`}
          >
            {CATEGORY_LABELS[cat] || cat}
          </button>
        ))}
      </div>

      <ChannelGrid channels={filtered} />
    </div>
  );
}
