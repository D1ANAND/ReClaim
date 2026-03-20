import crypto from "node:crypto";
import { associateClaimToken, mintClaim } from "../hedera/hts.js";
import { readJSON, writeJSON } from "../utils/fileStore.js";

/* ── Types ─────────────────────────────────────────────────────────── */
export interface Collector {
  id: string;
  name: string;
  location: string;
  accountId: string;
  accountPrivKey: string;
  registeredAt: string;
  totalReports: number;
  totalClaimEarned: number;
}

const FILE = "collectors.json";
const OPERATOR_WELCOME_BONUS = 200;

/* ── Register a new collector ──────────────────────────────────────── */
export async function registerCollector(
  name: string,
  location: string,
  accountId: string,
  accountPrivKey: string
): Promise<Collector> {
  // Only associate token if private key is provided
  if (accountPrivKey && accountPrivKey.length > 0) {
    try {
      await associateClaimToken(accountId, accountPrivKey);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      if (!msg.includes("TOKEN_ALREADY_ASSOCIATED") && !msg.includes("ALREADY_ASSOCIATED")) {
        throw err;
      }
      console.log(`ℹ️  Token already associated with ${accountId}`);
    }
  }

  // Auto-fund operator account with welcome bonus for demo
  const isOperator = accountId === process.env.OPERATOR_ID;
  let welcomeBonus = 0;
  if (isOperator) {
    try {
      await mintClaim(accountId, OPERATOR_WELCOME_BONUS);
      welcomeBonus = OPERATOR_WELCOME_BONUS;
      console.log(`🎁 Auto-funded operator ${accountId} with ${OPERATOR_WELCOME_BONUS} CLAIM`);
    } catch (err: unknown) {
      console.error("⚠️  Could not auto-fund operator:", err);
    }
  }

  const collector: Collector = {
    id: crypto.randomUUID(),
    name,
    location,
    accountId,
    accountPrivKey,
    registeredAt: new Date().toISOString(),
    totalReports: 0,
    totalClaimEarned: welcomeBonus,
  };

  const collectors = readJSON<Collector[]>(FILE);
  collectors.push(collector);
  writeJSON(FILE, collectors);

  return collector;
}

/* ── Queries ───────────────────────────────────────────────────────── */
export function getCollector(id: string): Collector | undefined {
  return readJSON<Collector[]>(FILE).find((c) => c.id === id);
}

export function getAllCollectors(): Collector[] {
  return readJSON<Collector[]>(FILE);
}

export function getCollectorByAccountId(accountId: string): Collector | undefined {
  return readJSON<Collector[]>(FILE).find((c) => c.accountId === accountId);
}

/* ── Increment stats after a report ────────────────────────────────── */
export function incrementCollectorStats(id: string, claimAmount: number): void {
  const collectors = readJSON<Collector[]>(FILE);
  const collector = collectors.find((c) => c.id === id);
  if (!collector) return;

  collector.totalReports += 1;
  collector.totalClaimEarned += claimAmount;

  writeJSON(FILE, collectors);
}
