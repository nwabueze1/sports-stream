import { spawn, type ChildProcess } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { config } from "../config.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROFILES_PATH = path.join(__dirname, "..", "..", "..", "config", "ffmpeg", "profiles.json");

interface Profile {
  name: string;
  width: number;
  height: number;
  fps: number;
  bitrate: string;
}

const activeSessions = new Map<string, ChildProcess>();

function loadProfiles(): Profile[] {
  const data = readFileSync(PROFILES_PATH, "utf-8");
  return JSON.parse(data).profiles;
}

export function startTranscode(streamKey: string): void {
  if (activeSessions.has(streamKey)) {
    console.log(`Transcode already running for ${streamKey}`);
    return;
  }

  const profiles = loadProfiles();
  const inputUrl = `${config.mediamtx.rtmpUrl}/${streamKey}`;

  // Build FFmpeg args for multi-quality output using Approach B:
  // Pull from MediaMTX, transcode to multiple qualities, push each back as separate paths
  const args: string[] = [
    "-i", inputUrl,
  ];

  for (const profile of profiles) {
    const outputKey = `${streamKey}_${profile.name}`;
    const outputUrl = `${config.mediamtx.rtmpUrl}/${outputKey}`;

    args.push(
      "-vf", `scale=${profile.width}:${profile.height}`,
      "-r", String(profile.fps),
      "-c:v", "h264_videotoolbox",
      "-b:v", profile.bitrate,
      "-maxrate", profile.bitrate,
      "-bufsize", `${parseInt(profile.bitrate) * 2}k`,
      "-c:a", "aac",
      "-b:a", "128k",
      "-f", "flv",
      outputUrl,
    );
  }

  console.log(`Starting transcode for ${streamKey} → ${profiles.length} quality levels`);

  const ffmpeg = spawn("ffmpeg", args, { stdio: "pipe" });
  activeSessions.set(streamKey, ffmpeg);

  ffmpeg.stderr?.on("data", (data: Buffer) => {
    const msg = data.toString().trim();
    if (msg.includes("Error") || msg.includes("error")) {
      console.error(`Transcode ${streamKey} error: ${msg}`);
    }
  });

  ffmpeg.on("close", (code) => {
    console.log(`Transcode ${streamKey} exited with code ${code}`);
    activeSessions.delete(streamKey);
  });

  ffmpeg.on("error", (err) => {
    console.error(`Transcode ${streamKey} spawn error:`, err.message);
    activeSessions.delete(streamKey);
  });
}

export function stopTranscode(streamKey: string): void {
  const proc = activeSessions.get(streamKey);
  if (proc) {
    console.log(`Stopping transcode for ${streamKey}`);
    proc.kill("SIGTERM");
    activeSessions.delete(streamKey);
  }
}

export function getActiveSessions(): string[] {
  return Array.from(activeSessions.keys());
}

export function getAvailableQualities(streamKey: string): string[] {
  const profiles = loadProfiles();
  return profiles.map((p) => p.name);
}

export function stopAll(): void {
  for (const [key, proc] of activeSessions) {
    console.log(`Stopping transcode for ${key}`);
    proc.kill("SIGTERM");
  }
  activeSessions.clear();
}
