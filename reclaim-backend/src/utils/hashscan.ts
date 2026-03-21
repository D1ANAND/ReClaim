const BASE = "https://hashscan.io/testnet";

export const hashscan = {
  tx: (txId: string): string => `${BASE}/transaction/${txId}`,
  topic: (topicId: string): string => `${BASE}/topic/${topicId}`,
  token: (tokenId: string): string => `${BASE}/token/${tokenId}`,
  account: (accountId: string): string => `${BASE}/account/${accountId}`,
};
