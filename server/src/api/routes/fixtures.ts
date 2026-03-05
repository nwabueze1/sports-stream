import { Router, type Request, type Response } from "express";
import * as fixtureRepo from "../../storage/fixture-repository.js";
import { fetchFixturesByDate } from "../../media/football-api.js";

export const fixturesRouter = Router();

// List fixtures by date (defaults to today)
fixturesRouter.get("/", (req: Request, res: Response) => {
  const date = (req.query.date as string) || new Date().toISOString().split("T")[0];
  const fixtures = fixtureRepo.getFixturesByDate(date);
  res.json(fixtures);
});

// List live fixtures only
fixturesRouter.get("/live", (_req: Request, res: Response) => {
  const fixtures = fixtureRepo.getLiveFixtures();
  res.json(fixtures);
});

// Get single fixture
fixturesRouter.get("/:id", (req: Request, res: Response) => {
  const id = parseInt(req.params.id as string, 10);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid fixture ID" });
    return;
  }

  const fixture = fixtureRepo.getFixtureById(id);
  if (!fixture) {
    res.status(404).json({ error: "Fixture not found" });
    return;
  }
  res.json(fixture);
});

// Set stream URL or channel slug on a fixture
fixturesRouter.put("/:id/stream", (req: Request, res: Response) => {
  const id = parseInt(req.params.id as string, 10);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid fixture ID" });
    return;
  }

  const fixture = fixtureRepo.getFixtureById(id);
  if (!fixture) {
    res.status(404).json({ error: "Fixture not found" });
    return;
  }

  let { stream_url, stream_referer, channel_slug } = req.body;
  if (!stream_url && !channel_slug && !stream_referer) {
    res.status(400).json({ error: "Provide stream_url, stream_referer, or channel_slug" });
    return;
  }

  // Clean the URL: strip whitespace/newlines
  if (stream_url) {
    stream_url = stream_url.replace(/\s+/g, "");
  }
  if (stream_url || stream_referer) {
    fixtureRepo.setStreamUrl(
      id,
      stream_url || fixture.stream_url || "",
      stream_referer || fixture.stream_referer || undefined
    );
  }
  if (channel_slug) fixtureRepo.setChannelSlug(id, channel_slug);

  res.json(fixtureRepo.getFixtureById(id));
});

// Remove stream association
fixturesRouter.delete("/:id/stream", (req: Request, res: Response) => {
  const id = parseInt(req.params.id as string, 10);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid fixture ID" });
    return;
  }

  const fixture = fixtureRepo.getFixtureById(id);
  if (!fixture) {
    res.status(404).json({ error: "Fixture not found" });
    return;
  }

  fixtureRepo.clearStream(id);
  res.json(fixtureRepo.getFixtureById(id));
});

// Force sync from API
fixturesRouter.post("/sync", async (_req: Request, res: Response) => {
  const date = new Date().toISOString().split("T")[0];
  try {
    const fixtures = await fetchFixturesByDate(date);
    if (fixtures.length > 0) {
      fixtureRepo.upsertFixtures(fixtures as Parameters<typeof fixtureRepo.upsertFixtures>[0]);
    }
    res.json({ synced: fixtures.length, date });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Sync failed";
    res.status(500).json({ error: message });
  }
});
