import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname } from "node:path";

const STATE_FILE = "data/seen.json";

interface State {
  seen: string[];
}

/** Loads the set of already-notified job IDs (so we don't email the same job twice). */
export async function loadSeen(): Promise<Set<string>> {
  try {
    const raw = await readFile(STATE_FILE, "utf8");
    const parsed = JSON.parse(raw) as State;
    return new Set(parsed.seen ?? []);
  } catch {
    return new Set();
  }
}

/** Persists seen IDs. Keeps the most recent 5000 to stop the file growing forever. */
export async function saveSeen(seen: Set<string>): Promise<void> {
  const trimmed = [...seen].slice(-5000);
  await mkdir(dirname(STATE_FILE), { recursive: true });
  await writeFile(STATE_FILE, JSON.stringify({ seen: trimmed }, null, 2));
}
