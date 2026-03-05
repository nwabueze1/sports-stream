import dotenv from "dotenv";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// Walk up from this file to find .env in the workspace root
const __dirname = path.dirname(fileURLToPath(import.meta.url));
let envDir = __dirname;
while (envDir !== path.dirname(envDir)) {
  const envPath = path.join(envDir, ".env");
  if (existsSync(envPath)) {
    dotenv.config({ path: envPath });
    break;
  }
  envDir = path.dirname(envDir);
}

function required(key: string): string {
  const value = process.env[key];
  if (!value) throw new Error(`Missing required env var: ${key}`);
  return value;
}

function optional(key: string, fallback: string): string {
  return process.env[key] || fallback;
}

export const config = {
  app: {
    port: parseInt(optional("PORT", "3003"), 10),
    nodeEnv: optional("NODE_ENV", "development"),
  },
  auth: {
    get adminPassword() { return required("ADMIN_PASSWORD"); },
    get jwtSecret() { return required("JWT_SECRET"); },
  },
  mediamtx: {
    apiUrl: optional("MEDIAMTX_API_URL", "http://localhost:9997"),
    rtmpUrl: optional("MEDIAMTX_RTMP_URL", "rtmp://localhost:1935"),
    hlsUrl: optional("MEDIAMTX_HLS_URL", "http://localhost:8888"),
  },
  football: {
    apiKey: optional("FOOTBALL_API_KEY", ""),
    apiHost: optional("FOOTBALL_API_HOST", "v3.football.api-sports.io"),
  },
} as const;
