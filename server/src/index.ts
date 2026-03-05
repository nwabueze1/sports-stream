import { startServer } from "./api/server.js";
import { closeDb } from "./storage/database.js";
import * as restreamer from "./media/restreamer.js";
import * as transcoder from "./media/transcoder.js";
import * as restreamRepo from "./storage/restream-repository.js";
import * as channelRepo from "./storage/channel-repository.js";
import { startLiveSync, stopLiveSync } from "./media/live-sync.js";
import { startFixtureSync, stopFixtureSync } from "./media/fixture-sync.js";

// Auto-restore restreams that were running before shutdown
function restoreRestreams(): void {
  const activeRestreams = restreamRepo.getActiveRestreams();
  if (activeRestreams.length === 0) return;

  console.log(`Restoring ${activeRestreams.length} active restream(s)...`);
  for (const rs of activeRestreams) {
    const channel = channelRepo.getChannelById(rs.channel_id);
    if (!channel) {
      console.warn(`Channel ${rs.channel_id} not found for restream ${rs.id}, marking as error`);
      restreamRepo.updateStatus(rs.id, "error", null, "Channel not found");
      continue;
    }
    restreamer.startRestream(rs.id, rs.source_url, channel.stream_key);
  }
}

// Graceful shutdown
function shutdown(): void {
  console.log("\nShutting down...");
  stopLiveSync();
  stopFixtureSync();
  restreamer.stopAll();
  transcoder.stopAll();
  closeDb();
  process.exit(0);
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

// Start
restoreRestreams();
startServer();
startLiveSync();
startFixtureSync();
