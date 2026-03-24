const BASE_URL = import.meta.env.VITE_API_URL || "https://reclaim-7q2j.onrender.com";

// --- Types ---
export interface Collector {
  id: string;
  name: string;
  location: string;
  accountId: string;
  registeredAt: string;
  totalReports: number;
  totalClaimEarned: number;
}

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
  wasteType: string;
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
  status: string;
  votesFor: number;
  votesAgainst: number;
  votes: Vote[];
}

export interface Listing {
  id: string;
  sellerId: string;
  sellerAccountId: string;
  amount: number;
  pricePerTokenHbar: number;
  totalPriceHbar: number;
  status: string;
  listedAt: string;
  soldAt?: string;
  buyerName?: string;
  csrCompanyName?: string;
  purchaseHcsTransactionId?: string;
  certificateHashscanUrl?: string;
}

export interface Certificate {
  transactionId: string;
  hashscanUrl: string;
  statement: string;
  claimTokensBurned: number;
  csrCompanyName: string;
}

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

// --- Helpers ---
async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: { "Content-Type": "application/json", ...options?.headers },
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(body.error || body.message || res.statusText);
  }
  return res.json();
}

// --- Collectors ---
export const getHealth = () => request<{ status: string; claimTokenId: string }>("/api/health");

export const registerCollector = (data: { name: string; location: string; accountId: string; accountPrivKey?: string }) =>
  request<Collector>("/api/collectors", { method: "POST", body: JSON.stringify(data) });

export const getCollector = (id: string) => request<Collector>(`/api/collectors/${id}`);
export const getAllCollectors = () => request<Collector[]>("/api/collectors");
export const getCollectorByAccountId = (accountId: string) =>
  request<Collector>(`/api/collectors/account/${accountId}`);

export const fundCollector = (id: string) =>
  request<{ funded: boolean; message: string; balance?: number }>(`/api/collectors/${id}/fund`, { method: "POST" });

// --- Reports ---
export const submitReport = (data: {
  collectorId: string; lat: number; lng: number; neighborhood: string;
  wasteWeightKg: number; wasteType: string; photoHash?: string;
  videoUrl?: string; videoHash?: string;
}) => request<WasteReport>("/api/reports", { method: "POST", body: JSON.stringify(data) });

export const getAllReports = () => request<WasteReport[]>("/api/reports");
export const getReportsByCollector = (id: string) => request<WasteReport[]>(`/api/reports/collector/${id}`);
export const getPendingReports = () => request<WasteReport[]>("/api/reports/status/pending");

export const submitReview = (reportId: string, data: { reviewerCollectorId: string; decision: "approve" | "reject"; reason: string }) =>
  request<WasteReport>(`/api/reports/${reportId}/review`, { method: "POST", body: JSON.stringify(data) });

export const flagReportApi = (reportId: string, data: { flaggerCollectorId: string; reason: string }) =>
  request<WasteReport>(`/api/reports/${reportId}/flag`, { method: "POST", body: JSON.stringify(data) });

// --- Governance ---
export const createProposal = (data: { collectorId: string; title: string; description: string; neighborhood: string }) =>
  request<Proposal>("/api/proposals", { method: "POST", body: JSON.stringify(data) });

export const voteOnProposal = (id: string, data: { collectorId: string; support: boolean }) =>
  request<Proposal>(`/api/proposals/${id}/vote`, { method: "POST", body: JSON.stringify(data) });

export const getAllProposals = () => request<Proposal[]>("/api/proposals");

// --- Marketplace ---
export const createListing = (data: { collectorId: string; amount: number; pricePerTokenHbar: number }) =>
  request<Listing>("/api/marketplace/listings", { method: "POST", body: JSON.stringify(data) });

export const purchaseListing = (id: string, data: { buyerName: string; csrCompanyName: string }) =>
  request<{ listing: Listing; certificate: Certificate }>(`/api/marketplace/listings/${id}/purchase`, { method: "POST", body: JSON.stringify(data) });

export const getAllListings = () => request<Listing[]>("/api/marketplace/listings");
export const getActiveListings = () => request<Listing[]>("/api/marketplace/listings/active");

// --- Staking ---
export const stakeTokens = (data: { collectorId: string; amount: number }) =>
  request<Staker>("/api/staking/stake", { method: "POST", body: JSON.stringify(data) });

export const unstakeTokens = (data: { collectorId: string }) =>
  request<Staker>("/api/staking/unstake", { method: "POST", body: JSON.stringify(data) });

export const getStaker = (collectorId: string) => request<Staker>(`/api/staking/staker/${collectorId}`);
export const getAllStakers = () => request<Staker[]>("/api/staking/stakers");
export const getActiveStakers = () => request<Staker[]>("/api/staking/stakers/active");

// --- Balance ---
export const getClaimBalance = (accountId: string) =>
  request<{ accountId: string; claimBalance: number }>(`/api/balance/${accountId}`);

// --- Demo ---
export const seedDemo = () => request<{ collectorId: string; accountId: string; claimBalance: number; message: string }>("/api/demo/seed");
export const resetDemo = () => request<{ message: string }>("/api/demo/reset", { method: "DELETE" });
