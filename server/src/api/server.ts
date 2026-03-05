import express from "express";
import { config } from "../config.js";
import { streamsRouter } from "./routes/streams.js";
import { channelsRouter } from "./routes/channels.js";
import { restreamRouter } from "./routes/restream.js";
import { authRouter } from "./routes/auth.js";
import { mediaRouter } from "../media/mediamtx-manager.js";
import { proxyRouter } from "./routes/proxy.js";
import { fixturesRouter } from "./routes/fixtures.js";

export function createApp(): express.Express {
  const app = express();

  app.use(express.json());

  // CORS for web dev server
  app.use((_req, res, next) => {
    res.header("Access-Control-Allow-Origin", "*");
    res.header("Access-Control-Allow-Headers", "Content-Type, Authorization");
    res.header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
    if (_req.method === "OPTIONS") {
      res.status(204).end();
      return;
    }
    next();
  });

  // API routes
  app.use("/api/streams", streamsRouter);
  app.use("/api/channels", channelsRouter);
  app.use("/api/restream", restreamRouter);
  app.use("/api/auth", authRouter);
  app.use("/api/media", mediaRouter);
  app.use("/api/proxy", proxyRouter);
  app.use("/api/fixtures", fixturesRouter);

  // Health check
  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  return app;
}

export function startServer(): void {
  const app = createApp();
  app.listen(config.app.port, () => {
    console.log(`API server running on http://localhost:${config.app.port}`);
  });
}
