import crypto from "node:crypto";
import { submitMessage } from "../hedera/hcs.js";
import { getClaimBalance } from "../hedera/hts.js";
import { readJSON, writeJSON, readConfig } from "../utils/fileStore.js";
import { hashscan } from "../utils/hashscan.js";
import { getCollector } from "./collectorService.js";

/* ── Types ─────────────────────────────────────────────────────────── */
export interface Vote {
  voterId: string;
  voterAccountId: string;
  support: boolean;
  claimWeight: number;
  hcsTransactionId: string;
  hashscanUrl: string;
  votedAt: string;
}

export interface Proposal {
  id: string;
  title: string;
  description: string;
  neighborhood: string;
  proposedBy: string;
  proposedByAccountId: string;
  hcsTransactionId: string;
  hashscanUrl: string;
  createdAt: string;
  status: "active" | "passed" | "rejected";
  votesFor: number;
  votesAgainst: number;
  votes: Vote[];
}

const FILE = "proposals.json";

/* ── Create a proposal ─────────────────────────────────────────────── */
export async function createProposal(
  collectorId: string,
  title: string,
  description: string,
  neighborhood: string
): Promise<Proposal> {
  const collector = getCollector(collectorId);
  if (!collector) throw new Error("Collector not found");

  // Must hold at least 1 CLAIM token
  const balance = await getClaimBalance(collector.accountId);
  if (balance < 1) {
    throw new Error("Must hold CLAIM tokens to propose");
  }

  const config = readConfig();
  const governanceTopicId = config.governanceTopicId;
  if (!governanceTopicId) throw new Error("Governance topic not found. Run npm run setup first.");

  const proposalId = crypto.randomUUID();
  const timestamp = new Date().toISOString();

  const hcsTransactionId = await submitMessage(governanceTopicId, {
    type: "PROPOSAL",
    proposalId,
    collectorId,
    collectorAccountId: collector.accountId,
    title,
    description,
    neighborhood,
    timestamp,
  });

  const proposal: Proposal = {
    id: proposalId,
    title,
    description,
    neighborhood,
    proposedBy: collectorId,
    proposedByAccountId: collector.accountId,
    hcsTransactionId,
    hashscanUrl: hashscan.tx(hcsTransactionId),
    createdAt: timestamp,
    status: "active",
    votesFor: 0,
    votesAgainst: 0,
    votes: [],
  };

  const proposals = readJSON<Proposal[]>(FILE);
  proposals.push(proposal);
  writeJSON(FILE, proposals);

  return proposal;
}

/* ── Vote on a proposal ────────────────────────────────────────────── */
export async function voteOnProposal(
  proposalId: string,
  collectorId: string,
  support: boolean
): Promise<Proposal> {
  const proposals = readJSON<Proposal[]>(FILE);
  const proposal = proposals.find((p) => p.id === proposalId);
  if (!proposal) throw new Error("Proposal not found");
  if (proposal.status !== "active") throw new Error("Proposal is no longer active");

  const collector = getCollector(collectorId);
  if (!collector) throw new Error("Collector not found");

  // Vote weight = CLAIM balance
  const balance = await getClaimBalance(collector.accountId);
  if (balance < 1) throw new Error("Must hold CLAIM tokens to vote");

  // Check for duplicate votes
  if (proposal.votes.some((v) => v.voterId === collectorId)) {
    throw new Error("Already voted on this proposal");
  }

  const config = readConfig();
  const governanceTopicId = config.governanceTopicId;
  if (!governanceTopicId) throw new Error("Governance topic not found. Run npm run setup first.");

  const timestamp = new Date().toISOString();

  const hcsTransactionId = await submitMessage(governanceTopicId, {
    type: "VOTE",
    proposalId,
    voterId: collectorId,
    voterAccountId: collector.accountId,
    support,
    claimWeight: balance,
    timestamp,
  });

  const vote: Vote = {
    voterId: collectorId,
    voterAccountId: collector.accountId,
    support,
    claimWeight: balance,
    hcsTransactionId,
    hashscanUrl: hashscan.tx(hcsTransactionId),
    votedAt: timestamp,
  };

  proposal.votes.push(vote);

  // Recalculate tallies
  proposal.votesFor = proposal.votes
    .filter((v) => v.support)
    .reduce((sum, v) => sum + v.claimWeight, 0);

  proposal.votesAgainst = proposal.votes
    .filter((v) => !v.support)
    .reduce((sum, v) => sum + v.claimWeight, 0);

  // Auto-resolve if >= 3 votes
  const totalVotes = proposal.votes.length;
  if (totalVotes >= 3) {
    if (proposal.votesFor > proposal.votesAgainst) {
      proposal.status = "passed";
    } else if (proposal.votesAgainst > proposal.votesFor) {
      proposal.status = "rejected";
    }
  }

  writeJSON(FILE, proposals);

  return proposal;
}

/* ── Queries ───────────────────────────────────────────────────────── */
export function getAllProposals(): Proposal[] {
  return readJSON<Proposal[]>(FILE);
}

export function getProposal(id: string): Proposal | undefined {
  return readJSON<Proposal[]>(FILE).find((p) => p.id === id);
}
