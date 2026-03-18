import {
  TopicCreateTransaction,
  TopicMessageSubmitTransaction,
} from "@hashgraph/sdk";
import { getClient } from "./client.js";

/* ── Create a new HCS topic ────────────────────────────────────────── */
export async function createTopic(memo: string): Promise<string> {
  const client = getClient();

  const tx = await new TopicCreateTransaction().setTopicMemo(memo).execute(client);

  const receipt = await tx.getReceipt(client);

  if (!receipt.topicId) {
    throw new Error("TopicCreateTransaction succeeded but topicId is null");
  }

  return receipt.topicId.toString();
}

/* ── Submit a JSON message to an HCS topic ─────────────────────────── */
export async function submitMessage(
  topicId: string,
  payload: object
): Promise<string> {
  const client = getClient();

  const txResponse = await new TopicMessageSubmitTransaction()
    .setTopicId(topicId)
    .setMessage(JSON.stringify(payload))
    .execute(client);

  return txResponse.transactionId.toString();
}

/* ── Read messages from a topic via Mirror Node ────────────────────── */
interface TopicMessage {
  consensusTimestamp: string;
  sequenceNumber: number;
  data: unknown;
}

export async function getMessages(
  topicId: string,
  limit: number
): Promise<TopicMessage[]> {
  const url = `https://testnet.mirrornode.hedera.com/api/v1/topics/${topicId}/messages?limit=${limit}&order=desc`;

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Mirror Node request failed: ${res.status} ${res.statusText}`);
  }

  const json = (await res.json()) as {
    messages: { consensus_timestamp: string; sequence_number: number; message: string }[];
  };

  const results: TopicMessage[] = [];

  for (const msg of json.messages) {
    try {
      const decoded = Buffer.from(msg.message, "base64").toString("utf-8");
      const data: unknown = JSON.parse(decoded);
      results.push({
        consensusTimestamp: msg.consensus_timestamp,
        sequenceNumber: msg.sequence_number,
        data,
      });
    } catch {
      // skip messages that fail to decode / parse
    }
  }

  return results;
}
