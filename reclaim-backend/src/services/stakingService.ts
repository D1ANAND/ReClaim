import crypto from "node:crypto";
import { submitMessage } from "../hedera/hcs.js";
import { transferClaim, mintClaim, burnClaim, getClaimBalance } from "../hedera/hts.js";
import { readJSON, writeJSON, readConfig } from "../utils/fileStore.js";
import { getCollector } from "./collectorService.js";
import { getAllReports } from "./reportService.js";

/* ── Types ─────────────────────────────────────────────────────────── */
export interface Staker {
  id: string;
  collectorId: string;
  collectorAccountId: string;
  stakedAmount: number;
  stakedAt: string;
  isActive: boolean;
  totalReviews: number;
  correctReviews: number;
  accuracyRate: number;
  totalRewardsEarned: number;
  totalSlashed: number;
}

const FILE = "stakers.json";

/* ── Stake CLAIM tokens ────────────────────────────────────────────── */
export async function stakeTokens(
  collectorId: string,
  amount: number
): Promise<Staker> {
  const collector = getCollector(collectorId);
  if (!collector) throw new Error("Collector not found");

  const balance = await getClaimBalance(collector.accountId);
  if (balance < amount) {
    throw new Error(`Insufficient CLAIM balance. Have ${balance}, need ${amount}.`);
  }

  const operatorId = process.env.OPERATOR_ID!;

  // Lock tokens: if collector IS the operator, tokens are already in treasury — no transfer needed.
  // If collector has a private key, transfer to treasury normally.
  // If collector has no private key (demo mode), burn the tokens as a lock mechanism.
  if (collector.accountId === operatorId) {
    // Operator staking: tokens stay in treasury, just track in JSON
    await burnClaim(amount);
  } else if (collector.accountPrivKey && collector.accountPrivKey.length > 0) {
    await transferClaim(
      collector.accountId,
      collector.accountPrivKey,
      operatorId,
      amount
    );
  } else {
    // Demo mode without private key — burn as lock
    await burnClaim(amount);
  }

  const staker: Staker = {
    id: crypto.randomUUID(),
    collectorId,
    collectorAccountId: collector.accountId,
    stakedAmount: amount,
    stakedAt: new Date().toISOString(),
    isActive: true,
    totalReviews: 0,
    correctReviews: 0,
    accuracyRate: 0,
    totalRewardsEarned: 0,
    totalSlashed: 0,
  };

  const stakers = readJSON<Staker[]>(FILE);
  stakers.push(staker);
  writeJSON(FILE, stakers);

  const config = readConfig();
  if (config.governanceTopicId) {
    await submitMessage(config.governanceTopicId, {
      type: "STAKE_DEPOSITED",
      collectorId,
      collectorAccountId: collector.accountId,
      amount,
      timestamp: new Date().toISOString(),
    });
  }

  return staker;
}

/* ── Unstake CLAIM tokens ──────────────────────────────────────────── */
export async function unstakeTokens(collectorId: string): Promise<Staker> {
  const stakers = readJSON<Staker[]>(FILE);
  const staker = stakers.find((s) => s.collectorId === collectorId && s.isActive);
  if (!staker) throw new Error("No active stake found for this collector");

  // Check for pending reviews
  const reports = getAllReports();
  const hasPendingReviews = reports.some(
    (r) =>
      r.status === "pending_review" &&
      r.reviews?.some((rev) => rev.collectorId === collectorId)
  );
  if (hasPendingReviews) {
    throw new Error("Cannot unstake while you have pending reviews");
  }

  if (staker.stakedAmount > 0) {
    // Re-mint from treasury to collector
    await mintClaim(staker.collectorAccountId, staker.stakedAmount);
  }

  staker.isActive = false;
  writeJSON(FILE, stakers);

  const config = readConfig();
  if (config.governanceTopicId) {
    await submitMessage(config.governanceTopicId, {
      type: "STAKE_WITHDRAWN",
      collectorId,
      amount: staker.stakedAmount,
      timestamp: new Date().toISOString(),
    });
  }

  return staker;
}

/* ── Queries ───────────────────────────────────────────────────────── */
export function getStaker(collectorId: string): Staker | undefined {
  return readJSON<Staker[]>(FILE).find(
    (s) => s.collectorId === collectorId && s.isActive
  );
}

export function getAllStakers(): Staker[] {
  return readJSON<Staker[]>(FILE);
}

export function getActiveStakers(): Staker[] {
  return readJSON<Staker[]>(FILE).filter((s) => s.isActive);
}

/* ── Internal: reward a staker ─────────────────────────────────────── */
export async function rewardStaker(stakerId: string, amount: number): Promise<void> {
  if (amount <= 0) return;
  const stakers = readJSON<Staker[]>(FILE);
  const staker = stakers.find((s) => s.id === stakerId);
  if (!staker) return;

  await mintClaim(staker.collectorAccountId, amount);
  staker.totalRewardsEarned += amount;
  writeJSON(FILE, stakers);
}

/* ── Internal: slash a staker ──────────────────────────────────────── */
export async function slashStaker(stakerId: string, amount: number): Promise<void> {
  if (amount <= 0) return;
  const stakers = readJSON<Staker[]>(FILE);
  const staker = stakers.find((s) => s.id === stakerId);
  if (!staker) return;

  const burnAmount = Math.min(amount, staker.stakedAmount);
  if (burnAmount > 0) {
    await burnClaim(burnAmount);
  }

  staker.stakedAmount -= burnAmount;
  staker.totalSlashed += burnAmount;

  if (staker.stakedAmount <= 0) {
    staker.stakedAmount = 0;
    staker.isActive = false;
  }

  writeJSON(FILE, stakers);
}

/* ── Internal: update accuracy ─────────────────────────────────────── */
export function updateStakerAccuracy(stakerId: string, wasCorrect: boolean): void {
  const stakers = readJSON<Staker[]>(FILE);
  const staker = stakers.find((s) => s.id === stakerId);
  if (!staker) return;

  staker.totalReviews += 1;
  if (wasCorrect) staker.correctReviews += 1;
  staker.accuracyRate =
    staker.totalReviews > 0
      ? staker.correctReviews / staker.totalReviews
      : 0;

  writeJSON(FILE, stakers);
}
