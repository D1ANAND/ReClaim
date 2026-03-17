# 🌿 ReClaim: The Decentralized Waste-to-Earn Economy

> **Hedera Hello Future Apex Hackathon 2026 — Sustainability Track Submission**
> ReClaim incentivizes verifiable grassroots environmental action through a transparent, community-governed ecosystem built natively on Hedera Hashgraph.

---

## 🌎 The Problem

Global waste management systems are failing. Marginalized waste collectors perform critical environmental services but remain unbanked, underpaid, and invisible to formal economies. Simultaneously, corporations pledged to net-zero and plastic-neutral goals struggle to find **traceable, verifiable, and high-impact** sustainability projects to fund at the grassroots level.

## 💡 The ReClaim Solution

ReClaim bridges this gap by turning waste collection into a verifiable, tokenized economy. We provide a decentralized platform where grassroots collectors submit verifiable proof of collection, community stakers validate the claims, and corporations directly fund the ecosystem by purchasing and burning the resulting carbon/plastic credits (CLAIM tokens) as verifiable Corporate Social Responsibility (CSR).

---

## 🔄 Core Ecosystem Mechanics

ReClaim operates on a trustless, incentivized loop powered by Hedera Hashgraph's high-throughput, low-fee architecture.

### 1. The Collectors (Supply Side)
* **Action:** Independent waste collectors register on ReClaim using a Hedera Wallet (e.g., HashPack).
* **Proof of Work:** They submit collection reports containing precise GPS coordinates (Google Maps integration), waste categories (Plastic, Organic, Electronic, Mixed), exact weight (kg), and video/photo proofs.
* **Reward:** Upon community verification, collectors are minted **CLAIM tokens** (a Hedera Token Service fungible token) proportional to the waste collected (1 CLAIM = 1 kg verified waste).

### 2. The Verifiers (Consensus Mechanism)
* **Skin in the Game:** Community members stake their own CLAIM tokens to become Network Verifiers.
* **Validation:** Verifiers review pending reports, scrutinizing the GPS and video evidence.
* **Incentives:** 
  * **Approve:** If a report is approved by a weighted majority, accurate verifiers earn a **5% CLAIM bonus**.
  * **Reject:** If fraudulent reports are rejected, verifiers earn rewards.
  * **Slashing:** Verifiers who mistakenly approve fraudulent reports or reject valid ones lose **10% of their staked CLAIM**, ensuring extreme accuracy and preventing collusion.

### 3. The Corporations (Demand Side)
* **The Marketplace:** Collectors list their earned CLAIM tokens on the ReClaim Marketplace at their chosen price (in HBAR).
* **Direct Impact:** Corporations striving for ESG compliance purchase these listings directly, channeling funds straight to the grassroots level without middlemen.
* **On-Chain Retirement:** Upon purchase, the CLAIM tokens are **permanently burned** via HTS, ensuring they cannot be double-counted.
* **Immutable Proof:** An immutable CSR Certificate is minted instantly on the Hedera Consensus Service (HCS), providing auditable proof of the ESG offset to shareholders and regulators.

### 4. Community Governance (DAO)
* **Empowerment:** The platform is governed by the collectors themselves.
* **Proposals:** Any collector with ≥1 CLAIM can create initiatives (e.g., "Install new recycling bins in Sector 4").
* **Voting:** Token-weighted voting automatically resolves proposals, executing community will transparently on HCS.

---

## 🏗️ Technical Architecture & Hedera Integration

ReClaim leverages Hedera's unique services to ensure low costs, massive scalability, and absolute transparency.

### 1. Hedera Token Service (HTS)
* **CLAIM Token:** A custom fungible token minted directly to the collector's wallet upon verified collection.
* **Treasury Locking:** Staked tokens are securely transferred to a treasury account.
* **Permanent Burn:** Corporate purchases trigger `burnToken` operations, removing CLAIM from circulation to back CSR certificates.

