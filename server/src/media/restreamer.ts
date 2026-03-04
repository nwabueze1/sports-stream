import { spawn, type ChildProcess } from "node:child_process";
import { config } from "../config.js";
import * as restreamRepo from "../storage/restream-repository.js";

const activeProcesses = new Map<number, ChildProcess>();

export function startRestream(restreamId: number, sourceUrl: string, streamKey: string): void {
  if (activeProcesses.has(restreamId)) {
    console.log(`Restream ${restreamId} already running`);
    return;
  }

  const rtmpTarget = `${config.mediamtx.rtmpUrl}/${streamKey}`;

  console.log(`Starting restream ${restreamId}: ${sourceUrl} → ${rtmpTarget}`);

  const ffmpeg = spawn("ffmpeg", [
    "-reconnect", "1",
    "-reconnect_streamed", "1",
    "-reconnect_delay_max", "5",
    "-i", sourceUrl,
    "-c", "copy",
    "-f", "flv",
    rtmpTarget,
  ], { stdio: "pipe" });

  activeProcesses.set(restreamId, ffmpeg);
  restreamRepo.updateStatus(restreamId, "running", ffmpeg.pid);

  ffmpeg.stderr?.on("data", (data: Buffer) => {
    const msg = data.toString().trim();
    if (msg.includes("Error") || msg.includes("error")) {
      console.error(`Restream ${restreamId} error: ${msg}`);
    }
  });

  ffmpeg.on("close", (code) => {
    console.log(`Restream ${restreamId} exited with code ${code}`);
    activeProcesses.delete(restreamId);
    if (code !== 0 && code !== null) {
      restreamRepo.updateStatus(restreamId, "error", null, `FFmpeg exited with code ${code}`);
    } else {
      restreamRepo.updateStatus(restreamId, "stopped");
    }
  });

  ffmpeg.on("error", (err) => {
    console.error(`Restream ${restreamId} spawn error:`, err.message);
    activeProcesses.delete(restreamId);
    restreamRepo.updateStatus(restreamId, "error", null, err.message);
  });
}

export function stopRestream(restreamId: number): void {
  const proc = activeProcesses.get(restreamId);
  if (proc) {
    console.log(`Stopping restream ${restreamId}`);
    proc.kill("SIGTERM");
    activeProcesses.delete(restreamId);
    restreamRepo.updateStatus(restreamId, "stopped");
  }
}

export function getActiveRestreamIds(): number[] {
  return Array.from(activeProcesses.keys());
}

export function isRestreamRunning(restreamId: number): boolean {
  return activeProcesses.has(restreamId);
}

export function stopAll(): void {
  for (const [id, proc] of activeProcesses) {
    console.log(`Stopping restream ${id}`);
    proc.kill("SIGTERM");
  }
  activeProcesses.clear();
}

export function parseM3U(content: string): { name: string; url: string }[] {
  const lines = content.split("\n");
  const entries: { name: string; url: string }[] = [];
  let currentName = "";

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith("#EXTINF:")) {
      const nameMatch = trimmed.match(/,(.+)$/);
      currentName = nameMatch ? nameMatch[1].trim() : "Unknown";
    } else if (trimmed && !trimmed.startsWith("#")) {
      entries.push({ name: currentName || "Unknown", url: trimmed });
      currentName = "";
    }
  }

  return entries;
}
