import { Client, AccountId, PrivateKey } from "@hashgraph/sdk";

let client: Client | null = null;

function parsePrivateKey(keyStr: string): PrivateKey {
  try { return PrivateKey.fromStringDer(keyStr); } catch {}
  try { return PrivateKey.fromStringECDSA(keyStr); } catch {}
  try { return PrivateKey.fromStringED25519(keyStr); } catch {}
  return PrivateKey.fromString(keyStr);
}

export function getClient(): Client {
  if (client) return client;

  const operatorId = process.env.OPERATOR_ID;
  const operatorKey = process.env.OPERATOR_KEY;

  if (!operatorId) {
    throw new Error(
      "Missing OPERATOR_ID environment variable. Set it in your .env file (format: 0.0.XXXXX)"
    );
  }
  if (!operatorKey) {
    throw new Error(
      "Missing OPERATOR_KEY environment variable. Set it in your .env file (DER hex format starting with 302e...)"
    );
  }

  client = Client.forTestnet();
  client.setOperator(
    AccountId.fromString(operatorId),
    parsePrivateKey(operatorKey)
  );

  return client;
}

/* ── Graceful shutdown ─────────────────────────────────────────────── */
const shutdown = (): void => {
  if (client) {
    client.close();
    client = null;
  }
  process.exit(0);
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
