import crypto from "node:crypto";
import { submitMessage } from "../hedera/hcs.js";
import { mintClaim } from "../hedera/hts.js";
import { readJSON, writeJSON, readConfig } from "../utils/fileStore.js";
import { hashscan } from "../utils/hashscan.js";
import { getCollector, incrementCollectorStats } from "./collectorService.js";
import {
  getStaker,
  rewardStaker,
  slashStaker,
  updateStakerAccuracy,
} from "./stakingService.js";

/* ── Types ─────────────────────────────────────────────────────────── */
export interface Review {
  reviewId: string;
  stakerId: string;
  collectorId: string;
  collectorAccountId: string;
  stakedWeight: number;
  decision: "approve" | "reject";
  reason: string;
  reviewedAt: string;
  hcsTransactionId: string;
}

export interface Flag {
  flaggerCollectorId: string;
  reason: string;
  flaggedAt: string;
}

export interface WasteReport {
  id: string;
  collectorId: string;
  collectorAccountId: string;
  location: { lat: number; lng: number; neighborhood: string };
  wasteWeightKg: number;
  wasteType: "plastic" | "organic" | "electronic" | "mixed";
  photoHash: string;
  videoUrl: string;
  videoHash: string;
  claimAwarded: number;
  hcsTransactionId: string;
  htsTransactionId: string | null;
  hcsHashscanUrl: string;
  htsHashscanUrl: string | null;
  submittedAt: string;
  status: "pending_review" | "approved" | "rejected" | "disputed";
  reviews: Review[];
  approveWeight: number;
  rejectWeight: number;
  resolvedAt: string | null;
  resolutionHcsTransactionId: string | null;
  flags: Flag[];
}

const FILE = "reports.json";

/* ── Submit a new waste report (no minting — awaits review) ────────── */
export async function submitReport(
  collectorId: string,
  lat: number,
  lng: number,
  neighborhood: string,
  wasteWeightKg: number,
  wasteType: "plastic" | "organic" | "electronic" | "mixed",
  photoHash?: string,
  videoUrl?: string,
  videoHash?: string
): Promise<WasteReport> {
  const collector = getCollector(collectorId);
  if (!collector) throw new Error("Collector not found");

  const reportId = crypto.randomUUID();
  const resolvedPhotoHash = photoHash ?? crypto.randomBytes(32).toString("hex");
  const resolvedVideoHash = videoHash ?? crypto.randomBytes(32).toString("hex");
  const claimToBeAwarded = Math.min(Math.max(Math.floor(wasteWeightKg), 1), 50);
  const timestamp = new Date().toISOString();

  const config = readConfig();
  const reportTopicId = config.reportTopicId;
  if (!reportTopicId) throw new Error("Report topic not found. Run npm run setup first.");

  // Submit to HCS — no minting yet
  const hcsTransactionId = await submitMessage(reportTopicId, {
    type: "REPORT_SUBMITTED",
    reportId,
    collectorId,
    collectorAccountId: collector.accountId,
    location: { lat, lng, neighborhood },
    wasteWeightKg,
    wasteType,
    videoUrl: videoUrl || "",
    videoHash: resolvedVideoHash,
    claimToBeAwarded,
    timestamp,
  });

  const report: WasteReport = {
    id: reportId,
    collectorId,
    collectorAccountId: collector.accountId,
    location: { lat, lng, neighborhood },
    wasteWeightKg,
    wasteType,
    photoHash: resolvedPhotoHash,
    videoUrl: videoUrl || "",
    videoHash: resolvedVideoHash,
    claimAwarded: claimToBeAwarded,
    hcsTransactionId,
    htsTransactionId: null,
    hcsHashscanUrl: hashscan.tx(hcsTransactionId),
    htsHashscanUrl: null,
    submittedAt: timestamp,
    status: "pending_review",
    reviews: [],
    approveWeight: 0,
    rejectWeight: 0,
    resolvedAt: null,
    resolutionHcsTransactionId: null,
    flags: [],
  };

  const reports = readJSON<WasteReport[]>(FILE);
  reports.push(report);
  writeJSON(FILE, reports);

  return report;
}

/* ── Submit a review on a pending report ───────────────────────────── */
export async function submitReview(
  reportId: string,
  reviewerCollectorId: string,
  decision: "approve" | "reject",
  reason: string
): Promise<WasteReport> {
  const reports = readJSON<WasteReport[]>(FILE);
  const report = reports.find((r) => r.id === reportId);
  if (!report) throw new Error("Report not found");
  if (report.status !== "pending_review") throw new Error("Report is no longer pending review");

  // Get reviewer's staker record
  const staker = getStaker(reviewerCollectorId);
  if (!staker) throw new Error("Must be an active staker to review");

  // Cannot review own report
  if (report.collectorId === reviewerCollectorId) {
    throw new Error("Cannot review your own report");
  }

  // Cannot review twice
  if (report.reviews.some((r) => r.collectorId === reviewerCollectorId)) {
    throw new Error("Already reviewed this report");
  }

  const config = readConfig();
  const reportTopicId = config.reportTopicId;
  if (!reportTopicId) throw new Error("Report topic not found. Run npm run setup first.");

  const timestamp = new Date().toISOString();

  const hcsTransactionId = await submitMessage(reportTopicId, {
    type: "REVIEW_SUBMITTED",
    reportId,
    reviewerCollectorId,
    reviewerAccountId: staker.collectorAccountId,
    decision,
    reason,
    stakedWeight: staker.stakedAmount,
    timestamp,
  });

  const review: Review = {
    reviewId: crypto.randomUUID(),
    stakerId: staker.id,
    collectorId: reviewerCollectorId,
    collectorAccountId: staker.collectorAccountId,
    stakedWeight: staker.stakedAmount,
    decision,
    reason,
    reviewedAt: timestamp,
    hcsTransactionId,
  };

  report.reviews.push(review);

  // Recalculate weights
  report.approveWeight = report.reviews
    .filter((r) => r.decision === "approve")
    .reduce((sum, r) => sum + r.stakedWeight, 0);

  report.rejectWeight = report.reviews
    .filter((r) => r.decision === "reject")
    .reduce((sum, r) => sum + r.stakedWeight, 0);

  writeJSON(FILE, reports);

  // Check resolution condition: >= 1 review is enough to resolve
  if (report.reviews.length >= 1) {
    if (report.approveWeight >= report.rejectWeight) {
      await resolveReport(reportId, "approved");
    } else {
      await resolveReport(reportId, "rejected");
    }
  }

  // Re-read to get updated state after possible resolution
  return readJSON<WasteReport[]>(FILE).find((r) => r.id === reportId)!;
}

