import {
  TokenCreateTransaction,
  TokenType,
  TokenSupplyType,
  TokenMintTransaction,
  TokenAssociateTransaction,
  TokenBurnTransaction,
  TransferTransaction,
  PrivateKey,
  AccountId,
  TokenId,
} from "@hashgraph/sdk";
import { getClient } from "./client.js";
import { readConfig } from "../utils/fileStore.js";

/* ── Helper: read the CLAIM token ID from config ───────────────────── */
function getTokenId(): string {
  const config = readConfig();
  if (!config.claimTokenId) {
    throw new Error(
      "CLAIM token ID not found in data/config.json. Run npm run setup first."
    );
  }
  return config.claimTokenId;
}

/* ── Helper: parse a private key string robustly ───────────────────── */
function parsePrivateKey(keyStr: string): import("@hashgraph/sdk").PrivateKey {
  // Try DER format first (starts with 3030... or 302e...)
  try { return PrivateKey.fromStringDer(keyStr); } catch {}
  // Try ECDSA format
  try { return PrivateKey.fromStringECDSA(keyStr); } catch {}
  // Try ED25519 format
  try { return PrivateKey.fromStringED25519(keyStr); } catch {}
  // Generic fallback
  return PrivateKey.fromString(keyStr);
}

/* ── Helper: get operator credentials ──────────────────────────────── */
function getOperator() {
  const id = process.env.OPERATOR_ID!;
  const key = process.env.OPERATOR_KEY!;
  return { id: AccountId.fromString(id), key: parsePrivateKey(key) };
}

/* ── Create the CLAIM fungible token ───────────────────────────────── */
export async function createClaimToken(): Promise<string> {
  const client = getClient();
  const operator = getOperator();

  const tx = await new TokenCreateTransaction()
    .setTokenName("ReClaim Token")
    .setTokenSymbol("CLAIM")
    .setDecimals(0)
    .setInitialSupply(0)
    .setMaxSupply(100_000_000)
    .setSupplyType(TokenSupplyType.Finite)
    .setTokenType(TokenType.FungibleCommon)
    .setTreasuryAccountId(operator.id)
    .setAdminKey(operator.key.publicKey)
    .setSupplyKey(operator.key.publicKey)
    .setTokenMemo(
      "ReClaim Community Waste-to-Earn | Hedera Apex 2026"
    )
    .freezeWith(client)
    .sign(operator.key);

  const txResponse = await tx.execute(client);
  const receipt = await txResponse.getReceipt(client);

  if (!receipt.tokenId) {
    throw new Error("TokenCreateTransaction succeeded but tokenId is null");
  }

  return receipt.tokenId.toString();
}

/* ── Mint CLAIM tokens to treasury then transfer to recipient ──────── */
export async function mintClaim(
  recipientAccountId: string,
  amount: number
): Promise<string> {
  const client = getClient();
  const operator = getOperator();
  const tokenId = getTokenId();

  // Step 1: Mint tokens to treasury
  const mintTx = await new TokenMintTransaction()
    .setTokenId(tokenId)
    .setAmount(amount)
    .freezeWith(client)
    .sign(operator.key);

  await (await mintTx.execute(client)).getReceipt(client);

  // Step 2: Transfer from treasury to recipient
  try {
    const transferTx = await new TransferTransaction()
      .addTokenTransfer(tokenId, operator.id, -amount)
      .addTokenTransfer(tokenId, AccountId.fromString(recipientAccountId), amount)
      .execute(client);

    await transferTx.getReceipt(client);

    return transferTx.transactionId.toString();
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    if (message.includes("TOKEN_NOT_ASSOCIATED")) {
      throw new Error(
        `Account ${recipientAccountId} is not associated with the CLAIM token. ` +
          "Register the collector first using POST /api/collectors to associate the token."
      );
    }
    throw err;
  }
}

/* ── Associate CLAIM token with an account ─────────────────────────── */
export async function associateClaimToken(
  accountId: string,
  accountPrivKeyHex: string
): Promise<void> {
  const client = getClient();
  const tokenId = getTokenId();
  const accountKey = parsePrivateKey(accountPrivKeyHex);

  const tx = await new TokenAssociateTransaction()
    .setAccountId(AccountId.fromString(accountId))
    .setTokenIds([TokenId.fromString(tokenId)])
    .freezeWith(client)
    .sign(accountKey);

  await (await tx.execute(client)).getReceipt(client);
}

/* ── Transfer CLAIM tokens between accounts ────────────────────────── */
export async function transferClaim(
  fromAccountId: string,
  fromPrivKeyHex: string,
  toAccountId: string,
  amount: number
): Promise<string> {
  const client = getClient();
  const tokenId = getTokenId();
  const fromKey = parsePrivateKey(fromPrivKeyHex);

  const tx = await new TransferTransaction()
    .addTokenTransfer(tokenId, AccountId.fromString(fromAccountId), -amount)
    .addTokenTransfer(tokenId, AccountId.fromString(toAccountId), amount)
    .freezeWith(client)
    .sign(fromKey);

  const txResponse = await tx.execute(client);
  await txResponse.getReceipt(client);

  return txResponse.transactionId.toString();
}

/* ── Burn CLAIM tokens from treasury ───────────────────────────────── */
export async function burnClaim(amount: number): Promise<string> {
  const client = getClient();
  const operator = getOperator();
  const tokenId = getTokenId();

  const tx = await new TokenBurnTransaction()
    .setTokenId(tokenId)
    .setAmount(amount)
    .freezeWith(client)
    .sign(operator.key);

  const txResponse = await tx.execute(client);
  await txResponse.getReceipt(client);

  return txResponse.transactionId.toString();
}

/* ── Get CLAIM balance for an account via Mirror Node ──────────────── */
export async function getClaimBalance(accountId: string): Promise<number> {
  const tokenId = getTokenId();
  const url = `https://testnet.mirrornode.hedera.com/api/v1/accounts/${accountId}/tokens?token.id=${tokenId}`;

  const res = await fetch(url);
  if (!res.ok) return 0;

  const data = (await res.json()) as {
    tokens: { balance: number }[];
  };

  return data.tokens?.[0]?.balance ?? 0;
}
