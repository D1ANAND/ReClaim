import "dotenv/config";
import express from "express";
import cors from "cors";

import { readConfig } from "./utils/fileStore.js";
import { hashscan } from "./utils/hashscan.js";
import { getMessages } from "./hedera/hcs.js";
import { getClaimBalance } from "./hedera/hts.js";

import {
  registerCollector,
  getAllCollectors,
  getCollector,
  getCollectorByAccountId,
} from "./services/collectorService.js";

import {
  submitReport,
  submitReview,
  flagReport,
  getAllReports,
  getReport,
  getReportsByCollector,
  getReportsByStatus,
} from "./services/reportService.js";

import {
  createProposal,
  voteOnProposal,
  getAllProposals,
  getProposal,
} from "./services/governanceService.js";

import {
  createListing,
  purchaseListing,
  getAllListings,
  getListing,
} from "./services/marketplaceService.js";

import {
  stakeTokens,
  unstakeTokens,
  getStaker,
  getAllStakers,
  getActiveStakers,
} from "./services/stakingService.js";

import { seedDemoData, resetDemoData } from "./services/demoService.js";

/* ── App ───────────────────────────────────────────────────────────── */
const app = express();
app.use(cors());
app.use(express.json());

const PORT = Number(process.env.PORT) || 3001;

/* ── Health & Info ─────────────────────────────────────────────────── */
app.get("/api/health", (_req, res) => {
  const config = readConfig();
  res.json({
    status: "ok",
    project: "ReClaim — Waste-to-Earn on Hedera",
    network: process.env.NETWORK || "testnet",
    claimTokenId: config.claimTokenId ?? null,
    topics: {
      reports: config.reportTopicId ?? null,
      governance: config.governanceTopicId ?? null,
      certificates: config.certificateTopicId ?? null,
    },
    hashscan: config.claimTokenId
      ? {
          token: hashscan.token(config.claimTokenId),
          reportsTopic: config.reportTopicId ? hashscan.topic(config.reportTopicId) : null,
          governanceTopic: config.governanceTopicId ? hashscan.topic(config.governanceTopicId) : null,
          certificatesTopic: config.certificateTopicId ? hashscan.topic(config.certificateTopicId) : null,
        }
      : null,
  });
});

/* ── Collectors ────────────────────────────────────────────────────── */
app.post("/api/collectors", async (req, res) => {
  try {
    const { name, location, accountId, accountPrivKey } = req.body as {
      name: string;
      location: string;
      accountId: string;
      accountPrivKey?: string;
    };
    if (!name || !location || !accountId) {
      res.status(400).json({ error: "name, location, and accountId are required" });
      return;
    }
    const collector = await registerCollector(name, location, accountId, accountPrivKey || "");
    res.status(201).json(collector);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    res.status(500).json({ error: message });
  }
});

app.get("/api/collectors", (_req, res) => {
  res.json(getAllCollectors());
});

app.get("/api/collectors/:id", (req, res) => {
  const collector = getCollector(req.params.id);
  if (!collector) {
    res.status(404).json({ error: "Collector not found" });
    return;
  }
  res.json(collector);
});

app.get("/api/collectors/account/:accountId", (req, res) => {
  const collector = getCollectorByAccountId(req.params.accountId);
  if (!collector) {
    res.status(404).json({ error: "Collector not found" });
    return;
  }
  res.json(collector);
});

