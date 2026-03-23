# 🌿 ReClaim Frontend Hub

> **The Decentralized Waste-to-Earn Interface**
> Built with React, Vite, Tailwind CSS, and shadcn/ui.

---

## 🎨 Overview

The ReClaim Frontend Hub is the sleek, responsive, and dynamic user interface for the ReClaim ecosystem. It enables waste collectors to register, submit proofs, participate in community governance, and trade their earned **CLAIM** tokens. 

It also serves as the command center for **Network Verifiers** (Stakers), who review and validate incoming claims to ensure absolute transparency and prevent fraud.

---

## 🚀 Key Features

*   **💳 Wallet Connect Integration:** Users can authenticate seamlessly using Hedera wallets (like HashPack) or via our built-in Demo Mode.
*   **📍 Smart GPS Parsing:** Collectors easily paste Google Maps links which are instantly parsed into precise latitude/longitude coordinates.
*   **📹 Video Proof Uploads:** Integrated fields for YouTube and Google Drive links to ensure undeniable proof of waste collection.
*   **🛡️ Staking Dashboard:** A dedicated interface where community members can lock their CLAIM tokens to become verifiers.
*   **⚖️ Community Governance:** A fully token-weighted voting interface for submitting and resolving local grassroots proposals.
*   **🛒 CSR Marketplace:** An active exchange where corporations can directly purchase and effortlessly burn CLAIM tokens for ESG compliance.
*   **🔗 Live Hashes:** Real-time links to HashScan ensuring every transaction and proof is immutable and verifiable on the Hedera network.

---

## 🛠️ Tech Stack & Design Architecture

### 1. The Core Stack
*   **React 18:** Functional components & robust context management.
*   **Vite:** Lightning-fast hot module replacement and optimized builds.
*   **TypeScript:** Strict typing for absolute reliability, integrated with our backend API interfaces.

### 2. UI & Styling
*   **Tailwind CSS:** Highly customized utility classes for a vibrant, responsive "Glassmorphism" aesthetic.
*   **shadcn/ui & Lucide React:** Accessible, modular components and crisp iconography.
*   **Framer Motion:** Smooth, dynamic micro-animations indicating state changes and transactions.
*   **React Hot Toast:** Elegant notifications providing real-time feedback on Hedera transactions.

### 3. Data & State
*   **TanStack React Query:** Powerful asynchronous state management preventing stale data while communicating with our Express API.

---

## 💻 Getting Started

### 1. Prerequisites
Ensure you have Node.js v18+ installed on your machine.
Ensure the **ReClaim Backend** is actively running on `http://localhost:3001`.

### 2. Installation
Navigate to the `reclaim-frontend/reclaim-hub` directory and install the dependencies:

```bash
cd reclaim-frontend/reclaim-hub
npm install
```

### 3. Running the App
Start the Vite development server:

```bash
npm run dev
```
The interface will be available at `http://localhost:8080`.

---

## 🧪 Testing with Demo Mode

To instantly test the frontend without linking a physical HashPack wallet, utilize the built-in demo environment:

1.  Start both the Backend and Frontend servers.
2.  Open your terminal and run the backend seeder:
    ```bash
    curl http://localhost:3001/api/demo/seed
    ```
3.  Open the [Frontend App](http://localhost:8080).
4.  Click **Connect Wallet** -> **Demo Mode**.
5.  Enter the Account ID outputted by the seeder (e.g., `0.0.xxxxx`) to securely log in.

---

## 🤝 Code Organization

*   `/src/api/client.ts`: The unified gateway to communicate with the ReClaim Backend.
*   `/src/components/`: Reusable, atomic UI blocks (e.g., `WalletConnectButton.tsx`, `ListingCard.tsx`).
*   `/src/context/`: Global application state handling (e.g., `CollectorContext.tsx`).
*   `/src/pages/`: Full screen views (`Dashboard.tsx`, `Staking.tsx`, `Marketplace.tsx`, etc.).
*   `/src/lib/`: Specialized utility functions (e.g., `parseGoogleMapsLink.ts`).