### 2. Hedera Consensus Service (HCS)
ReClaim uses three distinct HCS topics to log every critical system event, creating an unalterable audit trail:
* **📌 Reports Topic:** Logs report submission, verification votes (approve/reject), staker weight, and final resolutions.
* **📌 Governance Topic:** Logs proposal creation, voting activity, and staking/unstaking events.
* **📌 Certificates Topic:** Logs CSR purchase details, establishing immutable Proof of Offset.

### 3. Tech Stack
* **Blockchain Layer:** Hedera Hashgraph (HTS + HCS), `@hashgraph/sdk v2.81`
* **Backend:** Node.js, Express.js, TypeScript (Strict Mode)
* **Frontend:** React 18, Vite, Tailwind CSS, shadcn/ui, Framer Motion
* **State Management:** TanStack React Query

---

## 🚀 Setting Up the Project

### Prerequisites
* Node.js v18+
* A Hedera Testnet Account (Get one at [portal.hedera.com](https://portal.hedera.com))

### 1. Backend Setup
The backend orchestrates all Hedera interactions.

```bash
cd reclaim-backend
cp .env.example .env
# Important: Add your OPERATOR_ID and OPERATOR_KEY to the .env file

npm install
# Run the setup script to generate the CLAIM token and 3 HCS topics automatically
npm run setup

npm run dev
# Server runs on http://localhost:3001
```

### 2. Frontend Setup
The frontend provides the sleek, user-friendly interface.

```bash
cd reclaim-frontend/reclaim-hub
npm install
npm run dev
# App runs on http://localhost:8080
```

### 3. 🪄 Magic Demo Mode
To make evaluating ReClaim seamless for hackathon judges, we've included a one-click demo seeder.

```bash
# Instantly populates the platform with a demo collector, 500 CLAIM, 3 reports, 1 proposal, and 2 active listings.
curl http://localhost:3001/api/demo/seed

# To wipe all data and start fresh:
curl -X DELETE http://localhost:3001/api/demo/reset
```

---

## 📡 Comprehensive API Reference (Backend)

ReClaim offers a fully-featured RESTful API driving the decentralized logic.

### 👥 Collectors (`/api/collectors`)
* `POST /` - Register a new collector.
* `GET /` - List all collectors.
* `GET /:id` - Get collector details by ID.
* `GET /account/:accountId` - Get collector by Hedera Account ID.

### ♻️ Reports & Verification (`/api/reports`)
* `POST /` - Submit a new waste collection report (Enters `pending_review`).
* `GET /status/pending` - Fetch all reports awaiting verification.
* `POST /:id/review` - Submit a staker review (Approve/Reject with reason).
* `POST /:id/flag` - Flag a previously approved report for investigation.

### 🛡️ Staking (`/api/staking`)
* `POST /stake` - Lock CLAIM tokens to become a verifier.
* `POST /unstake` - Withdraw staked CLAIM.
* `GET /stakers/active` - List active verifiers and their accuracy stats.

### ⚖️ Governance (`/api/proposals`)
* `POST /` - Create a community proposal.
* `POST /:id/vote` - Cast a token-weighted vote (Support: true/false).

### 🛒 CSR Marketplace (`/api/marketplace`)
* `POST /listings` - List earned CLAIM tokens for sale in HBAR.
* `POST /listings/:id/purchase` - Corporate purchase (Transfers HBAR, Burns CLAIM, Issues HCS Certificate).

---

## 🔮 Roadmap & Future Vision

While ReClaim v2 is a fully functional MVP, our vision for the future expansion includes:
1. **AI-Powered Visual Verification:** Integrating computer vision to pre-screen video proofs before human validation.
2. **IoT Smart Bins:** Connecting IoT scales to automatically submit weight verifications directly to Hedera.
3. **Enterprise Dashboard:** A dedicated portal for Fortune 500 companies to automate CSR purchases and download aggregated compliance reports.
4. **Mainnet Deployment:** Transitioning to Hedera Mainnet to launch the live micro-economy.

---

### ReClaim is not just an application; it is the foundation for a transparent, decentralized, and highly incentivized circular economy.
