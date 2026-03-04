import { Router, type Request, type Response } from "express";
import * as channelRepo from "../../storage/channel-repository.js";

export const channelsRouter = Router();

// List all channels
channelsRouter.get("/", (_req: Request, res: Response) => {
  const channels = channelRepo.getAllChannels();
  res.json(channels);
});

// List live channels only
channelsRouter.get("/live", (_req: Request, res: Response) => {
  const channels = channelRepo.getLiveChannels();
  res.json(channels);
});

// Get channel by slug
channelsRouter.get("/:slug", (req: Request, res: Response) => {
  const channel = channelRepo.getBySlug(req.params.slug as string);
  if (!channel) {
    res.status(404).json({ error: "Channel not found" });
    return;
  }
  res.json(channel);
});

// Create channel
channelsRouter.post("/", (req: Request, res: Response) => {
  const { name, description, source_type, source_url, category } = req.body;
  if (!name) {
    res.status(400).json({ error: "Name is required" });
    return;
  }

  try {
    const channel = channelRepo.createChannel({ name, description, source_type, source_url, category });
    res.status(201).json(channel);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to create channel";
    if (message.includes("UNIQUE constraint")) {
      res.status(409).json({ error: "Channel slug already exists" });
    } else {
      res.status(500).json({ error: message });
    }
  }
});

// Update channel
channelsRouter.put("/:slug", (req: Request, res: Response) => {
  const channel = channelRepo.updateChannel(req.params.slug as string, req.body);
  if (!channel) {
    res.status(404).json({ error: "Channel not found" });
    return;
  }
  res.json(channel);
});

// Delete channel
channelsRouter.delete("/:slug", (req: Request, res: Response) => {
  const deleted = channelRepo.deleteChannel(req.params.slug as string);
  if (!deleted) {
    res.status(404).json({ error: "Channel not found" });
    return;
  }
  res.status(204).end();
});
