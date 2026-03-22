import crypto from "node:crypto";
import { submitMessage } from "../hedera/hcs.js";
import { transferClaim, burnClaim, getClaimBalance } from "../hedera/hts.js";
import { readJSON, writeJSON, readConfig } from "../utils/fileStore.js";
import { hashscan } from "../utils/hashscan.js";
import { getCollector } from "./collectorService.js";

/* ── Types ─────────────────────────────────────────────────────────── */
export interface Listing {
  id: string;
  sellerId: string;
  sellerAccountId: string;
  sellerPrivKey: string;
  amount: number;
  pricePerTokenHbar: number;
  totalPriceHbar: number;
  status: "active" | "sold";
  listedAt: string;
  soldAt?: string;
  buyerName?: string;
  csrCompanyName?: string;
  purchaseHcsTransactionId?: string;
  certificateHashscanUrl?: string;
}

export interface CsrCertificate {
  certificateId: string;
  listingId: string;
  buyerName: string;
  csrCompanyName: string;
  sellerAccountId: string;
  claimTokensBurned: number;
  equivalentKgWasteVerified: number;
  issuedAt: string;
  statement: string;
  transactionId: string;
  hashscanUrl: string;
}

const FILE = "listings.json";

/* ── Create a listing ──────────────────────────────────────────────── */
export async function createListing(
  collectorId: string,
  amount: number,
  pricePerTokenHbar: number
): Promise<Listing> {
  const collector = getCollector(collectorId);
  if (!collector) throw new Error("Collector not found");

  const balance = await getClaimBalance(collector.accountId);
  if (balance < amount) {
    throw new Error(
      `Insufficient CLAIM balance. Have ${balance}, need ${amount}.`
    );
  }

  const listing: Listing = {
    id: crypto.randomUUID(),
    sellerId: collectorId,
    sellerAccountId: collector.accountId,
    sellerPrivKey: collector.accountPrivKey,
    amount,
    pricePerTokenHbar,
    totalPriceHbar: amount * pricePerTokenHbar,
    status: "active",
    listedAt: new Date().toISOString(),
  };

  const listings = readJSON<Listing[]>(FILE);
  listings.push(listing);
  writeJSON(FILE, listings);

  return listing;
}

/* ── Purchase a listing — transfer → burn → certificate ────────────── */
export async function purchaseListing(
  listingId: string,
  buyerName: string,
  csrCompanyName: string
): Promise<{ listing: Listing; certificate: CsrCertificate }> {
  const listings = readJSON<Listing[]>(FILE);
  const listing = listings.find((l) => l.id === listingId);
  if (!listing) throw new Error("Listing not found");
  if (listing.status !== "active") throw new Error("Listing is no longer active");

  const seller = getCollector(listing.sellerId);
  if (!seller) throw new Error("Seller not found");

  const operatorId = process.env.OPERATOR_ID!;

  // Step 1: Transfer CLAIM from seller back to operator treasury
  await transferClaim(
    seller.accountId,
    seller.accountPrivKey,
    operatorId,
    listing.amount
  );

  // Step 2: Burn the tokens — permanently destroyed
  await burnClaim(listing.amount);

  // Step 3: Issue CSR certificate on HCS
  const config = readConfig();
  const certificateTopicId = config.certificateTopicId;
  if (!certificateTopicId) throw new Error("Certificate topic not found. Run npm run setup first.");

  const certificateId = crypto.randomUUID();
  const issuedAt = new Date().toISOString();
  const statement =
    `This certificate verifies that the bearer has funded the verified collection of ` +
    `${listing.amount} kg of waste through the ReClaim network on Hedera Hashgraph.`;

  const certPayload = {
    type: "CSR_CERTIFICATE",
    certificateId,
    listingId,
    buyerName,
    csrCompanyName,
    sellerAccountId: seller.accountId,
    claimTokensBurned: listing.amount,
    equivalentKgWasteVerified: listing.amount,
    issuedAt,
    statement,
  };

  const certTxId = await submitMessage(certificateTopicId, certPayload);

  // Step 4: Update listing
  listing.status = "sold";
  listing.soldAt = issuedAt;
  listing.buyerName = buyerName;
  listing.csrCompanyName = csrCompanyName;
  listing.purchaseHcsTransactionId = certTxId;
  listing.certificateHashscanUrl = hashscan.tx(certTxId);

  writeJSON(FILE, listings);

  // Build certificate return object
  const certificate: CsrCertificate = {
    certificateId,
    listingId,
    buyerName,
    csrCompanyName,
    sellerAccountId: seller.accountId,
    claimTokensBurned: listing.amount,
    equivalentKgWasteVerified: listing.amount,
    issuedAt,
    statement,
    transactionId: certTxId,
    hashscanUrl: hashscan.tx(certTxId),
  };

  return { listing, certificate };
}

/* ── Queries ───────────────────────────────────────────────────────── */
export function getAllListings(): Listing[] {
  return readJSON<Listing[]>(FILE);
}

export function getListing(id: string): Listing | undefined {
  return readJSON<Listing[]>(FILE).find((l) => l.id === id);
}
