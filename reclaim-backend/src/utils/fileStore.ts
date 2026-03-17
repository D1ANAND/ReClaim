import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, "../../data");

/* ── Read a JSON file from /data/ ──────────────────────────────────── */
export function readJSON<T>(filename: string): T {
  const filePath = path.join(DATA_DIR, filename);
  if (!fs.existsSync(filePath)) {
    return [] as unknown as T;
  }
  const raw = fs.readFileSync(filePath, "utf-8");
  return JSON.parse(raw) as T;
}

/* ── Write a JSON file to /data/ ───────────────────────────────────── */
export function writeJSON(filename: string, data: unknown): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const filePath = path.join(DATA_DIR, filename);
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), "utf-8");
}

/* ── Read config.json (returns {} if missing) ──────────────────────── */
export function readConfig(): Record<string, string> {
  const filePath = path.join(DATA_DIR, "config.json");
  if (!fs.existsSync(filePath)) {
    return {};
  }
  const raw = fs.readFileSync(filePath, "utf-8");
  return JSON.parse(raw) as Record<string, string>;
}

/* ── Merge updates into config.json ────────────────────────────────── */
export function writeConfig(updates: Record<string, string>): void {
  const existing = readConfig();
  const merged = { ...existing, ...updates };
  writeJSON("config.json", merged);
}
