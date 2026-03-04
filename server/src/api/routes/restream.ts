import { Router, type Request, type Response } from "express";
import * as restreamRepo from "../../storage/restream-repository.js";
import * as channelRepo from "../../storage/channel-repository.js";
import * as restreamer from "../../media/restreamer.js";

export const restreamRouter = Router();

// List all restreams
restreamRouter.get("/", (_req: Request, res: Response) => {
  const restreams = restreamRepo.getAllRestreams();
  res.json(restreams);
});

// Start a new restream
restreamRouter.post("/", (req: Request, res: Response) => {
  const { source_url, channel_slug, channel_name, category } = req.body;

  if (!source_url) {
    res.status(400).json({ error: "source_url is required" });
    return;
  }

  // Find or create a channel for this restream
  let channel;
  if (channel_slug) {
    channel = channelRepo.getBySlug(channel_slug);
    if (!channel) {
      res.status(404).json({ error: "Channel not found" });
      return;
    }
  } else {
    // Auto-create a channel
    const name = channel_name || "Restream " + Date.now();
    channel = channelRepo.createChannel({
      name,
      source_type: "iptv",
      source_url,
      category: category || "football",
    });
  }

  // Create restream record
  const restream = restreamRepo.createRestream(channel.id, source_url);

  // Start the FFmpeg restream process
  restreamer.startRestream(restream.id, source_url, channel.stream_key);

  res.status(201).json({
    restream: restreamRepo.getRestreamById(restream.id),
    channel,
  });
});

// Stop a restream
restreamRouter.delete("/:id", (req: Request, res: Response) => {
  const id = parseInt(req.params.id as string, 10);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid restream ID" });
    return;
  }

  const restream = restreamRepo.getRestreamById(id);
  if (!restream) {
    res.status(404).json({ error: "Restream not found" });
    return;
  }

  restreamer.stopRestream(id);
  restreamRepo.updateStatus(id, "stopped");

  res.json({ ok: true });
});

// Restart a restream
restreamRouter.post("/:id/restart", (req: Request, res: Response) => {
  const id = parseInt(req.params.id as string, 10);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid restream ID" });
    return;
  }

  const restream = restreamRepo.getRestreamById(id);
  if (!restream) {
    res.status(404).json({ error: "Restream not found" });
    return;
  }

  // Stop if running
  restreamer.stopRestream(id);

  // Find the channel to get stream key
  const channel = channelRepo.getChannelById(restream.channel_id);
  if (!channel) {
    res.status(404).json({ error: "Associated channel not found" });
    return;
  }

  // Restart
  restreamer.startRestream(id, restream.source_url, channel.stream_key);

  res.json({ ok: true, restream: restreamRepo.getRestreamById(id) });
});

// Parse M3U playlist
restreamRouter.post("/parse-m3u", async (req: Request, res: Response) => {
  const { url, content } = req.body;

  if (!url && !content) {
    res.status(400).json({ error: "Provide either url or content" });
    return;
  }

  let m3uContent = content;
  if (url) {
    const response = await fetch(url);
    if (!response.ok) {
      res.status(400).json({ error: `Failed to fetch M3U: ${response.status}` });
      return;
    }
    m3uContent = await response.text();
  }

  const entries = restreamer.parseM3U(m3uContent);
  res.json(entries);
});
