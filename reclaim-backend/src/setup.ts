import "dotenv/config";
import { createClaimToken } from "./hedera/hts.js";
import { createTopic } from "./hedera/hcs.js";
import { writeConfig } from "./utils/fileStore.js";
import { hashscan } from "./utils/hashscan.js";

async function main(): Promise<void> {
  console.log("🚀 ReClaim Setup — Initializing Hedera resources...\n");

  // 1. Create CLAIM token
  console.log("Creating CLAIM token...");
  const claimTokenId = await createClaimToken();
  console.log(`✅ CLAIM Token created: ${hashscan.token(claimTokenId)}\n`);

  // 2. Create Reports topic
  console.log("Creating reports topic...");
  const reportTopicId = await createTopic("reclaim:reports:v1");
  console.log(`✅ Reports topic created: ${hashscan.topic(reportTopicId)}\n`);

  // 3. Create Governance topic
  console.log("Creating governance topic...");
  const governanceTopicId = await createTopic("reclaim:governance:v1");
  console.log(`✅ Governance topic created: ${hashscan.topic(governanceTopicId)}\n`);

  // 4. Create Certificates topic
  console.log("Creating certificates topic...");
  const certificateTopicId = await createTopic("reclaim:certificates:v1");
  console.log(`✅ Certificates topic created: ${hashscan.topic(certificateTopicId)}\n`);

  // 5. Save everything to config
  writeConfig({
    claimTokenId,
    reportTopicId,
    governanceTopicId,
    certificateTopicId,
    createdAt: new Date().toISOString(),
  });

  console.log("──────────────────────────────────────────");
  console.log("✅ Setup complete. Run: npm run dev");
  console.log("──────────────────────────────────────────");

  process.exit(0);
}

main().catch((err: unknown) => {
  console.error("❌ Setup failed:", err);
  process.exit(1);
});
