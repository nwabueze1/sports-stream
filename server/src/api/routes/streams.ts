import { Router, type Request, type Response } from "express";
import { config } from "../../config.js";
import { getMediaMTXPaths } from "../../media/mediamtx-manager.js";
import * as transcoder from "../../media/transcoder.js";

export const streamsRouter = Router();

// List active streams from MediaMTX
streamsRouter.get("/", async (_req: Request, res: Response) => {
  try {
    const paths = await getMediaMTXPaths();
    res.json(paths);
  } catch (err) {
    console.error("Failed to fetch MediaMTX paths:", err);
    res.status(502).json({ error: "MediaMTX unavailable" });
  }
});

// Get HLS watch URL for a stream
streamsRouter.get("/:key/watch", (req: Request, res: Response) => {
  const key = req.params.key as string;
  const hlsUrl = `${config.mediamtx.hlsUrl}/${key}/index.m3u8`;

  // Check for available ABR qualities
  const qualities = transcoder.getAvailableQualities(key);
  const qualityUrls: Record<string, string> = {};
  for (const q of qualities) {
    qualityUrls[q] = `${config.mediamtx.hlsUrl}/${key}_${q}/index.m3u8`;
  }

  res.json({
    streamKey: key,
    hlsUrl,
    qualities: qualityUrls,
  });
});
