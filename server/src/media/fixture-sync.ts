import { config } from "../config.js";
import { fetchFixturesByDate, fetchLiveFixtures } from "./football-api.js";
import * as fixtureRepo from "../storage/fixture-repository.js";

let syncTimeout: ReturnType<typeof setTimeout> | null = null;
let running = false;

function todayDate(): string {
  return new Date().toISOString().split("T")[0];
}

async function sync(): Promise<void> {
  if (!running) return;

  try {
    // Check for live fixtures first
    const liveFixtures = fixtureRepo.getLiveFixtures();
    const hasLive = liveFixtures.length > 0;

    if (hasLive) {
      // Update live scores
      const updated = await fetchLiveFixtures();
      if (updated.length > 0) {
        fixtureRepo.upsertFixtures(updated as Parameters<typeof fixtureRepo.upsertFixtures>[0]);
        console.log(`Fixture sync: updated ${updated.length} live fixture(s)`);
      }
    }

    // Fetch full day's fixtures (less frequently)
    const today = todayDate();
    const dayFixtures = await fetchFixturesByDate(today);
    if (dayFixtures.length > 0) {
      fixtureRepo.upsertFixtures(dayFixtures as Parameters<typeof fixtureRepo.upsertFixtures>[0]);
      console.log(`Fixture sync: ${dayFixtures.length} fixture(s) for ${today}`);
    }

    // Recalculate if we have live fixtures after update
    const nowLive = fixtureRepo.getLiveFixtures().length > 0;
    const nextInterval = nowLive ? 60_000 : 15 * 60_000;

    if (running) {
      syncTimeout = setTimeout(sync, nextInterval);
    }
  } catch (err) {
    console.error("Fixture sync error:", err);
    if (running) {
      syncTimeout = setTimeout(sync, 60_000);
    }
  }
}

export function startFixtureSync(): void {
  if (!config.football.apiKey) {
    console.log("Fixture sync: skipped (no FOOTBALL_API_KEY)");
    return;
  }

  running = true;
  console.log("Fixture sync started");
  sync();
}

export function stopFixtureSync(): void {
  running = false;
  if (syncTimeout) {
    clearTimeout(syncTimeout);
    syncTimeout = null;
  }
}
