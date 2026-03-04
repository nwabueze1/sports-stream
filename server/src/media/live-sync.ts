import { config } from "../config.js";
import * as channelRepo from "../storage/channel-repository.js";

interface MediaMTXPath {
  name: string;
  ready: boolean;
  readyTime: string | null;
  tracks: unknown[];
  bytesReceived: number;
  bytesSent: number;
  readers: { type: string }[];
}

interface MediaMTXPathList {
  items: MediaMTXPath[] | null;
}

let syncInterval: ReturnType<typeof setInterval> | null = null;

async function fetchActivePaths(): Promise<Set<string>> {
  try {
    const response = await fetch(`${config.mediamtx.apiUrl}/v3/paths/list`);
    if (!response.ok) return new Set();

    const data = (await response.json()) as MediaMTXPathList;
    const paths = new Set<string>();

    if (data.items) {
      for (const item of data.items) {
        if (item.ready) {
          paths.add(item.name);
        }
      }
    }

    return paths;
  } catch {
    return new Set();
  }
}

async function syncLiveStatus(): Promise<void> {
  const activePaths = await fetchActivePaths();
  const allChannels = channelRepo.getAllChannels();

  for (const channel of allChannels) {
    const isLiveOnMediaMTX = activePaths.has(channel.stream_key);
    const isLiveInDb = channel.is_live === 1;

    if (isLiveOnMediaMTX !== isLiveInDb) {
      channelRepo.setChannelLive(channel.stream_key, isLiveOnMediaMTX);
      console.log(`Channel "${channel.name}" is now ${isLiveOnMediaMTX ? "live" : "offline"}`);
    }
  }
}

export function startLiveSync(intervalMs = 3000): void {
  // Run immediately, then on interval
  syncLiveStatus();
  syncInterval = setInterval(syncLiveStatus, intervalMs);
  console.log(`Live status sync running every ${intervalMs / 1000}s`);
}

export function stopLiveSync(): void {
  if (syncInterval) {
    clearInterval(syncInterval);
    syncInterval = null;
  }
}
