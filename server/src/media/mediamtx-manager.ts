import { Router, type Request, type Response } from "express";
import { config } from "../config.js";
import * as channelRepo from "../storage/channel-repository.js";
import * as transcoder from "./transcoder.js";

export const mediaRouter = Router();

// MediaMTX webhook: stream started publishing
mediaRouter.post("/on-publish", (req: Request, res: Response) => {
  const streamPath = req.body.path as string;
  if (!streamPath) {
    res.status(400).json({ error: "Missing path" });
    return;
  }

  // The path is the stream key (e.g., "abc123" from rtmp://localhost:1935/abc123)
  const streamKey = streamPath.replace(/^\//, "");
  console.log(`Stream published: ${streamKey}`);

  // Skip transcode output paths (e.g., "key_720p60")
  if (streamKey.includes("_")) {
    res.json({ ok: true });
    return;
  }

  // Look up channel by stream key and mark as live
  const channel = channelRepo.getByStreamKey(streamKey);
  if (channel) {
    channelRepo.setChannelLive(streamKey, true);
    console.log(`Channel "${channel.name}" is now live`);
  } else {
    console.log(`No channel found for stream key: ${streamKey}`);
  }

  res.json({ ok: true });
});

// MediaMTX webhook: stream stopped publishing
mediaRouter.post("/on-unpublish", (req: Request, res: Response) => {
  const streamPath = req.body.path as string;
  if (!streamPath) {
    res.status(400).json({ error: "Missing path" });
    return;
  }

  const streamKey = streamPath.replace(/^\//, "");
  console.log(`Stream unpublished: ${streamKey}`);

  if (streamKey.includes("_")) {
    res.json({ ok: true });
    return;
  }

  const channel = channelRepo.getByStreamKey(streamKey);
  if (channel) {
    channelRepo.setChannelLive(streamKey, false);
    transcoder.stopTranscode(streamKey);
    console.log(`Channel "${channel.name}" is now offline`);
  }

  res.json({ ok: true });
});

// Proxy MediaMTX API to list active paths
export async function getMediaMTXPaths(): Promise<unknown> {
  const response = await fetch(`${config.mediamtx.apiUrl}/v3/paths/list`);
  if (!response.ok) {
    throw new Error(`MediaMTX API error: ${response.status}`);
  }
  return response.json();
}
