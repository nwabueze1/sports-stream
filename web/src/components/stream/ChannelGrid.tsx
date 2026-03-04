import { type Channel } from "@/lib/api";
import { ChannelCard } from "./ChannelCard";

export function ChannelGrid({ channels }: { channels: Channel[] }) {
  if (channels.length === 0) {
    return (
      <div className="text-center py-12 text-text-muted">
        <p>No channels found</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
      {channels.map((channel) => (
        <ChannelCard key={channel.id} channel={channel} />
      ))}
    </div>
  );
}