/* Auto-fund operator with 200 CLAIM (demo convenience) */
app.post("/api/collectors/:id/fund", async (req, res) => {
  try {
    const collector = getCollector(req.params.id);
    if (!collector) {
      res.status(404).json({ error: "Collector not found" });
      return;
    }
    const operatorId = process.env.OPERATOR_ID;
    if (collector.accountId !== operatorId) {
      res.json({ funded: false, message: "Only operator account is auto-funded in demo mode" });
      return;
    }
    const balance = await getClaimBalance(collector.accountId);
    if (balance >= 200) {
      res.json({ funded: false, message: "Already funded", balance });
      return;
    }
    const { mintClaim } = await import("./hedera/hts.js");
    await mintClaim(collector.accountId, 200);
    // Update collector stats in JSON
    const all = getAllCollectors();
    const c = all.find((x) => x.id === collector.id);
    if (c) {
      c.totalClaimEarned += 200;
      const { writeJSON } = await import("./utils/fileStore.js");
      writeJSON("collectors.json", all);
    }
    console.log(`🎁 Auto-funded operator ${collector.accountId} with 200 CLAIM`);
    res.json({ funded: true, message: "Funded 200 CLAIM", balance: balance + 200 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    res.status(500).json({ error: message });
  }
});

/* ── Reports ───────────────────────────────────────────────────────── */
app.post("/api/reports", async (req, res) => {
  try {
    const { collectorId, lat, lng, neighborhood, wasteWeightKg, wasteType, photoHash, videoUrl, videoHash } =
      req.body as {
        collectorId: string;
        lat: number;
        lng: number;
        neighborhood: string;
        wasteWeightKg: number;
        wasteType: "plastic" | "organic" | "electronic" | "mixed";
        photoHash?: string;
        videoUrl?: string;
        videoHash?: string;
      };
    if (!collectorId || lat == null || lng == null || !neighborhood || !wasteWeightKg || !wasteType) {
      res.status(400).json({
        error: "collectorId, lat, lng, neighborhood, wasteWeightKg, and wasteType are required",
      });
      return;
    }
    const report = await submitReport(
      collectorId, lat, lng, neighborhood, wasteWeightKg, wasteType,
      photoHash, videoUrl, videoHash
    );
    res.status(201).json(report);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    res.status(500).json({ error: message });
  }
});

app.get("/api/reports", (_req, res) => {
  res.json(getAllReports());
});

app.get("/api/reports/status/pending", (_req, res) => {
  res.json(getReportsByStatus("pending_review"));
});

app.get("/api/reports/:id", (req, res) => {
  const report = getReport(req.params.id);
  if (!report) {
    res.status(404).json({ error: "Report not found" });
    return;
  }
  res.json(report);
});

app.get("/api/reports/collector/:collectorId", (req, res) => {
  res.json(getReportsByCollector(req.params.collectorId));
});

app.post("/api/reports/:id/review", async (req, res) => {
  try {
    const { reviewerCollectorId, decision, reason } = req.body as {
      reviewerCollectorId: string;
      decision: "approve" | "reject";
      reason: string;
    };
    if (!reviewerCollectorId || !decision || !reason) {
      res.status(400).json({ error: "reviewerCollectorId, decision, and reason are required" });
      return;
    }
    const report = await submitReview(req.params.id, reviewerCollectorId, decision, reason);
    res.json(report);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    res.status(500).json({ error: message });
  }
});

app.post("/api/reports/:id/flag", async (req, res) => {
  try {
    const { flaggerCollectorId, reason } = req.body as {
      flaggerCollectorId: string;
      reason: string;
    };
    if (!flaggerCollectorId || !reason) {
      res.status(400).json({ error: "flaggerCollectorId and reason are required" });
      return;
    }
    const report = await flagReport(req.params.id, flaggerCollectorId, reason);
    res.json(report);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    res.status(500).json({ error: message });
  }
});

/* ── Governance ────────────────────────────────────────────────────── */
app.post("/api/proposals", async (req, res) => {
  try {
    const { collectorId, title, description, neighborhood } = req.body as {
      collectorId: string;
      title: string;
      description: string;
      neighborhood: string;
    };
    if (!collectorId || !title || !description || !neighborhood) {
      res.status(400).json({
        error: "collectorId, title, description, and neighborhood are required",
      });
      return;
    }
    const proposal = await createProposal(collectorId, title, description, neighborhood);
    res.status(201).json(proposal);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    res.status(500).json({ error: message });
  }
});

app.post("/api/proposals/:id/vote", async (req, res) => {
  try {
    const { collectorId, support } = req.body as {
      collectorId: string;
      support: boolean;
    };
    if (!collectorId || support === undefined) {
      res.status(400).json({ error: "collectorId and support are required" });
      return;
    }
    const proposal = await voteOnProposal(req.params.id, collectorId, support);
    res.json(proposal);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    res.status(500).json({ error: message });
  }
});

app.get("/api/proposals", (_req, res) => {
  res.json(getAllProposals());
});

app.get("/api/proposals/:id", (req, res) => {
  const proposal = getProposal(req.params.id);
  if (!proposal) {
    res.status(404).json({ error: "Proposal not found" });
    return;
  }
  res.json(proposal);
});

/* ── Marketplace ───────────────────────────────────────────────────── */
app.post("/api/marketplace/listings", async (req, res) => {
  try {
    const { collectorId, amount, pricePerTokenHbar } = req.body as {
      collectorId: string;
      amount: number;
      pricePerTokenHbar: number;
    };
    if (!collectorId || !amount || !pricePerTokenHbar) {
      res.status(400).json({
        error: "collectorId, amount, and pricePerTokenHbar are required",
      });
      return;
    }
    const listing = await createListing(collectorId, amount, pricePerTokenHbar);
    res.status(201).json(listing);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    res.status(500).json({ error: message });
  }
});

app.post("/api/marketplace/listings/:id/purchase", async (req, res) => {
  try {
    const { buyerName, csrCompanyName } = req.body as {
      buyerName: string;
      csrCompanyName: string;
    };
    if (!buyerName || !csrCompanyName) {
      res.status(400).json({ error: "buyerName and csrCompanyName are required" });
      return;
    }
    const result = await purchaseListing(req.params.id, buyerName, csrCompanyName);
    res.json(result);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    res.status(500).json({ error: message });
  }
});

app.get("/api/marketplace/listings", (_req, res) => {
  res.json(getAllListings());
});

app.get("/api/marketplace/listings/active", (_req, res) => {
  const active = getAllListings().filter((l) => l.status === "active");
  res.json(active);
});

app.get("/api/marketplace/listings/:id", (req, res) => {
  const listing = getListing(req.params.id);
  if (!listing) {
    res.status(404).json({ error: "Listing not found" });
    return;
  }
  res.json(listing);
});

/* ── Staking ───────────────────────────────────────────────────────── */
app.post("/api/staking/stake", async (req, res) => {
  try {
    const { collectorId, amount } = req.body as {
      collectorId: string;
      amount: number;
    };
    if (!collectorId || !amount) {
      res.status(400).json({ error: "collectorId and amount are required" });
      return;
    }
    const staker = await stakeTokens(collectorId, amount);
    res.status(201).json(staker);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    res.status(500).json({ error: message });
  }
});

app.post("/api/staking/unstake", async (req, res) => {
  try {
    const { collectorId } = req.body as { collectorId: string };
    if (!collectorId) {
      res.status(400).json({ error: "collectorId is required" });
      return;
    }
    const staker = await unstakeTokens(collectorId);
    res.json(staker);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    res.status(500).json({ error: message });
  }
});

app.get("/api/staking/stakers", (_req, res) => {
  res.json(getAllStakers());
});

app.get("/api/staking/stakers/active", (_req, res) => {
  res.json(getActiveStakers());
});

app.get("/api/staking/staker/:collectorId", (req, res) => {
  const staker = getStaker(req.params.collectorId);
  if (!staker) {
    res.status(404).json({ error: "No active stake found" });
    return;
  }
  res.json(staker);
});

/* ── HCS Messages (generic viewer) ─────────────────────────────────── */
app.get("/api/hcs/:topicId/messages", async (req, res) => {
  try {
    const limit = Number(req.query.limit) || 20;
    const messages = await getMessages(req.params.topicId, limit);
    res.json(messages);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    res.status(500).json({ error: message });
  }
});

/* ── Token Balance ─────────────────────────────────────────────────── */
app.get("/api/balance/:accountId", async (req, res) => {
  try {
    const balance = await getClaimBalance(req.params.accountId);
    res.json({ accountId: req.params.accountId, claimBalance: balance });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    res.status(500).json({ error: message });
  }
});

/* ── Demo ──────────────────────────────────────────────────────────── */
app.get("/api/demo/seed", async (_req, res) => {
  try {
    const result = await seedDemoData();
    res.json(result);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    res.status(500).json({ error: message });
  }
});

app.delete("/api/demo/reset", (_req, res) => {
  try {
    resetDemoData();
    res.json({ message: "All data reset successfully" });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    res.status(500).json({ error: message });
  }
});

/* ── Start Server ──────────────────────────────────────────────────── */
app.listen(PORT, () => {
  console.log(`\n🌿 ReClaim API running at http://localhost:${PORT}`);
  console.log(`   Health check:  GET http://localhost:${PORT}/api/health\n`);
});
