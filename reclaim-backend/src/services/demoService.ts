import crypto from "node:crypto";
import { mintClaim } from "../hedera/hts.js";
import { readJSON, writeJSON, readConfig } from "../utils/fileStore.js";
import { hashscan } from "../utils/hashscan.js";
import { submitMessage } from "../hedera/hcs.js";
import {
  registerCollector,
  getCollectorByAccountId,
  type Collector,
} from "./collectorService.js";
import type { WasteReport } from "./reportService.js";
import type { Proposal } from "./governanceService.js";
import type { Listing } from "./marketplaceService.js";

/* ── Seed demo data ────────────────────────────────────────────────── */
export async function seedDemoData(): Promise<{
  collectorId: string;
  accountId: string;
  claimBalance: number;
  message: string;
}> {
  const operatorId = process.env.OPERATOR_ID!;
  const operatorKey = process.env.OPERATOR_KEY!;
  const config = readConfig();

  // 1. Create or find demo collector
  let collector = getCollectorByAccountId(operatorId);

  if (!collector) {
    collector = await registerCollector(
      "Demo Collector",
      "Ghaziabad, UP",
      operatorId,
      operatorKey
    );
    console.log("✅ Demo collector created:", collector.id);
  } else {
    console.log("ℹ️  Demo collector already exists:", collector.id);
  }

  // 2. Mint 500 CLAIM to operator
  await mintClaim(operatorId, 500);
  console.log("✅ Minted 500 CLAIM to demo collector");

  // 3. Create 3 sample reports (directly approved, bypassing review)
  const sampleReports: WasteReport[] = [
    {
      id: crypto.randomUUID(),
      collectorId: collector.id,
      collectorAccountId: operatorId,
      location: { lat: 28.6692, lng: 77.4538, neighborhood: "Sector 4, Vaishali, Ghaziabad" },
      wasteWeightKg: 12,
      wasteType: "plastic",
      photoHash: crypto.randomBytes(32).toString("hex"),
      videoUrl: "https://youtu.be/demo-plastic-collection",
      videoHash: crypto.randomBytes(32).toString("hex"),
      claimAwarded: 12,
      hcsTransactionId: "demo-hcs-tx-1",
      htsTransactionId: "demo-hts-tx-1",
      hcsHashscanUrl: hashscan.tx("demo-hcs-tx-1"),
      htsHashscanUrl: hashscan.tx("demo-hts-tx-1"),
      submittedAt: new Date(Date.now() - 86400000 * 3).toISOString(),
      status: "approved",
      reviews: [],
      approveWeight: 0,
      rejectWeight: 0,
      resolvedAt: new Date(Date.now() - 86400000 * 2).toISOString(),
      resolutionHcsTransactionId: null,
      flags: [],
    },
    {
      id: crypto.randomUUID(),
      collectorId: collector.id,
      collectorAccountId: operatorId,
      location: { lat: 28.6331, lng: 77.2195, neighborhood: "Connaught Place, New Delhi" },
      wasteWeightKg: 8,
      wasteType: "electronic",
      photoHash: crypto.randomBytes(32).toString("hex"),
      videoUrl: "https://youtu.be/demo-ewaste-collection",
      videoHash: crypto.randomBytes(32).toString("hex"),
      claimAwarded: 8,
      hcsTransactionId: "demo-hcs-tx-2",
      htsTransactionId: "demo-hts-tx-2",
      hcsHashscanUrl: hashscan.tx("demo-hcs-tx-2"),
      htsHashscanUrl: hashscan.tx("demo-hts-tx-2"),
      submittedAt: new Date(Date.now() - 86400000 * 2).toISOString(),
      status: "approved",
      reviews: [],
      approveWeight: 0,
      rejectWeight: 0,
      resolvedAt: new Date(Date.now() - 86400000).toISOString(),
      resolutionHcsTransactionId: null,
      flags: [],
    },
    {
      id: crypto.randomUUID(),
      collectorId: collector.id,
      collectorAccountId: operatorId,
      location: { lat: 28.5744, lng: 77.3239, neighborhood: "Noida Sector 62" },
      wasteWeightKg: 25,
      wasteType: "mixed",
      photoHash: crypto.randomBytes(32).toString("hex"),
      videoUrl: "",
      videoHash: crypto.randomBytes(32).toString("hex"),
      claimAwarded: 25,
      hcsTransactionId: "demo-hcs-tx-3",
      htsTransactionId: "demo-hts-tx-3",
      hcsHashscanUrl: hashscan.tx("demo-hcs-tx-3"),
      htsHashscanUrl: hashscan.tx("demo-hts-tx-3"),
      submittedAt: new Date(Date.now() - 86400000).toISOString(),
      status: "approved",
      reviews: [],
      approveWeight: 0,
      rejectWeight: 0,
      resolvedAt: new Date().toISOString(),
      resolutionHcsTransactionId: null,
      flags: [],
    },
  ];

  const existingReports = readJSON<WasteReport[]>("reports.json");
  existingReports.push(...sampleReports);
  writeJSON("reports.json", existingReports);
  console.log("✅ Created 3 sample reports");

  // 4. Create 1 governance proposal
  const proposal: Proposal = {
    id: crypto.randomUUID(),
    title: "Install Community Recycling Bins in Vaishali Sector 4",
    description:
      "We propose installing 10 color-coded recycling bins across Vaishali Sector 4 to improve waste segregation and increase collection efficiency. This will reduce mixed waste by an estimated 40% and create more earning opportunities for local collectors.",
    neighborhood: "Vaishali, Ghaziabad",
    proposedBy: collector.id,
    proposedByAccountId: operatorId,
    hcsTransactionId: "demo-proposal-tx-1",
    hashscanUrl: hashscan.tx("demo-proposal-tx-1"),
    createdAt: new Date(Date.now() - 86400000).toISOString(),
    status: "active",
    votesFor: 0,
    votesAgainst: 0,
    votes: [],
  };

  const existingProposals = readJSON<Proposal[]>("proposals.json");
  existingProposals.push(proposal);
  writeJSON("proposals.json", existingProposals);
  console.log("✅ Created 1 governance proposal");

  // 5. Create 2 marketplace listings
  const listings: Listing[] = [
    {
      id: crypto.randomUUID(),
      sellerId: collector.id,
      sellerAccountId: operatorId,
      sellerPrivKey: operatorKey,
      amount: 50,
      pricePerTokenHbar: 5,
      totalPriceHbar: 250,
      status: "active",
      listedAt: new Date(Date.now() - 43200000).toISOString(),
    },
    {
      id: crypto.randomUUID(),
      sellerId: collector.id,
      sellerAccountId: operatorId,
      sellerPrivKey: operatorKey,
      amount: 100,
      pricePerTokenHbar: 4,
      totalPriceHbar: 400,
      status: "active",
      listedAt: new Date().toISOString(),
    },
  ];

  const existingListings = readJSON<Listing[]>("listings.json");
  existingListings.push(...listings);
  writeJSON("listings.json", existingListings);
  console.log("✅ Created 2 marketplace listings");

  // Update collector stats
  const collectors = readJSON<Collector[]>("collectors.json");
  const c = collectors.find((x) => x.id === collector!.id);
  if (c) {
    c.totalReports = 3;
    c.totalClaimEarned = 500;
    writeJSON("collectors.json", collectors);
  }

  return {
    collectorId: collector.id,
    accountId: operatorId,
    claimBalance: 500,
    message: "Demo data seeded successfully",
  };
}

/* ── Reset all data (except config) ────────────────────────────────── */
export function resetDemoData(): void {
  writeJSON("collectors.json", []);
  writeJSON("reports.json", []);
  writeJSON("proposals.json", []);
  writeJSON("listings.json", []);
  writeJSON("stakers.json", []);
  console.log("✅ All data files reset to empty arrays");
}