/* ── Resolve a report (internal, called after voting threshold) ────── */
export async function resolveReport(
  reportId: string,
  outcome: "approved" | "rejected"
): Promise<void> {
  const reports = readJSON<WasteReport[]>(FILE);
  const report = reports.find((r) => r.id === reportId);
  if (!report) return;

  const config = readConfig();
  const reportTopicId = config.reportTopicId;
  const timestamp = new Date().toISOString();

  if (outcome === "approved") {
    // Mint tokens to collector
    const htsTransactionId = await mintClaim(report.collectorAccountId, report.claimAwarded);
    report.htsTransactionId = htsTransactionId;
    report.htsHashscanUrl = hashscan.tx(htsTransactionId);

    let resolutionTxId = "";
    if (reportTopicId) {
      resolutionTxId = await submitMessage(reportTopicId, {
        type: "REPORT_APPROVED",
        reportId,
        claimMinted: report.claimAwarded,
        approveWeight: report.approveWeight,
        rejectWeight: report.rejectWeight,
        timestamp,
      });
    }

    report.status = "approved";
    report.resolvedAt = timestamp;
    report.resolutionHcsTransactionId = resolutionTxId || null;

    // Update collector stats
    incrementCollectorStats(report.collectorId, report.claimAwarded);

    writeJSON(FILE, reports);

    // Reward correct reviewers, slash incorrect ones
    for (const review of report.reviews) {
      if (review.decision === "approve") {
        const reward = Math.floor(report.claimAwarded * 0.05);
        await rewardStaker(review.stakerId, reward);
        updateStakerAccuracy(review.stakerId, true);
      } else {
        const penalty = Math.floor(
          (getStaker(review.collectorId)?.stakedAmount ?? 0) * 0.1
        );
        await slashStaker(review.stakerId, penalty);
        updateStakerAccuracy(review.stakerId, false);
      }
    }
  } else {
    // Rejected — no minting
    let resolutionTxId = "";
    if (reportTopicId) {
      resolutionTxId = await submitMessage(reportTopicId, {
        type: "REPORT_REJECTED",
        reportId,
        approveWeight: report.approveWeight,
        rejectWeight: report.rejectWeight,
        timestamp,
      });
    }

    report.status = "rejected";
    report.resolvedAt = timestamp;
    report.resolutionHcsTransactionId = resolutionTxId || null;

    writeJSON(FILE, reports);

    // Reward correct rejectors, slash incorrect approvers
    for (const review of report.reviews) {
      if (review.decision === "reject") {
        await rewardStaker(review.stakerId, 2);
        updateStakerAccuracy(review.stakerId, true);
      } else {
        const penalty = Math.floor(
          (getStaker(review.collectorId)?.stakedAmount ?? 0) * 0.1
        );
        await slashStaker(review.stakerId, penalty);
        updateStakerAccuracy(review.stakerId, false);
      }
    }
  }
}

/* ── Flag an approved report ───────────────────────────────────────── */
export async function flagReport(
  reportId: string,
  flaggerCollectorId: string,
  reason: string
): Promise<WasteReport> {
  const reports = readJSON<WasteReport[]>(FILE);
  const report = reports.find((r) => r.id === reportId);
  if (!report) throw new Error("Report not found");
  if (report.status !== "approved") throw new Error("Only approved reports can be flagged");

  if (!report.flags) report.flags = [];

  report.flags.push({
    flaggerCollectorId,
    reason,
    flaggedAt: new Date().toISOString(),
  });

  if (report.flags.length >= 3) {
    report.status = "disputed";

    const config = readConfig();
    if (config.reportTopicId) {
      await submitMessage(config.reportTopicId, {
        type: "REPORT_DISPUTED",
        reportId,
        flagCount: report.flags.length,
        timestamp: new Date().toISOString(),
      });
    }
  }

  writeJSON(FILE, reports);
  return report;
}

/* ── Queries ───────────────────────────────────────────────────────── */
export function getAllReports(): WasteReport[] {
  return readJSON<WasteReport[]>(FILE);
}

export function getReport(id: string): WasteReport | undefined {
  return readJSON<WasteReport[]>(FILE).find((r) => r.id === id);
}

export function getReportsByCollector(collectorId: string): WasteReport[] {
  return readJSON<WasteReport[]>(FILE).filter((r) => r.collectorId === collectorId);
}

export function getReportsByStatus(status: string): WasteReport[] {
  return readJSON<WasteReport[]>(FILE).filter((r) => r.status === status);
}
